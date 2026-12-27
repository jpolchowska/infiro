import re
import secrets

from app.constants import ACCOUNT_GROUPS, AGE_CATEGORIES, AccountStatus, UserRole
from app.extensions import db
from app.models.declarations import Declaration
from app.models.leveling_test_answers import LevelingTestAnswer
from app.models.leveling_test_attempts import LevelingTestAttempt
from app.models.leveling_test_question_sets import LevelingTestQuestionSet
from app.models.leveling_test_section_results import LevelingTestSectionResult
from app.models.section_test_answers import SectionTestAnswer
from app.models.section_test_attempts import SectionTestAttempt
from app.models.student_answers import StudentAnswer
from app.models.users import User
from app.services.activation import is_activated
from app.services.keycloak_admin import KeycloakError, keycloak_admin

USERNAME = re.compile(r"[a-z0-9][a-z0-9._-]{2,49}")
PASSWORD_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"
PASSWORD_GROUP_LENGTH = 5
MANAGED_ROLES = (UserRole.STUDENT, UserRole.TEACHER)
UPDATE_PASSWORD = "UPDATE_PASSWORD"


class AccountError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def generate_temporary_password():
    groups = [
        "".join(secrets.choice(PASSWORD_ALPHABET) for _ in range(PASSWORD_GROUP_LENGTH))
        for _ in range(2)
    ]
    return "-".join(groups)


def account_status(user, keycloak_user):
    if keycloak_user is None:
        return None
    if not keycloak_user.get("enabled", True):
        return AccountStatus.BLOCKED
    if UPDATE_PASSWORD in (keycloak_user.get("requiredActions") or []):
        return AccountStatus.PENDING_FIRST_LOGIN
    if user.role == UserRole.STUDENT and not is_activated(user):
        return AccountStatus.PENDING_CONSENTS
    return AccountStatus.ACTIVE


def account_statuses(users):
    if not users:
        return {}
    try:
        keycloak_users = keycloak_admin().users_by_id()
    except KeycloakError:
        return {user.id: None for user in users}
    return {user.id: account_status(user, keycloak_users.get(user.keycloak_sub)) for user in users}


def single_account_status(user):
    try:
        return account_status(user, keycloak_admin().get_user(user.keycloak_sub))
    except KeycloakError:
        return None


def _normalized_username(value):
    username = value.strip().lower() if isinstance(value, str) else ""
    if not USERNAME.fullmatch(username):
        raise AccountError(
            400,
            "Username must have 3-50 characters: lowercase letters, digits, dots, hyphens or underscores",
        )
    return username


def _validated_age_category(value):
    if value not in AGE_CATEGORIES:
        raise AccountError(400, "age_category must be one of: " + ", ".join(AGE_CATEGORIES))
    return value


def _keycloak_call(action):
    try:
        return action()
    except KeycloakError as error:
        if error.status == 409:
            raise AccountError(409, "Username already exists") from None
        raise AccountError(502, "Keycloak request failed") from None


def create_account(data):
    role = data.get("role")
    if role not in MANAGED_ROLES:
        raise AccountError(400, "role must be one of: " + ", ".join(MANAGED_ROLES))

    username = _normalized_username(data.get("username"))
    age_category = _validated_age_category(data.get("age_category")) if role == UserRole.STUDENT else None
    first_name = data.get("first_name") if role == UserRole.TEACHER else None
    first_name = first_name.strip() if isinstance(first_name, str) and first_name.strip() else None

    if User.query.filter_by(username=username).first() is not None:
        raise AccountError(409, "Username already exists")

    keycloak = keycloak_admin()
    password = generate_temporary_password()
    keycloak_id = _keycloak_call(lambda: keycloak.create_user(username, first_name=first_name))
    try:
        _keycloak_call(lambda: keycloak.add_to_group(keycloak_id, ACCOUNT_GROUPS[role]))
        _keycloak_call(lambda: keycloak.set_temporary_password(keycloak_id, password))
        user = User(
            keycloak_sub=keycloak_id,
            role=role,
            username=username,
            name=first_name,
            age_category=age_category,
        )
        db.session.add(user)
        db.session.commit()
    except Exception:
        db.session.rollback()
        try:
            keycloak.delete_user(keycloak_id)
        except KeycloakError:
            pass
        raise

    return user, password


def managed_user(user_id):
    user = User.query.filter(User.id == user_id, User.role.in_(MANAGED_ROLES)).first()
    if user is None:
        raise AccountError(404, "Account not found")
    return user


def reset_password(user):
    password = generate_temporary_password()
    keycloak = keycloak_admin()
    _keycloak_call(lambda: keycloak.set_temporary_password(user.keycloak_sub, password))
    _keycloak_call(lambda: keycloak.logout(user.keycloak_sub))
    return password


def set_blocked(user, blocked):
    keycloak = keycloak_admin()
    _keycloak_call(lambda: keycloak.set_enabled(user.keycloak_sub, not blocked))
    if blocked:
        _keycloak_call(lambda: keycloak.logout(user.keycloak_sub))


def update_age_category(user, value):
    if user.role != UserRole.STUDENT:
        raise AccountError(400, "Only students have an age category")
    user.age_category = _validated_age_category(value)
    db.session.commit()


def _delete_student_data(student_id):
    leveling_attempt_ids = [
        attempt.id for attempt in LevelingTestAttempt.query.filter_by(student_id=student_id).all()
    ]
    section_attempt_ids = [
        attempt.id for attempt in SectionTestAttempt.query.filter_by(student_id=student_id).all()
    ]

    StudentAnswer.query.filter_by(student_id=student_id).delete(synchronize_session=False)
    Declaration.query.filter_by(student_id=student_id).delete(synchronize_session=False)
    LevelingTestQuestionSet.query.filter_by(student_id=student_id).delete(synchronize_session=False)
    if leveling_attempt_ids:
        LevelingTestAnswer.query.filter(
            LevelingTestAnswer.attempt_id.in_(leveling_attempt_ids)
        ).delete(synchronize_session=False)
        LevelingTestSectionResult.query.filter(
            LevelingTestSectionResult.attempt_id.in_(leveling_attempt_ids)
        ).delete(synchronize_session=False)
        LevelingTestAttempt.query.filter(
            LevelingTestAttempt.id.in_(leveling_attempt_ids)
        ).delete(synchronize_session=False)
    if section_attempt_ids:
        SectionTestAnswer.query.filter(
            SectionTestAnswer.attempt_id.in_(section_attempt_ids)
        ).delete(synchronize_session=False)
        SectionTestAttempt.query.filter(
            SectionTestAttempt.id.in_(section_attempt_ids)
        ).delete(synchronize_session=False)


def delete_account(user):
    keycloak = keycloak_admin()
    _keycloak_call(lambda: keycloak.delete_user(user.keycloak_sub))

    if user.role == UserRole.STUDENT:
        _delete_student_data(user.id)
    else:
        User.query.filter_by(teacher_id=user.id).update({"teacher_id": None}, synchronize_session=False)

    db.session.delete(user)
    db.session.commit()
