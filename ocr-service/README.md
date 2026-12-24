# KivPDF OCR service

A separate, CPU-only FastAPI service for scanned-PDF text recognition. It is intentionally isolated from the Vite/Cloudflare frontend so OCR dependencies do not increase the browser bundle or interfere with existing PDF tools.

## Current scope

- Accepts PDF uploads and renders pages in memory with PyMuPDF.
- Runs PaddleOCR with angle classification.
- Returns recognized text, per-line confidence values, and line bounding boxes as JSON.
- Can generate a searchable PDF by adding an invisible selectable text layer while preserving the rendered page artwork.
- Starts with English and Arabic only. Do not expose additional language choices in KivPDF until their PaddleOCR model identifiers, downloads, and real-document quality have been verified.
- Does not store uploaded files on disk.

Searchable-PDF output is implemented and covered by unit tests for text extraction and unchanged page rendering. Editable DOCX output is not implemented yet. OCR recognition quality on representative real Arabic and English scans still needs validation.

## Run locally

Python 3.10 is recommended.

```bash
cd ocr-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The first OCR request downloads PaddleOCR model files. Allow sufficient disk space and memory.

## API

- `GET /health` — liveness check.
- `GET /v1/languages` — currently enabled language identifiers.
- `POST /v1/ocr?language=ara` — multipart PDF upload; returns recognized text and line geometry as JSON. Use `language=eng` for English.
- `POST /v1/ocr/searchable-pdf?language=ara` — multipart PDF upload; returns the original PDF artwork with an invisible, selectable OCR text layer. Use `language=eng` for English.

Example:

```bash
curl -X POST 'http://127.0.0.1:8000/v1/ocr?language=ara' \\
  -F 'file=@sample.pdf' \\
  -H 'Authorization: Bearer YOUR_TOKEN'
```

## Configuration

| Variable | Default | Purpose |
|---|---:|---|
| `OCR_API_TOKEN` | empty | Bearer token for OCR requests. Required when `APP_ENV=production`; use a strong secret. |
| `OCR_ALLOWED_ORIGINS` | empty | Comma-separated exact frontend origins allowed by CORS. |
| `OCR_MAX_FILE_BYTES` | 20971520 | Maximum upload size (20 MiB). |
| `OCR_MAX_PAGES` | 20 | Maximum pages per request. |
| `OCR_RENDER_SCALE` | 2.0 | PDF render scale used before recognition. |

## Deployment and privacy

Build with the included Dockerfile on a CPU-capable container host. Set `APP_ENV=production` and a strong `OCR_API_TOKEN`; the service refuses to start in production if the token is missing. A free hosting tier is suitable only for a controlled prototype: cold starts, memory ceilings, request timeouts, and persistent model-cache availability vary by provider. PaddleOCR/PaddlePaddle can be memory-intensive, so confirm the selected host can build and run the image before connecting it to the public site.

For production, configure HTTPS, a strong `OCR_API_TOKEN`, exact CORS origins, request/rate limits, upload limits, and an explicit retention policy. Do not put a server token in frontend JavaScript. The frontend should call a trusted server-side proxy or use a short-lived scoped credential. Do not send real user documents until the hosting provider, data region, logs, backups, and deletion behavior have been reviewed.

## Next integration steps

1. Deploy and verify `/health` and `/v1/languages`.
2. Test English and Arabic scans with representative PDFs and measure CER/WER and reading order.
3. Add a server-side authenticated proxy and connect the KivPDF OCR screen.
4. Validate searchable-PDF placement and OCR reading order on representative Arabic and English scans.
5. Implement editable DOCX export after OCR quality and layout behavior are validated.
6. Expand language support one model at a time, with regression samples for every language.
