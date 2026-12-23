#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="$(dirname "$0")/data"
RETENTION_DAYS=7
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DUMP_FILE="${BACKUP_DIR}/movie_app_db_${TIMESTAMP}.sql"
ARCHIVE_FILE="${DUMP_FILE}.gz.enc"

# Load .env
ENV_FILE="$(dirname "$0")/.env"
if [ -f "$ENV_FILE" ]; then
  set -a; source "$ENV_FILE"; set +a
fi

DATABASE_URL="${DATABASE_URL:-}"
TELEGRAM_BOT_TOKEN="${TELEGRAM_BOT_TOKEN:-}"
TELEGRAM_CHAT_ID="${TELEGRAM_CHAT_ID:-}"

# Fallback to backend .env.production
if [ -z "$DATABASE_URL" ]; then
  PROD_ENV="$(dirname "$0")/../../backend/.env.production"
  [ -f "$PROD_ENV" ] && DATABASE_URL=$(grep -oP '^DATABASE_URL="?\K[^"]+' "$PROD_ENV" | head -1)
fi

if [ -z "$DATABASE_URL" ] || [ -z "$TELEGRAM_BOT_TOKEN" ] || [ -z "$TELEGRAM_CHAT_ID" ]; then
  echo "ERROR: Missing DATABASE_URL, TELEGRAM_BOT_TOKEN, or TELEGRAM_CHAT_ID" >&2
  exit 1
fi

if [ -z "${BACKUP_ENCRYPTION_KEY:-}" ]; then
  echo "ERROR: BACKUP_ENCRYPTION_KEY is not set, refusing to upload a readable backup" >&2
  exit 1
fi
export BACKUP_ENCRYPTION_KEY

mkdir -p "$BACKUP_DIR"

echo "[$(date +%H:%M:%S)] Dumping database..."
pg_dump "$DATABASE_URL" --no-owner --no-acl --exclude-table-data=public.refresh_tokens -f "$DUMP_FILE"

echo "[$(date +%H:%M:%S)] Compressing and encrypting..."
gzip -f "$DUMP_FILE"
openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -pass env:BACKUP_ENCRYPTION_KEY -in "${DUMP_FILE}.gz" -out "$ARCHIVE_FILE"
rm -f "${DUMP_FILE}.gz"

SIZE=$(stat -c%s "$ARCHIVE_FILE" 2>/dev/null || stat -f%z "$ARCHIVE_FILE")
SIZE_MB=$(echo "scale=2; $SIZE / 1048576" | bc)
echo "[$(date +%H:%M:%S)] Archive: ${ARCHIVE_FILE} (${SIZE_MB} MB)"

echo "[$(date +%H:%M:%S)] Uploading to Telegram..."
curl -fsS -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument" \
  -F chat_id="$TELEGRAM_CHAT_ID" \
  -F document="@${ARCHIVE_FILE}" \
  -F caption="Backup ${TIMESTAMP} | ${SIZE_MB} MB"

echo -e "\n[$(date +%H:%M:%S)] Uploaded OK"

# Cleanup old
find "$BACKUP_DIR" \( -name "*.gz" -o -name "*.gz.enc" \) -mtime +$RETENTION_DAYS -delete

echo "[$(date +%H:%M:%S)] Done"
