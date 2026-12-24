import unittest
from io import BytesIO
from unittest.mock import Mock, patch

from starlette.datastructures import Headers, UploadFile

from app import main


class OCRServiceUnitTests(unittest.TestCase):
    def test_health_endpoint(self):
        result = main.health()
        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["service"], "kivpdf-ocr")

    def test_languages_endpoint_lists_only_enabled_languages(self):
        self.assertEqual(main.languages()["languages"], ["ara", "eng"])

    def test_normalize_page_result_extracts_text_and_confidence(self):
        raw = [[
            [[[0, 0], [1, 0], [1, 1], [0, 1]], ("hello", 0.98)],
            [[[2, 2], [3, 2], [3, 3], [2, 3]], ("world", 0.87)],
        ]]
        self.assertEqual(
            main.normalize_page_result(raw),
            [
                {
                    "text": "hello",
                    "confidence": 0.98,
                    "bbox": [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]],
                },
                {
                    "text": "world",
                    "confidence": 0.87,
                    "bbox": [[2.0, 2.0], [3.0, 2.0], [3.0, 3.0], [2.0, 3.0]],
                },
            ],
        )

    def test_normalize_page_result_handles_empty_and_malformed_results(self):
        self.assertEqual(main.normalize_page_result(None), [])
        self.assertEqual(main.normalize_page_result([]), [])
        self.assertEqual(main.normalize_page_result([[["bad"]]]), [])

    def test_authorization_rejects_missing_or_invalid_token(self):
        with patch.object(main, "API_TOKEN", "unit-test-secret"):
            with self.assertRaises(main.HTTPException) as missing:
                main.check_authorization(None)
            self.assertEqual(missing.exception.status_code, 401)

            with self.assertRaises(main.HTTPException) as invalid:
                main.check_authorization("Bearer wrong")
            self.assertEqual(invalid.exception.status_code, 401)

    def test_authorization_accepts_matching_token(self):
        with patch.object(main, "API_TOKEN", "unit-test-secret"):
            main.check_authorization("Bearer unit-test-secret")

    def make_upload(self, payload, content_type="application/pdf"):
        return UploadFile(
            filename="sample.pdf",
            file=BytesIO(payload),
            headers=Headers({"content-type": content_type}),
        )

    def test_ocr_converts_rendered_rgb_pixels_to_bgr_before_engine_call(self):
        import fitz
        import numpy as np

        pdf = fitz.open()
        page = pdf.new_page(width=100, height=100)
        page.draw_rect(page.rect, color=None, fill=(1, 0, 0))
        payload = pdf.tobytes()
        pdf.close()

        engine = Mock()
        engine.ocr.side_effect = lambda image, cls=True: (
            self.assertTrue(np.array_equal(image[100, 100], [0, 0, 255]))
            or [[[[[0, 0], [1, 0], [1, 1], [0, 1]], ("red page", 0.99)]]]
        )

        with patch.object(main, "get_engine", return_value=engine):
            result = main.recognize_pdf(self.make_upload(payload), language="eng")

        self.assertEqual(result["text"], "red page")
        self.assertEqual(result["page_count"], 1)
        engine.ocr.assert_called_once()

    def test_searchable_pdf_keeps_page_and_adds_invisible_selectable_text(self):
        import fitz

        source = fitz.open()
        source.new_page(width=200, height=200)
        payload = source.tobytes()
        source.close()
        ocr_result = {
            "pages": [{
                "page": 1,
                "lines": [{
                    "text": "Searchable sample",
                    "confidence": 0.99,
                    "bbox": [[20, 20], [180, 20], [180, 50], [20, 50]],
                }],
            }],
        }

        output = main.create_searchable_pdf(payload, ocr_result)
        result_doc = fitz.open(stream=output, filetype="pdf")
        try:
            self.assertEqual(result_doc.page_count, 1)
            self.assertIn("Searchable sample", result_doc[0].get_text())
            original_doc = fitz.open(stream=payload, filetype="pdf")
            try:
                original_pixels = original_doc[0].get_pixmap(alpha=False).samples
                output_pixels = result_doc[0].get_pixmap(alpha=False).samples
                self.assertEqual(original_pixels, output_pixels)
            finally:
                original_doc.close()
        finally:
            result_doc.close()

    def test_searchable_pdf_preserves_arabic_text_for_extraction(self):
        import fitz

        source = fitz.open()
        source.new_page(width=300, height=120)
        payload = source.tobytes()
        source.close()
        output = main.create_searchable_pdf(payload, {
            "pages": [{
                "page": 1,
                "lines": [{
                    "text": "مرحبا بالعالم",
                    "confidence": 0.97,
                    "bbox": [[20, 20], [260, 20], [260, 60], [20, 60]],
                }],
            }],
        })
        result_doc = fitz.open(stream=output, filetype="pdf")
        try:
            extracted = result_doc[0].get_text()
            self.assertIn("مرحبا بالعالم", extracted)
        finally:
            result_doc.close()

    def test_ocr_rejects_unsupported_language_before_processing(self):
        with self.assertRaises(main.HTTPException) as error:
            main.recognize_pdf(self.make_upload(b"%PDF-sample"), language="fra")
        self.assertEqual(error.exception.status_code, 422)

    def test_ocr_rejects_non_pdf_content_type(self):
        with self.assertRaises(main.HTTPException) as error:
            main.recognize_pdf(
                self.make_upload(b"%PDF-sample", "text/plain"),
                language="eng",
            )
        self.assertEqual(error.exception.status_code, 415)

    def test_ocr_rejects_payload_without_pdf_signature(self):
        with self.assertRaises(main.HTTPException) as error:
            main.recognize_pdf(self.make_upload(b"not a PDF"), language="eng")
        self.assertEqual(error.exception.status_code, 400)

    def test_ocr_rejects_upload_over_size_limit(self):
        with patch.object(main, "MAX_FILE_BYTES", 4):
            with self.assertRaises(main.HTTPException) as error:
                main.recognize_pdf(self.make_upload(b"%PDF-too-large"), language="eng")
        self.assertEqual(error.exception.status_code, 413)


if __name__ == "__main__":
    unittest.main()
