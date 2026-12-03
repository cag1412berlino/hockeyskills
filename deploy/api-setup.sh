#!/bin/bash
# Richtet den Vereinsserver auf dem Hetzner-Server ein (oder bringt ihn auf den neuesten Stand):
# MariaDB (MySQL) mit Datenbank „hockey“, Node.js, api/server.js als Dienst „hockey-api“.
# Mehrfach ausführen schadet nicht. Als root: bash /srv/hockeyskills/deploy/api-setup.sh
set -euo pipefail
APP=/srv/hockeyskills
ENV=/etc/hockey-api.env

timedatectl set-timezone Europe/Berlin || true # „heute“ in der Statistik nach deutscher Zeit
command -v mysql >/dev/null || apt-get install -y -q mariadb-server
command -v node >/dev/null || apt-get install -y -q nodejs npm
systemctl enable --now mariadb

# Passwort für die Datenbank: einmal zufällig erzeugen, bleibt nur auf dem Server
if [ ! -f "$ENV" ]; then
  PW=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)
  printf 'DB_HOST=localhost\nDB_USER=hockey\nDB_NAME=hockey\nDB_PASSWORD=%s\nAPI_PORT=8787\n' "$PW" > "$ENV"
  chmod 600 "$ENV"
fi
. "$ENV"
mysql -e "CREATE DATABASE IF NOT EXISTS hockey CHARACTER SET utf8mb4;
  CREATE USER IF NOT EXISTS 'hockey'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
  GRANT SELECT, INSERT, UPDATE, DELETE ON hockey.* TO 'hockey'@'localhost';"
mysql hockey < "$APP/api/schema.sql"

(cd "$APP/api" && npm ci --omit=dev --no-audit --no-fund -q)

cat > /etc/systemd/system/hockey-api.service <<UNIT
[Unit]
Description=Hockey Akademie Vereinsserver
After=network.target mariadb.service

[Service]
EnvironmentFile=$ENV
WorkingDirectory=$APP/api
ExecStart=/usr/bin/node server.js
Restart=always
User=www-data
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable hockey-api
systemctl restart hockey-api
cp "$APP/deploy/Caddyfile" /etc/caddy/Caddyfile
systemctl reload caddy
echo "Vereinsserver läuft."
