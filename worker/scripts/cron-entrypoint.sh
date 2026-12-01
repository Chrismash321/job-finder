#!/bin/sh
set -eu

echo "[jobs-cron] Installing weekly schedule (Monday 06:00)…"
mkdir -p /data

# supercronic-style via busybox crond
CRON_FILE=/etc/crontabs/root
echo "0 6 * * 1 cd / && node /scripts/fetch-jobs.mjs >> /data/cron.log 2>&1" > "$CRON_FILE"
chmod 0644 "$CRON_FILE"

echo "[jobs-cron] Running an initial sync now…"
node /scripts/fetch-jobs.mjs >> /data/cron.log 2>&1 || echo "[jobs-cron] initial sync failed (check env / network) — cron will retry Monday"

echo "[jobs-cron] Waiting for Mondays at 06:00…"
exec crond -f -l 2
