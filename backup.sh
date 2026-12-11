#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR=/var/backups/zebry
DB_NAME=zebry
KEEP_DAYS=14
STAMP=$(date +%Y%m%d_%H%M%S)

mkdir -p "$BACKUP_DIR"
sudo -u postgres pg_dump -Fc "$DB_NAME" > "$BACKUP_DIR/${DB_NAME}_${STAMP}.dump"

# Rotation
find "$BACKUP_DIR" -name "${DB_NAME}_*.dump" -mtime +"$KEEP_DAYS" -delete

echo "✅ Backup $DB_NAME → $BACKUP_DIR/${DB_NAME}_${STAMP}.dump"