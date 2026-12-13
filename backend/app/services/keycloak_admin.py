import json
import time
import urllib.error
import urllib.parse
import urllib.request

from flask import current_app

TIMEOUT_SECONDS = 10
TOKEN_REFRESH_MARGIN_SECONDS = 30
USERS_PAGE_SIZE = 1000


class KeycloakError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


class KeycloakAdmin:
    def __init__(self, base_url, realm, client_id, client_secret, opener=urllib.request.urlopen, clock=time.monotonic):
        self.base_url = base_url.rstrip("/")
        self.realm = realm
        self.client_id = client_id
        self.client_secret = client_secret
        self.opener = opener
        self.clock = clock
        self._token = None
        self._token_expires_at = 0

    def _send(self, request):
        try:
            with self.opener(request, timeout=TIMEOUT_SECONDS) as response:
                raw = response.read()
                return response.status, response.headers, json.loads(raw) if raw else None
        except urllib.error.HTTPError as error:
            raise KeycloakError(error.code, error.read().decode("utf-8", "replace") or error.reason) from None
        except urllib.error.URLError as error:
            raise KeycloakError(503, f"Keycloak is unavailable: {error.reason}") from None

    def _access_token(self):
        if self._token and self.clock() < self._token_expires_at:
            return self._token
        if not self.client_secret:
            raise KeycloakError(503, "Keycloak admin client secret is not configured")

        form = urllib.parse.urlencode({
            "grant_type": "client_credentials",
            "client_id": self.client_id,
            "client_secret": self.client_secret,
        }).encode()
        request = urllib.request.Request(
            f"{self.base_url}/realms/{self.realm}/protocol/openid-connect/token",
            data=form,
            method="POST",
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        _, _, data = self._send(request)
        self._token = data["access_token"]
        self._token_expires_at = self.clock() + data.get("expires_in", 60) - TOKEN_REFRESH_MARGIN_SECONDS
        return self._token

    def _admin(self, method, path, body=None, query=None):
        url = f"{self.base_url}/admin/realms/{self.realm}{path}"
        if query:
            url = f"{url}?{urllib.parse.urlencode(query)}"
        headers = {"Authorization": f"Bearer {self._access_token()}"}
        data = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode()
        return self._send(urllib.request.Request(url, data=data, method=method, headers=headers))

    def create_user(self, username, first_name=None):
        body = {"username": username, "enabled": True}
        if first_name:
            body["firstName"] = first_name
        try:
            _, headers, _ = self._admin("POST", "/users", body)
        except KeycloakError as error:
            if error.status == 409:
                raise KeycloakError(409, "Username already exists") from None
            raise
        return headers["Location"].rstrip("/").rsplit("/", 1)[-1]

    def _group_id(self, name):
        _, _, groups = self._admin("GET", "/groups", query={"search": name, "exact": "true"})
        for group in groups or []:
            if group.get("name") == name:
                return group["id"]
        raise KeycloakError(404, f"Group {name} not found")

    def add_to_group(self, user_id, group_name):
        self._admin("PUT", f"/users/{user_id}/groups/{self._group_id(group_name)}")

    def set_temporary_password(self, user_id, password):
        self._admin("PUT", f"/users/{user_id}/reset-password", {
            "type": "password",
            "value": password,
            "temporary": True,
        })

    def set_enabled(self, user_id, enabled):
        self._admin("PUT", f"/users/{user_id}", {"enabled": enabled})

    def logout(self, user_id):
        self._admin("POST", f"/users/{user_id}/logout")

    def delete_user(self, user_id):
        try:
            self._admin("DELETE", f"/users/{user_id}")
        except KeycloakError as error:
            if error.status != 404:
                raise

    def get_user(self, user_id):
        try:
            _, _, user = self._admin("GET", f"/users/{user_id}")
        except KeycloakError as error:
            if error.status == 404:
                return None
            raise
        return user

    def users_by_id(self):
        users = {}
        first = 0
        while True:
            _, _, page = self._admin("GET", "/users", query={
                "first": first,
                "max": USERS_PAGE_SIZE,
                "briefRepresentation": "false",
            })
            for user in page or []:
                users[user["id"]] = user
            if not page or len(page) < USERS_PAGE_SIZE:
                return users
            first += USERS_PAGE_SIZE


def keycloak_admin():
    client = current_app.extensions.get("keycloak_admin")
    if client is None:
        config = current_app.config
        client = KeycloakAdmin(
            config["KEYCLOAK_URL"],
            config["KEYCLOAK_REALM"],
            config["KEYCLOAK_ADMIN_CLIENT_ID"],
            config["KEYCLOAK_ADMIN_CLIENT_SECRET"],
        )
        current_app.extensions["keycloak_admin"] = client
    return client
