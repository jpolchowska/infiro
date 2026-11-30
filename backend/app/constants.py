class TaskType:
    SINGLE_CHOICE = "single_choice"
    SHORT_ANSWER = "short_answer"
    MEMORY = "memory"


class AnswerFormat:
    NUMBER = "number"
    FRACTION = "fraction"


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
INTERESTS = ("sport", "gry", "lego", "zwierzeta", "rysowanie", "muzyka", "jedzenie")
