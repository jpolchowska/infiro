import pytest

from app.extensions import db
from app.models.declarations import Declaration
from app.models.users import User
from app.services.documents import current_documents

HEADERS = {"Authorization": "Bearer test-token"}
STATEMENTS_FROM_16 = ["accept_terms", "privacy_notice_read"]

pytestmark = pytest.mark.activation_gate


@pytest.fixture(autouse=True)
def documents(add_document):
    add_document("terms", "1.0")
    add_document("privacy", "1.0")


@pytest.fixture
def student(client, login):
    login("student-sub", ["student"])
    client.get("/api/student/me", headers=HEADERS)
    return User.query.filter_by(keycloak_sub="student-sub").one()


@pytest.fixture
def activated_student(client, student):
    _set_age_category(student, "16_plus")
    assert _activate(client, STATEMENTS_FROM_16).status_code == 200
    return student


def _set_age_category(student, value):
    student.age_category = value
    db.session.commit()


def _me(client):
    response = client.get("/api/student/me", headers=HEADERS)
    assert response.status_code == 200
    return response.json


def _activate(client, statements, documents=None):
    if documents is None:
        documents = {document.kind: document.version for document in current_documents()}
    return client.post(
        "/api/student/activation",
        json={"statements": statements, "documents": documents},
        headers=HEADERS,
    )


def test_me_reports_missing_age_category(client, student):
    activation = _me(client)["activation"]

    assert activation["status"] == "missing_age_category"
    assert activation["statements"] == []


@pytest.mark.parametrize("age_category,statements", [
    ("under_16", ["parent_or_guardian", "accept_terms_for_child", "privacy_notice_read"]),
    ("16_plus", ["accept_terms", "privacy_notice_read"]),
])
def test_me_lists_statements_for_the_age_category(client, student, age_category, statements):
    _set_age_category(student, age_category)

    activation = _me(client)["activation"]

    assert activation == {
        "status": "required",
        "age_category": age_category,
        "statements": statements,
        "documents": [
            {"kind": "terms", "title": "Regulamin", "version": "1.0", "updated": False},
            {"kind": "privacy", "title": "Regulamin", "version": "1.0", "updated": False},
        ],
    }


@pytest.mark.parametrize("path", [
    "/api/student/sections",
    "/api/student/stats",
    "/api/student/leveling-test",
    "/api/student/tasks/1",
    "/api/student/subsections/1/ebook",
    "/api/student/subsections/1/timed",
    "/api/student/sections/1/final-test",
])
def test_learning_materials_are_blocked_before_activation(client, student, path):
    response = client.get(path, headers=HEADERS)

    assert response.status_code == 403
    assert response.json["code"] == "account_not_activated"


def test_interest_cannot_be_saved_before_activation(client, student):
    response = client.patch("/api/student/interest", json={"interest": "sport"}, headers=HEADERS)

    assert response.status_code == 403


def test_parent_activates_an_account_under_16(client, student):
    _set_age_category(student, "under_16")

    response = _activate(client, ["privacy_notice_read", "parent_or_guardian", "accept_terms_for_child"])

    assert response.status_code == 200
    assert response.json["activation"]["status"] == "done"
    declaration = Declaration.query.one()
    assert (declaration.student_id, declaration.confirmed_by, declaration.method, declaration.documents) == (
        student.id,
        "parent",
        "in_app_checkboxes",
        {"terms": "1.0", "privacy": "1.0"},
    )
    assert declaration.statements == ["parent_or_guardian", "accept_terms_for_child", "privacy_notice_read"]
    assert db.session.get(User, student.id).activated_at == declaration.created_at
    assert client.get("/api/student/sections", headers=HEADERS).status_code == 200


def test_student_from_16_activates_their_own_account(client, student):
    _set_age_category(student, "16_plus")

    response = _activate(client, ["accept_terms", "privacy_notice_read"])

    assert response.status_code == 200
    assert Declaration.query.one().confirmed_by == "student"


@pytest.mark.parametrize("statements", [
    ["parent_or_guardian", "accept_terms_for_child"],
    ["parent_or_guardian", "accept_terms_for_child", "privacy_notice_read", "extra"],
    ["accept_terms", "privacy_notice_read"],
    ["parent_or_guardian", "accept_terms_for_child", 1],
    "parent_or_guardian",
    None,
])
def test_all_required_statements_must_be_accepted(client, student, statements):
    _set_age_category(student, "under_16")

    response = _activate(client, statements)

    assert response.status_code == 400
    assert Declaration.query.count() == 0
    assert db.session.get(User, student.id).activated_at is None


def test_activation_needs_an_age_category(client, student):
    response = _activate(client, ["accept_terms", "privacy_notice_read"])

    assert response.status_code == 409
    assert Declaration.query.count() == 0


def test_activating_twice_keeps_a_single_declaration(client, student):
    _set_age_category(student, "16_plus")

    _activate(client, ["accept_terms", "privacy_notice_read"])
    second = _activate(client, ["accept_terms", "privacy_notice_read"])

    assert second.status_code == 200
    assert Declaration.query.count() == 1


def test_staff_cannot_activate(client, login):
    login("teacher-sub", ["teacher"])

    assert _activate(client, ["accept_terms", "privacy_notice_read"]).status_code == 403


def test_activation_requires_accepted_document_versions(client, student):
    _set_age_category(student, "16_plus")

    response = client.post(
        "/api/student/activation",
        json={"statements": STATEMENTS_FROM_16},
        headers=HEADERS,
    )

    assert response.status_code == 400
    assert Declaration.query.count() == 0


@pytest.mark.parametrize("documents", [
    {"terms": "0.9", "privacy": "1.0"},
    {"terms": "1.0"},
])
def test_only_current_document_versions_can_be_accepted(client, student, documents):
    _set_age_category(student, "16_plus")

    response = _activate(client, STATEMENTS_FROM_16, documents)

    assert response.status_code == 409
    assert Declaration.query.count() == 0


def test_new_version_that_requires_acceptance_blocks_learning(client, activated_student, add_document):
    add_document("privacy", "2.0")

    activation = _me(client)["activation"]

    assert activation["status"] == "renewal_required"
    assert [(document["kind"], document["version"], document["updated"]) for document in activation["documents"]] == [
        ("terms", "1.0", False),
        ("privacy", "2.0", True),
    ]
    response = client.get("/api/student/sections", headers=HEADERS)
    assert response.status_code == 403
    assert response.json["code"] == "account_not_activated"


def test_accepting_a_new_version_keeps_the_previous_declaration(client, activated_student, add_document):
    activated_at = activated_student.activated_at
    add_document("terms", "2.0")

    response = _activate(client, STATEMENTS_FROM_16)

    assert response.json["activation"]["status"] == "done"
    assert [declaration.documents for declaration in Declaration.query.order_by(Declaration.id)] == [
        {"terms": "1.0", "privacy": "1.0"},
        {"terms": "2.0", "privacy": "1.0"},
    ]
    assert db.session.get(User, activated_student.id).activated_at == activated_at
    assert client.get("/api/student/sections", headers=HEADERS).status_code == 200


def test_minor_version_does_not_require_acceptance(client, activated_student, add_document):
    add_document("terms", "1.1", requires_acceptance=False)

    assert _me(client)["activation"]["status"] == "done"
    assert client.get("/api/student/sections", headers=HEADERS).status_code == 200


def test_minor_version_does_not_hide_an_earlier_required_one(client, activated_student, add_document):
    add_document("terms", "2.0")
    add_document("terms", "2.1", requires_acceptance=False)

    assert _me(client)["activation"]["status"] == "renewal_required"


def test_upcoming_version_does_not_require_acceptance_yet(client, activated_student, add_document):
    add_document("terms", "2.0", effective_from="2999-01-01")

    assert _me(client)["activation"]["status"] == "done"


def test_unknown_accepted_version_requires_acceptance(client, activated_student):
    Declaration.query.one().documents = {"terms": "robocza", "privacy": "robocza"}
    db.session.commit()

    assert _me(client)["activation"]["status"] == "renewal_required"


def test_admin_sees_the_declaration_history(client, activated_student, add_document, login):
    add_document("terms", "2.0")
    _activate(client, STATEMENTS_FROM_16)
    login("admin-sub", ["admin"])

    response = client.get(f"/api/admin/students/{activated_student.id}/declarations", headers=HEADERS)

    assert response.status_code == 200
    assert response.json["status"] == "done"
    newest, oldest = response.json["declarations"]
    assert newest["documents"] == {"terms": "2.0", "privacy": "1.0"}
    assert oldest["documents"] == {"terms": "1.0", "privacy": "1.0"}
    assert newest["confirmed_by"] == "student"
    assert newest["method"] == "in_app_checkboxes"
    assert newest["statements"] == STATEMENTS_FROM_16
    assert newest["created_at"].endswith("Z")


def test_admin_sees_that_a_student_has_no_declarations(client, student, login):
    _set_age_category(student, "under_16")
    login("admin-sub", ["admin"])

    response = client.get(f"/api/admin/students/{student.id}/declarations", headers=HEADERS)

    assert response.json == {"status": "required", "declarations": []}


def test_only_admins_see_declarations(client, activated_student, login):
    path = f"/api/admin/students/{activated_student.id}/declarations"

    login("teacher-sub", ["teacher"])
    assert client.get(path, headers=HEADERS).status_code == 403

    login("admin-sub", ["admin"])
    assert client.get("/api/admin/students/999/declarations", headers=HEADERS).status_code == 404
