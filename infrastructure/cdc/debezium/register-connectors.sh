#!/usr/bin/env bash
set -euo pipefail

CONNECT_URL="${CONNECT_URL:-http://connect:8083}"

echo "Waiting Kafka Connect at ${CONNECT_URL}..."
until curl -fsS "${CONNECT_URL}/connectors" >/dev/null; do
  sleep 2
done

upsert_connector() {
  local name="$1"
  local file="$2"
  echo "Upserting connector: ${name}"

  if curl -fsS "${CONNECT_URL}/connectors/${name}" >/dev/null 2>&1; then
    curl -fsS -X DELETE "${CONNECT_URL}/connectors/${name}" >/dev/null
  fi

  curl -fsS -X POST \
    -H "Content-Type: application/json" \
    --data "@${file}" \
    "${CONNECT_URL}/connectors" >/dev/null
}

upsert_connector "events-postgres-source" "/connectors/events-source.connector.json"
upsert_connector "events-elasticsearch-sink" "/connectors/events-sink-elasticsearch.connector.json"

echo "Connectors registered."
