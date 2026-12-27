import itertools

import pytest

from app.clock import utc_now
from app.extensions import db
from app.models.declarations import Declaration
from app.models.leveling_test_answers import LevelingTestAnswer
from app.models.leveling_test_attempts import LevelingTestAttempt
from app.models.leveling_test_question_sets import LevelingTestQuestionSet
from app.models.leveling_test_section_results import LevelingTestSectionResult
from app.models.section_test_answers import SectionTestAnswer
from app.models.section_test_attempts import SectionTestAttempt
from app.models.sections import Section
from app.models.student_answers import StudentAnswer
from app.models.users import User
from app.services.accounts import PASSWORD_ALPHABET, generate_temporary_password
from app.services.documents import current_documents
from app.services.keycloak_admin import KeycloakError

HEADERS = {"Authorization": "Bearer test-token"}


class FakeKeycloakAdmin:
    def __init__(self):
        self.users = {}
        self.ids = itertools.count(1)
        self.logouts = []
        self.fail_on = None

    def _check(self, name):
        if self.fail_on == name:
            raise KeycloakError(500, "boom")

    def create_user(self, username, first_name=None):
        self._check("create_user")
        if any(user["username"] == username for user in self.users.values()):
            raise KeycloakError(409, "exists")
        user_id = f"kc-{next(self.ids)}"
        self.users[user_id] = {
            "id": user_id,
            "username": username,
            "firstName": first_name,
            "enabled": True,
            "requiredActions": [],
            "groups": [],
        }
        return user_id

    def add_to_group(self, user_id, group_name):
        self._check("add_to_group")
        self.users[user_id]["groups"].append(group_name)

    def set_temporary_password(self, user_id, password):
        self._check("set_temporary_password")
        self.users[user_id]["password"] = password
        self.users[user_id]["requiredActions"] = ["UPDATE_PASSWORD"]

    def set_enabled(self, user_id, enabled):
        self.users[user_id]["enabled"] = enabled

    def logout(self, user_id):
        self.logouts.append(user_id)

    def delete_user(self, user_id):
        self.users.pop(user_id, None)

    def get_user(self, user_id):
        return self.users.get(user_id)

    def users_by_id(self):
        return dict(self.users)


@pytest.fixture
def keycloak(monkeypatch):
    fake = FakeKeycloakAdmin()
    monkeypatch.setattr("app.services.accounts.keycloak_admin", lambda: fake)
    return fake


@pytest.fixture
def admin(client, login):
    login("admin-sub", ["admin"])
    return client


def _create(client, **body):
    return client.post("/api/admin/accounts", json=body, headers=HEADERS)


def _student(client, username="uczen-0142", age_category="under_16"):
    response = _create(client, username=username, role="student", age_category=age_category)
    assert response.status_code == 201
    return response.json


def test_temporary_password_is_readable():
    password = generate_temporary_password()

    first, second = password.split("-")
    assert len(first) == len(second) == 5
    assert set(first + second) <= set(PASSWORD_ALPHABET)


def test_admin_creates_a_student_account(admin, keycloak):
    account = _student(admin, username="  Uczen-0142 ")

    assert account["username"] == "uczen-0142"
    assert (account["role"], account["age_category"], account["status"]) == (
        "student",
        "under_16",
        "pending_first_login",
    )
    keycloak_user = keycloak.users[User.query.one().keycloak_sub]
    assert keycloak_user["groups"] == ["uczniowie"]
    assert keycloak_user["password"] == account["temporary_password"]


def test_admin_creates_a_teacher_with_first_name(admin, keycloak):
    response = _create(admin, username="anna.k", role="teacher", first_name=" Anna ", age_category="under_16")

    assert response.status_code == 201
    assert (response.json["name"], response.json["age_category"]) == ("Anna", None)
    assert keycloak.users[User.query.one().keycloak_sub]["groups"] == ["nauczyciele"]


@pytest.mark.parametrize("body,error", [
    ({"username": "uczen-1", "role": "admin"}, "role must be"),
    ({"username": "uczen-1", "role": "student"}, "age_category must be"),
    ({"username": "uczen-1", "role": "student", "age_category": "adult"}, "age_category must be"),
    ({"username": "ab", "role": "teacher"}, "Username must"),
    ({"username": "ola kowalska", "role": "teacher"}, "Username must"),
    ({"role": "teacher"}, "Username must"),
])
def test_invalid_account_data_is_rejected(admin, keycloak, body, error):
    response = _create(admin, **body)

    assert response.status_code == 400
    assert error in response.json["error"]
    assert keycloak.users == {}


def test_username_must_be_unique(admin, keycloak):
    _student(admin)

    response = _create(admin, username="UCZEN-0142", role="teacher")

    assert response.status_code == 409
    assert len(keycloak.users) == 1


def test_username_taken_only_in_keycloak_is_a_conflict(admin, keycloak):
    keycloak.create_user("uczen-0142")

    response = _create(admin, username="uczen-0142", role="student", age_category="16_plus")

    assert response.status_code == 409
    assert User.query.count() == 0


def test_failed_setup_removes_the_keycloak_account(admin, keycloak):
    keycloak.fail_on = "set_temporary_password"

    response = _create(admin, username="uczen-0142", role="student", age_category="16_plus")

    assert response.status_code == 502
    assert keycloak.users == {}
    assert User.query.count() == 0


@pytest.mark.parametrize("roles", [["teacher"], ["student"], []])
def test_only_admins_manage_accounts(client, login, keycloak, roles):
    login("someone", roles)

    assert _create(client, username="uczen-1", role="student", age_category="16_plus").status_code == 403
    assert keycloak.users == {}


def test_reset_password_sets_a_new_temporary_password(admin, keycloak):
    account = _student(admin)
    keycloak_id = User.query.one().keycloak_sub
    keycloak.users[keycloak_id]["requiredActions"] = []

    response = admin.post(f"/api/admin/accounts/{account['id']}/reset-password", headers=HEADERS)

    assert response.status_code == 200
    assert response.json["temporary_password"] != account["temporary_password"]
    assert keycloak.users[keycloak_id]["password"] == response.json["temporary_password"]
    assert response.json["status"] == "pending_first_login"
    assert keycloak.logouts == [keycloak_id]


def test_block_and_unblock(admin, keycloak):
    account = _student(admin)
    keycloak_id = User.query.one().keycloak_sub

    blocked = admin.post(f"/api/admin/accounts/{account['id']}/block", headers=HEADERS)
    assert (blocked.status_code, blocked.json["status"]) == (200, "blocked")
    assert keycloak.users[keycloak_id]["enabled"] is False
    assert keycloak.logouts == [keycloak_id]

    unblocked = admin.post(f"/api/admin/accounts/{account['id']}/unblock", headers=HEADERS)
    assert (unblocked.status_code, unblocked.json["status"]) == (200, "pending_first_login")


def test_age_category_can_be_changed_for_students_only(admin, keycloak):
    student = _student(admin)
    teacher = _create(admin, username="anna.k", role="teacher").json

    changed = admin.patch(f"/api/admin/accounts/{student['id']}", json={"age_category": "16_plus"}, headers=HEADERS)
    assert (changed.status_code, changed.json["age_category"]) == (200, "16_plus")

    invalid = admin.patch(f"/api/admin/accounts/{student['id']}", json={"age_category": "x"}, headers=HEADERS)
    assert invalid.status_code == 400

    teacher_change = admin.patch(f"/api/admin/accounts/{teacher['id']}", json={"age_category": "16_plus"}, headers=HEADERS)
    assert teacher_change.status_code == 400


def test_admin_accounts_cannot_be_managed(admin, keycloak):
    admin_user = User(keycloak_sub="admin-kc", role="admin", username="szef")
    db.session.add(admin_user)
    db.session.commit()

    assert admin.post(f"/api/admin/accounts/{admin_user.id}/block", headers=HEADERS).status_code == 404
    assert admin.delete(f"/api/admin/accounts/{admin_user.id}", headers=HEADERS).status_code == 404


def test_deleting_a_student_removes_all_their_data(admin, keycloak):
    account = _student(admin)
    other = _student(admin, username="uczen-0143")
    student_id = account["id"]

    section = Section(title="Ułamki", order_index=1)
    db.session.add(section)
    db.session.flush()
    for owner in (student_id, other["id"]):
        leveling = LevelingTestAttempt(student_id=owner, score=1, max_score=2)
        final = SectionTestAttempt(student_id=owner, section_id=section.id, score=1, max_score=2)
        db.session.add_all([leveling, final])
        db.session.flush()
        db.session.add_all([
            StudentAnswer(task_id=1, student_id=owner, is_correct=True, attempt_number=1, submitted_at=utc_now()),
            LevelingTestAnswer(attempt_id=leveling.id, task_id=1, is_correct=True),
            LevelingTestSectionResult(attempt_id=leveling.id, section_id=section.id, section_title="Ułamki", score=1, total=2),
            LevelingTestQuestionSet(student_id=owner, task_ids=[1], attempt_id=leveling.id),
            SectionTestAnswer(attempt_id=final.id, question_id=1, is_correct=True),
            Declaration(student_id=owner, confirmed_by="parent", method="in_app_checkboxes", statements=["a"], documents={"terms": "0.1", "privacy": "0.1"}),
        ])
    db.session.commit()

    response = admin.delete(f"/api/admin/accounts/{student_id}", headers=HEADERS)

    assert response.status_code == 204
    assert db.session.get(User, student_id) is None
    for model in (StudentAnswer, LevelingTestAttempt, LevelingTestQuestionSet, SectionTestAttempt, Declaration):
        assert model.query.filter_by(student_id=student_id).count() == 0
        assert model.query.filter_by(student_id=other["id"]).count() == 1
    assert LevelingTestAnswer.query.count() == 1
    assert LevelingTestSectionResult.query.count() == 1
    assert SectionTestAnswer.query.count() == 1
    assert [user["username"] for user in keycloak.users.values()] == ["uczen-0143"]


def test_deleting_a_teacher_unassigns_their_students(admin, keycloak):
    teacher = _create(admin, username="anna.k", role="teacher").json
    student = _student(admin)
    db.session.get(User, student["id"]).teacher_id = teacher["id"]
    db.session.commit()

    assert admin.delete(f"/api/admin/accounts/{teacher['id']}", headers=HEADERS).status_code == 204
    assert db.session.get(User, student["id"]).teacher_id is None


def test_student_list_shows_age_category_and_status(admin, keycloak):
    _student(admin, username="uczen-a", age_category="16_plus")
    activated = _student(admin, username="uczen-b")
    blocked = _student(admin, username="uczen-c")
    pending_consents = _student(admin, username="uczen-d")
    outdated_consents = _student(admin, username="uczen-e")
    for account in (activated, pending_consents, outdated_consents):
        keycloak.users[db.session.get(User, account["id"]).keycloak_sub]["requiredActions"] = []
    for account, version in ((activated, None), (outdated_consents, "0.0")):
        accepted = {document.kind: version or document.version for document in current_documents()}
        db.session.get(User, account["id"]).activated_at = utc_now()
        db.session.add(Declaration(
            student_id=account["id"],
            confirmed_by="parent",
            method="in_app_checkboxes",
            statements=["a"],
            documents=accepted,
        ))
    db.session.commit()
    keycloak.users[db.session.get(User, blocked["id"]).keycloak_sub]["enabled"] = False

    students = admin.get("/api/admin/students", headers=HEADERS).json

    assert {student["username"]: (student["age_category"], student["account_status"]) for student in students} == {
        "uczen-a": ("16_plus", "pending_first_login"),
        "uczen-b": ("under_16", "active"),
        "uczen-c": ("under_16", "blocked"),
        "uczen-d": ("under_16", "pending_consents"),
        "uczen-e": ("under_16", "pending_consents"),
    }


def test_teacher_list_shows_status_without_consents(admin, keycloak):
    teacher = _create(admin, username="anna.k", role="teacher").json
    keycloak.users[db.session.get(User, teacher["id"]).keycloak_sub]["requiredActions"] = []

    teachers = admin.get("/api/admin/teachers", headers=HEADERS).json

    assert teachers[0]["account_status"] == "active"


def test_lists_still_work_when_keycloak_is_unavailable(admin, keycloak, monkeypatch):
    _student(admin)

    def unavailable():
        raise KeycloakError(503, "down")

    monkeypatch.setattr(keycloak, "users_by_id", unavailable)

    response = admin.get("/api/admin/students", headers=HEADERS)

    assert response.status_code == 200
    assert response.json[0]["account_status"] is None
