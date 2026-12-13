from flask import Blueprint, jsonify

from app.auth import authenticate_token, require_realm_role
from app.constants import RealmRole
from app.payload import json_object
from app.services.accounts import (
    AccountError,
    create_account,
    delete_account,
    managed_user,
    reset_password,
    set_blocked,
    single_account_status,
    update_age_category,
)

bp = Blueprint("admin_accounts", __name__, url_prefix="/api/admin/accounts")


def account_json(user):
    return {
        "id": user.id,
        "username": user.username,
        "role": user.role,
        "name": user.name,
        "age_category": user.age_category,
        "status": single_account_status(user),
    }


def _error(error):
    return jsonify({"error": str(error)}), error.status


@bp.route("", methods=["POST"])
@authenticate_token
@require_realm_role(RealmRole.ADMIN)
def create():
    data = json_object()
    if data is None:
        return jsonify({"error": "JSON body is required"}), 400
    try:
        user, password = create_account(data)
    except AccountError as error:
        return _error(error)
    return jsonify({**account_json(user), "temporary_password": password}), 201


@bp.route("/<int:user_id>", methods=["GET"])
@authenticate_token
@require_realm_role(RealmRole.ADMIN)
def get(user_id):
    try:
        return jsonify(account_json(managed_user(user_id))), 200
    except AccountError as error:
        return _error(error)


@bp.route("/<int:user_id>", methods=["PATCH"])
@authenticate_token
@require_realm_role(RealmRole.ADMIN)
def update(user_id):
    data = json_object()
    if data is None or "age_category" not in data:
        return jsonify({"error": "age_category is required"}), 400
    try:
        user = managed_user(user_id)
        update_age_category(user, data["age_category"])
    except AccountError as error:
        return _error(error)
    return jsonify(account_json(user)), 200


@bp.route("/<int:user_id>/reset-password", methods=["POST"])
@authenticate_token
@require_realm_role(RealmRole.ADMIN)
def reset(user_id):
    try:
        user = managed_user(user_id)
        password = reset_password(user)
    except AccountError as error:
        return _error(error)
    return jsonify({**account_json(user), "temporary_password": password}), 200


@bp.route("/<int:user_id>/block", methods=["POST"])
@authenticate_token
@require_realm_role(RealmRole.ADMIN)
def block(user_id):
    try:
        user = managed_user(user_id)
        set_blocked(user, True)
    except AccountError as error:
        return _error(error)
    return jsonify(account_json(user)), 200


@bp.route("/<int:user_id>/unblock", methods=["POST"])
@authenticate_token
@require_realm_role(RealmRole.ADMIN)
def unblock(user_id):
    try:
        user = managed_user(user_id)
        set_blocked(user, False)
    except AccountError as error:
        return _error(error)
    return jsonify(account_json(user)), 200


@bp.route("/<int:user_id>", methods=["DELETE"])
@authenticate_token
@require_realm_role(RealmRole.ADMIN)
def delete(user_id):
    try:
        delete_account(managed_user(user_id))
    except AccountError as error:
        return _error(error)
    return "", 204
