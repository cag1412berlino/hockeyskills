// „Für offline speichern“: lädt einmal alle Dateien der App (Liste in offline.json) in den Speicher
// des Browsers – denselben, aus dem der Service Worker (sw.js) ohne Internet liefert. Danach geht jede
// Übung auch ohne Netz, mit Stimme und Bildern. Online holt sich die App weiter die neueste Fassung.
import { lang } from './i18n.js';

const CACHE = 'bw-skiller-academy'; // derselbe Name wie in sw.js
const AT_ONCE = 6;                  // so viele Dateien gleichzeitig laden

/** Kann dieser Browser offline speichern? (braucht Service Worker und Cache-Speicher) */
export const offlineSupported = () => typeof caches !== 'undefined' && 'serviceWorker' in navigator;

const FILES_KEY = 'hockeyskills.offline.files'; // schon gespeicherte Bilder und Töne: { Pfad: Größe }

/** Gehört die Datei zur Sprache? Die Stimme gibt es auf Deutsch (assets/stimme/) und Englisch (assets/stimme/en/). */
export const forLang = (file, language) => !file.startsWith('assets/stimme/') || file.startsWith('assets/stimme/en/') === (language === 'en');

/**
 * Lädt alles, was diese Sprache braucht. Bilder und Töne, die schon gespeichert sind (gleiche Größe),
 * werden übersprungen – so geht das Aktualisieren nach einer neuen Fassung schnell. Programmdateien
 * (klein) werden immer neu geholt. onProgress({ done, total, bytes }) nach jeder Datei.
 * Liefert { done, total, failed, bytes (neu geladen), size (alles zusammen) }.
 */
export async function saveOffline(onProgress = () => {}, version = null, language = lang) {
  const res = await fetch('offline.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Liste nicht gefunden');
  const { files, sizes = [] } = await res.json();
  const wanted = files.map((file, i) => ({ file, size: sizes[i] ?? null })).filter((f) => forLang(f.file, language));
  const list = [{ file: './', size: null }, ...wanted];
  const cache = await caches.open(CACHE);
  let have = {};
  try { have = JSON.parse(localStorage.getItem(FILES_KEY)) ?? {}; } catch { /* neu anfangen */ }
  const kept = {};
  let next = 0, done = 0, failed = 0, bytes = 0, size = 0;
  const worker = async () => {
    while (next < list.length) {
      const { file, size: expected } = list[next++];
      const url = new URL(file, location.href).href;
      try {
        const asset = file.startsWith('assets/') && expected != null;
        if (asset && have[file] === expected && await cache.match(url)) {
          kept[file] = expected; size += expected;
        } else {
          const r = await fetch(file, { cache: 'no-cache', credentials: 'same-origin' });
          if (!r.ok) throw new Error(r.status);
          const body = await r.clone().blob();
          bytes += body.size; size += body.size;
          await cache.put(url, r);
          if (asset) kept[file] = body.size;
        }
      } catch {
        failed++;
      }
      done++;
      onProgress({ done, total: list.length, bytes });
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  // was nicht mehr gebraucht wird (alte Bilder, die Stimme der anderen Sprache), wieder freigeben
  for (const file of Object.keys(have)) if (!(file in kept) && !wanted.some((w) => w.file === file)) await cache.delete(new URL(file, location.href).href).catch(() => {});
  try { localStorage.setItem(FILES_KEY, JSON.stringify(kept)); } catch { /* egal */ }
  // den Browser bitten, den Speicher nicht von sich aus zu leeren (wenn er es erlaubt)
  try { await navigator.storage?.persist?.(); } catch { /* egal */ }
  try { localStorage.setItem('hockeyskills.offline', JSON.stringify({ at: Date.now(), failed, version, lang: language })); } catch { /* egal */ }
  return { done, total: list.length, failed, bytes, size };
}

/** Wann zuletzt alles gespeichert wurde (oder null). */
export function lastSaved() {
  try { return JSON.parse(localStorage.getItem('hockeyskills.offline'))?.at ?? null; } catch { return null; }
}

/**
 * Wurde schon einmal alles gespeichert und gibt es inzwischen eine neue Fassung, still im Hintergrund
 * nachladen – sonst lägen offline alte und neue Dateien durcheinander.
 */
export function refreshOffline(version) {
  let saved;
  try { saved = JSON.parse(localStorage.getItem('hockeyskills.offline')); } catch { return; }
  if (!saved || (saved.version === version && (saved.lang ?? lang) === lang) || !offlineSupported() || !navigator.onLine) return;
  setTimeout(() => saveOffline(() => {}, version).catch(() => {}), 20000);
}
