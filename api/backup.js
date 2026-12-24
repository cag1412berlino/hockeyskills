// Nächtliche Sicherung der Datenbank auf dem Server selbst (kostet nichts): eine Kopie je Tag in
// /var/lib/hockey-api/backup/, die letzten 14 bleiben. Die Kopie entsteht im laufenden Betrieb
// (SQLite-Backup), der Server muss dafür nicht anhalten. Aufruf per cron, siehe deploy/api-setup.sh.
// Gegen den Verlust des ganzen Servers hilft das nicht – dafür zusätzlich in der Hetzner Console
// „Backups“ einschalten oder die Dateien ab und zu herunterladen.
import Database from 'better-sqlite3';
import { mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';

const DB_FILE = process.env.DB_FILE ?? '/var/lib/hockey-api/hockey.db';
const DIR = process.env.BACKUP_DIR ?? join(dirname(DB_FILE), 'backup');
const KEEP = 14;

mkdirSync(DIR, { recursive: true });
const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }); // JJJJ-MM-TT
const db = new Database(DB_FILE, { readonly: true, fileMustExist: true });
await db.backup(join(DIR, `hockey-${day}.db`));
db.close();
const old = readdirSync(DIR).filter((f) => /^hockey-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().slice(0, -KEEP);
for (const f of old) unlinkSync(join(DIR, f));
console.log(`Gesichert: ${join(DIR, `hockey-${day}.db`)}${old.length ? `, ${old.length} alte gelöscht` : ''}`);
