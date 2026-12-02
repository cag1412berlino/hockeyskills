// Robins Vorstellung als Video (assets/coach/robin-intro.mp4, vor grünem Hintergrund gedreht).
// Das Grün wird beim Abspielen Bild für Bild herausgerechnet, sodass Robin frei vor dem Menü steht.
// Klappt das Abspielen nicht (z. B. Ton ohne vorherigen Klick gesperrt), meldet start() false –
// dann übernimmt die gezeichnete Figur mit den Sprachaufnahmen.

import { english } from './i18n.js';

export const INTRO_VIDEO = 'assets/coach/robin-intro.mp4';

/** Wann im Video welcher Satz beginnt (Sekunden) – für die Sprechblase. */
export const INTRO_CUES = [
  [0, 'Hey, ich bin Robin, Sportdirektor beim TC Blau-Weiss.'],
  [4.2, 'Wahrscheinlich kennst du mich schon vom Sehen auf der Anlage.'],
  [7.6, 'Wenn nicht, sag doch einfach mal Hallo und stell dich vor!'],
  [11.4, 'Nimm den Ball und leg ihn auf eine Übung.'],
  [14.3, "Und dann geht's los."],
  [16.1, 'Viel Spaß beim Trainieren!'],
];

/**
 * Grün herausrechnen (RGBA, wird verändert): Kräftiges Grün wird durchsichtig, Kanten weich, und
 * grüner Schimmer an Haaren und Jacke wird entfernt.
 */
export function keyGreen(data) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const over = g - Math.max(r, b);
    if (over > 60 && g > 90) { data[i + 3] = 0; continue; }
    if (over > 18) {
      data[i + 3] = Math.round(255 * (1 - (over - 18) / 42));
      data[i + 1] = Math.max(r, b); // Grünschimmer weg
    }
  }
}

export class IntroVideo {
  constructor() {
    this.video = Object.assign(document.createElement('video'), { src: INTRO_VIDEO, playsInline: true, preload: 'auto' });
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.lastTime = -1;
    this.failed = false;
  }

  /** Startet das Video mit Ton. Liefert ein Promise mit true (läuft) oder false (geht nicht). */
  start() {
    this.video.muted = english; // Englisch: Robin spricht deutsch – stumm, nur die Sprechblase
    return this.video.play().then(() => true).catch(() => { this.failed = true; return false; });
  }

  get playing() { return !this.failed && !this.video.ended && this.video.readyState >= 2; }
  get done() { return this.failed || this.video.ended; }

  /** Der Satz, der gerade gesprochen wird. */
  caption() {
    const t = this.video.currentTime;
    let line = INTRO_CUES[0][1];
    for (const [at, s] of INTRO_CUES) if (t >= at) line = s;
    return line;
  }

  /** Aktuelles Bild, freigestellt (Leinwand), oder null. */
  frame() {
    const v = this.video;
    if (v.readyState < 2 || !v.videoWidth) return null;
    if (v.currentTime !== this.lastTime) {
      this.lastTime = v.currentTime;
      if (this.canvas.width !== v.videoWidth) { this.canvas.width = v.videoWidth; this.canvas.height = v.videoHeight; }
      this.ctx.drawImage(v, 0, 0);
      const px = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
      keyGreen(px.data);
      this.ctx.putImageData(px, 0, 0);
    }
    return this.canvas;
  }

  stop() { this.video.pause(); }
}
