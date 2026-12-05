// Server (api/server.js auf Hetzner, SQLite): anonyme Statistik und die Punktestände jedes Spielers unter
// einem Code. Der Code ist der Login: Wer ihn eingibt, holt
// Punkte, Sterne, Abzeichen und Verlauf auf jedes Gerät zurück. Name, Alter und Rückennummer
// werden NIE gesendet; sie bleiben auf dem Gerät (beim Zurückholen gibt man den Namen neu ein).
// Ist der Server nicht erreichbar, läuft alles wie bisher auf dem Gerät weiter.
import { completeProfile } from './profile.js';

const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
/** Adresse des Servers; zum Testen mit localStorage 'hockeyskills.api' umstellbar. */
export const API = store()?.getItem('hockeyskills.api') || 'https://api.hockeyakademie.com/api';

/** Wie in api/logic.js: Zeichen ohne 0/O und 1/I/L, sechs Stellen. */
const ID_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
// friendNames: Namen der Freunde, shareLabels: „für wen“ ein Link ist – beides nur auf diesem Gerät
export const PRIVATE_FIELDS = ['name', 'birthYear', 'number', 'id', 'cloud', 'friendNames', 'shareLabels'];

export function normalizeCode(s) {
  const id = String(s ?? '').toUpperCase().replace(/[\s-]/g, '');
  return id.length === 6 && [...id].every((c) => ID_CHARS.includes(c)) ? id : null;
}
/** Zum Ablesen in zwei Hälften: "K7M 2QX". */
export const formatCode = (id) => (id ? `${id.slice(0, 3)} ${id.slice(3)}` : '');

/** Was vom Spieler auf den Server geht: alles außer den persönlichen Angaben. */
export function publicData(profile) {
  const copy = { ...profile };
  for (const k of PRIVATE_FIELDS) delete copy[k];
  return copy;
}

async function call(path, body) {
  // text/plain: kein Vorab-Check des Browsers nötig, der Server liest trotzdem JSON
  const res = await fetch(API + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || `Server ${res.status}`), { status: res.status });
  return json;
}

const sent = new Map(); // Code -> zuletzt gesendeter Stand

/** Spieler zum ersten Mal speichern; liefert den neuen Code (und merkt ihn im Profil). */
export async function createCloud(profile) {
  const data = publicData(profile);
  const { id } = await call('/profile', { data });
  profile.cloud = id;
  sent.set(id, JSON.stringify(data));
  return id;
}

/** Spieler mit Code zurückholen: neues Profil mit dem eingegebenen Namen. */
export async function restoreCloud(code, name) {
  const id = normalizeCode(code);
  if (!id) throw Object.assign(new Error('Der Code hat 6 Zeichen, zum Beispiel K7M 2QX.'), { status: 400 });
  const { data } = await call(`/profile/${id}`);
  const profile = completeProfile({ ...data, name });
  profile.cloud = id;
  sent.set(id, JSON.stringify(publicData(profile)));
  return profile;
}

/** Spieldaten vom Server löschen (der Spieler bleibt auf dem Gerät). */
export async function deleteCloud(profile) {
  if (profile.cloud) await call(`/profile/${profile.cloud}/delete`, {});
  sent.delete(profile.cloud);
  delete profile.cloud;
}

let timer = null;
let creating = false;
/** Ein Spieler, der wirklich genutzt wird (nicht der leere „Spieler 1“ vom ersten Start). */
// (wer Freunde hinzufügt, zählt auch: sonst gingen sie beim Löschen des Browserspeichers verloren)
const used = (p) => p.history?.length > 0 || p.friends?.length > 0 || !/^Spieler \d+$/.test(p.name ?? '');

/** Jedem genutzten Spieler ohne Code jetzt einen geben. Liefert true, wenn ein neuer Code dazukam. */
export async function ensureCodes(profiles) {
  if (creating) return false;
  creating = true;
  let made = false;
  try {
    for (const p of profiles ?? []) {
      if (p.cloud || !used(p)) continue;
      await createCloud(p); // offline: Fehler – beim nächsten Mal
      made = true;
    }
  } catch { /* Server nicht erreichbar */ }
  creating = false;
  return made;
}

/**
 * Nach dem Speichern: geänderte Spieler ein paar Sekunden später hochladen. Wer noch keinen Code hat
 * (Server war nicht erreichbar), bekommt jetzt einen; changed() speichert ihn dann am Gerät.
 */
export function syncProfiles(profiles, changed = () => {}) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (await ensureCodes(profiles)) changed();
    for (const p of profiles ?? []) {
      if (!p.cloud) continue;
      const json = JSON.stringify(publicData(p));
      if (sent.get(p.cloud) === json) continue;
      call(`/profile/${p.cloud}`, { data: JSON.parse(json) }).then(() => sent.set(p.cloud, json)).catch(() => {});
    }
  }, 3000);
}

/** Ein anonymes Ereignis an die Statistik (ohne zu warten, auch beim Schließen der Seite). */
export function sendEvent(event, params, lang) {
  try {
    fetch(`${API}/event`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ event, params, lang }) }).catch(() => {});
  } catch { /* offline */ }
}

// ---------- Teilen mit Freunden ----------
// Ein Spieler kann mehrere Links nur zum Lesen anlegen (z. B. „Mannschaft“, „Oma und Opa“) und jeden
// einzeln wieder ausschalten. Wer einen Link öffnet, trägt den Namen des Freundes selbst ein – der Name
// bleibt auf seinem Gerät. Welche Freunde man hat (nur die Links), wird mit dem eigenen Code gesichert.

const SHARE_LENGTH = 10;
/** Link-Kennung aus einem eingefügten Link oder der Kennung selbst; ungültig -> null. */
export function parseShare(s) {
  const raw = String(s ?? '').trim();
  const fromUrl = raw.match(/[?&]freund=([^&#\s]+)/i);
  const id = (fromUrl ? decodeURIComponent(fromUrl[1]) : raw).toUpperCase().replace(/[\s-]/g, '');
  return id.length === SHARE_LENGTH && [...id].every((c) => ID_CHARS.includes(c)) ? id : null;
}

/** Der Link, den man weitergibt: öffnet die App und fragt nach dem Namen des Freundes. */
export const shareUrl = (id) => `https://hockeyakademie.com/?freund=${id}`;

/** Zufallsnummer dieses Geräts (für die Zählung „wie viele Geräte nutzen den Link“), ohne Personenbezug. */
export function deviceId() {
  const s = store();
  let id = s?.getItem('hockeyskills.device');
  if (!id || !/^[a-z0-9]{12,32}$/.test(id)) {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => (b % 36).toString(36)).join('');
    try { s?.setItem('hockeyskills.device', id); } catch { /* privat: dann eben jedes Mal neu */ }
  }
  return id;
}

/** Eigene Links mit Zählung: [{ id, created, devices, week }]. */
export async function listShares(profile) {
  if (!profile.cloud) return [];
  return (await call(`/profile/${profile.cloud}/shares`)).shares ?? [];
}

/** Neuen Link anlegen; label („für wen“) bleibt auf diesem Gerät. */
export async function createShare(profile, label = '') {
  if (!profile.cloud) await createCloud(profile);
  const { id } = await call(`/profile/${profile.cloud}/shares`, {});
  if (label) profile.shareLabels = { ...profile.shareLabels, [id]: label.slice(0, 30) };
  return id;
}

/** Link ausschalten: Freunde mit diesem Link sehen danach nichts mehr. */
export async function deleteShare(profile, id) {
  await call(`/profile/${profile.cloud}/shares/${id}/delete`, {});
  if (profile.shareLabels) delete profile.shareLabels[id];
}

// Zuletzt geholter Stand je Freund (damit die Rangliste auch offline etwas zeigt)
const FRIEND_CACHE = 'hockeyskills.friends';
const readCache = () => { try { return JSON.parse(store()?.getItem(FRIEND_CACHE) || '{}'); } catch { return {}; } };
const writeCache = (c) => { try { store()?.setItem(FRIEND_CACHE, JSON.stringify(c)); } catch { /* voll oder privat */ } };

/** Was ein Freund zeigt (zuletzt geholt): { view, at } oder { gone: true } oder undefined. */
export const friendCache = (id) => readCache()[id];

/** Stand eines Freundes vom Server holen. Ausgeschaltet -> { gone: true }. */
export async function fetchFriend(id) {
  const cache = readCache();
  try {
    const { view } = await call(`/share/${id}?d=${deviceId()}`);
    cache[id] = { view, at: Date.now() };
  } catch (err) {
    if (err.status !== 410) throw err;
    cache[id] = { gone: true, at: Date.now() };
  }
  writeCache(cache);
  return cache[id];
}

/** Freund hinzufügen: Link-Kennung in der Liste (wird gesichert), Name nur auf diesem Gerät. */
export function addFriend(profile, id, name) {
  profile.friends = [...new Set([...(profile.friends ?? []), id])].slice(0, 50);
  profile.friendNames = { ...profile.friendNames, [id]: name.slice(0, 14) };
}

export function removeFriend(profile, id) {
  profile.friends = (profile.friends ?? []).filter((x) => x !== id);
  if (profile.friendNames) delete profile.friendNames[id];
}

/** Freunde aller Stände aktualisieren (still, ohne Fehler). Liefert true, wenn sich etwas geändert hat. */
export async function refreshFriends(profile) {
  let changed = false;
  await Promise.all((profile.friends ?? []).map(async (id) => {
    const before = JSON.stringify(friendCache(id)?.view ?? null);
    try { const now = await fetchFriend(id); if (JSON.stringify(now.view ?? null) !== before) changed = true; } catch { /* offline */ }
  }));
  return changed;
}
