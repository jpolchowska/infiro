import io
import json
import urllib.error

import pytest

from app.services.keycloak_admin import KeycloakAdmin, KeycloakError


class FakeResponse:
    def __init__(self, status=200, body=None, headers=None):
        self.status = status
        self.headers = headers or {}
        self._raw = json.dumps(body).encode() if body is not None else b""

    def read(self):
        return self._raw

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class FakeKeycloak:
    def __init__(self):
        self.requests = []
        self.routes = {}
        self.token_requests = 0

    def route(self, method, path, response):
        self.routes[(method, path)] = response

    def __call__(self, request, timeout):
        url = request.full_url
        if url.endswith("/protocol/openid-connect/token"):
            self.token_requests += 1
            return FakeResponse(body={"access_token": f"token-{self.token_requests}", "expires_in": 300})

        path = url.split("/admin/realms/infiro", 1)[1].split("?", 1)[0]
        body = json.loads(request.data) if request.data else None
        self.requests.append((request.get_method(), path, body, request.headers.get("Authorization")))
        response = self.routes.get((request.get_method(), path), FakeResponse(status=204))
        if isinstance(response, int):
            raise urllib.error.HTTPError(url, response, "error", {}, io.BytesIO(b"error"))
        return response


@pytest.fixture
def keycloak():
    return FakeKeycloak()


def _admin(keycloak, secret="secret", clock=lambda: 0):
    return KeycloakAdmin("http://keycloak:8080", "infiro", "infiro-backend", secret, opener=keycloak, clock=clock)


def test_create_user_returns_the_new_id(keycloak):
    keycloak.route("POST", "/users", FakeResponse(201, headers={"Location": "http://kc/admin/realms/infiro/users/abc-123"}))

    user_id = _admin(keycloak).create_user("uczen-0142")

    assert user_id == "abc-123"
    assert keycloak.requests[0][:3] == ("POST", "/users", {"username": "uczen-0142", "enabled": True})
    assert keycloak.requests[0][3] == "Bearer token-1"


def test_create_user_sends_the_first_name_when_given(keycloak):
    keycloak.route("POST", "/users", FakeResponse(201, headers={"Location": "http://kc/users/t-1"}))

    _admin(keycloak).create_user("nauczyciel", first_name="Anna")

    assert keycloak.requests[0][2] == {"username": "nauczyciel", "enabled": True, "firstName": "Anna"}


def test_taken_username_is_reported_as_conflict(keycloak):
    keycloak.route("POST", "/users", 409)

    with pytest.raises(KeycloakError) as error:
        _admin(keycloak).create_user("uczen-0142")

    assert error.value.status == 409


def test_add_to_group_looks_up_the_group_by_exact_name(keycloak):
    keycloak.route("GET", "/groups", FakeResponse(body=[{"id": "g-1", "name": "uczniowie"}]))

    _admin(keycloak).add_to_group("abc-123", "uczniowie")

    assert keycloak.requests[-1][:2] == ("PUT", "/users/abc-123/groups/g-1")


def test_missing_group_is_an_error(keycloak):
    keycloak.route("GET", "/groups", FakeResponse(body=[{"id": "g-2", "name": "uczniowie-stare"}]))

    with pytest.raises(KeycloakError) as error:
        _admin(keycloak).add_to_group("abc-123", "uczniowie")

    assert error.value.status == 404


def test_temporary_password_is_marked_as_temporary(keycloak):
    _admin(keycloak).set_temporary_password("abc-123", "kot-lato-42")

    assert keycloak.requests[0][:3] == (
        "PUT",
        "/users/abc-123/reset-password",
        {"type": "password", "value": "kot-lato-42", "temporary": True},
    )


def test_enable_disable_and_logout(keycloak):
    admin = _admin(keycloak)

    admin.set_enabled("abc-123", False)
    admin.logout("abc-123")

    assert [request[:3] for request in keycloak.requests] == [
        ("PUT", "/users/abc-123", {"enabled": False}),
        ("POST", "/users/abc-123/logout", None),
    ]


def test_deleting_a_missing_user_is_not_an_error(keycloak):
    keycloak.route("DELETE", "/users/gone", 404)

    _admin(keycloak).delete_user("gone")


def test_get_user_returns_none_when_missing(keycloak):
    keycloak.route("GET", "/users/gone", 404)

    assert _admin(keycloak).get_user("gone") is None


def test_users_by_id_maps_users(keycloak):
    keycloak.route("GET", "/users", FakeResponse(body=[
        {"id": "a", "enabled": True, "requiredActions": ["UPDATE_PASSWORD"]},
        {"id": "b", "enabled": False, "requiredActions": []},
    ]))

    users = _admin(keycloak).users_by_id()

    assert set(users) == {"a", "b"}
    assert users["a"]["requiredActions"] == ["UPDATE_PASSWORD"]


def test_token_is_reused_until_it_expires(keycloak):
    now = [0]
    admin = _admin(keycloak, clock=lambda: now[0])

    admin.set_enabled("a", True)
    admin.set_enabled("a", True)
    assert keycloak.token_requests == 1

    now[0] = 1000
    admin.set_enabled("a", True)
    assert keycloak.token_requests == 2


def test_missing_secret_is_reported_without_calling_keycloak(keycloak):
    with pytest.raises(KeycloakError) as error:
        _admin(keycloak, secret="").set_enabled("a", True)

    assert error.value.status == 503
    assert keycloak.requests == []
