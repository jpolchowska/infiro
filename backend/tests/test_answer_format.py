from types import SimpleNamespace

import pytest

from app.extensions import db
from app.models.section_test_questions import SectionTestQuestion
from app.models.sections import Section
from app.models.subsections import Subsection
from app.models.tasks import Task
from app.services.answers import answer_format

HEADERS = {"Authorization": "Bearer test-token"}

THEMES = {
    "default": {"prompt": "Oblicz.", "answers": ["3/4"]},
    "sport": {"prompt": "Oblicz na boisku."},
    "gry": {"prompt": "Oblicz w grze.", "answers": ["5"]},
}


def _item(accepted_answers=None, themes=None):
    return SimpleNamespace(accepted_answers=accepted_answers, themes=themes)


@pytest.mark.parametrize("answers,expected", [
    (["3/4"], "fraction"),
    (["7/4"], "fraction"),
    (["1 1/2"], "fraction"),
    (["  1   1/2 "], "fraction"),
    (["1", "4/4"], "fraction"),
    (["12/3", "4"], "fraction"),
    (["4"], "number"),
    (["0"], "number"),
    (["0,5", "0.5"], "number"),
    (["1,5/2"], "number"),
    (["3 / 4"], "number"),
    (["3/4 kg"], "number"),
    (["1/2/3"], "number"),
    ([], "number"),
    (None, "number"),
])
def test_format_depends_on_accepted_answers(answers, expected):
    assert answer_format(_item(answers), None) == expected


@pytest.mark.parametrize("interest,expected", [
    (None, "fraction"),
    ("sport", "fraction"),
    ("gry", "number"),
    ("lego", "fraction"),
])
def test_format_uses_inherited_or_overridden_theme_answers(interest, expected):
    assert answer_format(_item(["3/4"], THEMES), interest) == expected


def test_theme_can_override_number_answers_with_a_fraction():
    themes = {"default": {"answers": ["5"]}, "gry": {"answers": ["1 1/2"]}}

    assert answer_format(_item(["5"], themes), "sport") == "number"
    assert answer_format(_item(["5"], themes), "gry") == "fraction"


@pytest.fixture
def course(client, login):
    section = Section(title="Ułamki zwykłe", order_index=1)
    db.session.add(section)
    db.session.flush()
    subsection = Subsection(section_id=section.id, title="Liczby mieszane", order_index=1)
    db.session.add(subsection)
    db.session.flush()
    task = Task(
        subsection_id=subsection.id,
        title="",
        body_text="Oblicz.",
        difficulty_level=1,
        type="short_answer",
        accepted_answers=["3/4"],
        themes=THEMES,
    )
    question = SectionTestQuestion(
        section_id=section.id,
        content_key="ulamki-test-01",
        type="short_answer",
        prompt="Oblicz.",
        accepted_answers=["3/4"],
        themes=THEMES,
        order_index=1,
    )
    db.session.add_all([task, question])
    db.session.commit()

    login("student-sub", ["student"])
    client.get("/api/student/me", headers=HEADERS)
    return SimpleNamespace(section_id=section.id, subsection_id=subsection.id, task_id=task.id)


def _get(client, path):
    response = client.get(f"/api/student/{path}", headers=HEADERS)
    assert response.status_code == 200
    return response.json


def _task_question(client, course):
    return _get(client, f"tasks/{course.task_id}")


def _timed_question(client, course):
    return _get(client, f"subsections/{course.subsection_id}/timed")["questions"][0]


def _leveling_question(client, course):
    return _get(client, "leveling-test")["sections"][0]["questions"][0]


def _final_question(client, course):
    return _get(client, f"sections/{course.section_id}/final-test")["questions"][0]


FLOWS = [
    (
        _task_question,
        {"id", "type", "difficulty_level", "prompt", "answer_format", "attempts_used", "max_attempts", "solution"},
    ),
    (_timed_question, {"task_id", "type", "prompt", "answer_format"}),
    (_leveling_question, {"task_id", "type", "difficulty_level", "prompt", "answer_format"}),
    (_final_question, {"question_id", "type", "prompt", "answer_format"}),
]


@pytest.mark.parametrize("get_question,fields", FLOWS)
@pytest.mark.parametrize("interest,expected", [("sport", "fraction"), ("gry", "number")])
def test_every_flow_returns_the_format_without_answers(
    client, course, get_question, fields, interest, expected
):
    client.patch("/api/student/interest", json={"interest": interest}, headers=HEADERS)

    question = get_question(client, course)

    assert question["answer_format"] == expected
    assert set(question) == fields
    assert question.get("solution") is None


@pytest.mark.parametrize("accepted,answer,is_correct", [
    (["3/4"], "3/4", True),
    (["1 1/2"], "1 1/2", True),
    (["1", "4/4"], "1", True),
    (["1", "4/4"], "4/4", True),
    (["3/4"], "6/8", False),
    (["1 1/2"], "3/2", False),
    (["1 1/2"], "1 2/4", False),
    (["4/10"], "2/5", False),
    (["4/4"], "1", False),
])
def test_grading_compares_notation_not_value(client, course, accepted, answer, is_correct):
    task = db.session.get(Task, course.task_id)
    task.accepted_answers = accepted
    task.themes = {"default": {"prompt": "Oblicz.", "answers": accepted}}
    db.session.commit()

    response = client.post(
        f"/api/student/tasks/{course.task_id}/answers", json={"answer_text": answer}, headers=HEADERS
    )

    assert response.status_code == 200
    assert response.json["is_correct"] is is_correct
