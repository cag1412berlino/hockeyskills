// Schreibt offline.json: alle Dateien, die die App zum Spielen braucht. Der Knopf „Für offline speichern“
// (Einstellungen) lädt genau diese Dateien in den Speicher des Browsers. Nach neuen oder gelöschten
// Dateien einmal ausführen:  node tools/offline.js   (ein Test prüft, dass die Liste aktuell ist).
// Videos (.mp4) fehlen absichtlich: Der Browser lädt sie stückweise, das lässt sich nicht offline speichern.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TOP = ['index.html', 'styles.css', 'manifest.webmanifest'];
const DIRS = ['src', 'assets', 'data'];
const SKIP = /\.(mp4|md)$|(^|\/)\./;

export function offlineFiles() {
  const out = [...TOP];
  const walk = (dir) => {
    for (const name of readdirSync(join(ROOT, dir)).sort()) {
      const p = join(dir, name);
      if (SKIP.test(p)) continue;
      if (statSync(join(ROOT, p)).isDirectory()) walk(p);
      else out.push(relative('.', p).split('\\').join('/'));
    }
  };
  DIRS.forEach(walk);
  // aussortierte Malbilder (nicht in der Liste) werden nie gezeigt – nicht mit herunterladen
  let shown = null;
  try { shown = new Set(JSON.parse(readFileSync(join(ROOT, 'assets/malbilder/liste.json'), 'utf8'))); } catch { /* keine Liste */ }
  if (shown) out.splice(0, out.length, ...out.filter((f) => !/^assets\/malbilder\/.+\.(webp|jpe?g|png)$/.test(f) || shown.has(f.slice(17))));
  // Größe je Datei: So lädt „Für offline speichern“ beim nächsten Mal nur Bilder und Töne nach, die neu sind oder sich geändert haben
  const sizes = out.map((f) => statSync(join(ROOT, f)).size);
  const bytes = sizes.reduce((n, x) => n + x, 0);
  return { files: out, sizes, bytes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = offlineFiles();
  writeFileSync(join(ROOT, 'offline.json'), JSON.stringify(list) + '\n');
  const voice = (lang) => list.files.reduce((n, f, i) => n + (f.startsWith('assets/stimme/') && (f.startsWith('assets/stimme/en/') !== (lang === 'en')) ? list.sizes[i] : 0), 0);
  console.log(`${list.files.length} Dateien, ${(list.bytes / 1e6).toFixed(1)} MB (auf Deutsch geladen: ${((list.bytes - voice('de')) / 1e6).toFixed(0)} MB, auf Englisch: ${((list.bytes - voice('en')) / 1e6).toFixed(0)} MB)`);
}
