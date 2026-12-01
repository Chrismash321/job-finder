#!/bin/sh
set -eu

WORKFLOW="/workflows/weekly-jobs-sync.json"

echo "[entrypoint] Importing workflow (no UI import needed)…"
if [ -f "$WORKFLOW" ]; then
  n8n import:workflow --input="$WORKFLOW" || echo "[entrypoint] import noted a warning (ok if already present)"
  # Prefer modern publish; fall back to deprecated activate
  n8n publish:workflow --id=weekly-jobs-sync 2>/dev/null \
    || n8n update:workflow --id=weekly-jobs-sync --active=true 2>/dev/null \
    || n8n update:workflow --all --active=true 2>/dev/null \
    || echo "[entrypoint] could not auto-publish (open UI once if needed)"
else
  echo "[entrypoint] No workflow file at $WORKFLOW"
fi

echo "[entrypoint] Starting n8n…"
exec n8n start
