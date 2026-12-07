#!/bin/bash
# Richtet den Server auf dem Hetzner-Server ein (oder bringt ihn auf den neuesten Stand):
# Node.js, api/server.js als Dienst „hockey-api“, Daten in einer SQLite-Datei (kein Datenbankserver nötig).
# Außerdem holt der Server danach alle 10 Minuten den neuesten Stand von GitHub und richtet sich bei
# Änderungen selbst neu ein. Mehrfach ausführen schadet nicht. Als root: bash /srv/hockeyskills/deploy/api-setup.sh
set -euo pipefail
APP=/srv/hockeyskills
DATA=/var/lib/hockey-api   # hier liegt hockey.db – das ist die ganze Datenbank

timedatectl set-timezone Europe/Berlin || true # „heute“ in der Statistik nach deutscher Zeit
command -v node >/dev/null || { apt-get update -q; apt-get install -y -q nodejs npm; }

mkdir -p "$DATA"
chown www-data:www-data "$DATA"
chmod 750 "$DATA"

# better-sqlite3 bringt fertige Programmteile mit; nur falls das nicht klappt, wird selbst übersetzt
cd "$APP/api"
npm ci --omit=dev --no-audit --no-fund -q || {
  apt-get update -q; apt-get install -y -q build-essential python3
  npm ci --omit=dev --no-audit --no-fund -q
}

cat > /etc/systemd/system/hockey-api.service <<UNIT
[Unit]
Description=Hockey Akademie Server
After=network.target

[Service]
Environment=DB_FILE=$DATA/hockey.db
Environment=API_PORT=8787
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

# Caddy: nur den eigenen Eintrag pflegen – auf dem Server liegen weitere Websites (siehe caddy-setup.sh)
bash "$APP/deploy/caddy-setup.sh"

# Automatisch aktualisieren: alle 10 Minuten bei GitHub nachsehen, bei Änderungen neu einrichten.
# fetch + reset statt pull: klappt auch, wenn die Versionsgeschichte auf GitHub einmal umgeschrieben wurde.
# Die Datenbank liegt außerhalb ($DATA) und bleibt dabei unberührt.
echo "*/10 * * * * root cd $APP && OLD=\$(git rev-parse HEAD) && git fetch -q origin claude/sharp-gauss-03x14p && git reset -q --hard FETCH_HEAD && [ \"\$OLD\" != \"\$(git rev-parse HEAD)\" ] && bash deploy/api-setup.sh >/var/log/hockey-api-setup.log 2>&1" > /etc/cron.d/skill-academy

echo "Server läuft. Datenbank: $DATA/hockey.db"
