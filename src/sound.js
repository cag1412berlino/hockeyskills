// Soundeffekte, direkt im Browser erzeugt (keine Audiodateien nötig).
import { english, tr } from './i18n.js';
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Muss einmal nach einem Klick oder Tastendruck aufgerufen werden. */
  resume() {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, { type = 'sine', vol = 0.2, delay = 0, slideTo = null } = {}) {
    const ac = this.ctx;
    if (!ac || ac.state !== 'running' || this.muted) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  select() { this.tone(660, 0.12, { type: 'triangle' }); this.tone(990, 0.15, { type: 'triangle', delay: 0.08 }); }
  blip() { this.tone(1200, 0.05, { type: 'square', vol: 0.06 }); }
  tick() { this.tone(440, 0.12, { type: 'square', vol: 0.12 }); }
  go() { this.tone(880, 0.4, { type: 'square', vol: 0.15 }); }
  /** Treffer; step erhöht den Ton bei Serien. */
  pop(step = 0) { this.tone(500 + step * 70, 0.16, { type: 'triangle', vol: 0.3, slideTo: 1200 + step * 100 }); }
  /** Streak erreicht: aufsteigende Töne, je höher die Stufe, desto höher. */
  streak(level = 2) { [0, 4, 7, 12].forEach((n, i) => this.tone(440 * 2 ** ((n + level * 2) / 12), 0.14, { type: 'square', vol: 0.12, delay: i * 0.06 })); }
  /** Das Spiel wird schwieriger. */
  stage() { this.tone(330, 0.12, { type: 'sawtooth', vol: 0.12 }); this.tone(660, 0.25, { type: 'sawtooth', vol: 0.12, delay: 0.1 }); }
  /** Extra eingesammelt. */
  power() { this.tone(520, 0.3, { type: 'sine', vol: 0.25, slideTo: 1560 }); }
  bad() { this.tone(180, 0.35, { type: 'sawtooth', vol: 0.2, slideTo: 70 }); }
  /** Abzeichen freigeschaltet: Trommelwirbel, aufsteigende Fanfare, voller Schlussakkord, Glitzern. */
  unlock() {
    for (let i = 0; i < 10; i++) this.tone(110 + i * 6, 0.05, { type: 'square', vol: 0.06 + i * 0.01, delay: i * 0.045 });
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.18, { type: 'square', vol: 0.16, delay: 0.5 + i * 0.1 }));
    [523, 659, 784, 1047, 1319].forEach((f) => this.tone(f, 1.1, { type: 'triangle', vol: 0.16, delay: 0.95 }));
    this.tone(262, 1.2, { type: 'sawtooth', vol: 0.1, delay: 0.95 });
    [2093, 2637, 3136, 2637, 3520].forEach((f, i) => this.tone(f, 0.12, { type: 'sine', vol: 0.07, delay: 1.2 + i * 0.09 }));
  }
  /** Schatzkiste: landet mit dumpfem Plumps. */
  thud() { this.tone(130, 0.22, { type: 'sine', vol: 0.45, slideTo: 45 }); this.tone(70, 0.18, { type: 'triangle', vol: 0.3 }); }
  /** Schatzkiste: etwas klopft von innen (i = wievieltes Mal, wird höher und lauter). */
  knock(i = 0) { this.tone(260 + i * 90, 0.07, { type: 'square', vol: 0.12 + i * 0.03 }); this.tone(180 + i * 60, 0.09, { type: 'triangle', vol: 0.2, delay: 0.05 }); }
  /** Fundstück erscheint: Glitzern, je seltener, desto prächtiger (rarity 1…4). */
  treasure(rarity = 1) {
    const base = [0, 523, 587, 659, 784][rarity] ?? 523;
    const steps = [0, 4, 7, 12, 16, 19, 24].slice(0, 3 + rarity);
    steps.forEach((n, i) => this.tone(base * 2 ** (n / 12), 0.22, { type: 'triangle', vol: 0.2, delay: i * 0.07 }));
    if (rarity >= 3) [0, 4, 7, 12].forEach((n) => this.tone(base * 2 ** (n / 12), 1.2, { type: 'triangle', vol: 0.12, delay: steps.length * 0.07 }));
    if (rarity === 4) [2093, 2637, 3136, 3520, 4186].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', vol: 0.08, delay: 0.6 + i * 0.08 }));
  }
  /** Knall beim Einschlag eines Abzeichens: tiefer Wumms und Rauschen. */
  boom() {
    const ac = this.ctx;
    if (!ac || ac.state !== 'running' || this.muted) return;
    this.tone(150, 0.6, { type: 'sine', vol: 0.5, slideTo: 40 });
    this.tone(90, 0.5, { type: 'triangle', vol: 0.35, slideTo: 30 });
    const len = Math.floor(ac.sampleRate * 0.7);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    gain.gain.value = 0.35;
    src.buffer = buf;
    src.connect(gain).connect(ac.destination);
    src.start();
  }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.25, delay: i * 0.13 })); }
  end() { this.tone(440, 0.2, { type: 'triangle' }); this.tone(330, 0.35, { type: 'triangle', delay: 0.18 }); }
}

/** Zerlegt eine Ansage in Sätze. Jeder Satz hat seine eigene Aufnahme (siehe tools/stimme.js). */
export function sentences(text) {
  return String(tr(text) ?? '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean);
}

/** Schlüssel eines Bausteins: ohne Punkt, Komma oder Doppelpunkt am Ende ("Slalom." = "Slalom"). */
export const pieceKey = (s) => s.trim().replace(/[.,:;]+$/, '').trim();

/** Teilt einen Satz an Doppelpunkt und Komma in Bausteine ("Nächste Übung: Slalom." → zwei Teile). */
export const pieces = (sentence) => sentence.split(/(?<=[:,])\s+/).map(pieceKey).filter(Boolean);

/**
 * Welche Aufnahmen eine Ansage braucht: je Satz die Aufnahme des ganzen Satzes, sonst die seiner
 * Bausteine. Was keine Aufnahme hat, wird übersprungen. lines = Text -> Dateiname.
 */
export function plan(text, lines) {
  const find = (s) => lines[s] ?? lines[pieceKey(s)] ?? lines[`${pieceKey(s)}.`];
  const files = [];
  for (const s of sentences(text)) {
    const whole = find(s);
    if (whole) { files.push(whole); continue; }
    for (const part of pieces(s)) {
      const f = find(part);
      if (f) files.push(f);
    }
  }
  return files;
}

/**
 * Sprachansagen für Kinder, die noch nicht lesen: nur fertige Aufnahmen aus assets/stimme/
 * (erzeugt mit tools/stimme.js). Eine Vorlesestimme des Browsers gibt es nicht mehr – was nicht
 * aufgenommen ist, wird nicht gesagt. Deshalb kommen in Ansagen keine Namen und Zahlen vor.
 *
 * Browser spielen Ton oft erst nach einem Tippen oder Klick ab (vor allem Safari auf iPad und Mac).
 * Deshalb gibt es EIN Abspiel-Element, das beim ersten Tippen freigeschaltet wird (unlock()).
 * Sperrt der Browser trotzdem, merkt sich die Stimme die Ansage, meldet es über onBlocked und
 * spielt sie beim nächsten Tippen nach.
 */
export class Voice {
  // Englisch: eigene Aufnahmen unter assets/stimme/en/ – solange es die nicht gibt, bleibt Robin stumm
  constructor(base = english ? 'assets/stimme/en/' : 'assets/stimme/') {
    this.enabled = true;
    this.base = base;
    this.lines = {}; // Satz -> Dateiname
    this.audio = null;   // das eine Abspiel-Element (wird wiederverwendet)
    this.turn = 0;
    this.playing = false;
    this.blocked = false; // Browser hat den Ton gesperrt – wartet auf ein Tippen
    this.pending = null;  // Ansage, die wegen der Sperre noch aussteht
    this.onBlocked = () => {};
    if (typeof fetch === 'function') {
      fetch(base + 'index.json').then((r) => (r.ok ? r.json() : {})).then((l) => { this.lines = l; }).catch(() => {});
    }
  }

  /** Läuft gerade eine Ansage? */
  get busy() { return this.playing && !!this.audio && !this.audio.paused && !this.audio.ended; }

  stop() {
    this.turn++;
    const done = this.done;
    this.done = null;
    done?.(); // wer auf die alte Ansage wartet, darf weiter
    this.playing = false;
    this.pending = null;
    this.audio?.pause();
  }

  element() {
    this.audio ??= new Audio();
    return this.audio;
  }

  /**
   * Bei jedem Tippen, Klick oder Tastendruck aufrufen: schaltet das Abspiel-Element frei (mit einer
   * stillen Datei) und spielt eine wegen der Sperre ausgefallene Ansage nach.
   */
  unlock() {
    if (typeof Audio === 'undefined') return;
    if (this.pending) {
      const files = this.pending;
      this.pending = null;
      this.blocked = false;
      this.play(files);
      return;
    }
    if (this.unlocked || this.playing) return;
    const a = this.element();
    a.onended = a.onerror = null;
    a.src = 'assets/stilles.mp3';
    a.play().then(() => { this.unlocked = true; this.blocked = false; }).catch(() => {});
  }

  /**
   * Spricht text. Liefert ein Versprechen, das sich erfüllt, wenn die Ansage zu Ende ist – oder
   * abgebrochen wurde. Ohne Ton (aus, gesperrt, keine Aufnahme) wartet es ungefähr so lange, wie
   * das Sprechen gedauert hätte, damit Abläufe, die auf die Ansage warten, im selben Takt bleiben.
   */
  say(text) {
    const guess = () => new Promise((res) => setTimeout(res, Math.min(9, 0.4 + String(text ?? '').length * 0.06) * 1000));
    if (!this.enabled) return guess();
    this.stop(); // Neues ist wichtiger als Altes
    const files = plan(tr(text), this.lines);
    if (!files.length || typeof Audio === 'undefined') return guess();
    return new Promise((res) => this.play(files, res));
  }

  /** Spielt die Aufnahmen nacheinander ab (alle im selben Element). */
  play(files, finished = () => {}) {
    const turn = this.turn;
    let called = false;
    const done = () => { if (!called) { called = true; if (this.done === done) this.done = null; finished(); } };
    this.done = done;
    const a = this.element();
    this.playing = true;
    const next = (i) => {
      if (turn !== this.turn) return undefined;
      if (i >= files.length) { this.playing = false; return done(); }
      a.onended = () => next(i + 1);
      a.onerror = () => next(i + 1);
      a.src = this.base + files[i];
      a.play().catch((err) => {
        if (turn !== this.turn) return;
        if (err?.name === 'NotAllowedError') {
          // gesperrt: beim nächsten Tippen nachholen
          this.playing = false;
          this.blocked = true;
          this.pending = files.slice(i);
          this.onBlocked();
          setTimeout(done, files.slice(i).length * 2200); // gesperrt: ungefähr im Takt weiter
        } else next(i + 1);
      });
    };
    next(0);
  }
}

// Vier Takte Begleitung: Grundton je Takt und die Töne, aus denen die Melodie gewürfelt wird.
const BARS = [
  { root: 110, tones: [220, 262, 330, 392] },   // a-Moll
  { root: 87.3, tones: [175, 220, 262, 349] },  // F-Dur
  { root: 130.8, tones: [262, 330, 392, 523] }, // C-Dur
  { root: 98, tones: [196, 247, 294, 392] },    // G-Dur
];

/**
 * Leise Hintergrundmusik, im Browser erzeugt. Mit der Serie (intensity 1 bis 4) wird sie
 * schneller und bekommt mehr Stimmen: erst Bass, dann Melodie, dann Schlagwerk.
 */
export class Music {
  constructor(sound) {
    this.sound = sound;
    this.enabled = true;
    this.level = 1;
    this.timer = null;
    this.step = 0;
    this.nextAt = 0;
  }

  intensity(n) {
    this.level = n;
  }

  start() {
    const ac = this.sound.ctx;
    if (this.timer || !this.enabled || !ac) return;
    this.step = 0;
    this.nextAt = ac.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 80);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  /** Plant die Töne der nächsten Viertelsekunde vor. */
  schedule() {
    const ac = this.sound.ctx;
    if (!ac || ac.state !== 'running') return;
    while (this.nextAt < ac.currentTime + 0.25) {
      const beat = 60 / (96 + this.level * 9) / 2; // Achtelnoten
      const bar = BARS[Math.floor(this.step / 8) % BARS.length];
      const i = this.step % 8;
      const delay = Math.max(0, this.nextAt - ac.currentTime);
      if (i % 4 === 0) this.sound.tone(bar.root, beat * 3, { type: 'triangle', vol: 0.09, delay });
      if (this.level >= 2 || i % 2 === 0) {
        this.sound.tone(bar.tones[(i * 3 + Math.floor(this.step / 8)) % 4], beat * 0.9, { type: 'sine', vol: 0.035, delay });
      }
      if (this.level >= 3 && i % 2 === 1) this.sound.tone(1800, 0.03, { type: 'square', vol: 0.012, delay });
      this.nextAt += beat;
      this.step++;
    }
  }
}
