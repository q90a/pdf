import unittest
from unittest.mock import patch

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


if __name__ == "__main__":
    unittest.main()
