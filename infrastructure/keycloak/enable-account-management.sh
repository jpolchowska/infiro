#!/bin/bash
set -euo pipefail

REALM="${REALM:-infiro}"
CLIENT_ID="${CLIENT_ID:-infiro-backend}"
SERVER="${SERVER:-http://localhost:8080}"
ADMIN_USER="${ADMIN_USER:-${KEYCLOAK_ADMIN:-${KC_BOOTSTRAP_ADMIN_USERNAME:-}}}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-${KEYCLOAK_ADMIN_PASSWORD:-${KC_BOOTSTRAP_ADMIN_PASSWORD:-}}}"
KCADM=/opt/keycloak/bin/kcadm.sh

if [ -z "$ADMIN_USER" ] || [ -z "$ADMIN_PASSWORD" ]; then
  echo "Set ADMIN_USER and ADMIN_PASSWORD (Keycloak master realm administrator)." >&2
  exit 1
fi

"$KCADM" config credentials --server "$SERVER" --realm master --user "$ADMIN_USER" --password "$ADMIN_PASSWORD" >/dev/null

client_uuid() {
  "$KCADM" get clients -r "$REALM" -q clientId="$CLIENT_ID" --fields id --format csv --noquotes
}

id="$(client_uuid)"
if [ -z "$id" ]; then
  "$KCADM" create clients -r "$REALM" \
    -s clientId="$CLIENT_ID" \
    -s 'name=Backend – zarządzanie kontami' \
    -s enabled=true \
    -s publicClient=false \
    -s clientAuthenticatorType=client-secret \
    -s serviceAccountsEnabled=true \
    -s standardFlowEnabled=false \
    -s implicitFlowEnabled=false \
    -s directAccessGrantsEnabled=false >/dev/null
  id="$(client_uuid)"
  echo "Created client $CLIENT_ID."
else
  echo "Client $CLIENT_ID already exists."
fi

"$KCADM" add-roles -r "$REALM" \
  --uusername "service-account-$CLIENT_ID" \
  --cclientid realm-management \
  --rolename manage-users \
  --rolename view-users \
  --rolename query-users \
  --rolename query-groups
echo "Granted account management roles."

"$KCADM" update "realms/$REALM" \
  -s internationalizationEnabled=true \
  -s 'supportedLocales=["pl","en"]' \
  -s defaultLocale=pl
echo "Enabled Polish login pages."

secret="$("$KCADM" get "clients/$id/client-secret" -r "$REALM" --fields value --format csv --noquotes)"
echo
echo "Add to the backend configuration (.env):"
echo "KEYCLOAK_ADMIN_CLIENT_SECRET=$secret"
