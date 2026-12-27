import json
from types import SimpleNamespace

import pytest

from app import create_app
from app.extensions import db
from app.services import documents

KEYCLOAK_ISSUER = "http://keycloak:8080/realms/infiro"


def pytest_configure(config):
    config.addinivalue_line("markers", "activation_gate: run without auto-activating students")


@pytest.fixture(autouse=True)
def activated_students(request, monkeypatch):
    if request.node.get_closest_marker("activation_gate") is None:
        monkeypatch.setattr("app.auth.is_activated", lambda student: True)


@pytest.fixture
def client(tmp_path):
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite://",
    })
    app.static_folder = str(tmp_path)

    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()
        db.engine.dispose()


@pytest.fixture
def add_document(tmp_path, monkeypatch):
    root = tmp_path / "documents"
    monkeypatch.setattr(documents, "DOCUMENTS_ROOT", root)

    def _add_document(kind, version, effective_from="2026-01-01", requires_acceptance=True):
        directory = root / kind
        directory.mkdir(parents=True, exist_ok=True)
        (directory / f"{version}.json").write_text(json.dumps({
            "title": "Regulamin",
            "effective_from": effective_from,
            "draft": False,
            "requires_acceptance": requires_acceptance,
            "sections": [{"title": f"Wersja {version}", "paragraphs": ["Zażółć gęślą jaźń."]}],
        }), encoding="utf-8")
        documents._read_versions.cache_clear()

    return _add_document


@pytest.fixture
def login(monkeypatch):
    def _login(sub=None, roles=(), **profile):
        claims = {
            "iss": KEYCLOAK_ISSUER,
            "realm_access": {"roles": list(roles)},
            **profile,
        }
        if sub is not None:
            claims["sub"] = sub

        monkeypatch.setattr(
            "app.auth.jwks_client.get_signing_key_from_jwt",
            lambda token: SimpleNamespace(key="test-key"),
        )
        monkeypatch.setattr(
            "app.auth.jwt.decode",
            lambda *args, **kwargs: claims,
        )

    return _login
