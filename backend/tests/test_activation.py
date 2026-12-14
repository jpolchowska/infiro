import pytest

from app.extensions import db
from app.models.declarations import Declaration
from app.models.users import User

HEADERS = {"Authorization": "Bearer test-token"}

pytestmark = pytest.mark.activation_gate


@pytest.fixture
def student(client, login):
    login("student-sub", ["student"])
    client.get("/api/student/me", headers=HEADERS)
    return User.query.filter_by(keycloak_sub="student-sub").one()


def _set_age_category(student, value):
    student.age_category = value
    db.session.commit()


def _me(client):
    response = client.get("/api/student/me", headers=HEADERS)
    assert response.status_code == 200
    return response.json


def _activate(client, statements):
    return client.post("/api/student/activation", json={"statements": statements}, headers=HEADERS)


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
        "documents_version": "robocza",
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
    assert (declaration.student_id, declaration.confirmed_by, declaration.method, declaration.documents_version) == (
        student.id,
        "parent",
        "in_app_checkboxes",
        "robocza",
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
