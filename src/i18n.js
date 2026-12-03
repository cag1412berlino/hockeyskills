// Sprache: Deutsch oder Englisch – automatisch nach der Sprache des Browsers (Deutsch nur, wenn
// der Browser Deutsch als erste Sprache hat, sonst Englisch). Zum Ausprobieren: ?lang=en oder
// ?lang=de an die Adresse hängen; das wird gemerkt.
//
// Der Code bleibt deutsch geschrieben. Übersetzt wird beim Anzeigen: Jeder Text, der auf die
// Leinwand gezeichnet (fillText, strokeText, measureText) oder in die Seite geschrieben wird, läuft
// durch tr(). tr() schlägt ihn in src/lang/en.js nach – genau, oder als Muster mit eingesetzten
// Werten ("Runde {} von 3"). Was fehlt, bleibt deutsch und landet in missing (zum Nachtragen).
import EN from './lang/en.js';

const KEY = 'hockeyskills.lang';

function pick() {
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('lang');
    if (q === 'de' || q === 'en') { globalThis.localStorage?.setItem(KEY, q); return q; }
    const saved = globalThis.localStorage?.getItem(KEY);
    if (saved === 'de' || saved === 'en') return saved;
  } catch { /* kein Speicher – egal */ }
  const nav = globalThis.navigator;
  if (!nav || !globalThis.document) return 'de'; // ohne Seite (Tests, Werkzeuge): Deutsch
  const first = String((nav.languages?.length ? nav.languages[0] : nav.language) ?? 'de').toLowerCase();
  return first.startsWith('de') ? 'de' : 'en';
}

export const lang = pick();

/** Sprache von Hand wechseln (Umschalter oben): merken und die Seite neu laden. */
export function setLang(l) {
  try { globalThis.localStorage?.setItem(KEY, l); } catch { /* egal */ }
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  location.replace(url);
}
export const english = lang === 'en';

let dict = null;     // normalisierter deutscher Text -> englischer Text
let upper = null;    // dasselbe in Großbuchstaben (für Überschriften, die groß geschrieben werden)
let patterns = [];
const cache = new Map();
const done = new Set(); // fertige Übersetzungen
/** Texte, die auf Englisch noch fehlen (zum Nachtragen in src/lang/en.js). */
export const missing = new Set();

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const LETTER = /[A-Za-zÄÖÜäöüß]/;

/** Wörterbuch setzen (null = Deutsch, nichts übersetzen). */
export function setDictionary(d) {
  cache.clear();
  done.clear();
  missing.clear();
  patterns = [];
  dict = d ? new Map() : null;
  upper = d ? new Map() : null;
  if (!d) return;
  for (const [rawDe, rawEn] of Object.entries(d)) {
    const de = norm(rawDe), en = norm(rawEn);
    if (!de) continue;
    dict.set(de, en);
    upper.set(de.toUpperCase(), en.toUpperCase());
    if (!de.includes('{}')) continue;
    if (!LETTER.test(de.replace(/\{\}/g, ''))) continue; // "{} {}" wäre viel zu allgemein
    const re = new RegExp(`^${de.split('{}').map(escape).join('([\\s\\S]*?)')}$`, 'i');
    patterns.push({ re, en, weight: de.replace(/\{\}/g, '').length });
  }
  patterns.sort((a, b) => b.weight - a.weight); // genaueste Muster zuerst
}

/** Eingesetzte Zahlen auf englische Schreibweise: 1.880 -> 1,880 und 21,4 -> 21.4 */
function number(v) {
  return v.replace(/\b\d{1,3}(?:\.\d{3})+\b/g, (n) => n.replace(/\./g, ',')).replace(/\b(\d+),(\d{1,2})\b/g, '$1.$2');
}
const value = (v) => (number(v) !== v ? number(v) : tr(v));

function fill(en, vals) {
  if (/\{\d\}/.test(en)) return en.replace(/\{(\d)\}/g, (_, i) => vals[+i] ?? '');
  let i = 0;
  return en.replace(/\{\}/g, () => vals[i++] ?? '');
}

/** Ein Stück Text ohne Rand-Leerzeichen; liefert undefined, wenn nichts passt. */
function lookup(core) {
  const caps = LETTER.test(core) && core === core.toUpperCase() && core !== core.toLowerCase();
  const map = caps ? upper : dict;
  const hit = map.get(core) ?? map.get(`${core}.`) ?? (core.endsWith('.') ? map.get(core.slice(0, -1)) : undefined);
  if (hit !== undefined) return hit;
  if (/^[\d\s.,:%+\-−×x/·()]*$/.test(core)) return number(core);
  for (const p of patterns) {
    const m = p.re.exec(core);
    if (m) { const r = fill(p.en, m.slice(1).map(value)); return caps ? r.toUpperCase() : r; }
  }
  return undefined;
}

/** Zusammengesetztes in Teile zerlegen (Sätze, „ · “, Komma, Doppelpunkt, Pfeile) und Teile übersetzen. */
function pieces(core) {
  for (const sep of [/(?<=[.!?])(\s+)/, /(\s+·\s+)/, /(,\s+)/, /(:\s+)/, /(\s+(?=\())/]) {
    const parts = core.split(sep);
    if (parts.length < 2) continue;
    const out = parts.map((x, i) => (i % 2 ? x : tr(x))).join('');
    if (out !== core) return out;
  }
  const m = core.match(/^([^\p{L}\d„“"]*)([\s\S]*?)([^\p{L}\d„“"!?.)]*)$/u); // Pfeile, Symbole am Rand
  if (m && (m[1] || m[3]) && m[2]) { const r = tr(m[2]); if (r !== m[2]) return m[1] + r + m[3]; }
  return undefined;
}

function translate(s) {
  const [, lead, raw, trail] = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!raw || !LETTER.test(raw)) return lead + number(raw) + trail;
  const core = norm(raw);
  const r = lookup(core) ?? pieces(core);
  if (r !== undefined) return lead + r + trail;
  if (/[a-zäöüß]{3}/i.test(core)) missing.add(core);
  return s;
}

/** Text in der eingestellten Sprache. */
export function tr(s) {
  if (!dict || typeof s !== 'string' || !s) return s;
  if (done.has(s)) return s; // schon übersetzt – nie doppelt (sonst kippt die Seite hin und her)
  let r = cache.get(s);
  if (r === undefined) {
    if (cache.size > 20000) { cache.clear(); done.clear(); }
    r = translate(s);
    cache.set(s, r);
    if (r !== s) done.add(r);
  }
  return r;
}

/** Leinwand: alles, was gezeichnet oder vermessen wird, vorher übersetzen. */
function patchCanvas() {
  for (const proto of [globalThis.CanvasRenderingContext2D?.prototype, globalThis.OffscreenCanvasRenderingContext2D?.prototype]) {
    if (!proto) continue;
    for (const k of ['fillText', 'strokeText', 'measureText']) {
      const orig = proto[k];
      proto[k] = function (t, ...rest) { return orig.call(this, tr(String(t)), ...rest); };
    }
  }
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

/** Seite: Texte und Beschriftungen übersetzen, auch alles, was später hineingeschrieben wird. */
function translateNode(n) {
  if (n.nodeType === 3) {
    if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode?.nodeName ?? '')) return;
    const t = tr(n.nodeValue);
    if (t !== n.nodeValue) n.nodeValue = t;
    return;
  }
  if (n.nodeType !== 1) return;
  for (const a of ATTRS) {
    const v = n.getAttribute(a);
    if (v) { const t = tr(v); if (t !== v) n.setAttribute(a, t); }
  }
  for (const c of n.childNodes) translateNode(c);
}

function patchPage() {
  const doc = globalThis.document;
  if (!doc) return;
  doc.documentElement.lang = 'en';
  doc.title = tr(doc.title);
  const run = () => {
    translateNode(doc.body);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'characterData') translateNode(m.target);
        else if (m.type === 'attributes') translateNode(m.target);
        else m.addedNodes.forEach(translateNode);
      }
    }).observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  if (doc.body) run(); else doc.addEventListener('DOMContentLoaded', run);
}

if (english) {
  setDictionary(EN);
  patchCanvas();
  patchPage();
}
