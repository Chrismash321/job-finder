#!/bin/sh
set -u

# Local docker-compose uses more RAM; Render free sets NODE_OPTIONS smaller
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=1024}"
export N8N_PORT="${PORT:-${N8N_PORT:-5678}}"
export N8N_LISTEN_ADDRESS="${N8N_LISTEN_ADDRESS:-0.0.0.0}"
export N8N_PROTOCOL="${N8N_PROTOCOL:-http}"
export N8N_RUNNERS_ENABLED="${N8N_RUNNERS_ENABLED:-false}"
export N8N_DIAGNOSTICS_ENABLED="${N8N_DIAGNOSTICS_ENABLED:-false}"
export N8N_TEMPLATES_ENABLED="${N8N_TEMPLATES_ENABLED:-false}"
export EXECUTIONS_PROCESS="${EXECUTIONS_PROCESS:-main}"

echo "[entrypoint] protocol=${N8N_PROTOCOL} port=${N8N_PORT}"
echo "[entrypoint] Starting n8n…"

# Import workflow after n8n is up (avoids boot races)
WORKFLOW="/workflows/weekly-jobs-sync.json"
(
  sleep 20
  if [ -f "$WORKFLOW" ]; then
    echo "[entrypoint] Importing Stride · Weekly Jobs Pipeline…"
    n8n import:workflow --input="$WORKFLOW" \
      || echo "[entrypoint] import note (may already exist)"
    n8n publish:workflow --id=weekly-jobs-sync \
      || n8n update:workflow --id=weekly-jobs-sync --active=true \
      || n8n update:workflow --all --active=true \
      || echo "[entrypoint] open UI once to activate if needed"
  fi
) &

exec n8n start
