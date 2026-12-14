from app.clock import utc_now
from app.constants import AgeCategory
from app.extensions import db
from app.models.declarations import Declaration

DOCUMENTS_VERSION = "robocza"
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
    MISSING_AGE_CATEGORY = "missing_age_category"


class ActivationError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def is_activated(student):
    return student.activated_at is not None


def activation_state(student):
    if is_activated(student):
        status = ActivationStatus.DONE
    elif student.age_category not in STATEMENTS:
        status = ActivationStatus.MISSING_AGE_CATEGORY
    else:
        status = ActivationStatus.REQUIRED

    return {
        "status": status,
        "age_category": student.age_category,
        "statements": list(STATEMENTS.get(student.age_category, ())),
        "documents_version": DOCUMENTS_VERSION,
    }


def activate(student, statements):
    if is_activated(student):
        return
    if student.age_category not in STATEMENTS:
        raise ActivationError(409, "Age category is not set")

    required = STATEMENTS[student.age_category]
    if not isinstance(statements, list) or sorted(statements) != sorted(required):
        raise ActivationError(400, "All required statements must be accepted: " + ", ".join(required))

    now = utc_now()
    db.session.add(Declaration(
        student_id=student.id,
        confirmed_by=CONFIRMED_BY[student.age_category],
        method=CONFIRMATION_METHOD,
        statements=list(required),
        documents_version=DOCUMENTS_VERSION,
        created_at=now,
    ))
    student.activated_at = now
    db.session.commit()
