from flask import Blueprint, jsonify, request

from app.auth import authenticate_token, require_student, require_student_account
from app.constants import LevelingTestStatus, UserRole
from app.payload import json_object
from app.services.activation import ActivationError, activate, activation_state
from app.services.leveling_test_settings import leveling_test_state
from app.services.users import get_or_create_user, update_interest

bp = Blueprint("student_profile", __name__, url_prefix="/api/student")


@bp.route("/me", methods=["GET"])
@authenticate_token
@require_student_account
def me():
    user = get_or_create_user(request.user, UserRole.STUDENT)
    leveling_test = leveling_test_state(user)

    return jsonify({
        "id": user.id,
        "username": user.username,
        "role": user.role,
        "leveling_test_completed": leveling_test["status"] in (
            LevelingTestStatus.UP_TO_DATE,
            LevelingTestStatus.DUE,
        ),
        "leveling_test": leveling_test,
        "interest": user.interest,
        "activation": activation_state(user),
    }), 200


@bp.route("/interest", methods=["PATCH"])
@require_student
def add_interest(student):
    interest = (json_object() or {}).get("interest")
    try:
        update_interest(student, interest)
    except ValueError:
        return jsonify({"error": "Invalid interest"}), 400

    return "", 204


@bp.route("/activation", methods=["POST"])
@authenticate_token
@require_student_account
def complete_activation():
    user = get_or_create_user(request.user, UserRole.STUDENT)
    data = json_object() or {}
    try:
        activate(user, data.get("statements"), data.get("documents"))
    except ActivationError as error:
        return jsonify({"error": str(error)}), error.status

    return jsonify({"activation": activation_state(user)}), 200
