-- Datenbank des Vereinsservers: eine SQLite-Datei auf dem Server (Standard /var/lib/hockey-api/hockey.db).
-- server.js spielt das beim Start selbst ein; mehrfach ausführen schadet nicht.

-- Gespeicherte Spieler: nur der Code und die Spieldaten (Punkte, Sterne, Abzeichen, Verlauf).
-- Kein Name, kein Alter, keine Rückennummer – die bleiben auf dem Gerät.
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT NOT NULL PRIMARY KEY,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Anonyme Ereignisse für die Statistik aller Spieler (statt Google Analytics).
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  event TEXT NOT NULL,
  game TEXT,
  level INTEGER,
  mode TEXT,
  practice INTEGER NOT NULL DEFAULT 0,
  seconds INTEGER,
  score INTEGER,
  touches INTEGER,
  stars INTEGER,
  badge TEXT,
  version INTEGER,
  lang TEXT
);
CREATE INDEX IF NOT EXISTS by_event ON events (event, at);
CREATE INDEX IF NOT EXISTS by_game ON events (game, event);
