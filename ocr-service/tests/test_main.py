import unittest
from io import BytesIO
from unittest.mock import patch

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
                {"text": "hello", "confidence": 0.98},
                {"text": "world", "confidence": 0.87},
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
