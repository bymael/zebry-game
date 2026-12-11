#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/opt/zebry-game
LOG_DIR=/var/log/zebry
BACKUP_DIR=/var/backups/zebry
DB_NAME=zebry

echo "==> Mise à jour système"
apt-get update -y && apt-get upgrade -y

echo "==> Installation Node.js 20 + PostgreSQL + PM2"
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs postgresql postgresql-contrib
npm install -g pm2

echo "==> Création des dossiers"
mkdir -p "$APP_DIR" "$LOG_DIR" "$BACKUP_DIR"
chown -R "$SUDO_USER:$SUDO_USER" "$APP_DIR" "$LOG_DIR" "$BACKUP_DIR" || true

echo "==> Création de la base $DB_NAME (idempotent)"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 \
  || sudo -u postgres createdb "$DB_NAME"

echo "==> IMPORTANT : crée maintenant ton fichier $APP_DIR/.env"
echo "    (DISCORD_TOKEN, CLIENT_ID, OWNER_IDS, DATABASE_URL)"
echo "    Puis lance : cd $APP_DIR && npm install && npm run migrate && npm run deploy && pm2 start ecosystem.config.js"

echo "==> Activation du démarrage auto de PM2"
sudo -u "$SUDO_USER" pm2 startup systemd -u "$SUDO_USER" --hp "/home/$SUDO_USER" || true