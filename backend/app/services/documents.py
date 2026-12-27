import json
from dataclasses import dataclass
from datetime import date
from functools import lru_cache
from pathlib import Path

from app.clock import utc_now
from app.constants import DOCUMENT_KINDS

DOCUMENTS_ROOT = Path(__file__).resolve().parent.parent / "documents"


@dataclass(frozen=True, eq=False)
class Document:
    kind: str
    version: str
    title: str
    effective_from: date
    draft: bool
    requires_acceptance: bool
    sections: list


def _version_key(version):
    return tuple(int(part) for part in version.split("."))


def _read_document(path):
    content = json.loads(path.read_text(encoding="utf-8"))
    return Document(
        kind=path.parent.name,
        version=path.stem,
        title=content["title"],
        effective_from=date.fromisoformat(content["effective_from"]),
        draft=content["draft"],
        requires_acceptance=content["requires_acceptance"],
        sections=content["sections"],
    )


@lru_cache
def _read_versions(directory):
    documents = [_read_document(path) for path in directory.glob("*.json")]
    return sorted(documents, key=lambda document: _version_key(document.version))


def effective_documents(kind):
    if kind not in DOCUMENT_KINDS:
        return []
    today = utc_now().date()
    return [document for document in _read_versions(DOCUMENTS_ROOT / kind) if document.effective_from <= today]


def find_document(kind, version=None):
    documents = effective_documents(kind)
    if version is None:
        return documents[-1] if documents else None
    return next((document for document in documents if document.version == version), None)


def current_documents():
    documents = [find_document(kind) for kind in DOCUMENT_KINDS]
    return [document for document in documents if document is not None]


def requires_new_acceptance(kind, accepted_version):
    documents = effective_documents(kind)
    versions = [document.version for document in documents]
    if accepted_version not in versions:
        return True
    newer = documents[versions.index(accepted_version) + 1:]
    return any(document.requires_acceptance for document in newer)
