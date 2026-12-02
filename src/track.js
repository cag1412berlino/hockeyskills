// Nutzungsstatistik über Google Analytics 4 – nur nach ausdrücklicher Zustimmung.
// Gezählt wird, welche Übungen wie oft und wie lange gespielt werden. Es werden NIE Namen,
// Kamerabilder oder andere persönliche Angaben gesendet, nur Übung, Stufe, Modus und Ergebnis.
// GA4 wird direkt geladen (gtag.js), damit jedes Ereignis ohne Einrichtung im Tag Manager ankommt.
const GA_ID = 'G-7EJX42YC0Z'; // Property „hockeyacademy“, Webstream 16458135442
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
  if (typeof window !== 'undefined') window[`ga-disable-${GA_ID}`] = !yes; // Widerruf stoppt sofort
  if (yes) loadTag();
}

/** Lädt Google Analytics (nur mit Zustimmung, nur einmal). */
export function loadTag() {
  if (loaded || consent() !== 'yes' || typeof document === 'undefined') return;
  loaded = true;
  window[`ga-disable-${GA_ID}`] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // gtag erwartet genau das arguments-Objekt
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(s);
}

/** Ein Ereignis melden, z. B. track('game_start', { game_id: 'slalom', level: 2 }). Ohne Zustimmung: nichts. */
export function track(event, params = {}) {
  if (consent() !== 'yes' || typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', event, params);
}
