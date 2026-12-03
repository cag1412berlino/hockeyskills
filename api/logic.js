// Regeln des Vereinsservers, ohne Datenbank (darum auch ohne Server testbar):
// Codes für gespeicherte Spieler, welche Ereignisse gezählt werden und was von einem Spieler
// gespeichert wird – nie der Name, das Alter oder die Rückennummer.
import { randomInt } from 'node:crypto';

/** Zeichen für Codes: ohne 0/O, 1/I/L – die verwechselt man beim Abschreiben. */
export const ID_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const ID_LENGTH = 6;

export function newId(rand = randomInt) {
  let id = '';
  for (let i = 0; i < ID_LENGTH; i++) id += ID_CHARS[rand(ID_CHARS.length)];
  return id;
}

/** Eingegebenen Code aufräumen ("k7m 2qx" -> "K7M2QX"); ungültig -> null. */
export function normalizeId(s) {
  const id = String(s ?? '').toUpperCase().replace(/[\s-]/g, '');
  return id.length === ID_LENGTH && [...id].every((c) => ID_CHARS.includes(c)) ? id : null;
}

/** Diese Angaben eines Spielers bleiben immer auf dem Gerät. */
export const PRIVATE_FIELDS = ['name', 'birthYear', 'number', 'id', 'cloud'];

/** Spielerdaten für den Server: ohne persönliche Angaben. Ungültig oder zu groß -> null. */
export function cleanProfile(data, maxBytes = 400_000) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const copy = { ...data };
  for (const k of PRIVATE_FIELDS) delete copy[k];
  const json = JSON.stringify(copy);
  return json.length <= maxBytes ? json : null;
}

/** Gezählte Ereignisse (wie bisher an Google Analytics, jetzt an den eigenen Server). */
export const EVENTS = new Set([
  'app_open', 'game_start', 'game_end', 'game_exit', 'game_result', 'badge_earned', 'rank_up',
  'training_start', 'training_end', 'duel_start',
]);

const int = (v, max) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.round(Number(v)))) : null);
const word = (v, max = 40) => (typeof v === 'string' && /^[\w.-]{1,40}$/.test(v) ? v.slice(0, max) : null);

/** Ereignis prüfen und auf feste Spalten bringen; unbekannt -> null. */
export function cleanEvent(body) {
  const e = body && typeof body === 'object' ? body : {};
  if (!EVENTS.has(e.event)) return null;
  const p = e.params && typeof e.params === 'object' ? e.params : {};
  return {
    event: e.event,
    game: word(p.game_id),
    level: int(p.level, 9),
    mode: word(p.mode, 12),
    practice: p.practice ? 1 : 0,
    seconds: int(p.seconds, 3600),
    score: int(p.score, 10_000_000),
    touches: int(p.touches, 100_000),
    stars: int(p.stars, 3),
    badge: word(p.badge_id),
    version: int(p.version ?? e.version, 100_000),
    lang: word(e.lang, 5),
  };
}

/** Einfache Bremse je Adresse: höchstens max Anfragen je Stunde und Art. */
export class Limiter {
  constructor() { this.hits = new Map(); }
  allow(key, max, now = Date.now()) {
    const hour = Math.floor(now / 3_600_000);
    const k = `${hour}:${key}`;
    const n = (this.hits.get(k) ?? 0) + 1;
    this.hits.set(k, n);
    if (this.hits.size > 50_000) for (const old of this.hits.keys()) if (!old.startsWith(`${hour}:`)) this.hits.delete(old);
    return n <= max;
  }
}
