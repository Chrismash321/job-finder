#!/bin/sh
set -u

# Free Render instances ~512MB RAM — keep the Node heap small
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=384}"

# Render injects PORT — n8n must listen on it, on all interfaces
export N8N_PORT="${PORT:-${N8N_PORT:-5678}}"
export N8N_LISTEN_ADDRESS="0.0.0.0"
export N8N_PROTOCOL="${N8N_PROTOCOL:-https}"

# Cut memory/CPU overhead on free tier
export N8N_RUNNERS_ENABLED="${N8N_RUNNERS_ENABLED:-false}"
export N8N_DIAGNOSTICS_ENABLED="${N8N_DIAGNOSTICS_ENABLED:-false}"
export N8N_VERSION_NOTIFICATIONS_ENABLED="${N8N_VERSION_NOTIFICATIONS_ENABLED:-false}"
export N8N_TEMPLATES_ENABLED="${N8N_TEMPLATES_ENABLED:-false}"
export EXECUTIONS_DATA_PRUNE="${EXECUTIONS_DATA_PRUNE:-true}"
export EXECUTIONS_DATA_MAX_AGE="${EXECUTIONS_DATA_MAX_AGE:-168}"
export EXECUTIONS_PROCESS="${EXECUTIONS_PROCESS:-main}"

echo "[entrypoint] NODE_OPTIONS=${NODE_OPTIONS}"
echo "[entrypoint] N8N_PORT=${N8N_PORT} LISTEN=${N8N_LISTEN_ADDRESS}"
echo "[entrypoint] DB=${DB_TYPE:-sqlite} host=${DB_POSTGRESDB_HOST:-none}"

# Import once in background AFTER n8n is up — avoids OOM during boot
WORKFLOW="/workflows/weekly-jobs-sync.json"
(
  sleep 25
  if [ -f "$WORKFLOW" ]; then
    echo "[entrypoint] Deferred workflow import…"
    n8n import:workflow --input="$WORKFLOW" \
      || echo "[entrypoint] import warning (ok if already present)"
    n8n publish:workflow --id=weekly-jobs-sync \
      || n8n update:workflow --id=weekly-jobs-sync --active=true \
      || echo "[entrypoint] could not auto-publish"
  fi
) &

echo "[entrypoint] Starting n8n…"
exec n8n start
