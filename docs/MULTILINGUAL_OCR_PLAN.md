# Multilingual OCR plan for KivPDF (zero paid OCR services)

## Goal

Keep OCR free to users and avoid paid OCR APIs or GPU hosting. Prefer processing in the visitor's browser, with Tesseract.js retained as a fallback. Do not claim universal language coverage or better accuracy until measured.

## Verified upstream capabilities and important limitation

- PaddleOCR's Python project advertises broad multilingual recognition (including PP-OCRv5 language families). This coverage must not be confused with browser SDK coverage.
- The official `@paddleocr/paddleocr-js` SDK runs detection and recognition in the browser through ONNX Runtime Web. It exposes line text, polygons, confidence scores, and timing metrics, and supports worker mode.
- The browser SDK requires compatible ONNX model assets. Custom model archives must be uncompressed ustar TAR files containing `inference.onnx` and `inference.yml`, with matching model names.
- The browser SDK does NOT automatically provide every language supported by the Python PaddleOCR project. Arabic, Korean, Hindi/Devanagari and other scripts must be treated as unsupported in-browser unless we package and verify a compatible browser ONNX model for each.
- Browser PaddleOCR.js is text detection + recognition, not the full Python PP-Structure document-layout/table pipeline. Do not assume advanced table reconstruction.
- Tesseract.js already runs in KivPDF's browser workflow and offers a broad set of downloadable traineddata languages. Keep it as the fallback and current production engine.

Official browser documentation: https://www.paddleocr.ai/latest/en/version3.x/inference_deployment/cross_platform/browser.html
Official SDK source: https://github.com/PaddlePaddle/PaddleOCR/tree/main/paddleocr-js
NPM package: https://www.npmjs.com/package/@paddleocr/paddleocr-js

## Proposed architecture

1. Keep the current Tesseract.js implementation operational.
2. Add PaddleOCR.js behind a feature flag and a small engine adapter; do not switch the default until tests pass.
3. Maintain an explicit, reviewed language-to-model manifest. A language is Paddle-supported in KivPDF only after its browser ONNX detection and recognition assets have been identified, licensed, hosted, and tested.
4. Load only the selected model on demand; cache it in the browser where safe. Avoid downloading every language model for every visitor.
5. If a model is unavailable, unsupported on the device, or fails initialization/inference, fall back to Tesseract.js.
6. Keep PDF page images and their geometry. Feed OCR line polygons into a layout-aware DOCX reconstruction path; do not replace current image-preservation behavior until regression tests pass.
7. For mixed-language documents, evaluate page-level/script-level detection before choosing a model. Do not assume language selected in the UI guarantees all text on a page uses that language.

## Required validation before enabling by default

- Inspect the actual language list in KivPDF and map every language to Tesseract traineddata and (separately) a browser-ready Paddle model.
- Do not mark a language Paddle-enabled based solely on the Python PP-OCRv5 language count.
- Build and run PaddleOCR.js in Vite, desktop Chrome, Safari on iOS, and Firefox.
- Verify model assets load from KivPDF's own static hosting, including correct CORS/MIME behavior and cache headers.
- Compare PaddleOCR and Tesseract on representative printed and scanned pages for Arabic, English, Chinese, Japanese, Hindi, Cyrillic, Latin-script languages, Thai, and Greek.
- Measure character/word error rate, reading order, line boxes, first-load download size, warm inference time, memory use, and failures on low-memory mobile devices.
- Test mixed-language pages, rotated pages, multi-column pages, tables, 100-page and 384-page PDFs.
- Confirm PDF-to-Word still preserves page images and produces editable text; verify no blank pages, clipped images, or unexpected page growth.

## Cost and privacy constraints

- No paid OCR API, paid GPU host, or per-page external processing service.
- Browser inference uses the visitor's CPU/GPU, battery, memory, and bandwidth; model downloads and hosting bandwidth still have operational costs.
- Self-host static model files with the website only if the existing hosting plan's storage/bandwidth limits permit it. Do not introduce a paid service or external model CDN without approval.
- Keep file contents in the browser. Do not send PDFs to a remote OCR endpoint.
- Avoid loading model archives from a third-party CDN by default; mirror approved model assets on KivPDF hosting when practical and permitted.

## Current status

This document records the implementation plan only. PaddleOCR.js is not yet integrated, its language-specific browser model assets are not yet packaged/hosted, and no real-world comparison or performance test has been completed. Tesseract.js remains the active OCR engine.
