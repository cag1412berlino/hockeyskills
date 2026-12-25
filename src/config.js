// Einstellungen, Kalibrierung und Bestwerte – im Browser gespeichert.
import { BALL_PRESETS } from './tracker.js';
import { newProfile, completeProfile } from './profile.js';

const KEY = 'hockeyskills.v1';

const defaults = () => ({
  cameraId: null,
  ball: { preset: 'yellow', ...BALL_PRESETS.yellow }, // empfohlen: gelber Ball
  fieldShape: 'full',   // 'full' = ganze Projektionsfläche (Standard), 'square' = Quadrat in der Mitte
  speed: 1,             // Tempo: 0 = langsam, 1 = normal, 2 = schnell
  fieldMeters: 2,       // tatsächliche Kantenlänge des projizierten Felds in Metern
  latency: 0,           // Vorhalt in Millisekunden gegen die Verzögerung von Kamera und Beamer
  dim: 0,               // Projektion abdunkeln, 0 bis 0.6
  rotation: 0,          // Bild drehen: 0, 90, 180 oder 270 Grad (startet immer bei 0)
  muted: false,
  calib: null,          // { H, aspect, error }
  profiles: [],         // Spielerprofile mit Bestwerten, Rang und Abzeichen
  current: null,        // id des aktiven Profils
  voice: true,          // Sprachansagen
  music: true,          // Hintergrundmusik
  figures: 'classic',   // Figuren im Spiel: 'classic' = Kugeln und Sterne, 'garden' = verspielt (Blumen, Schmetterlinge, Regenbogen)
  skin: 'club',         // Aussehen: 'club' = Blau-Weiss-Vereinsdesign, 'classic' = bunte Themenwelten
  theme: 'auto',        // Themenwelt (nur Skin 'classic'): 'auto' wechselt je Runde
  demos: true,          // neue Übungen kurz vormachen
  autoFullscreen: true, // beim Start des Spiels in den Vollbildmodus
  trail: false,         // Ballschweif (weiß) – aus, weil er die Ballerkennung stören kann
  coach: 'farbe',       // Robin am Feldrand: 'farbe', 'kontrast' (schwarz-weiß) oder 'aus' – falls die Kamera ihn für den Ball hält
  inverted: true,       // weißer Modus (Standard): heller Boden, dunkle Figuren; false = dunkler Modus
  board: 'full',        // Über Bande: wie breit die Bande am oberen Rand ist (full, two3, half, third)
  custom: null,         // eigenes Training: { ids: [...], seconds }
  pairKid: 'aus',       // Zu zweit: Seite, auf der ein Kind steht (größere Ziele, mehr Zeit): 'aus', 'links', 'rechts'
  pairPartner: null,    // Zu zweit: Mitspieler (id eines Spielers oder null = Gast)
  pairBest: {},         // Zu zweit: bestes Paar je Übung { [id]: { names, score, day } } – bleibt auf diesem Gerät
});

function load() {
  try {
    return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return defaults();
  }
}

export const config = load();

// Die Drehung beginnt bei jedem Start bei 0 Grad. Sie gilt nur für die laufende Sitzung,
// damit ein versehentlicher Druck auf die Taste R nicht dauerhaft hängen bleibt.
config.rotation = 0;

// Einmalig: Das Spiel nutzt jetzt standardmäßig die ganze Breite der Projektion.
if (!config.wideDefault) {
  config.fieldShape = 'full';
  config.wideDefault = true;
}

// Einmalig: Das Vereinsdesign ist jetzt der Standard (kontrastreicher auf dem Beamer).
// Wer lieber die bunten Welten möchte, stellt es in den Einstellungen zurück.
if (!config.clubDefault) {
  config.skin = 'club';
  config.clubDefault = true;
}
// Vorerst gibt es nur das Vereinsdesign (die bunten Themenwelten sind in index.html auskommentiert).
config.skin = 'club';

// Einmalig: Der weiße Modus ist jetzt der Standard. Die Ballfarbe wird je Modus gemerkt – wie beim
// Umschalten in der Einrichtung: die bisherige gilt für den dunklen Modus, eine schon gelernte für den weißen.
if (!config.whiteDefault) {
  if (!config.inverted) {
    config.ballDark = { ...config.ball };
    if (config.ballLight) config.ball = { ...config.ballLight };
    config.inverted = true;
  }
  config.whiteDefault = true;
}

// Einmalig (v286): Immer der weiße Modus – auch wer bisher (oft vom Selbst-Check) auf dunkel stand,
// kommt zurück auf weiß. Die Ballfarbe für den dunklen Modus bleibt gemerkt.
if (!config.whiteAlways) {
  if (!config.inverted) {
    config.ballDark = { ...config.ball };
    if (config.ballLight) config.ball = { ...config.ballLight };
    config.inverted = true;
  }
  config.whiteAlways = true;
}

// Gespeicherte Profile auf den aktuellen Stand bringen.
config.profiles = (Array.isArray(config.profiles) ? config.profiles : []).map(completeProfile);

// Mindestens ein Profil muss es geben. Bestwerte aus älteren Fassungen wandern ins erste Profil.
if (!config.profiles.length) {
  const first = newProfile('Spieler 1');
  if (config.highscores) first.highscores = config.highscores;
  config.profiles.push(first);
}
delete config.highscores;
if (!config.profiles.some((p) => p.id === config.current)) config.current = config.profiles[0].id;

/** Das aktive Spielerprofil. */
export function currentProfile() {
  return config.profiles.find((p) => p.id === config.current) ?? config.profiles[0];
}

/** Wird nach jedem Speichern aufgerufen (z. B. Abgleich mit dem Server, siehe cloud.js). */
export const afterSave = new Set();

export function saveConfig() {
  try {
    localStorage.setItem(KEY, JSON.stringify(config));
  } catch {
    // Speichern nicht möglich (z. B. privates Fenster) – dann eben ohne.
  }
  for (const f of afterSave) f(config);
}

/**
 * Vereinsfarben Blau-Weiss für Menü, Rahmen und Anzeigen: vier Blautöne von Königsblau bis Hellblau.
 * Die Spielwelten bringen eigene, bunte Farben mit (siehe themes.js).
 */
export const BRAND = {
  name: 'TC Blau-Weiss Hockey Akademie',
  club: 'TC Blau-Weiss 1899',
  palette: ['hsl(212 90% 55%)', 'hsl(196 90% 55%)', 'hsl(226 90% 62%)', 'hsl(204 90% 72%)'],
};

export function paletteFor() {
  return BRAND.palette;
}
