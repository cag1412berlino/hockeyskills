// Bilder für „Malen“: echte Bilder aus assets/malbilder/ (Liste in assets/malbilder/liste.json).
// Jedes Bild wird vor dem Zeigen geschützt: Farben in der Nähe der Ballfarbe bekommen einen anderen
// Farbton (wie bei Robin), damit die Kamera nichts im Bild für den Ball hält.
// Gibt es (noch) keine Bilder oder lädt keins, zeichnet das Spiel seine einfachen eigenen Bilder.
import { guardPixels, isPictureSkin } from './coachfigure.js';
import { ballKey } from './themes.js';

const DIR = './assets/malbilder/';
let files = null;      // Dateinamen aus der Liste (null = noch nicht geladen)
let queue = [];        // gemischte Reihenfolge, damit sich Bilder erst wiederholen, wenn alle dran waren
const images = new Map(); // Datei -> { img, ok, guarded: Map(ballKey -> canvas) }

/** Liste laden (einmal). Ohne Browser oder ohne Liste bleibt sie leer. */
export async function loadList() {
  if (files) return files;
  files = [];
  if (typeof fetch === 'undefined' || typeof Image === 'undefined') return files;
  try {
    const res = await fetch(`${DIR}liste.json`, { cache: 'no-cache' });
    if (res.ok) files = (await res.json()).filter((f) => typeof f === 'string' && /^[\w-]+\.(webp|jpe?g|png)$/i.test(f));
  } catch { /* keine Liste: eigene Bilder */ }
  return files;
}

function load(file) {
  let e = images.get(file);
  if (!e) {
    e = { img: new Image(), ok: false, guarded: new Map() };
    e.img.onload = () => { e.ok = true; };
    e.img.src = DIR + file;
    images.set(file, e);
  }
  return e;
}

/** Das nächste Bild (Dateiname) – und das übernächste schon mal laden. Liefert null ohne Bilder. */
export function nextPicture() {
  if (!files?.length) return null;
  if (!queue.length) {
    queue = [...files];
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
  }
  const file = queue.shift();
  load(file);
  if (queue[0]) load(queue[0]);
  return file;
}

/** Geschütztes Bild als Canvas (oder null, solange es lädt). */
export function picture(file) {
  const e = file && images.get(file);
  if (!e?.ok) return null;
  const key = ballKey();
  let c = e.guarded.get(key);
  if (!c) {
    // verkleinert genügt (die Projektion hat ohnehin nicht mehr Auflösung) – und das Umfärben geht schneller
    const scale = Math.min(1, 1600 / e.img.naturalWidth);
    c = document.createElement('canvas');
    c.width = Math.round(e.img.naturalWidth * scale);
    c.height = Math.round(e.img.naturalHeight * scale);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(e.img, 0, 0, c.width, c.height);
    try {
      const px = x.getImageData(0, 0, c.width, c.height);
      if (guardPixels(px.data, undefined, isPictureSkin)) x.putImageData(px, 0, 0);
    } catch { /* Bild von fremder Adresse: ungeschützt zeigen */ }
    e.guarded.clear();
    e.guarded.set(key, c);
  }
  return c;
}

/** Zeichnet ein Bild so, dass es die Fläche ganz füllt (Ränder werden abgeschnitten, nichts verzerrt). */
export function drawCover(ctx, src, box) {
  const k = Math.max(box.w / src.width, box.h / src.height);
  const w = src.width * k, h = src.height * k;
  ctx.drawImage(src, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
}
