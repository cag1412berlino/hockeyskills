// Vereinsserver (api/server.js, MySQL): anonyme Statistik und – nur wenn man es beim Start wählt –
// die Spieldaten eines Spielers unter einem Code. Der Code ist der Login: Wer ihn eingibt, holt
// Punkte, Sterne, Abzeichen und Verlauf auf jedes Gerät zurück. Name, Alter und Rückennummer
// werden NIE gesendet; sie bleiben auf dem Gerät (beim Zurückholen gibt man den Namen neu ein).
// Ist der Server nicht erreichbar, läuft alles wie bisher auf dem Gerät weiter.
import { completeProfile } from './profile.js';

const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
/** Adresse des Servers; zum Testen mit localStorage 'hockeyskills.api' umstellbar. */
export const API = store()?.getItem('hockeyskills.api') || 'https://api.hockeyakademie.com/api';

/** Wie in api/logic.js: Zeichen ohne 0/O und 1/I/L, sechs Stellen. */
const ID_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const PRIVATE_FIELDS = ['name', 'birthYear', 'number', 'id', 'cloud'];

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
/** Nach dem Speichern: geänderte Spieler mit Code ein paar Sekunden später hochladen. */
export function syncProfiles(profiles) {
  clearTimeout(timer);
  timer = setTimeout(() => {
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
