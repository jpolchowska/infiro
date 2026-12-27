import json
from datetime import date

import pytest

from app.services import documents
from app.services.documents import find_document


@pytest.fixture
def add_document(tmp_path, monkeypatch):
    monkeypatch.setattr(documents, "DOCUMENTS_ROOT", tmp_path)

    def _add_document(kind, version, effective_from="2026-01-01", draft=False):
        directory = tmp_path / kind
        directory.mkdir(exist_ok=True)
        (directory / f"{version}.json").write_text(json.dumps({
            "title": "Regulamin",
            "effective_from": effective_from,
            "draft": draft,
            "sections": [{"title": f"Wersja {version}", "paragraphs": ["Zażółć gęślą jaźń."]}],
        }), encoding="utf-8")

    return _add_document


@pytest.mark.parametrize("kind,title", [("terms", "Regulamin"), ("privacy", "Polityka prywatności")])
def test_documents_are_available_without_logging_in(client, kind, title):
    response = client.get(f"/api/documents/{kind}")

    assert response.status_code == 200
    assert response.json["kind"] == kind
    assert response.json["title"] == title
    assert response.json["version"]
    assert date.fromisoformat(response.json["effective_from"])
    assert all(section["title"] and section["paragraphs"] for section in response.json["sections"])


def test_newest_version_is_served_by_default(client, add_document):
    for version in ("0.9", "0.10", "0.2"):
        add_document("terms", version)

    response = client.get("/api/documents/terms")

    assert response.json == {
        "kind": "terms",
        "title": "Regulamin",
        "version": "0.10",
        "effective_from": "2026-01-01",
        "draft": False,
        "sections": [{"title": "Wersja 0.10", "paragraphs": ["Zażółć gęślą jaźń."]}],
    }


def test_older_version_stays_available(client, add_document):
    add_document("terms", "1.0")
    add_document("terms", "2.0")

    response = client.get("/api/documents/terms?version=1.0")

    assert response.status_code == 200
    assert response.json["version"] == "1.0"


def test_version_is_not_served_before_its_effective_date(client, add_document):
    add_document("terms", "1.0")
    add_document("terms", "2.0", effective_from="2999-01-01")

    assert client.get("/api/documents/terms").json["version"] == "1.0"
    assert client.get("/api/documents/terms?version=2.0").status_code == 404


@pytest.mark.parametrize("path", [
    "/api/documents/unknown",
    "/api/documents/unknown/pdf",
    "/api/documents/terms?version=9.9",
    "/api/documents/terms/pdf?version=9.9",
    "/api/documents/terms?version=../privacy/0.1",
])
def test_unknown_document_returns_404(client, path):
    response = client.get(path)

    assert response.status_code == 404
    assert response.json == {"error": "Document not found"}


@pytest.mark.parametrize("kind,file_name", [("terms", "regulamin"), ("privacy", "polityka-prywatnosci")])
def test_document_can_be_downloaded_as_pdf(client, kind, file_name):
    version = find_document(kind).version

    response = client.get(f"/api/documents/{kind}/pdf")

    assert response.status_code == 200
    assert response.mimetype == "application/pdf"
    assert response.headers["Content-Disposition"] == f"attachment; filename={file_name}-{version}.pdf"
    assert response.data.startswith(b"%PDF-")


def test_older_version_can_be_downloaded_as_pdf(client, add_document):
    add_document("terms", "1.0")
    add_document("terms", "2.0")

    response = client.get("/api/documents/terms/pdf?version=1.0")

    assert response.headers["Content-Disposition"] == "attachment; filename=regulamin-1.0.pdf"
