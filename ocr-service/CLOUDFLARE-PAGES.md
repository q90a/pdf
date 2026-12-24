# Connect PaddleOCR to Cloudflare Pages

The Pages Function in `functions/api/ocr/[[path]].js` proxies only the supported OCR endpoints to the separate FastAPI/PaddleOCR service. The OCR bearer token is read from a Pages secret and is never sent to browser code.

## Pages configuration

In Cloudflare Dashboard:

1. Open **Workers & Pages** and select the KivPDF Pages project.
2. Open **Settings → Variables and Secrets**.
3. Add the following for the Production environment:
   - `OCR_SERVICE_URL` — the HTTPS base URL of the deployed OCR service, for example `https://ocr.example.com` (do not include `/v1/ocr`).
   - `OCR_API_TOKEN` — add this as an encrypted **Secret**, using the same strong token configured on the OCR service.
4. Save the settings and redeploy the Pages project.

Use separate credentials and a non-production OCR service for Preview deployments. Do not reuse the production token in Preview.

## Service configuration

On the OCR host, configure:

- `APP_ENV=production`
- `OCR_API_TOKEN` — exactly the same secret as the Pages Function secret.
- `OCR_ALLOWED_ORIGINS` — the exact KivPDF origin, such as `https://example.com` (no path or trailing slash).

The OCR service must be deployed and reachable over HTTPS before the Pages proxy can work.

## Proxy routes

- `GET /api/ocr/languages` → `GET /v1/languages`
- `POST /api/ocr` → `POST /v1/ocr?language=ara|eng`
- `POST /api/ocr/searchable-pdf` → `POST /v1/ocr/searchable-pdf?language=ara|eng`

POST requests must use `multipart/form-data` with the PDF upload field named `file`. The proxy enforces a 20 MiB Content-Length limit and permits only Arabic (`ara`) and English (`eng`) until additional models are validated.

## Deployment notes

- The Vite `public/_routes.json` file limits Pages Function invocations to `/api/ocr` and its subpaths, leaving static site requests on the Pages asset path.
- This change only prepares the secure proxy. It does not deploy the Python OCR service or connect the frontend OCR controls.
- Verify the service health endpoint and run real Arabic/English PDF tests before exposing OCR to users.
