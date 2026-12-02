// Nutzungsstatistik über den Google Tag Manager – nur nach ausdrücklicher Zustimmung.
// Gezählt wird, welche Übungen wie oft und wie lange gespielt werden. Es werden NIE Namen,
// Kamerabilder oder andere persönliche Angaben gesendet, nur Übung, Stufe, Modus und Ergebnis.
const GTM_ID = 'GTM-MXKK3K35';
const KEY = 'hockeyskills.analytics'; // 'yes' | 'no' (fehlt = noch nicht gefragt)
let loaded = false;

const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** Zustimmung: 'yes', 'no' oder null (noch nicht gefragt). */
export function consent() {
  const v = store()?.getItem(KEY);
  return v === 'yes' || v === 'no' ? v : null;
}

export function setConsent(yes) {
  try { store()?.setItem(KEY, yes ? 'yes' : 'no'); } catch { /* privates Fenster */ }
  if (yes) loadTag();
}

/** Lädt den Tag Manager (nur mit Zustimmung, nur einmal). */
export function loadTag() {
  if (loaded || consent() !== 'yes' || typeof document === 'undefined') return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // gtag erwartet genau das arguments-Objekt
  window.gtag('js', new Date());
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.append(s);
}

/** Ein Ereignis melden, z. B. track('game_start', { game_id: 'slalom', level: 2 }). Ohne Zustimmung: nichts. */
export function track(event, params = {}) {
  if (consent() !== 'yes' || typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}
