#!/bin/bash
# Trägt die Hockey-Akademie in Caddy ein, OHNE die Einträge anderer Websites anzufassen.
#
# Warum es dieses Skript gibt: Auf dem Server liegen weitere Websites (gutangermuende.de,
# gerber-capital.com). Früher kopierte api-setup.sh deploy/Caddyfile über /etc/caddy/Caddyfile –
# damit waren deren Einträge weg, Caddy erneuerte ihre Zertifikate nicht mehr, und beide Seiten
# fielen Wochen später mit einem TLS-Fehler aus.
#
# Jetzt gilt: /etc/caddy/Caddyfile gehört dem Server (dort stehen die anderen Websites),
# die Hockey-Akademie liegt in einer eigenen Datei, die von dort eingebunden wird.
# Mehrfach ausführen schadet nicht.
set -euo pipefail
APP="${APP:-/srv/hockeyskills}"
CADDY_DIR="${CADDY_DIR:-/etc/caddy}"
MAIN="$CADDY_DIR/Caddyfile"
OWN="$CADDY_DIR/conf.d/hockeyskills.caddy"
IMPORT="import conf.d/*.caddy"

mkdir -p "$CADDY_DIR/conf.d"
touch "$MAIN"
SAVE=$(mktemp -d)
cp "$MAIN" "$SAVE/Caddyfile"
[ -f "$OWN" ] && cp "$OWN" "$SAVE/own"

# Adressen der Hockey-Akademie (Kopfzeilen der Blöcke in deploy/Caddyfile)
HOSTS=$(grep -E '^[^#[:space:]].*\{[[:space:]]*$' "$APP/deploy/Caddyfile" | sed 's/{[[:space:]]*$//' | tr ', ' '\n\n' | sed '/^$/d')

# Aus der Hauptdatei nur die Blöcke der Hockey-Akademie entfernen (Altbestand: sie standen früher dort),
# samt der Kommentarzeilen direkt darüber. Alles andere bleibt Zeile für Zeile stehen.
awk -v hosts="$HOSTS" '
  BEGIN { n = split(hosts, h, "\n"); for (i = 1; i <= n; i++) own[h[i]] = 1 }
  function flush(  i) { for (i = 1; i <= nc; i++) print c[i]; nc = 0 }
  function braces(s,  o, z) { o = gsub(/\{/, "{", s); z = gsub(/\}/, "}", s); return o - z }
  {
    if (depth == 0) {
      if ($0 ~ /^[[:space:]]*#/) { c[++nc] = $0; next }
      if ($0 ~ /\{[[:space:]]*$/) {
        head = $0; sub(/\{[[:space:]]*$/, "", head); gsub(/,/, " ", head)
        m = split(head, a, " "); skip = 0
        for (i = 1; i <= m; i++) if (a[i] in own) skip = 1
        if (skip) nc = 0; else flush()
        depth = braces($0); if (!skip) print
        next
      }
      flush(); print; next
    }
    if ($0 !~ /^[[:space:]]*#/) depth += braces($0)
    if (!skip) print
    if (depth == 0) skip = 0
  }
  END { flush() }
' "$SAVE/Caddyfile" | cat -s > "$MAIN.neu"

grep -qxF "$IMPORT" "$MAIN.neu" || printf '\n# Weitere Websites und Dienste, je eine Datei (die Hockey-Akademie pflegt dort nur ihre eigene)\n%s\n' "$IMPORT" >> "$MAIN.neu"
mv "$MAIN.neu" "$MAIN"
cp "$APP/deploy/Caddyfile" "$OWN"

# Erst prüfen, dann laden. Bei einem Fehler den alten Stand zurückholen – die anderen Websites
# dürfen an einem Tippfehler in dieser Datei nicht hängen.
if caddy validate --config "$MAIN" --adapter caddyfile >/dev/null 2>&1; then
  [ -n "${KEIN_RELOAD:-}" ] || systemctl reload caddy
  rm -rf "$SAVE"
else
  cp "$SAVE/Caddyfile" "$MAIN"
  if [ -f "$SAVE/own" ]; then cp "$SAVE/own" "$OWN"; else rm -f "$OWN"; fi
  echo "Caddy-Konfiguration ungültig – alter Stand wiederhergestellt (Sicherung: $SAVE)." >&2
  exit 1
fi
