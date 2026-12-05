-- Datenbank des Servers: eine SQLite-Datei auf dem Server (Standard /var/lib/hockey-api/hockey.db).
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

-- Teilen mit Freunden: Ein Spieler (owner = sein Code) kann mehrere Links nur zum Lesen anlegen.
-- Wer einen Link öffnet, sieht Punkte, Rang, Sterne, Abzeichen und Rekorde – nie den Verlauf, nie den Namen.
CREATE TABLE IF NOT EXISTS shares (
  id TEXT NOT NULL PRIMARY KEY,
  owner TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
CREATE INDEX IF NOT EXISTS shares_by_owner ON shares (owner);

-- Wie viele Geräte einen Link nutzen: je Gerät eine Zufallsnummer, die das Gerät selbst erzeugt
-- (kein Name, keine Adresse). Einträge, die 90 Tage nicht mehr nachgeschaut haben, werden gelöscht.
CREATE TABLE IF NOT EXISTS share_devices (
  share TEXT NOT NULL,
  device TEXT NOT NULL,
  first_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  last_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  PRIMARY KEY (share, device)
);
