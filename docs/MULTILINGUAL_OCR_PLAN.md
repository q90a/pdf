# Multilingual OCR plan for KivPDF (zero paid OCR services)

## Goal

Keep OCR free to users and avoid paid OCR APIs or GPU hosting. Prefer processing in the visitor's browser, with Tesseract.js retained as a fallback. Do not claim universal language coverage or better accuracy until measured.

## What the upstream projects actually provide

- PaddleOCR PP-OCRv5 documents recognition coverage for 106 languages. Its recognition models are grouped by script/family: Arabic, Latin, Cyrillic, Devanagari, Korean, Thai, Greek, Tamil, Telugu, plus Chinese/Japanese/English models.
- PaddleOCR.js runs detection and recognition in the browser using ONNX Runtime Web. It accepts custom detection/recognition model archives as uncompressed ustar TAR files containing `inference.onnx` and `inference.yml`; model names must match.
- The browser SDK returns recognized line text, polygons, confidence scores, and timing metrics. Worker mode is available.
- Browser PaddleOCR.js is an OCR pipeline, not the full Python PP-StructureV3 document-layout/table pipeline. Do not assume the browser SDK provides advanced table reconstruction.
- Tesseract.js runs in browser and supports 100+ language traineddata files. Keep it as a language fallback and recovery path.

## Proposed architecture

1. Keep the current Tesseract.js implementation operational.
2. Add PaddleOCR.js behind a feature flag and a small engine adapter; do not switch the default until tests pass.
3. Select a Paddle recognition model by document language/script family. For PP-OCRv5 this means choosing the correct family model, not pretending there is one universal multilingual model.
4. Load only the selected model on demand; cache it in the browser where safe. Avoid downloading every language model for every visitor.
5. If a model is unavailable, unsupported on the device, or fails initialization/inference, fall back to Tesseract.js.
6. Keep PDF page images and their geometry. Feed OCR line polygons into a layout-aware DOCX reconstruction path; do not replace the current image-preservation behavior until regression tests pass.
7. For mixed-language documents, evaluate page-level/script-level detection before choosing a model. Do not assume language selected in the UI guarantees all text on a page uses that language.

## Required validation before enabling by default

- Confirm each selected language in KivPDF's language list maps to a real PP-OCRv5 model family and a browser-loadable ONNX export.
- Build and run PaddleOCR.js in Vite, desktop Chrome, Safari on iOS, and Firefox.
- Verify model assets load from KivPDF's own static hosting, including correct CORS/MIME/range behavior and cache headers.
- Compare PaddleOCR and Tesseract on representative printed and scanned pages for Arabic, English, Chinese, Japanese, Hindi, Cyrillic, Latin-script languages, Thai, and Greek.
- Measure character/word error rate, reading order, line boxes, first-load download size, warm inference time, memory use, and failures on low-memory mobile devices.
- Test mixed-language pages, rotated pages, multi-column pages, tables, 100-page and 384-page PDFs.
- Confirm PDF-to-Word still preserves page images and produces editable text; verify no blank pages, clipped images, or unexpected page growth.

## Cost and privacy constraints

- No paid OCR API, paid GPU host, or per-page external processing service.
- Browser inference uses the visitor's CPU/GPU, battery, memory, and bandwidth; model downloads and hosting bandwidth still have operational costs.
- Self-host static model files with the website only if the hosting plan's storage/bandwidth limits permit it. Do not introduce a paid service or external model CDN without approval.
- Keep file contents in the browser. Do not send PDFs to a remote OCR endpoint.

## Current status

This document records the implementation plan only. PaddleOCR.js is not yet integrated, its language-specific browser model assets are not yet packaged/hosted, and no real-world comparison or performance test has been completed. Tesseract.js remains the active OCR engine.
