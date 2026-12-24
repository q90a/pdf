import os
import secrets
import threading
import unicodedata
from functools import lru_cache
from io import BytesIO
from typing import Any

import fitz
import cv2
import numpy as np
from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from paddleocr import PaddleOCR

APP_VERSION = "0.1.0"
MAX_FILE_BYTES = int(os.getenv("OCR_MAX_FILE_BYTES", str(20 * 1024 * 1024)))
MAX_PAGES = int(os.getenv("OCR_MAX_PAGES", "20"))
RENDER_SCALE = float(os.getenv("OCR_RENDER_SCALE", "2.0"))
API_TOKEN = os.getenv("OCR_API_TOKEN", "").strip()
APP_ENV = os.getenv("APP_ENV", "development").lower()
if APP_ENV == "production" and not API_TOKEN:
    raise RuntimeError("OCR_API_TOKEN must be set when APP_ENV=production")

# Start with two explicitly tested language identifiers. Expand only after
# verifying model availability and quality for each language.
SUPPORTED_LANGUAGES = {"en", "ar"}
_engine_lock = threading.Lock()


@lru_cache(maxsize=2)
def get_engine(language: str) -> PaddleOCR:
    if language not in SUPPORTED_LANGUAGES:
        raise ValueError("Unsupported OCR language")
    return PaddleOCR(
        use_angle_cls=True,
        lang=language,
        show_log=False,
        use_gpu=False,
    )


app = FastAPI(
    title="KivPDF OCR Service",
    version=APP_VERSION,
    description="CPU-based OCR service for KivPDF. Uploaded documents are processed in memory.",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("OCR_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


def check_authorization(authorization: str | None) -> None:
    if not API_TOKEN:
        return
    expected = f"Bearer {API_TOKEN}"
    if not authorization or not secrets.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


def normalize_page_result(raw_result: Any) -> list[dict[str, Any]]:
    lines: list[dict[str, Any]] = []
    if not raw_result:
        return lines
    # PaddleOCR 2.x returns one result list per image.
    page_lines = raw_result[0] if isinstance(raw_result, list) and raw_result else []
    for item in page_lines or []:
        try:
            box, (text, confidence) = item
            if text:
                normalized_box = [
                    [float(point[0]), float(point[1])]
                    for point in box
                ]
                lines.append({
                    "text": str(text),
                    "confidence": float(confidence),
                    "bbox": normalized_box,
                })
        except (IndexError, TypeError, ValueError):
            continue
    return lines


def create_searchable_pdf(pdf_bytes: bytes, ocr_result: dict[str, Any]) -> bytes:
    """Add invisible, selectable text over each OCR line without changing page artwork."""
    document = fitz.open(stream=BytesIO(pdf_bytes), filetype="pdf")
    try:
        pages_by_number = {item["page"]: item for item in ocr_result.get("pages", [])}
        for page_number, page in enumerate(document, start=1):
            page_result = pages_by_number.get(page_number, {})
            writer = fitz.TextWriter(page.rect)
            for line in page_result.get("lines", []):
                text = str(line.get("text", "")).strip()
                box = line.get("bbox")
                if not text or not isinstance(box, list) or len(box) < 4:
                    continue
                try:
                    points = [fitz.Point(float(p[0]), float(p[1])) for p in box]
                    left = min(p.x for p in points) / RENDER_SCALE
                    top = min(p.y for p in points) / RENDER_SCALE
                    right = max(p.x for p in points) / RENDER_SCALE
                    bottom = max(p.y for p in points) / RENDER_SCALE
                    # OCR coordinates are in rendered (rotated) page space.
                    corners = [
                        fitz.Point(left, top) * page.derotation_matrix,
                        fitz.Point(right, top) * page.derotation_matrix,
                        fitz.Point(right, bottom) * page.derotation_matrix,
                        fitz.Point(left, bottom) * page.derotation_matrix,
                    ]
                    rect = fitz.Rect(
                        min(p.x for p in corners),
                        min(p.y for p in corners),
                        max(p.x for p in corners),
                        max(p.y for p in corners),
                    ) & page.rect
                    if rect.is_empty or rect.width <= 0 or rect.height <= 0:
                        continue
                    # PyMuPDF 1.25.1 extracts Arabic text written by TextWriter
                    # in reverse codepoint order. Store RTL-containing lines reversed
                    # so extraction/copying returns the original logical Unicode text.
                    # This layer is invisible, so the stored glyph order does not alter
                    # the page artwork.
                    has_rtl = any(
                        unicodedata.bidirectional(char) in {"R", "AL", "AN"}
                        for char in text
                    )
                    text_to_write = text[::-1] if has_rtl else text
                    font = fitz.Font(fontfile="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
                    width_at_one = font.text_length(text_to_write, fontsize=1)
                    if width_at_one <= 0:
                        continue
                    font_size = min(
                        rect.height * 0.85,
                        (rect.width / width_at_one) * 0.94,
                        72.0,
                    )
                    if font_size < 3.0:
                        continue
                    baseline = rect.y1 - font_size * 0.25
                    writer.append(
                        (rect.x0, baseline),
                        text_to_write,
                        font=font,
                        fontsize=font_size,
                    )
                except (TypeError, ValueError, RuntimeError):
                    continue
            writer.write_text(page, render_mode=3, overlay=True)
        return document.tobytes(garbage=4, deflate=True)
    finally:
        document.close()


@app.post("/v1/ocr/searchable-pdf")
def searchable_pdf(
    file: UploadFile = File(...),
    language: str = "eng",
    authorization: str | None = Header(default=None),
) -> Response:
    payload = file.file.read(MAX_FILE_BYTES + 1)
    if len(payload) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="PDF exceeds the upload size limit")
    # Reuse the exact same validation, language mapping, OCR engine, and auth checks.
    ocr_upload = UploadFile(
        filename=file.filename or "upload.pdf",
        file=BytesIO(payload),
        headers=file.headers,
    )
    result = recognize_pdf(
        ocr_upload,
        language=language,
        authorization=authorization,
    )
    output = create_searchable_pdf(payload, result)
    return Response(
        content=output,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="searchable.pdf"'},
    )


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "kivpdf-ocr", "version": APP_VERSION}


@app.get("/v1/languages")
def languages() -> dict[str, list[str]]:
    return {"languages": ["ara", "eng"]}


@app.post("/v1/ocr")
def recognize_pdf(
    file: UploadFile = File(...),
    language: str = "eng",
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    check_authorization(authorization)

    language_map = {"eng": "en", "en": "en", "ara": "ar", "ar": "ar"}
    engine_language = language_map.get(language.lower())
    if engine_language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Unsupported language",
                "supported_languages": sorted(language_map),
            },
        )

    if file.content_type not in {"application/pdf", "application/octet-stream"}:
        raise HTTPException(status_code=415, detail="Please upload a PDF file")

    payload = file.file.read(MAX_FILE_BYTES + 1)
    if len(payload) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="PDF exceeds the upload size limit")
    if not payload.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Invalid PDF file")

    try:
        document = fitz.open(stream=BytesIO(payload), filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not read this PDF") from exc

    with document:
        if document.page_count < 1:
            raise HTTPException(status_code=400, detail="PDF contains no pages")
        if document.page_count > MAX_PAGES:
            raise HTTPException(
                status_code=413,
                detail=f"PDF exceeds the {MAX_PAGES}-page limit",
            )

        try:
            engine = get_engine(engine_language)
            pages = []
            full_text = []
            with _engine_lock:
                for page_number, page in enumerate(document, start=1):
                    render_width = page.rect.width * RENDER_SCALE
                    render_height = page.rect.height * RENDER_SCALE
                    if render_width * render_height > 40_000_000:
                        raise HTTPException(
                            status_code=413,
                            detail=f"Page {page_number} dimensions exceed the OCR pixel limit",
                        )
                    pixmap = page.get_pixmap(
                        matrix=fitz.Matrix(RENDER_SCALE, RENDER_SCALE),
                        colorspace=fitz.csRGB,
                        alpha=False,
                    )
                    image = np.frombuffer(pixmap.samples, dtype=np.uint8)
                    image = image.reshape(pixmap.height, pixmap.width, pixmap.n)
                    # PyMuPDF renders RGB, while PaddleOCR's OpenCV pipeline expects BGR.
                    image = cv2.cvtColor(image, cv2.COLOR_RGB2BGR)
                    result = engine.ocr(image, cls=True)
                    lines = normalize_page_result(result)
                    page_text = "\n".join(line["text"] for line in lines)
                    full_text.append(page_text)
                    pages.append(
                        {
                            "page": page_number,
                            "text": page_text,
                            "lines": lines,
                        }
                    )
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail="OCR engine failed to process the document",
            ) from exc

    return {
        "language": engine_language,
        "page_count": len(pages),
        "text": "\n\n".join(full_text),
        "pages": pages,
    }
