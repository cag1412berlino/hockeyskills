// Anonyme Nutzungsstatistik – nur nach ausdrücklicher Zustimmung. Gezählt wird auf dem eigenen
// Vereinsserver (api/server.js, MySQL), nicht mehr bei Google: welche Übungen wie oft und wie lange
// gespielt werden, Ballkontakte, Sterne. Es werden NIE Namen, Kamerabilder oder andere persönliche
// Angaben gesendet. Die Zahlen für alle zeigt statistik.html.
import { sendEvent } from './cloud.js';
import { lang } from './i18n.js';

const KEY = 'hockeyskills.analytics'; // 'yes' | 'no' (fehlt = noch nicht gefragt)
const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** Zustimmung: 'yes', 'no' oder null (noch nicht gefragt). */
export function consent() {
  const v = store()?.getItem(KEY);
  return v === 'yes' || v === 'no' ? v : null;
}

export function setConsent(yes) {
  try { store()?.setItem(KEY, yes ? 'yes' : 'no'); } catch { /* privates Fenster */ }
}

/** Früher: Google Analytics laden. Bleibt, damit main.js unverändert aufrufen kann – lädt nichts mehr. */
export function loadTag() {}

/** Ein Ereignis melden, z. B. track('game_end', { game_id: 'slalom', level: 2 }). Ohne Zustimmung: nichts. */
export function track(event, params = {}) {
  if (consent() !== 'yes' || typeof window === 'undefined') return;
  sendEvent(event, params, lang);
}
