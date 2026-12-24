import importlib
import sys
import types

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def service(monkeypatch):
    monkeypatch.setenv("OCR_API_KEY", "test-secret")
    monkeypatch.setenv("OCR_ALLOWED_ORIGINS", "https://kivpdf.com")
    sys.modules.pop("app", None)
    sys.modules["nuqta"] = types.SimpleNamespace(
        OCR=lambda model: types.SimpleNamespace(
            read=lambda path, mode: types.SimpleNamespace(text="اختبار OCR")
        )
    )
    sys.path.insert(0, "ocr-service")
    try:
        module = importlib.import_module("app")
        module._ocr = types.SimpleNamespace(
            read=lambda path, mode: types.SimpleNamespace(text="اختبار OCR")
        )
        with TestClient(module.app) as client:
            yield client
    finally:
        sys.path.remove("ocr-service")
        sys.modules.pop("app", None)
        sys.modules.pop("nuqta", None)


def test_health(service):
    response = service.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_requires_bearer_key(service):
    response = service.post(
        "/v1/ocr",
        files={"file": ("scan.pdf", b"%PDF-1.7 test", "application/pdf")},
    )
    assert response.status_code == 401


def test_rejects_non_pdf_signature(service):
    response = service.post(
        "/v1/ocr",
        headers={"Authorization": "Bearer test-secret"},
        files={"file": ("scan.pdf", b"not a pdf", "application/pdf")},
    )
    assert response.status_code == 415


def test_ocr_endpoint_returns_text(service):
    response = service.post(
        "/v1/ocr?mode=markdown",
        headers={"Authorization": "Bearer test-secret"},
        files={"file": ("scan.pdf", b"%PDF-1.7 test", "application/pdf")},
    )
    assert response.status_code == 200
    assert response.json()["text"] == "اختبار OCR"
    assert response.json()["mode"] == "markdown"
