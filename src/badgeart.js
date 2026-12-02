// Bilder der Abzeichen (assets/abzeichen/<id>.webp oder .png, siehe PROMPTS.md dort). Fehlt ein Bild,
// zeichnet die App das Abzeichen wie bisher. Der dunkle Hintergrund der Bilder wird beim Laden
// entfernt (vom Rand her alles, was fast so dunkel ist wie #050A1A), damit nur das Abzeichen bleibt.
// Für noch nicht geholte Abzeichen gibt es eine graue, abgedunkelte Fassung.

const DIR = 'assets/abzeichen/';
const SIZE = 256;
const art = new Map(); // id → { color, grey } (Leinwände) oder null (kein Bild)

function load(id) {
  if (art.has(id) || typeof Image === 'undefined' || typeof document === 'undefined') return;
  art.set(id, null);
  const tryExt = (exts) => {
    if (!exts.length) return;
    const img = new Image();
    img.onload = () => art.set(id, prepare(img));
    img.onerror = () => tryExt(exts.slice(1));
    img.src = `${DIR}${id}.${exts[0]}`;
  };
  tryExt(['webp', 'png']);
}

/** Hintergrund entfernen und eine graue Fassung anlegen. */
function prepare(img) {
  const color = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const g = color.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, SIZE, SIZE);
  try {
    const px = g.getImageData(0, 0, SIZE, SIZE);
    // nur bei Bildern mit dunklem Hintergrund; schon durchsichtige Bilder bleiben, wie sie sind
    if (px.data[3] > 250) { clearBackground(px.data, SIZE); g.putImageData(px, 0, 0); }
  } catch { /* Bild nicht lesbar: dann mit Hintergrund */ }
  const grey = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const q = grey.getContext('2d');
  q.filter = 'grayscale(1) brightness(0.55)';
  q.drawImage(color, 0, 0);
  return { color, grey };
}

/**
 * Macht vom Rand aus zusammenhängende, sehr dunkle Bildpunkte durchsichtig (Füllung von außen).
 * data = RGBA, size = Kantenlänge. Liefert die Zahl der entfernten Bildpunkte.
 */
export function clearBackground(data, size, bg = [5, 10, 26], tol = 42) {
  const near = (i) => Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) <= tol;
  const seen = new Uint8Array(size * size);
  const stack = [];
  for (let k = 0; k < size; k++) stack.push(k, (size - 1) * size + k, k * size, k * size + size - 1);
  let n = 0;
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    seen[p] = 1;
    if (!near(p * 4)) continue;
    data[p * 4 + 3] = 0;
    n++;
    const x = p % size, y = (p - x) / size;
    if (x > 0) stack.push(p - 1);
    if (x < size - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - size);
    if (y < size - 1) stack.push(p + size);
  }
  return n;
}

/** Lädt die Bilder dieser Abzeichen im Hintergrund (einmal). */
export function preloadBadgeArt(ids) { ids.forEach(load); }

/** Bild eines Abzeichens (farbig oder grau) oder null, solange keins da ist. */
export function badgeArt(id, earned = true) {
  load(id);
  const a = art.get(id);
  return a ? (earned ? a.color : a.grey) : null;
}
