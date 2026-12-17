// „Für offline speichern“: lädt einmal alle Dateien der App (Liste in offline.json) in den Speicher
// des Browsers – denselben, aus dem der Service Worker (sw.js) ohne Internet liefert. Danach geht jede
// Übung auch ohne Netz, mit Stimme und Bildern. Online holt sich die App weiter die neueste Fassung.
const CACHE = 'bw-skiller-academy'; // derselbe Name wie in sw.js
const AT_ONCE = 6;                  // so viele Dateien gleichzeitig laden

/** Kann dieser Browser offline speichern? (braucht Service Worker und Cache-Speicher) */
export const offlineSupported = () => typeof caches !== 'undefined' && 'serviceWorker' in navigator;

/**
 * Lädt alles. onProgress({ done, total, bytes }) wird nach jeder Datei aufgerufen.
 * Liefert { done, total, failed, bytes }.
 */
export async function saveOffline(onProgress = () => {}, version = null) {
  const res = await fetch('offline.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Liste nicht gefunden');
  const { files } = await res.json();
  const list = ['./', ...files];
  const cache = await caches.open(CACHE);
  let next = 0, done = 0, failed = 0, bytes = 0;
  const worker = async () => {
    while (next < list.length) {
      const file = list[next++];
      try {
        const r = await fetch(file, { cache: 'no-cache', credentials: 'same-origin' });
        if (!r.ok) throw new Error(r.status);
        const body = await r.clone().blob();
        bytes += body.size;
        await cache.put(new URL(file, location.href).href, r);
      } catch {
        failed++;
      }
      done++;
      onProgress({ done, total: list.length, bytes });
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  // den Browser bitten, den Speicher nicht von sich aus zu leeren (wenn er es erlaubt)
  try { await navigator.storage?.persist?.(); } catch { /* egal */ }
  try { localStorage.setItem('hockeyskills.offline', JSON.stringify({ at: Date.now(), failed, version })); } catch { /* egal */ }
  return { done, total: list.length, failed, bytes };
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
  if (!saved || saved.version === version || !offlineSupported() || !navigator.onLine) return;
  setTimeout(() => saveOffline(() => {}, version).catch(() => {}), 20000);
}
