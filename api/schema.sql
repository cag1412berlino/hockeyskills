-- Datenbank des Vereinsservers (MySQL oder MariaDB). Wird beim Einrichten einmal eingespielt;
-- mehrfach ausführen schadet nicht.

-- Gespeicherte Spieler: nur der Code und die Spieldaten (Punkte, Sterne, Abzeichen, Verlauf).
-- Kein Name, kein Alter, keine Rückennummer – die bleiben auf dem Gerät.
CREATE TABLE IF NOT EXISTS profiles (
  id CHAR(6) NOT NULL PRIMARY KEY,
  data JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Anonyme Ereignisse für die Statistik aller Spieler (statt Google Analytics).
CREATE TABLE IF NOT EXISTS events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  event VARCHAR(20) NOT NULL,
  game VARCHAR(40) NULL,
  level TINYINT UNSIGNED NULL,
  mode VARCHAR(12) NULL,
  practice TINYINT(1) NOT NULL DEFAULT 0,
  seconds INT UNSIGNED NULL,
  score INT UNSIGNED NULL,
  touches INT UNSIGNED NULL,
  stars TINYINT UNSIGNED NULL,
  badge VARCHAR(40) NULL,
  version INT UNSIGNED NULL,
  lang VARCHAR(5) NULL,
  KEY by_event (event, at),
  KEY by_game (game, event)
);
