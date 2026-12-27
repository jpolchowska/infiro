from app.clock import utc_now
from app.constants import AgeCategory
from app.extensions import db
from app.models.declarations import Declaration
from app.serializers import iso_utc
from app.services.documents import current_documents, requires_new_acceptance

CONFIRMATION_METHOD = "in_app_checkboxes"

STATEMENTS = {
    AgeCategory.UNDER_16: ("parent_or_guardian", "accept_terms_for_child", "privacy_notice_read"),
    AgeCategory.FROM_16: ("accept_terms", "privacy_notice_read"),
}

CONFIRMED_BY = {
    AgeCategory.UNDER_16: "parent",
    AgeCategory.FROM_16: "student",
}


class ActivationStatus:
    DONE = "done"
    REQUIRED = "required"
    RENEWAL_REQUIRED = "renewal_required"
    MISSING_AGE_CATEGORY = "missing_age_category"


class ActivationError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def _declarations(student):
    return Declaration.query.filter_by(student_id=student.id).order_by(Declaration.id.desc())


def _updated_documents(student):
    if student.activated_at is None:
        return []
    latest = _declarations(student).first()
    accepted = latest.documents if latest else {}
    return [
        document.kind
        for document in current_documents()
        if requires_new_acceptance(document.kind, accepted.get(document.kind))
    ]


def is_activated(student):
    return student.activated_at is not None and not _updated_documents(student)


def _status(student, updated_documents):
    if student.activated_at is not None and not updated_documents:
        return ActivationStatus.DONE
    if student.age_category not in STATEMENTS:
        return ActivationStatus.MISSING_AGE_CATEGORY
    if student.activated_at is not None:
        return ActivationStatus.RENEWAL_REQUIRED
    return ActivationStatus.REQUIRED


def activation_state(student):
    updated_documents = _updated_documents(student)
    return {
        "status": _status(student, updated_documents),
        "age_category": student.age_category,
        "statements": list(STATEMENTS.get(student.age_category, ())),
        "documents": [
            {
                "kind": document.kind,
                "title": document.title,
                "version": document.version,
                "updated": document.kind in updated_documents,
            }
            for document in current_documents()
        ],
    }


def activate(student, statements, documents):
    if is_activated(student):
        return
    if student.age_category not in STATEMENTS:
        raise ActivationError(409, "Age category is not set")

    required = STATEMENTS[student.age_category]
    if (
        not isinstance(statements, list)
        or len(statements) != len(required)
        or any(statement not in statements for statement in required)
    ):
        raise ActivationError(400, "All required statements must be accepted: " + ", ".join(required))

    current_versions = {document.kind: document.version for document in current_documents()}
    if not isinstance(documents, dict):
        raise ActivationError(400, "Accepted document versions are required: " + ", ".join(current_versions))
    if documents != current_versions:
        raise ActivationError(409, "Documents have changed")

    now = utc_now()
    db.session.add(Declaration(
        student_id=student.id,
        confirmed_by=CONFIRMED_BY[student.age_category],
        method=CONFIRMATION_METHOD,
        statements=list(required),
        documents=current_versions,
        created_at=now,
    ))
    if student.activated_at is None:
        student.activated_at = now
    db.session.commit()


def declarations_report(student):
    return {
        "status": _status(student, _updated_documents(student)),
        "declarations": [
            {
                "id": declaration.id,
                "confirmed_by": declaration.confirmed_by,
                "method": declaration.method,
                "statements": declaration.statements,
                "documents": declaration.documents,
                "created_at": iso_utc(declaration.created_at),
            }
            for declaration in _declarations(student)
        ],
    }
