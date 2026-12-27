class TaskType:
    SINGLE_CHOICE = "single_choice"
    SHORT_ANSWER = "short_answer"
    MEMORY = "memory"


class AnswerFormat:
    NUMBER = "number"
    FRACTION = "fraction"


class AgeCategory:
    UNDER_16 = "under_16"
    FROM_16 = "16_plus"


AGE_CATEGORIES = (AgeCategory.UNDER_16, AgeCategory.FROM_16)


class DocumentKind:
    TERMS = "terms"
    PRIVACY = "privacy"


DOCUMENT_KINDS = (DocumentKind.TERMS, DocumentKind.PRIVACY)


class AccountStatus:
    PENDING_FIRST_LOGIN = "pending_first_login"
    PENDING_CONSENTS = "pending_consents"
    ACTIVE = "active"
    BLOCKED = "blocked"


class UserRole:
    STUDENT = "student"
    TEACHER = "teacher"


class RealmRole:
    ADMIN = "admin"
    TEACHER = "teacher"
    STUDENT = "student"


class LevelingTestStatus:
    NOT_TAKEN = "not_taken"
    UP_TO_DATE = "up_to_date"
    DUE = "due"
    OVERDUE = "overdue"


DEFAULT_THEME = "default"
ACCOUNT_GROUPS = {"student": "uczniowie", "teacher": "nauczyciele"}
INTERESTS = ("sport", "gry", "lego", "zwierzeta", "rysowanie", "muzyka", "jedzenie")
