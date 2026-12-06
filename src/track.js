// Anonyme Nutzungsstatistik auf dem eigenen Server (api/server.js auf Hetzner, SQLite), nicht bei Google:
// welche Übungen wie oft und wie lange gespielt werden, Ballkontakte, Sterne. Es werden NIE Namen,
// Alter, Kamerabilder oder andere persönliche Angaben gesendet. Die Gesamtzahlen zeigt die interne Seite counter.html (mit PIN).
import { sendEvent } from './cloud.js';
import { lang } from './i18n.js';

/** Ein Ereignis melden, z. B. track('game_end', { game_id: 'slalom', level: 2 }). */
export function track(event, params = {}) {
  if (typeof window === 'undefined') return;
  sendEvent(event, params, lang);
}
