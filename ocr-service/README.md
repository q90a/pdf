# KivPDF Nuqta OCR service (experimental)

This optional Python service evaluates Nuqta OCR for Arabic scanned PDFs. It is deliberately separate from the Vite browser app: the 0.8B vision-language model is not a small browser dependency.

## Install

Use Python 3.10+ in a GPU-capable Linux environment for practical throughput.

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r ocr-service/requirements.txt
export OCR_API_KEY='replace-with-a-long-random-secret'
export OCR_ALLOWED_ORIGINS='https://kivpdf.com'
export NUQTA_MODEL='nuqta-0.8b'
uvicorn app:app --app-dir ocr-service --host 0.0.0.0 --port 8000
```

The first OCR request downloads/loads the model and can take longer than later requests. Keep the model process warm. Use a GPU-backed host for production; CPU inference can be very slow for book-length PDFs.

## API

- `GET /health` reports service status and configured model.
- `POST /v1/ocr?mode=markdown` accepts a PDF multipart field named `file`.
- Send `Authorization: Bearer <OCR_API_KEY>`.
- Supported modes: `markdown`, `as-written`, `bare`.
- Response: `{ "model": "...", "mode": "...", "text": "..." }`.

The service enforces a configurable upload-size limit (`OCR_MAX_UPLOAD_BYTES`, default 30 MiB), checks the PDF signature, restricts CORS to explicitly configured origins, and requires an API key. Put it behind HTTPS and a reverse proxy with request timeouts and rate limiting. Do not expose it publicly without those controls.

## Integration status

This is a prototype endpoint only. The production PDF-to-Word flow is not connected to it. Before enabling it, compare the returned text against manually transcribed ground truth from representative KivPDF scans, test Arabic/English order and tables, and measure latency and memory use. The existing Tesseract path remains the fallback until that evaluation passes.

Nuqta is distributed under Apache-2.0 according to its project/model cards; review upstream model-card terms and attribution requirements before deployment.
