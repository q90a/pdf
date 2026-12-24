import os
import tempfile
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

MAX_UPLOAD_BYTES = int(os.getenv("OCR_MAX_UPLOAD_BYTES", str(30 * 1024 * 1024)))
MODEL_NAME = os.getenv("NUQTA_MODEL", "nuqta-0.8b")
API_KEY = os.getenv("OCR_API_KEY", "").strip()
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("OCR_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app = FastAPI(title="KivPDF Arabic OCR Service", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

_ocr = None
_ocr_lock = Lock()


def get_ocr():
    global _ocr
    if _ocr is None:
        with _ocr_lock:
            if _ocr is None:
                from nuqta import OCR
                _ocr = OCR(MODEL_NAME)
    return _ocr


def recognize_pdf(path: str, mode: str) -> str:
    result = get_ocr().read(path, mode=mode)
    text = getattr(result, "text", None)
    if not isinstance(text, str) or not text.strip():
        raise RuntimeError("Nuqta returned no recognized text.")
    return text


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/v1/ocr")
async def ocr_pdf(
    file: UploadFile = File(...),
    mode: str = Query("markdown", pattern="^(markdown|as-written|bare)$"),
    authorization: str | None = Header(default=None),
):
    if not API_KEY:
        raise HTTPException(status_code=503, detail="OCR_API_KEY is not configured.")
    if authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized.")
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(status_code=415, detail="Please upload a PDF file.")

    suffix = Path(file.filename or "document.pdf").suffix.lower()
    if suffix and suffix != ".pdf":
        raise HTTPException(status_code=415, detail="Please upload a PDF file.")

    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded PDF is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="PDF exceeds the upload size limit.")
    if not data.startswith(b"%PDF-"):
        raise HTTPException(status_code=415, detail="The uploaded file is not a valid PDF.")

    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as temp:
            temp.write(data)
            temp_path = temp.name
        recognized = await run_in_threadpool(recognize_pdf, temp_path, mode)
        return {"model": MODEL_NAME, "mode": mode, "text": recognized}
    except HTTPException:
        raise
    except Exception as exc:
        # Avoid returning internal paths, model traces, or uploaded content to clients.
        raise HTTPException(status_code=500, detail="OCR processing failed.") from exc
    finally:
        if temp_path:
            try:
                os.unlink(temp_path)
            except OSError:
                pass
        await file.close()
