// Bilder für „Malen“: echte Bilder aus assets/malbilder/ (Liste in assets/malbilder/liste.json).
// Jedes Bild wird vor dem Zeigen geschützt: Farben in der Nähe der Ballfarbe bekommen einen anderen
// Farbton (wie bei Robin), damit die Kamera nichts im Bild für den Ball hält.
// Gibt es (noch) keine Bilder oder lädt keins, zeichnet das Spiel seine einfachen eigenen Bilder.
import { guardPixels, isPictureSkin } from './coachfigure.js';
import { ballKey } from './themes.js';

const DIR = './assets/malbilder/';
let files = null;      // Dateinamen aus der Liste (null = noch nicht geladen)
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

const SEEN_KEY = 'hockeyskills.malbilder.gesehen';

function readSeen() {
  try { const v = JSON.parse(globalThis.localStorage?.getItem(SEEN_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
function writeSeen(list) {
  try { globalThis.localStorage?.setItem(SEEN_KEY, JSON.stringify(list)); } catch { /* voll oder gesperrt */ }
}

/**
 * Wählt das nächste Bild: zuerst eins, das auf diesem Gerät noch nie gezeigt wurde (auch über
 * Neustarts hinweg). Neue Bilder sind damit automatisch als Nächstes dran. Erst wenn alle gesehen
 * sind, geht es von vorn los – die zuletzt gezeigten kommen dabei nicht gleich wieder.
 */
export function choosePicture(all, seen, rnd = Math.random) {
  if (!all.length) return { file: null, seen };
  const known = new Set(all);
  seen = seen.filter((f) => known.has(f));
  const done = new Set(seen);
  let pool = all.filter((f) => !done.has(f));
  if (!pool.length) {
    const recent = new Set(seen.slice(-Math.min(10, Math.floor(all.length / 2))));
    seen = [...recent];
    pool = all.filter((f) => !recent.has(f));
  }
  const file = pool[Math.floor(rnd() * pool.length)];
  return { file, seen: [...seen, file] };
}

/** Das nächste Bild (Dateiname) – und ein weiteres schon mal laden. Liefert null ohne Bilder. */
export function nextPicture() {
  if (!files?.length) return null;
  const { file, seen } = choosePicture(files, readSeen());
  writeSeen(seen);
  load(file);
  const ahead = choosePicture(files, seen).file; // wahrscheinlich nicht genau das nächste, aber oft
  if (ahead) load(ahead);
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
