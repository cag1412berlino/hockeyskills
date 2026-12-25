// Startpunkt: verbindet Einrichtungsseite, Kamera, Ballerkennung und Kalibrierung mit der App.
import { english, lang, setLang, tr } from './i18n.js'; // zuerst: Sprache wählen (Englisch übersetzt beim Anzeigen)
import { config, saveConfig, BRAND, afterSave } from './config.js';
import { createCloud, restoreCloud, syncProfiles, ensureCodes, formatCode, parseShare } from './cloud.js';
import { Engine, setFieldMeters, BALL_RADIUS, BALL_REAL } from './engine.js';
import { BallTracker, BALL_PRESETS, mergeColors } from './tracker.js';
import { Camera } from './camera.js';
import { SimCamera } from './simcam.js';
import { Sound, Voice, Music } from './sound.js';
import { applyHomography, invertHomography } from './homography.js';
import { STICKS, fieldMetersFromStick } from './setup/stick.js';
import { autoCalibrate, manualCalibrate, toGray, calibOk } from './calibration.js';
import { createApp } from './app.js';
import { MenuScene } from './scenes.js';
import { THEMES, THEME_IDS, randomTheme, setBallHue, setClubLogo } from './themes.js';
import { theme } from './draw.js';
import { MOTIFS, randomMotif } from './characters.js';
import { initWelcome } from './welcome.js';
import { coachFigure } from './coachfigure.js';
import { Distractors, decide, inRect, floorStats, floorAdvice } from './selfcheck.js';
import { VERSION, CHANGELOG, versionTime } from './version.js';
import { track } from './track.js';
import { parseMatches } from './matches.js';
import { preloadSprites } from './sprites.js';
import { initTabs, confetti } from './setupui.js';
import { initPlayersPanel } from './setup/players.js';
import { initTrainingPanel } from './setup/training.js';
import { startHowTo } from './howto.js';
import { Recorder, saveSnapshot, MAX_SECONDS } from './recorder.js';
import { RecognitionTest, STILL_SECONDS, MOVE_SECONDS } from './trackingtest.js';
import { offlineSupported, saveOffline, lastSaved, refreshOffline } from './offline.js';
import { browserInfo, browserWarning, isMac, isLogitech, brightness, cameraAdvice } from './hints.js';

const $ = (s) => document.querySelector(s);
const SIM = new URLSearchParams(location.search).has('sim');

const stage = $('#stage');
const video = $('#cam');
const setupEl = $('#setup');
const preview = $('#preview');
const debugEl = $('#debug');

const sound = new Sound();
const voice = new Voice();
const music = new Music(sound);
const engine = new Engine(stage, config);
// Farbigkeit des Vereinsbilds merken (wird bei schwieriger Ballerkennung automatisch blasser)
engine.onBackdropColor = (v) => { config.backdropColor = v; saveConfig(); };
const tracker = new BallTracker();
const camera = new Camera(video);
const mouse = { x: 0, y: 0, inside: false };

let sim = null;
let source = null;      // Bildquelle für die Ballerkennung (Video oder simulierte Kamera)
let mode = 'camera';    // 'camera' oder 'mouse'
let detection = null;   // letzte Ballposition im Kamerabild
let detectionAt = 0;    // wann sie erkannt wurde (alte Treffer zählen nicht, z. B. wenn die Kamera hängt)
let lastVideoTime = -1;
let cancelCalibration = null;
let calibrating = false;
let fakeColor = null;   // Farbe des Test-Balls, wie die Kamera sie sieht (wird beim Einschalten gelernt)
let fakeBall = false;   // Test-Ball: Maus malt einen Ball, den die Kamera filmt
const recorder = new Recorder();
let recognition = null; // laufender Erkennungstest oder null
let lastTrackTime = 0;
const recent = [];      // die letzten Kamerabilder: Ball erkannt oder nicht (für die Erkennungsquote)
const fps = { frames: 0, tracked: 0, since: performance.now(), render: 0, camera: 0, work: 0 };

// ---------- Die App: Navigation, Abrechnung, Training (siehe app.js) ----------

const app = createApp({ engine, sound, voice, music, onPlayerChange: () => refreshSetup() });
let startTraining = () => {};
const trainingPanel = initTrainingPanel({ config, saveConfig, start: (plan, mouse) => startTraining(plan, mouse) });
showBrowserWarning();
const playersPanel = initPlayersPanel({ app, config, saveConfig, refreshSetup: () => refreshSetup(), setMessage: (m) => setMessage(m), brand: BRAND, restorePlayer: (c, n) => restorePlayer(c, n) });
window.hockey = app; // zum Ausprobieren in der Browser-Konsole

// Übungsmodus: Mit der Maus als Ball, mit dem gemalten Test-Ball oder mit der simulierten Kamera
// wird nichts gewertet. Punkte, Rekorde, Abzeichen und Ranglisten gibt es nur mit echtem Ball.
/** Welt, die jetzt gezeigt wird: im Vereinsdesign Blau-Weiss, sonst die gewählte oder eine zufällige. */
const worldNow = () => (config.skin === 'club' ? 'club' : config.theme === 'auto' ? randomTheme() : config.theme);
const practiceNow = () => mode === 'mouse' || fakeBall || !!sim;
// Wer während einer Runde in den Übungsmodus wechselt (z. B. Test-Ball mit B), bekommt die ganze Runde nicht gewertet.
let tainted = false;
app.practice = () => tainted || practiceNow();
app.freshRound = () => { tainted = practiceNow(); };
engine.note = () => (setupEl.hidden && app.practice() ? 'Übungsmodus – Punkte zählen nicht' : null);

// ---------- Ballposition ----------

stage.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / window.innerWidth;
  mouse.y = e.clientY / window.innerHeight;
  mouse.inside = true;
});
stage.addEventListener('pointerleave', () => { mouse.inside = false; });

engine.ballProvider = () => {
  if (mode === 'mouse') return mouse.inside ? mouse : null;
  if (!detection || !config.calib || performance.now() - detectionAt > 400) return null;
  return { ...applyHomography(config.calib.H, detection.x, detection.y), at: detectionAt };
};

/** Sagt der Ballsuche, wo das Spielfeld im Kamerabild liegt (mit etwas Rand). */
function updateRegion() {
  const back = config.calib && invertHomography(config.calib.H);
  if (!back) return tracker.setRegion(null);
  const c = engine.fieldCorners();
  const mx = (c[0].x + c[2].x) / 2, my = (c[0].y + c[2].y) / 2;
  // mit gut 15 % Rand: Ein Ball knapp außerhalb des Felds wird weiter verfolgt
  tracker.setRegion(c.map((p) => applyHomography(back, mx + (p.x - mx) * 1.16, my + (p.y - my) * 1.16)));
  // Ballgröße im Kamerabild: ein Balldurchmesser in der Feldmitte, zurückgerechnet ins Kamerabild
  // (mit der echten Feldgröße – nicht mit dem auf kleinen Feldern verkleinerten BALL_RADIUS)
  const r = (BALL_REAL * engine.field.scale) / engine.canvas.width;
  tracker.setBallSize([applyHomography(back, mx - r, my), applyHomography(back, mx + r, my)]);
}

/** Der Test-Ball wird etwas dunkler gemalt als die reine Ballfarbe, damit die Kamera ihn nicht überbelichtet. */
const fakeCss = () => `hsl(${config.ball.h} 100% 42%)`;
/** Die Farbe, nach der gerade gesucht wird. */
const searchColor = () => (fakeBall && fakeColor) || config.ball;

engine.leadOff = () => mode === 'mouse';
engine.fakeBall = () => (fakeBall && mode === 'camera' && mouse.inside && !calibrating
  ? { x: mouse.x, y: mouse.y, color: fakeCss() } : null);

/**
 * Test-Ball ein- oder ausschalten. Beim Einschalten malt die App den Ball kurz in die Mitte und
 * lernt, wie die Kamera seine Farbe sieht: Ein gemalter Ball sieht im Kamerabild oft viel blasser
 * aus als ein echter, die eingestellte Ballfarbe würde ihn dann nicht finden.
 */
async function setFakeBall(on) {
  fakeBall = on;
  if (on) tainted = true;
  if (sim) sim.showBall = !on;
  document.body.classList.toggle('fake-ball', on);
  fakeColor = null;
  if (!on || !source || calibrating) return;
  calibrating = true;
  try {
    // An fünf Stellen des Felds malen und messen: Je nach Blickwinkel sieht die Kamera die Farbe anders.
    const [tl, tr, , bl] = engine.fieldCorners();
    const at = (u, v) => ({ x: tl.x + (tr.x - tl.x) * u + (bl.x - tl.x) * v, y: tl.y + (tr.y - tl.y) * u + (bl.y - tl.y) * v });
    const radius = Math.min(stage.width, stage.height) * 0.035;
    const dot = (p) => (ctx, cw, ch) => {
      if (!p) return;
      ctx.fillStyle = fakeCss();
      ctx.beginPath();
      ctx.arc(p.x * cw, p.y * ch, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    // Aus der Kalibrierung ist bekannt, wo jeder gemalte Punkt im Kamerabild liegt und wie groß er
    // dort ist. Genau dort wird die Farbe gemessen, nur im Inneren des Punkts.
    const back = config.calib && invertHomography(config.calib.H);
    const samples = [];
    for (const [u, v] of back ? [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]] : []) {
      const p = at(u, v);
      engine.override = dot(p);
      await wait(500);
      if (!(await calibrationIO.grabGray())) break;
      const c = applyHomography(back, p.x, p.y);
      const edge = applyHomography(back, p.x + radius / stage.width, p.y);
      const w = tracker.frame.width;
      const r = Math.max(1, Math.floor(Math.hypot(edge.x - c.x, (edge.y - c.y) * (tracker.frame.height / w)) * w * 0.5));
      const color = tracker.sampleColor(c.x, c.y, 0.2, Math.min(6, r));
      // Nur übernehmen, wenn es nach der gemalten Farbe aussieht (sonst lag etwas im Weg).
      const off = color && Math.abs(((color.h - config.ball.h + 540) % 360) - 180);
      if (color && off <= 50 && color.sMin > 0.2) samples.push(color);
    }
    const learned = mergeColors(samples);
    if (learned) learned.hTol = Math.min(30, learned.hTol);
    if (learned) fakeColor = { preset: 'fake', ...learned };
    engine.showToast(learned ? 'Test-Ball an: Maus bewegen' : 'Test-Ball an (Farbe nicht gelernt, es gilt die Ballfarbe)', 2.5);
  } finally {
    engine.override = null;
    calibrating = false;
  }
}

async function toggleRecording() {
  if (recorder.active) {
    await recorder.stop();
    if ($('#btn-record')) $('#btn-record').textContent = 'Aufnahme starten';
    engine.showToast('Aufnahme gespeichert (Download-Ordner)', 3);
    return;
  }
  if (!source) { setMessage('Für die Aufnahme zuerst die Kamera starten.'); return; }
  recorder.start({
    version: VERSION, time: new Date().toISOString(), browser: navigator.userAgent,
    ball: config.ball, searchColor: searchColor(), calib: config.calib, fieldShape: config.fieldShape, fieldMeters: config.fieldMeters,
    latency: config.latency, dim: config.dim, rotation: config.rotation, lockAuto: config.lockAuto,
    field: { w: engine.field.w, h: engine.field.h }, stage: { w: stage.width, h: stage.height },
    camera: { w: source.videoWidth || source.width, h: source.videoHeight || source.height },
    fakeBall, simulated: !!sim, columns: { cam: ['x', 'y', 'area', 'rivals'], ball: ['x', 'y'] },
  });
  if ($('#btn-record')) $('#btn-record').textContent = 'Aufnahme beenden';
  engine.showToast(`Aufnahme läuft (höchstens ${MAX_SECONDS} s, Taste V beendet)`, 3);
}

// Jedes neue Kamerabild sofort auswerten, sobald es da ist (nicht erst beim nächsten Neuzeichnen):
// spart bis zu ein Bild Wartezeit. Ältere Browser ohne diese Möglichkeit fragen bei jedem Neuzeichnen nach.
const frameCallbacks = typeof video.requestVideoFrameCallback === 'function';
let frameWaiters = [];   // für die Verzögerungsmessung: wartet auf das nächste Kamerabild
function onVideoFrame() {
  video.requestVideoFrameCallback(onVideoFrame);
  const t = performance.now();
  if (frameWaiters.length) { const w = frameWaiters; frameWaiters = []; w.forEach((fn) => fn(t)); }
  if (source === video && !calibrating) trackFrame();
}
if (frameCallbacks) video.requestVideoFrameCallback(onVideoFrame);

engine.onFrame = () => {
  countFps();
  if (!source || (calibrating && !frameWaiters.length)) return;
  if (sim) {
    sim.render();
    if (frameWaiters.length) { const w = frameWaiters; frameWaiters = []; const t = performance.now(); w.forEach((fn) => fn(t)); }
    if (calibrating) return;
  } else {
    if (calibrating) return;
    if (frameCallbacks) return; // das erledigt onVideoFrame
    if (video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
  }
  trackFrame();
};

/** Ein Kamerabild auswerten: Ball suchen, Statistik, Aufnahme, Vorschau. */
function trackFrame() {
  const started = performance.now();
  tracker.useRegion = setupEl.hidden && !recognition; // im Spiel nur im Feld suchen, in der Einrichtung überall
  detection = tracker.process(source, searchColor());
  detectionAt = performance.now();
  engine.noteTrouble(tracker.trouble ?? 0);
  watchSpots();
  fps.tracked++;
  recent.push(detection ? 1 : 0);
  if (recent.length > 90) recent.shift();
  const now = performance.now();
  if (recognition) stepRecognition(Math.min(0.5, (now - lastTrackTime) / 1000));
  lastTrackTime = now;
  if (recorder.active) {
    recorder.frame(tracker.canvas, stage, detection, engine.ball, detection && tracker.toFrame(detection),
      `Bild ${fps.render}/s Kamera ${fps.camera}/s erkannt ${quality()} %${fakeBall ? ' Test-Ball' : ''}`);
    if (recorder.seconds >= MAX_SECONDS) toggleRecording();
  }
  fps.work = fps.work * 0.9 + (performance.now() - started) * 0.1; // Rechenzeit je Kamerabild (geglättet)
  if (!setupEl.hidden) drawPreview(preview);
  if (!debugEl.hidden) drawPreview($('#debug-view'));
}

// ---------- Störstellen ----------

// Liegt im Spiel ein ballfarbener Fleck still, prüft die App mit einem kurzen Blinzeltest, ob er nur
// gemalt ist (siehe selfcheck.js). Gemalte Störstellen werden grau; trifft es Robin, wird er schwarz-weiß.
const distractors = new Distractors();
let spotScene = null;
function watchSpots() {
  const active = mode === 'camera' && !fakeBall && tracker.useRegion && config.calib && engine.scene && !engine.paused && !engine.override;
  if (!active || engine.scene !== spotScene) {
    distractors.reset();
    spotScene = engine.scene;
    engine.grayspots = null;
    if (!active) return;
  }
  const t = performance.now() / 1000;
  distractors.latency = Math.max(0.1, (config.latencyMeasured || config.latency || 150) / 1000);
  distractors.radius = BALL_REAL * 2.4;
  distractors.near = BALL_REAL * 1.6;
  const { width: cw, height: ch } = engine.canvas;
  const list = (tracker.found ?? []).map((c) => {
    const p = applyHomography(config.calib.H, c.x, c.y);
    return engine.toField(p.x * cw, p.y * ch);
  });
  const fresh = distractors.step(t, list);
  engine.grayspots = distractors.gray();
  const robin = coachFigure.rect;
  if (robin && t - robin.at < 1 && fresh.some((s) => inRect(s, robin, 10))) robinTrouble();
}

/** Die Kamera hat Robin für den Ball gehalten: erst schwarz-weiß, beim nächsten Mal ausblenden. */
function robinTrouble() {
  const now = coachMode();
  if (now === 'aus') return;
  config.coach = now === 'farbe' ? 'kontrast' : 'aus';
  saveConfig();
  applyCoach();
  $('#coach').value = config.coach;
  engine.showToast(config.coach === 'kontrast'
    ? 'Robin ist jetzt schwarz-weiß – die Kamera hat ihn für den Ball gehalten'
    : 'Robin ist jetzt ausgeblendet – die Kamera hat ihn für den Ball gehalten', 5);
}

// ---------- Einrichtung ----------

function showSetup(show) {
  setupEl.hidden = !show;
  engine.paused = show;
  if (show) refreshSetup();
}

function setMessage(msg = '') {
  $('#message').textContent = msg;
}

function refreshSetup() {
  for (const btn of $('#ball-presets').children) {
    btn.classList.toggle('active', btn.dataset.preset === config.ball.preset);
  }
  $('#btn-test').onclick = startRecognition;

  for (const radio of document.querySelectorAll('input[name=shape]')) {
    radio.checked = radio.value === config.fieldShape;
  }
  setBallHue(config.ball.h, config.ball.hTol); // Spielfarben meiden den Farbbereich um den Ball
  setFieldMeters(config.fieldMeters);
  renderFieldSize();
  for (const r of document.querySelectorAll('input[name=board]')) r.checked = r.value === (config.board || 'full');
  $('#latency').value = config.latency;
  $('#latency-value').textContent = config.latency ? `${config.latency} ms` : 'aus';
  if (config.latencyMeasured) $('#latency-measured').textContent = `Zuletzt gemessen: ${config.latencyMeasured} ms${config.latencyMeasured > 200 ? ' – viel, siehe Tipps unten' : ''}`;
  $('#dim').value = Math.round(config.dim * 100);
  $('#dim-value').textContent = config.dim ? `${Math.round(config.dim * 100)} %` : 'aus';
  renderChecklist();
  $('#tolerance').value = config.ball.hTol;
  const tol = config.ball.hTol;
  $('#tolerance-value').textContent = `${tol <= 10 ? 'sehr genau' : tol <= 18 ? 'normal' : tol <= 26 ? 'großzügig' : 'sehr großzügig'}`;
  // Welche Ballfarbe gerade gesucht wird
  const learned = config.ball.preset === 'custom';
  $('#ball-learned').innerHTML = `<span class="swatch" style="background:hsl(${Math.round(config.ball.h)} 90% 55%)"></span>${learned ? 'Gelernte Ballfarbe' : `Voreinstellung „${BALL_PRESETS[config.ball.preset]?.name ?? config.ball.preset}“ – besser einmal auf den Ball klicken`}`;
  // Beim Format „ganze Breite“ geht nur unten oder oben (ein Breitbild lässt sich nicht hochkant stellen)
  const wide = config.fieldShape !== 'square';
  for (const r of document.querySelectorAll('input[name=rotation]')) {
    const side = Number(r.value) % 180 !== 0;
    r.disabled = wide && side;
    r.closest('label').title = r.disabled ? 'Nur beim Format „Quadrat“' : '';
    $('#rotation-note').hidden = !wide;
    r.checked = Number(r.value) === (wide ? Math.floor((config.rotation || 0) / 180) * 180 : Number(config.rotation || 0));
  }
  $('#sound-on').checked = !config.muted;
  $('#voice-on').checked = config.voice;
  $('#music-on').checked = config.music;
  $('#demos-on').checked = config.demos;
  $('#fullscreen-on').checked = config.autoFullscreen !== false;
  $('#trail-on').checked = !!config.trail;
  $('#coach').value = coachMode();
  $('#inverted-on').checked = !!config.inverted;
  // Design-Wahl ist vorerst ausgeblendet (index.html) – nur setzen, wenn die Felder da sind
  if ($('#skin')) {
    $('#theme').value = config.theme;
    $('#skin').value = config.skin || 'classic';
    $('#theme-field').hidden = config.skin === 'club';
    $('#skin-note').hidden = config.skin !== 'club';
    $('#figures').value = config.figures || 'classic';
  }
  playersPanel.render();
  const c = config.calib;
  $('#calib-status').textContent = !c
    ? 'Noch nicht kalibriert.'
    : c.error == null
      ? 'Kalibriert ✔'
      : `Kalibriert ✔ (Abweichung ${(c.error * 100).toFixed(1)} % der Fläche${c.error > 0.03 ? ' – eher ungenau, bitte wiederholen' : ''})`;
}

/** Erkennungstest: ein Kamerabild weiterreichen, Anzeige nachführen, am Ende auswerten. */
function stepRecognition(dt) {
  const t = recognition;
  t.add(detection, dt, tracker.frame?.width || 480);
  const total = STILL_SECONDS + MOVE_SECONDS;
  $('#test-bar').firstElementChild.style.width = `${Math.min(100, (t.time / total) * 100)}%`;
  if (t.phase === 'still') {
    $('#test-step').textContent = `1. Still liegen lassen … ${Math.ceil(t.remaining)}`;
  } else if (t.phase === 'move') {
    $('#test-step').textContent = `2. Jetzt langsam durchs ganze Kamerabild bewegen … ${Math.ceil(t.remaining)}`;
  } else {
    recognition = null;
    showRecognition(t.result());
  }
}

function showRecognition(r) {
  $('#test-step').textContent = 'Ergebnis';
  $('#test-verdict').textContent = r.verdict;
  $('#test-verdict').className = `g${r.grade}`;
  $('#test-result').replaceChildren(...r.checks.map((c) => {
    const li = document.createElement('li');
    li.className = `g${c.grade}`;
    const b = document.createElement('b');
    b.textContent = `${c.label}: `;
    li.append(b, c.value);
    if (c.tip) {
      const tip = document.createElement('span');
      tip.className = 'tip';
      tip.textContent = c.tip;
      li.append(tip);
    }
    return li;
  }));
  $('#btn-test').textContent = 'Test wiederholen';
  $('#btn-test').disabled = false;
}

function startRecognition() {
  if (!source) { setMessage('Für den Test zuerst die Kamera starten.'); return; }
  setMessage();
  recognition = new RecognitionTest();
  lastTrackTime = performance.now();
  $('#test-box').hidden = false;
  $('#test-verdict').textContent = '';
  $('#test-result').replaceChildren();
  $('#btn-test').disabled = true;
}

/** In wie viel Prozent der letzten Kamerabilder der Ball erkannt wurde. */
function quality() {
  return recent.length ? Math.round((recent.reduce((a, b) => a + b, 0) / recent.length) * 100) : 0;
}

/**
 * Text unter dem Kamerabild. Entschieden wird nach dem Anteil der letzten Bilder mit Ball, nicht nach
 * dem einzelnen Bild – sonst springt er bei wackliger Erkennung 60-mal pro Sekunde hin und her.
 * Etwas Abstand zwischen den Schwellen (Hysterese), damit er auch an der Grenze ruhig bleibt.
 */
let statusLevel = 0;
function trackStatus() {
  const q = quality();
  const up = [25, 75], down = [10, 60];
  if (statusLevel < 2 && q >= up[1]) statusLevel = 2;
  else if (statusLevel < 1 && q >= up[0]) statusLevel = 1;
  else if (statusLevel === 2 && q < down[1]) statusLevel = 1;
  if (statusLevel === 1 && q < down[0]) statusLevel = 0;
  if (statusLevel === 2) return tr(`Ball erkannt ✔ (in ${q} % der letzten Bilder)`);
  if (statusLevel === 1) return tr(`Ball nur zeitweise erkannt (in ${q} % der letzten Bilder). Auf den Ball im Kamerabild klicken, um seine Farbe neu zu lernen.`);
  return tr('Kein Ball im Bild erkannt. Ball ins Bild legen und im Kamerabild direkt auf den Ball klicken – dann lernt die App seine Farbe.');
}

/** Kamerawerte unter dem Kamerabild in der Einrichtung (wie in der Einblendung mit Taste D). */
function showCamStats() {
  const list = $('#cam-stats');
  const w = source?.videoWidth || source?.width || 0, h = source?.videoHeight || source?.height || 0;
  list.hidden = !source;
  if (!source) { $('#cam-hint').hidden = true; return; }
  const items = [
    ['Auflösung', `${w}×${h}`],
    ['Kamera', `${fps.camera} Bilder/s`, fps.camera < 25 ? 'bad' : 'ok'],
    ['Ball erkannt', `${quality()} %`, quality() < 70 ? 'bad' : 'ok'],
    ['Ballgröße', detection ? `${detection.area} Pixel` : '–'],
    ['Auswertung', `${(fps.work || 0).toFixed(1)} ms`],
    ['Bild', `${fps.render} Bilder/s`],
  ];
  list.replaceChildren(...items.map(([k, v, cls]) => {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    li.innerHTML = `<span>${k}</span><b>${v}</b>`;
    return li;
  }));
  showCamAdvice(w, h);
}

const lightCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
let adviceKey = '', adviceNext = '', adviceStable = 0;
/** Helligkeit des Kamerabilds messen (klein verkleinert, einmal pro Sekunde). */
function measureLight() {
  if (!source || !lightCanvas) return null;
  try {
    lightCanvas.width = 64; lightCanvas.height = 36;
    const x = lightCanvas.getContext('2d', { willReadFrequently: true });
    x.drawImage(source, 0, 0, 64, 36);
    return brightness(x.getImageData(0, 0, 64, 36).data, 1);
  } catch { return null; }
}

/** Kamera-Check unter dem Kamerabild: was nicht stimmt und Schritt für Schritt, wie man es behebt. */
function showCamAdvice(w, h) {
  const box = $('#cam-hint');
  const track = camera.stream?.getVideoTracks()[0];
  const live = source === video && track;
  const ua = navigator.userAgent;
  const advice = !live ? [] : cameraAdvice({
    fps: fps.camera,
    asked: Math.round(track.getSettings?.().frameRate || 0),
    light: measureLight(),
    blurred: camera.blurred?.(),
    sharpMode: (config.cameraMode || 'sharp') === 'sharp' && h > 720,
    mac: isMac(ua, navigator.platform),
    logi: isLogitech(track.label),
    reminder: !config.logiChecked,
  });
  // erst nach 3 Sekunden mit gleichem Ergebnis umschalten – sonst flackert der Hinweis, wenn die
  // Kamera um 25 Bilder pro Sekunde pendelt (die Zahl im Titel darf sich dabei ändern)
  const ids = advice.map((a) => a.id).join('|');
  if (ids !== adviceKey.split('#')[0]) {
    adviceStable = ids === adviceNext ? adviceStable + 1 : 1;
    adviceNext = ids;
    if (adviceStable < 3 && live) return;
  }
  box.hidden = !advice.length;
  const key = ids + '#' + advice.map((a) => a.title).join('|');
  if (key === adviceKey) return; // nicht jede Sekunde neu bauen (sonst springt die Seite)
  adviceKey = key;
  box.replaceChildren(...advice.map((a) => {
    const card = document.createElement('div');
    card.className = 'cam-advice';
    const t = document.createElement('b');
    t.textContent = tr(a.title);
    const p = document.createElement('p');
    p.textContent = tr(a.text);
    const ol = document.createElement('ol');
    ol.append(...a.steps.map(([k, v]) => {
      const li = document.createElement('li');
      const kb = document.createElement('b');
      kb.textContent = tr(k);
      li.append(kb, ' ', tr(v));
      return li;
    }));
    card.append(t, p, ol);
    if (a.id === 'logi') {
      const done = document.createElement('button');
      done.type = 'button'; done.className = 'btn small';
      done.textContent = tr('Erledigt – nicht mehr zeigen');
      done.onclick = () => { config.logiChecked = true; saveConfig(); adviceKey = ''; showCamStats(); };
      card.append(done);
    }
    return card;
  }));
}

/** Warnung oben auf der Seite, wenn nicht Google Chrome läuft. */
function showBrowserWarning() {
  const info = browserInfo(navigator.userAgent, navigator.userAgentData?.brands);
  const text = browserWarning(info);
  for (const el of document.querySelectorAll('.browser-warn')) {
    el.hidden = !text;
    if (text) el.querySelector('span').textContent = tr(text).replace('%s', info.name === 'ein anderer Browser' ? tr(info.name) : info.name);
  }
}

/** Zählt einmal pro Sekunde, wie viele Bilder gezeichnet und wie viele Kamerabilder ausgewertet wurden. */
function countFps() {
  fps.frames++;
  const now = performance.now();
  if (now - fps.since < 1000) return;
  fps.render = fps.frames;
  fps.camera = fps.tracked;
  fps.frames = fps.tracked = 0;
  fps.since = now;
  if (!setupEl.hidden) showCamStats();
  if (!debugEl.hidden) {
    $('#debug-info').textContent =
      `Bild ${fps.render}/s · Kamera ${fps.camera}/s · Ball ${detection ? `${detection.area} Pixel` : 'nicht erkannt'} · erkannt in ${quality()} % der Bilder · Auswertung ${(fps.work || 0).toFixed(1)} ms · Kamera ${source?.videoWidth || source?.width || 0}×${source?.videoHeight || source?.height || 0}, ausgewertet ${tracker.frame?.width || 0}×${tracker.frame?.height || 0} · Qualität ${['voll', 'mittel', 'sparsam'][engine.quality]}`;
  }
}

/** Zeichnet das Kamerabild mit türkis markierter Ballfarbe in die Einrichtung oder die Einblendung. */
let setupWasReady = null; // null = noch nie geprüft
let ballSeen = false; // Ball in dieser Sitzung schon einmal erkannt (für den grünen Haken im Schnellstart)

/**
 * Seitenverhältnis des Spielfelds (lange durch kurze Seite): Quadrat 1; sonst so, wie das Beamerbild
 * beim Kalibrieren war (ohne Kalibrierung 16:9 – das Fenster der Einrichtung sagt darüber nichts).
 */
const fieldAspect = () => {
  if (config.fieldShape === 'square') return 1;
  const a = config.calib?.aspect;
  const r = a ? Math.max(a, 1 / a) : 16 / 9;
  return Math.max(1.2, Math.min(2.4, r));
};
const meters = (m) => `${String(Math.round(m * 10) / 10).replace('.', ',')} m`;

/** Feldbreite (lange Seite) als Auswahl und als kleine Grafik mit Maßpfeil. */
function renderFieldSize() {
  const aspect = fieldAspect();
  const long = config.fieldMeters * aspect;
  const select = $('#field-long');
  const opts = [];
  for (let m = 1.5; m <= 8.01; m += 0.5) opts.push(m);
  // gemessene Größe (z. B. mit dem Schläger) bleibt genau so stehen
  const exact = Math.round(long * 100) / 100;
  if (!opts.some((m) => Math.abs(m - exact) < 0.03)) opts.push(exact), opts.sort((a, b) => a - b);
  const pick = opts.reduce((a, b) => (Math.abs(b - long) < Math.abs(a - long) ? b : a));
  select.replaceChildren(...opts.map((m) => new Option(meters(m), String(m), false, m === pick)));
  // Grafik: Rechteck im Seitenverhältnis des Felds, Pfeil unter der langen Seite
  const w = 200, h = Math.max(40, Math.min(110, w / aspect));
  const rect = $('#ff-rect');
  rect.setAttribute('height', String(h));
  $('#ff-arrow').setAttribute('d', `M20 ${h + 32}h200M28 ${h + 26}l-8 6 8 6M212 ${h + 26}l8 6-8 6`);
  $('#ff-long').setAttribute('y', String(h + 54));
  $('#ff-long').textContent = meters(pick);
  $('#ff-short').setAttribute('y', String(16 + h / 2 + 5));
  $('#ff-short').textContent = `kurze Seite ≈ ${meters(pick / aspect)}`;
  $('#field-figure').setAttribute('viewBox', `0 0 240 ${h + 60}`);
}

/**
 * Führt durch die Einrichtung: Der Schritt, der als Nächstes dran ist, wird hervorgehoben. Was ohne
 * Kamerabild nicht geht (Ball anklicken, Erkennung testen, Kalibrieren, Verzögerung messen, Fehlersuche),
 * ist gesperrt – mit einem Satz, warum, und was zuerst zu tun ist.
 */
function guideSteps(state) {
  const next = !state.camera ? 'step-camera' : !state.ball ? 'step-ball' : !state.calib ? 'step-calib' : null;
  const camWhy = {
    'step-ball': 'Erst bei 1 die Kamera starten – die Farbe wird im Kamerabild gelernt.',
    'step-calib': 'Erst bei 1 die Kamera starten – sie sucht das Beamerbild.',
  };
  for (const id of ['step-camera', 'step-ball', 'step-field', 'step-calib']) {
    const card = document.getElementById(id);
    if (!card) continue;
    const locked = !state.camera && !!camWhy[id];
    card.classList.toggle('current', id === next);
    card.classList.toggle('locked', locked);
    let note = card.querySelector('.lock-note');
    if (!note) { note = Object.assign(document.createElement('p'), { className: 'lock-note' }); card.querySelector('header').after(note); }
    note.textContent = locked ? camWhy[id] : id === next && id === 'step-ball' ? 'Jetzt dran: rechts im Kamerabild auf den Ball klicken.'
      : id === next && id === 'step-calib' ? 'Jetzt dran: Vollbild auf dem Beamer, dann oben „Alles automatisch einrichten“ oder „Nur kalibrieren“.'
      : id === next && id === 'step-camera' ? 'Jetzt dran: Webcam anschließen, „Kamera starten“, im Browser „Zulassen“.' : '';
    note.hidden = !note.textContent;
    note.classList.toggle('now', !locked);
  }
  // Knöpfe, die ein Kamerabild brauchen
  const needCam = ['btn-test', 'btn-auto', 'btn-manual', 'btn-latency', 'btn-selfcheck', 'btn-fake', 'btn-record', 'btn-snapshot', 'btn-focus-once'];
  for (const id of needCam) {
    const b = document.getElementById(id);
    if (!b) continue;
    b.disabled = !state.camera;
    b.title = state.camera ? '' : 'Erst die Kamera starten (Schritt 1)';
  }
  // Fehlersuche und Verzögerung: kurzer Hinweis, solange die Kamera aus ist
  const why = $('#needs-camera');
  if (why) why.hidden = state.camera;
}
/** Kleine Übersicht ganz oben: Was ist für den Betrieb mit Kamera schon erledigt? */
function renderChecklist() {
  const calibFits = !!config.calib && config.calib.shape === config.fieldShape;
  const state = {
    camera: !!source,
    ball: !!source && statusLevel === 2, // dieselbe ruhige Entscheidung wie der Text unter dem Kamerabild
    calib: calibFits && !config.calib.missing?.length,
  };
  // kurze Statuspunkte oben rechts
  const chips = [['Kamera', state.camera], ['Ball', state.ball], ['Kalibriert', state.calib]];
  const list = $('#checklist');
  if (list.children.length !== chips.length) list.replaceChildren(...chips.map(() => document.createElement('li')));
  chips.forEach(([label, done], i) => {
    const li = list.children[i];
    li.textContent = label;
    li.className = done ? 'done' : '';
    li.setAttribute('aria-label', `${label}: ${done ? 'erledigt' : 'noch offen'}`);
  });
  // Kamera läuft: Knopf heißt „neu starten“ (sonst wirkt „erledigt“ neben „Kamera starten“ widersprüchlich)
  $('#btn-camera').textContent = state.camera ? 'Kamera neu starten' : 'Kamera starten';
  // Legende unter dem Kamerabild: nur, was dort auch zu sehen ist
  $('#preview-legend').textContent = ['Türkis = erkannte Ballfarbe', tracker.regionPoints && 'Gelber Rahmen = Spielfeld', 'Klick = Ballfarbe lernen'].filter(Boolean).join(' · ');
  // Der Moment, in dem der letzte Punkt grün wird: kurz feiern (nicht beim Laden, wenn schon alles steht)
  const allDone = chips.every(([, done]) => done);
  if (allDone && setupWasReady === false) confetti(list);
  setupWasReady = allDone;
  // Haken an den Schritten der Einrichtung
  const stepState = {
    'step-camera': state.camera ? 'erledigt' : '',
    'step-ball': state.ball ? 'erkannt' : '',
    'step-field': config.fieldShape === 'full' ? 'ganze Breite' : 'Quadrat',
    'step-calib': state.calib ? 'erledigt' : config.calib && !calibFits ? 'neu nötig' : config.calib?.missing?.length ? `es fehlt: ${config.calib.missing.join(', ')}` : '',
  };
  for (const [id, text] of Object.entries(stepState)) {
    const card = document.getElementById(id);
    if (!card) continue;
    card.querySelector('.state').textContent = text;
    card.classList.toggle('done', id === 'step-field' || text === 'erledigt' || text === 'erkannt');
  }
  guideSteps(state);
  // Schnellstart: Ist alles eingerichtet, oben ein grüner Haken und „Jetzt spielen“. Der Ball muss dafür
  // einmal erkannt worden sein (danach darf er auch kurz aus dem Bild – sonst würde der Kasten flackern).
  ballSeen = state.camera && (ballSeen || state.ball);
  const ready = state.camera && state.calib && ballSeen;
  $('#quick-done').hidden = !ready;
  $('#quick-card').classList.toggle('ready', ready);
  const quickBtn = $('#btn-quick');
  quickBtn.textContent = tr(ready ? 'Nochmal automatisch einrichten' : 'Alles automatisch einrichten');
  quickBtn.className = ready ? '' : 'primary big';
  // Startseite: wer spielt, und was noch fehlt
  $('#start-player').textContent = app.profile?.name ?? 'los';
  const missing = [!state.camera && 'Kamera starten', !state.ball && state.camera && 'Ball anklicken', !state.calib && 'kalibrieren'].filter(Boolean);
  $('#start-note').textContent = missing.length
    ? `Noch zu tun: ${missing.join(', ')}. Oder gleich ohne Kamera ausprobieren.`
    : 'Alles eingerichtet. Ball ins Feld – los geht’s!';
  $('#start-setup').hidden = !missing.length;
}

/** Liste der Spieler: aktiven wählen, umbenennen, löschen. */



let maskCanvas = null;
function drawPreview(target) {
  const frame = tracker.frame;
  if (!frame) return;
  const { width: w, height: h } = frame;
  const ctx = target.getContext('2d');
  // Die Erkennung rechnet auf einem verkleinerten Bild. In der Einrichtung wird stattdessen das
  // Kamerabild in voller Schärfe gezeigt (bis 1280 breit) und die erkannte Ballfarbe darübergelegt.
  const sharp = target === preview && source;
  const SW = sharp ? source.videoWidth || source.width : 0, SH = sharp ? source.videoHeight || source.height : 0;
  let tw = w, th = h;
  if (sharp && SW && SH) {
    const v = tracker.view ?? { x: 0, y: 0, w: 1, h: 1 };
    const k = Math.min(1, 1280 / (v.w * SW));
    tw = Math.max(w, Math.round(v.w * SW * k));
    th = Math.max(h, Math.round(v.h * SH * k));
    if (target.width !== tw || target.height !== th) { target.width = tw; target.height = th; }
    ctx.drawImage(source, v.x * SW, v.y * SH, v.w * SW, v.h * SH, 0, 0, tw, th);
    maskCanvas ??= document.createElement('canvas');
    if (maskCanvas.width !== w || maskCanvas.height !== h) { maskCanvas.width = w; maskCanvas.height = h; }
    const over = new ImageData(w, h);
    const mask = tracker.mask;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      over.data[i * 4 + 1] = 255;
      over.data[i * 4 + 2] = 255;
      over.data[i * 4 + 3] = 255;
    }
    maskCanvas.getContext('2d').putImageData(over, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(maskCanvas, 0, 0, tw, th);
    ctx.imageSmoothingEnabled = true;
  } else {
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
    const out = new ImageData(new Uint8ClampedArray(frame.data), w, h);
    const mask = tracker.mask;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      out.data[i * 4] = 0;
      out.data[i * 4 + 1] = 255;
      out.data[i * 4 + 2] = 255;
    }
    ctx.putImageData(out, 0, 0);
  }
  const line = Math.max(2, (2 * tw) / w);
  if (tracker.regionPoints) {
    // Spielfeld, wie es die Kalibrierung im Kamerabild gefunden hat
    ctx.strokeStyle = '#ffe14a';
    ctx.lineWidth = line;
    ctx.beginPath();
    tracker.regionPoints.map((q) => tracker.toFrame(q)).forEach((p, i) => (i ? ctx.lineTo(p.x * tw, p.y * th) : ctx.moveTo(p.x * tw, p.y * th)));
    ctx.closePath();
    ctx.stroke();
  }
  if (stickPick) {
    // Schläger-Messung: angeklickte Enden und die Linie dazwischen
    ctx.strokeStyle = ctx.fillStyle = '#ff4fd8';
    ctx.lineWidth = line * 1.5;
    const pts = stickPick.map((q) => tracker.toFrame(q));
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x * tw, p.y * th) : ctx.moveTo(p.x * tw, p.y * th)));
    ctx.stroke();
    for (const p of pts) { ctx.beginPath(); ctx.arc(p.x * tw, p.y * th, line * 4, 0, Math.PI * 2); ctx.fill(); }
  }
  if (detection) {
    const d = tracker.toFrame(detection);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(d.x * tw, d.y * th, (14 * tw) / w, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (target === preview) {
    $('#track-status').textContent = trackStatus();
    renderChecklist();
  }
}

/**
 * Verzögerung messen: Das Feld blitzt ein paar Mal hell auf; gemessen wird, wie lange es vom Befehl
 * „hell“ bis zum ersten Kamerabild dauert, in dem das Feld hell ist. Das ist genau die Zeit, um die
 * der Ring dem Ball hinterherhinkt (Zeichnen + Beamer + Kamera + Auswertung). Der Vorhalt wird passend gesetzt.
 */
/**
 * Misst die Verzögerung (Feld blitzt auf, Kamera sieht es). chained: direkt nach dem Kalibrieren –
 * dann bleibt die Einrichtung zu, und das Ergebnis (ms oder null) wird nur zurückgegeben.
 */
async function measureLatency(chained = false) {
  chained = chained === true;
  const fail = (msg) => (chained ? null : setMessage(msg));
  if (!source || !config.calib) return fail('Für die Messung zuerst die Kamera starten und kalibrieren.');
  if (!frameCallbacks && !sim) return fail('Dieser Browser kann die Verzögerung nicht messen. Den Vorhalt bitte von Hand einstellen.');
  if (!chained) setMessage();
  updateRegion();
  calibrating = true;
  setupEl.hidden = true;
  const crop = tracker.fieldCrop?.();
  const brightness = () => {
    const img = tracker.grab(source, crop);
    if (!img) return 0;
    let sum = 0, n = 0;
    for (let i = 0; i < img.data.length; i += 4 * 7) { sum += img.data[i] * 0.3 + img.data[i + 1] * 0.59 + img.data[i + 2] * 0.11; n++; }
    return sum / n;
  };
  // Bleibt die Kamera stehen, bricht die Messung nach einer Sekunde ab statt ewig zu warten
  const nextFrame = () => new Promise((res, rej) => {
    const timer = setTimeout(() => { frameWaiters = frameWaiters.filter((f) => f !== done); rej(new Error('Kamera liefert keine Bilder')); }, 1000);
    const done = (t) => { clearTimeout(timer); res(t); };
    frameWaiters.push(done);
  });
  const fill = (color) => (ctx, cw, ch) => { ctx.fillStyle = color; ctx.fillRect(0, 0, cw, ch); };
  const results = [];
  try {
    for (let round = 0; round < 6; round++) {
      engine.override = fill('#000');
      await wait(700);
      let ref = 0;
      for (let k = 0; k < 3; k++) { await nextFrame(); ref += brightness() / 3; }
      engine.override = fill('#fff');
      const t0 = performance.now();
      const samples = [];
      while (performance.now() - t0 < 900) {
        const t = await nextFrame();
        samples.push({ t, b: brightness() });
      }
      const white = Math.max(...samples.map((q) => q.b));
      if (white - ref < 8) continue; // Kamera sieht das Feld nicht hell werden
      const hit = samples.find((q) => q.b >= ref + (white - ref) * 0.5);
      if (hit) results.push(hit.t - t0);
    }
  } catch {
    results.length = 0; // Kamera hängt: unten kommt die Meldung, dass es nicht geklappt hat
  } finally {
    engine.override = null;
    calibrating = false;
    if (!chained) setupEl.hidden = false;
  }
  if (results.length < 3) return fail('Die Messung hat nicht geklappt: Die Kamera hat das Aufblitzen nicht gesehen. Ist das Feld im Kamerabild und der Raum nicht zu hell?');
  results.sort((a, b) => a - b);
  const median = results[Math.floor(results.length / 2)];
  // Voll vorhalten: Die Begrenzung im Engine verhindert weites Überschießen bei Richtungswechseln.
  config.latency = Math.max(0, Math.min(350, Math.round(median / 10) * 10));
  config.latencyMeasured = Math.round(median);
  saveConfig();
  refreshSetup();
  if (chained) return Math.round(median);
  setMessage(`Gemessene Verzögerung: ${Math.round(median)} ms (Kamera + Beamer + Rechnen). Vorhalt auf ${config.latency} ms gestellt.${median > 150 ? ' Das ist viel – Tipps unter „So wird die Verzögerung kleiner“ (Feinabstimmung): vor allem Kamera auf 30 Bilder pro Sekunde und am Beamer den Spielmodus.' : ''}`);
}

async function startCamera(deviceId) {
  setMessage();
  try {
    if (SIM) {
      sim = new SimCamera(stage, mouse, BALL_PRESETS[config.ball.preset]?.css ?? `hsl(${config.ball.h} 100% 50%)`);
      source = sim.canvas;
      $('#track-status').textContent = 'Simulierte Kamera (Maus = Ball).';
      return;
    }
    const settings = await camera.start(deviceId, config.cameraMode || 'sharp');
    source = video;
    config.cameraId = settings.deviceId ?? deviceId ?? null;
    saveConfig();
    // Gespeicherten Fokus wiederherstellen (Autofokus aus, gleiche Schärfe wie beim letzten Mal)
    if (config.focusLock) {
      try { await camera.setFocus(config.focusDistance ?? null); $('#focus-lock').checked = true; } catch { /* nicht unterstützt */ }
    }
    window.focusUi?.();
    const select = $('#camera-select');
    select.replaceChildren(...(await Camera.list()).map((d, i) => {
      const o = new Option(d.label || `Kamera ${i + 1}`, d.deviceId);
      o.selected = d.deviceId === config.cameraId;
      return o;
    }));
  } catch (err) {
    source = null;
    detection = null;
    setMessage(err.name === 'NotAllowedError'
      ? 'Der Browser darf die Kamera nicht benutzen. Bitte den Zugriff oben in der Adressleiste erlauben.'
      : `Kamera konnte nicht gestartet werden (${err.message}).`);
  }
}

function buildSetup() {
  for (const [id, p] of Object.entries(BALL_PRESETS)) {
    const btn = document.createElement('button');
    btn.dataset.preset = id;
    btn.innerHTML = `<span class="dot" style="background:${p.css}"></span>${p.name}`;
    btn.onclick = () => {
      config.ball = { preset: id, ...p };
      saveConfig();
      if (sim) sim.ballCss = p.css;
      refreshSetup();
    };
    $('#ball-presets').append(btn);
  }

  preview.onclick = (e) => {
    const r = preview.getBoundingClientRect();
    if (stickPick) return stickClick(tracker.fromFrame({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }));
    const learned = tracker.learnBall((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    if (!learned) return;
    const { pale, ...color } = learned;
    config.ball = { preset: 'custom', ...color };
    saveConfig();
    refreshSetup();
    // Rückmeldung: wie eindeutig ist die gelernte Farbe?
    const share = tracker.share(config.ball);
    const blob = tracker.blobAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, config.ball);
    if (blob && !blob.round) {
      setMessage('Das sieht eher länglich aus als rund – vielleicht der Schläger? Bitte genau auf den Ball klicken, am besten wenn er allein im Feld liegt.');
      return;
    }
    setMessage(share > 0.02
      ? 'Ballfarbe gelernt – aber diese Farbe kommt auch noch woanders im Bild vor (türkis markiert). Störende Dinge wegräumen oder die Farbtoleranz senken.'
      : pale ? 'Ballfarbe gelernt. Der Ball wirkt im Kamerabild blass – die App sucht deshalb nach hellen Stellen in Ballfarbe. Weniger Licht oder „Projektion abdunkeln“ macht die Farbe kräftiger.' : 'Ballfarbe gelernt ✔');
  };

  for (const radio of document.querySelectorAll('input[name=shape]')) {
    radio.onchange = () => {
      config.fieldShape = radio.value;
      saveConfig();
      engine.resize();
    };
  }

  $('#tolerance').oninput = (e) => {
    config.ball.hTol = Number(e.target.value);
    saveConfig();
    refreshSetup();
  };
  for (const r of document.querySelectorAll('input[name=rotation]')) r.onchange = () => setRotation(Number(r.value));
  $('#sound-on').onchange = (e) => setMuted(!e.target.checked);
  // Fokus: Autofokus aus und Schärfe auf die Bodenebene festhalten (wenn Kamera und Browser es erlauben)
  const focusUi = () => {
    const info = camera.focusInfo();
    const can = !!source && !sim && info.manual;
    $('#focus-lock').disabled = !can;
    $('#btn-focus-once').disabled = !source || !!sim;
    $('#focus-range-label').hidden = !(can && info.range);
    if (can && info.range) {
      Object.assign($('#focus-range'), { min: info.range.min, max: info.range.max, step: info.range.step || (info.range.max - info.range.min) / 100 });
      if (info.distance != null) $('#focus-range').value = info.distance;
      $('#focus-value').textContent = info.distance != null ? String(Math.round(info.distance * 100) / 100) : '';
    }
    if (source && !sim && !info.manual) {
      $('#focus-hint').textContent = 'Diese Kamera (oder dieser Browser) lässt den Fokus nicht von der App einstellen. Viele Webcams haben ohnehin einen festen Fokus. Sonst den Fokus mit der Software des Kameraherstellers festlegen und dabei auf den Ball am Boden scharf stellen – bei der Logitech C920 mit „Logi Options+“ (Anleitung unter Hilfe).';
    }
  };
  $('#focus-lock').onchange = async (e) => {
    try {
      if (e.target.checked) await camera.setFocus(null);
      else await camera.lockAuto(false);
      config.focusLock = e.target.checked;
      saveConfig();
    } catch (err) { setMessage(`Fokus ließ sich nicht umstellen (${err.message}).`); }
    focusUi();
  };
  $('#btn-focus-once').onclick = async () => {
    setMessage('Stelle scharf … Ball bitte ruhig ins Feld legen.');
    try {
      const ok = await camera.focusOnce();
      setMessage(ok ? 'Scharf gestellt und festgehalten ✔' : 'Diese Kamera lässt sich von der App nicht scharf stellen – siehe Hinweis unter dem Kamerabild.');
      if (ok) { $('#focus-lock').checked = true; config.focusLock = true; saveConfig(); }
    } catch (err) { setMessage(`Scharfstellen ging nicht (${err.message}).`); }
    focusUi();
  };
  $('#focus-range').oninput = async (e) => {
    const d = Number(e.target.value);
    $('#focus-value').textContent = String(Math.round(d * 100) / 100);
    try { await camera.setFocus(d); $('#focus-lock').checked = true; config.focusLock = true; config.focusDistance = d; saveConfig(); } catch { /* nicht unterstützt */ }
  };
  window.focusUi = focusUi;
  focusUi();

  $('#lock-auto').onchange = async (e) => {
    setMessage();
    try {
      const ok = await camera.lockAuto(e.target.checked);
      if (!ok) {
        e.target.checked = false;
        setMessage('Diese Kamera lässt sich nicht fest einstellen. Das ist kein Problem, die Ballfarbe kann dann nur etwas stärker schwanken.');
      }
    } catch (err) {
      e.target.checked = false;
      setMessage(`Kamera-Automatik konnte nicht umgestellt werden (${err.message}).`);
    }
  };
  // Ton, Stimme, Musik, Vormachen, Themenwelt
  const toggle = (id, key, apply) => {
    $(id).onchange = (e) => {
      config[key] = e.target.checked;
      apply?.(e.target.checked);
      saveConfig();
    };
  };
  toggle('#voice-on', 'voice', (on) => { voice.enabled = on; });
  toggle('#music-on', 'music', (on) => { music.enabled = on; if (!on) music.stop(); });
  toggle('#demos-on', 'demos');
  toggle('#fullscreen-on', 'autoFullscreen');
  toggle('#trail-on', 'trail');
  $('#coach').onchange = (e) => { config.coach = e.target.value; saveConfig(); applyCoach(); };
  // Unter weißem Licht sieht der Ball für die Kamera anders aus: Ballfarbe je Modus merken
  toggle('#inverted-on', 'inverted', (on) => {
    config[on ? 'ballDark' : 'ballLight'] = { ...config.ball };
    const other = config[on ? 'ballLight' : 'ballDark'];
    if (other) config.ball = { ...other };
    refreshSetup();
    setMessage(other ? '' : `${on ? 'Weißer' : 'Dunkler'} Modus: Bitte einmal im Kamerabild auf den Ball klicken, damit die App seine Farbe unter diesem Licht lernt.`);
  });
  // Design: bunte Themenwelten oder Blau-Weiss-Vereinsdesign – vorerst ausgeblendet (index.html)
  if ($('#skin')) setupDesign();
  setupMore();
}

/** Wahl von Design, Themenwelt und Figuren (vorerst ausgeblendet, siehe index.html). */
function setupDesign() {
  $('#theme').replaceChildren(new Option('Automatisch (wechselt)', 'auto'), ...THEME_IDS.map((id) => new Option(THEMES[id].name, id)));
  $('#theme').onchange = (e) => {
    config.theme = e.target.value;
    saveConfig();
    engine.theme = worldNow();
  };
  // Design: bunte Themenwelten oder Blau-Weiss-Vereinsdesign
  $('#figures').replaceChildren(new Option('Sportlich – Kugeln und Sterne', 'classic'), ...Object.entries(MOTIFS).map(([id, m]) => new Option(m.name, id)), new Option('Zufall – jede Runde ein anderes Motiv', 'random'));
  $('#figures').value = config.figures || 'classic';
  $('#figures').onchange = (e) => {
    config.figures = e.target.value;
    theme.figures = config.figures === 'random' ? randomMotif() : config.figures;
    saveConfig();
    app.menu();
  };
  $('#skin').onchange = (e) => {
    config.skin = e.target.value;
    saveConfig();
    engine.theme = worldNow();
    refreshSetup();
  };
}

// Schläger-Messung: null = aus, sonst die schon angeklickten Enden (Kamerakoordinaten)
let stickPick = null;

function startStick() {
  const note = $('#stick-note');
  if (!source || !config.calib) {
    note.textContent = 'Dafür zuerst die Kamera starten und das Feld kalibrieren (Schnellstart oben).';
    return;
  }
  stickPick = [];
  note.textContent = 'Schläger flach ins Feld legen. Jetzt im Kamerabild unten auf das eine Ende tippen (Griff) …';
  preview.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function stickClick(cam) {
  const note = $('#stick-note');
  stickPick.push(cam);
  if (stickPick.length < 2) {
    note.textContent = '… und jetzt auf das andere Ende (Kelle).';
    return;
  }
  const toField = (p) => {
    const q = applyHomography(config.calib.H, p.x, p.y);
    return engine.toField(q.x * engine.canvas.width, q.y * engine.canvas.height);
  };
  const kind = STICKS[config.stick || 'adult'] ?? STICKS.adult;
  const m = fieldMetersFromStick(toField(stickPick[0]), toField(stickPick[1]), kind.m);
  setTimeout(() => { stickPick = null; }, 2500); // Linie kurz stehen lassen
  if (!m) {
    note.textContent = 'Das hat nicht geklappt – die beiden Punkte liegen zu nah beieinander oder außerhalb des Felds. Bitte nochmal messen.';
    return;
  }
  config.fieldMeters = m;
  saveConfig();
  refreshSetup();
  note.textContent = `Gemessen ✔ Feldbreite ≈ ${meters(m * fieldAspect())} (kurze Seite ≈ ${meters(m)}). Ball und Ziele haben jetzt die passende Größe.`;
}

/** Restliche Knöpfe der Einrichtung (Feinabstimmung, Kalibrieren, Spielen). */
function setupMore() {

  // Feinabstimmung für den Aufbau
  for (const r of document.querySelectorAll('input[name=board]')) r.onchange = () => { config.board = r.value; saveConfig(); };
  $('#field-long').onchange = (e) => {
    // gewählt wird die lange Seite; gespeichert (und gerechnet) wird wie bisher die kurze
    config.fieldMeters = Math.round((Number(e.target.value) / fieldAspect()) * 100) / 100;
    saveConfig();
    refreshSetup();
  };
  $('#camera-mode').value = config.cameraMode || 'sharp';
  $('#camera-mode').onchange = (e) => { config.cameraMode = e.target.value; saveConfig(); if (source === video) startCamera(config.cameraId); };
  $('#btn-latency').onclick = measureLatency;
  $('#stick-kind').replaceChildren(...Object.entries(STICKS).map(([id, s]) => new Option(s.label, id, false, id === (config.stick || 'adult'))));
  $('#stick-kind').onchange = (e) => { config.stick = e.target.value; saveConfig(); };
  $('#btn-stick').onclick = startStick;
  $('#btn-selfcheck').onclick = selfCheck;
  $('#btn-quick').onclick = quickSetup;
  $('#latency').oninput = (e) => { config.latency = Number(e.target.value); saveConfig(); refreshSetup(); };
  $('#dim').oninput = (e) => { config.dim = Number(e.target.value) / 100; saveConfig(); refreshSetup(); };

  $('#btn-camera').onclick = () => startCamera($('#camera-select').value || config.cameraId);
  $('#camera-select').onchange = (e) => startCamera(e.target.value);
  $('#btn-fullscreen').onclick = toggleFullscreen;
  $('#btn-fullscreen-top').onclick = toggleFullscreen;
  // Beschriftung folgt dem Zustand (auch wenn man mit Esc oder F11 wechselt)
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    $('#btn-fullscreen-top .lbl').textContent = on ? 'Vollbild beenden' : 'Vollbild';
    $('#btn-fullscreen').textContent = on ? 'Vollbild beenden' : 'Vollbild';
  });
  $('#btn-auto').onclick = () => calibrate('auto');
  // „Ecken von Hand“, Test-Ball, Aufnahme und Foto: Knöpfe vorerst ausgeblendet (Tasten E, B, V gehen weiter)
  if ($('#btn-manual')) $('#btn-manual').onclick = () => calibrate('manual');
  $('#btn-mouse').onclick = () => { mode = 'mouse'; setFakeBall(false); startPlaying(); };
  if ($('#btn-fake')) $('#btn-fake').onclick = () => {
    if (!source || !config.calib) { setMessage('Für den Test-Ball zuerst die Kamera starten und kalibrieren.'); return; }
    mode = 'camera';
    startPlaying();
    setFakeBall(true);
  };
  if ($('#btn-record')) $('#btn-record').onclick = toggleRecording;
  if ($('#btn-snapshot')) $('#btn-snapshot').onclick = () => { if (!source || !saveSnapshot(source)) setMessage('Für das Foto zuerst die Kamera starten.'); };
  const playNow = () => {
    // noch nicht eingerichtet: gleich zur Einrichtung führen statt nur einen Hinweis zu zeigen
    if (!source || !config.calib) {
      showTab('setup');
      $('#btn-quick')?.focus();
      return setMessage(!source ? 'Zuerst einrichten: Kamera starten und kalibrieren.' : 'Bitte zuerst kalibrieren.');
    }
    mode = 'camera';
    setFakeBall(false);
    startPlaying();
  };
  // Trainingsplan starten (Reiter „Training“): mit Kamera wie „Spielen“, oder zum Testen mit der Maus
  startTraining = (plan, mouse) => {
    if (!mouse && (!source || !config.calib)) {
      showTab('setup');
      $('#btn-quick')?.focus();
      return setMessage('Für das Training zuerst einrichten: Kamera starten und kalibrieren. Oder „Mit der Maus testen“.');
    }
    mode = mouse ? 'mouse' : 'camera';
    setFakeBall(false);
    startPlaying(() => app.trainingStart(plan));
  };
  $('#btn-play').onclick = playNow;
  $('#btn-quick-play').onclick = playNow;
  $('#btn-manual-quick').onclick = () => { if (!calibrating && source) calibrate('manual'); };
}

function setRotation(deg) {
  config.rotation = ((deg % 360) + 360) % 360;
  saveConfig();
  engine.resize();
  refreshSetup();
}

function setMuted(muted) {
  config.muted = sound.muted = muted;
  saveConfig();
  refreshSetup();
}

/** Verhindert, dass der Bildschirm (und damit der Beamer) während des Spielens abschaltet. */
async function keepAwake() {
  try {
    await navigator.wakeLock?.request('screen');
  } catch {
    // nicht unterstützt oder vom System abgelehnt – dann eben ohne
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && setupEl.hidden) keepAwake();
});

function startPlaying(then = () => app.menu()) {
  // Übungsmodus verlassen: die Übungs-Abzeichen verschwinden wieder
  if (!practiceNow()) app.endPractice();
  // Ein noch laufender Erkennungstest wird abgebrochen, sonst sucht das Spiel im ganzen Kamerabild
  if (recognition) { recognition = null; $('#test-box').hidden = true; $('#btn-test').disabled = false; }
  updateRegion();
  setMessage();
  sound.resume();
  keepAwake();
  // Spielen heißt meist: Bild auf den Beamer – dann gleich Vollbild (abschaltbar in den Einstellungen)
  if (config.autoFullscreen !== false && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  showSetup(false);
  then();
  const aspect = stage.width / stage.height;
  if (mode === 'camera' && config.calib && Math.abs(config.calib.aspect - aspect) / aspect > 0.03) {
    engine.showToast('Fenstergröße hat sich geändert – bitte neu kalibrieren (Taste C)', 8);
  }
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
}

// ---------- Kalibrierung ----------

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const calibrationIO = {
  wait,
  show: (fn) => { engine.override = fn; },
  onClick: (fn) => { engine.clickOverride = fn; },
  onCancel: (fn) => { cancelCalibration = fn; },
  /** Mittelt drei Kamerabilder, damit Bildrauschen nicht stört. */
  async grabGray() {
    let sum = null, w = 0, h = 0;
    for (let i = 0; i < 3; i++) {
      await wait(70);
      sim?.render();
      const img = tracker.grab(source);
      if (!img) return null;
      const g = toGray(img.data);
      ({ width: w, height: h } = img);
      if (!sum) sum = g; else for (let k = 0; k < g.length; k++) sum[k] += g[k];
    }
    for (let k = 0; k < sum.length; k++) sum[k] /= 3;
    return { data: sum, w, h };
  },
  snapshot() {
    sim?.render();
    const w = source.videoWidth || source.width;
    const h = source.videoHeight || source.height;
    if (!w) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(source, 0, 0);
    return c;
  },
};

async function calibrate(kind) {
  if (calibrating) return;
  if (!source) return setMessage('Bitte zuerst die Kamera starten.');
  setMessage();
  sound.resume();
  calibrating = true;
  setupEl.hidden = true;
  try {
    const result = kind === 'auto'
      ? await autoCalibrate(calibrationIO, engine.fieldCorners())
      : await manualCalibrate(calibrationIO, engine.fieldCorners());
    config.calib = { ...result, aspect: stage.width / stage.height, shape: config.fieldShape };
    saveConfig();
    updateRegion();
    engine.override = null;
    // Gleich danach die Verzögerung messen (Feld blitzt ein paar Mal auf) und den Vorhalt einstellen
    const ms = result.missing?.length ? null : await measureLatency(true);
    calibrating = true; // measureLatency gibt die Sperre frei – bis zum Ende hier noch halten
    mode = 'camera';
    startPlaying();
    const pct = Math.round((result.seen ?? 1) * 100);
    if (result.missing?.length) {
      engine.showToast(`Achtung: Kamera sieht nur ${pct} % vom Feld. Es fehlt: ${result.missing.join(', ')}`, 8);
    } else {
      engine.showToast(ms != null
        ? `Kalibrierung fertig ✔ Verzögerung ${ms} ms gemessen, Vorhalt eingestellt`
        : 'Kalibrierung fertig ✔ Die Kamera sieht das ganze Feld', ms != null ? 6 : undefined);
    }
    return !result.missing?.length;
  } catch (err) {
    engine.override = null;
    showSetup(true);
    setMessage(err.message);
  } finally {
    engine.override = null;
    engine.clickOverride = null;
    cancelCalibration = null;
    calibrating = false;
  }
  return false;
}

// ---------- Schnellstart: alles automatisch ----------

/**
 * Ein Knopf für alles: Kamera starten (falls aus), Vollbild, automatisch kalibrieren (mit Verzögerung),
 * danach der Selbst-Check mit dem Ball in der Feldmitte – er prüft Boden und Licht, wählt das passende
 * Farbschema (dunkel oder weiß) und Robins Darstellung und lernt die Ballfarbe.
 */
async function quickSetup() {
  if (calibrating) return;
  const status = $('#quick-status');
  const say = (t) => { status.textContent = tr(t); };
  sound.resume();
  // Vollbild gleich beim Klick anfragen (geht nur direkt nach einem Klick)
  if (!document.fullscreenElement) toggleFullscreen();
  if (!source) {
    say('Kamera startet …');
    await startCamera($('#camera-select').value || config.cameraId);
    if (!source) return say('Die Kamera ließ sich nicht starten – im Browser „Zulassen“ wählen und nochmal drücken.');
    await wait(1500); // Belichtung einpendeln lassen
  }
  say('Kalibriere …');
  const ok = await calibrate('auto');
  if (!ok) {
    // sichtbarer Ausweg statt nur Taste E
    $('#btn-manual-quick').hidden = false;
    $('#btn-quick').textContent = tr('Nochmal versuchen');
    return say('Hat nicht geklappt – Raum etwas abdunkeln und nochmal, oder die Ecken von Hand anklicken.');
  }
  $('#btn-manual-quick').hidden = true;
  say('Selbst-Check: Ball in die Mitte legen …');
  await selfCheck();
  say(config.calib ? 'Ergebnis vom Selbst-Check:' : '');
  if (!$('#quick-done').hidden) $('#btn-quick-play').focus();
}

// ---------- Selbst-Check ----------

/**
 * Zeigt Testbilder und schaut mit der Kamera, wie sie bei euch ankommen: Wird der Ball (in der Feldmitte)
 * auf dunklem und auf weißem Licht erkannt? Sieht die Kamera woanders „Bälle“? Hält sie Robin für den Ball?
 * Daraus wählt die App den Modus und Robins Darstellung und lernt die Ballfarbe für beide Modi.
 */
async function selfCheck() {
  if (calibrating) return;
  if (!source || !config.calib) return setMessage('Für den Selbst-Check zuerst die Kamera starten und kalibrieren.');
  setMessage();
  calibrating = true;
  setupEl.hidden = true;
  updateRegion();
  const f = engine.field;
  const DARK = 'hsl(224 70% 6%)';
  // Testbild malen: Hintergrund und Inhalt in Feld-Einheiten, genau wie im Spiel
  const show = (bg, extra) => {
    engine.override = (ctx) => {
      ctx.save();
      ctx.translate(f.x + f.pw / 2, f.y + f.ph / 2);
      ctx.rotate(f.rot);
      ctx.scale(f.scale, f.scale);
      ctx.translate(-f.w / 2, -f.h / 2);
      ctx.beginPath();
      ctx.rect(0, 0, f.w, f.h);
      ctx.clip();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, f.w, f.h);
      extra?.(ctx);
      ctx.restore();
    };
  };
  const toField = (p) => {
    const q = applyHomography(config.calib.H, p.x, p.y);
    return engine.toField(q.x * engine.canvas.width, q.y * engine.canvas.height);
  };
  const wide = (c) => ({ ...c, hTol: (c.hTol ?? 14) + 16, sMin: (c.sMin ?? 0.4) * 0.6, vMin: (c.vMin ?? 0.3) * 0.75 });
  // warten, bis das neue Bild bei der Kamera angekommen ist (und Robin hereingekommen ist)
  const settle = () => wait(Math.max(700, (config.latencyMeasured || config.latency || 150) + 450));
  const measure = async (color) => {
    const frames = [];
    for (let i = 0; i < 5; i++) {
      await wait(80);
      sim?.render();
      frames.push(tracker.scan(source, color).map((c) => ({ ...c, f: toField(c) })));
    }
    return frames;
  };
  const center = { x: f.w / 2, y: f.h / 2 };
  const near = (c) => Math.hypot(c.f.x - center.x, c.f.y - center.y) < f.h * 0.22;
  const custom = (l) => { if (!l) return null; const c = { ...l }; delete c.pale; return { preset: 'custom', ...c }; };
  // Ballfarbe je Modus (die aktuelle gilt für den aktuellen Modus)
  const darkColor = (config.inverted ? config.ballDark : config.ball) ?? config.ball;
  const lightColor = (config.inverted ? config.ball : config.ballLight) ?? config.ball;
  const look = async (bg, color) => {
    show(bg);
    await settle();
    const frames = await measure(wide(color));
    const ball = frames.filter((l) => l.some(near)).length >= 3;
    const noise = frames.reduce((a, l) => a + l.filter((c) => !near(c)).length, 0) / frames.length;
    // die Ballfarbe unter diesem Licht lernen (aus dem letzten Bild)
    const hit = ball && frames.at(-1).find(near);
    const at = hit && tracker.toFrame(hit);
    // wie der Boden unter diesem Licht aussieht (Helligkeit, Farbstich)
    const img = tracker.frame;
    const floor = img && floorStats(img.data, img.width, img.height, tracker.regionFor(img.width, img.height));
    return { ball, noise, floor, learned: at ? custom(tracker.learnBall(at.x, at.y)) : null };
  };
  const coachBefore = { hidden: coachFigure.hidden, contrast: coachFigure.contrast };
  try {
    // 1. Ball in die Mitte legen lassen
    for (let s = 5; s > 0; s--) {
      show(DARK, (ctx) => {
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(center.x, center.y, BALL_RADIUS * 2.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `600 44px ${theme.family}`;
        ctx.textAlign = 'center';
        ctx.fillText(tr('Selbst-Check: Ball in den Kreis legen'), center.x, center.y - BALL_RADIUS * 2.2 - 60);
        ctx.font = `700 64px ${theme.family}`;
        ctx.fillText(String(s), center.x, center.y + BALL_RADIUS * 2.2 + 90);
      });
      await wait(1000);
    }
    // 2. Dunkles und weißes Licht
    const dark = await look(DARK, darkColor);
    const light = await look('#ffffff', lightColor);
    const ballDark = dark.learned ?? darkColor;
    const ballLight = light.learned ?? lightColor;
    const floor = floorAdvice({ dark: dark.floor, light: light.floor }, (config.ball?.h ?? BALL_PRESETS[config.ball?.preset]?.h ?? 55));
    const mode = decide({ dark, light, floor }, { inverted: config.inverted });
    // 3. Robin farbig und schwarz-weiß auf dem gewählten Hintergrund
    const color = mode.inverted ? ballLight : ballDark;
    const robinTest = async (contrast) => {
      coachFigure.hidden = false;
      coachFigure.contrast = contrast;
      show(mode.inverted ? '#ffffff' : DARK, (ctx) => coachFigure.draw(ctx, 205, 1000, 700, { crop: 0.56 }));
      await settle();
      const frames = await measure(color);
      const r = coachFigure.rect;
      return frames.reduce((a, l) => a + l.filter((c) => inRect(c.f, r, 10) && !near(c)).length, 0) / frames.length;
    };
    const robin = { farbe: await robinTest(false), kontrast: await robinTest(true) };
    const res = decide({ dark, light, robin, floor }, { inverted: config.inverted, coach: coachMode() });
    // übernehmen
    config.ballDark = { ...ballDark };
    config.ballLight = { ...ballLight };
    config.inverted = res.inverted;
    config.ball = { ...(res.inverted ? ballLight : ballDark) };
    config.coach = res.coach;
    saveConfig();
    if (dark.ball || light.ball) ballSeen = true; // der Selbst-Check hat den Ball gesehen
    distractors.reset();
    const learnedNote = dark.learned || light.learned ? ` Ballfarbe gelernt für: ${[dark.learned && 'dunklen', light.learned && 'weißen'].filter(Boolean).join(' und ')} Modus.` : '';
    selfCheckNotes = [...res.notes.map(tr), tr(learnedNote.trim())].filter(Boolean);
  } catch (err) {
    selfCheckNotes = [tr('Der Selbst-Check hat nicht geklappt: ') + (err?.message ?? '')];
  } finally {
    Object.assign(coachFigure, coachBefore);
    applyCoach();
    engine.override = null;
    calibrating = false;
    showSetup(true);
    $('#inverted-on').checked = !!config.inverted;
    $('#coach').value = coachMode();
    const box = $('#selfcheck-result');
    box.replaceChildren(...selfCheckNotes.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
    box.hidden = !selfCheckNotes.length;
  }
}
let selfCheckNotes = [];

// ---------- Tastatur ----------

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLSelectElement) return;
  if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;
  const key = e.key.toLowerCase();
  if (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox' && e.target.type !== 'radio') return;
  if (key === 'f') toggleFullscreen();
  else if (key === 'r') setRotation(config.rotation + 90);
  else if (key === 'm') { setMuted(!config.muted); engine.showToast(config.muted ? 'Ton aus' : 'Ton an', 1.5); }
  else if (key === 'd') debugEl.hidden = !debugEl.hidden;
  else if (key === 'v') toggleRecording();
  else if (key === 'b' && setupEl.hidden && mode === 'camera') {
    if (fakeBall) engine.showToast('Test-Ball aus', 2);
    setFakeBall(!fakeBall);
  }
  else if (key === ' ' && setupEl.hidden) { e.preventDefault(); engine.scene?.togglePause?.(); }
  else if (key === 'c' && !calibrating && source) calibrate('auto');
  else if (key === 'e' && !calibrating && source) calibrate('manual');
  else if (key === 'escape') {
    if (cancelCalibration) cancelCalibration();
    else if (calibrating || !setupEl.hidden) return;
    else if (engine.scene instanceof MenuScene) showSetup(true);
    else if (app.training && !app.training.done) app.trainingEnd(); // Trainingsplan: Esc beendet mit Auswertung
    else app.menu();
  }
});

// ---------- Fehler sichtbar machen ----------

// Geht im Spiel etwas schief, soll kein stummes schwarzes Bild stehen bleiben.
let errorShown = false;
function reportError(err) {
  console.error(err);
  if (errorShown) return;
  errorShown = true;
  engine.showToast('Da ist etwas schiefgelaufen – bitte die Seite neu laden', 30);
  setMessage(`Fehler: ${err?.message ?? err}. Bitte die Seite neu laden.`);
}
window.addEventListener('error', (e) => reportError(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => reportError(e.reason));

// ---------- Start ----------

// Begrüßungsseite: Erklärung und Spendenaufruf, vor der App (einmal je Sitzung)
let logoReady = () => {};
let showTab = () => {};
const openWelcome = initWelcome({
  logo: new Promise((done) => { logoReady = done; }),
  // „Schnellstart“: gleich ohne Kamera spielen (Maus als Ball)
  goto: (tab) => (tab === 'try' ? $('#btn-mouse').click() : showTab(tab)),
  friend: (link) => { const id = parseShare(link); if (id) playersPanel.offerFriend(id); },
  // Beispiel-Kennzahlen für die Begrüßungsseite: ein ausgedachter Spieler „Toni“ (keine echten Daten)
  stats: () => ({
    name: 'Toni',
    tiles: [['Trainingstage', '23'], ['Runden', '187'], ['Minuten gespielt', '412'], ['Sterne', '264'], ['Ballkontakte', '9.640'], ['Schnellster Ball', '21,4 km/h']],
  }),
});
$('#btn-about').onclick = openWelcome;
$('#btn-home').onclick = openWelcome;
// Leiste der App: dieselben Punkte wie auf der Startseite
const tryBtn = $('#btn-try'); if (tryBtn) tryBtn.onclick = () => $('#btn-mouse').click();
const donateBtn = $('#btn-donate'); if (donateBtn) donateBtn.onclick = () => { openWelcome(); requestAnimationFrame(() => $('#w-spende')?.scrollIntoView()); };

// Bild der Vereinsanlage: Hintergrund für Menü und Übungsauswahl. Fehlt die Datei, bleibt es beim Tuch.
engine.backdrop = Object.assign(new Image(), { src: 'assets/platz.webp' });

// Vereinslogo: assets/logo.svg oder assets/logo.png. Fehlt die Datei, bleibt der Platz leer.
(function loadLogo([src, ...rest]) {
  if (!src) return;
  const img = new Image();
  img.onload = () => {
    app.logo = img;
    setClubLogo(img);
    logoReady(src);
  };
  img.onerror = () => loadLogo(rest);
  img.src = src;
})(['assets/logo.svg', 'assets/logo.png']);
document.title = BRAND.name;
$('#brand').textContent = BRAND.name;

// Schrift vorab laden, damit schon das erste Bild stimmt.
for (const weight of [400, 500, 600]) document.fonts?.load(`${weight} 20px "Fredoka"`).catch(() => {});

if (config.calib && !calibOk(config.calib)) { config.calib = null; saveConfig(); } // verunglückte alte Kalibrierung verwerfen
setBallHue(config.ball.h, config.ball.hTol);
setFieldMeters(config.fieldMeters);
theme.figures = config.figures === 'random' ? randomMotif() : config.figures || 'classic'; // Kugeln und Sterne oder Blumen und Schmetterlinge
engine.theme = worldNow(); // jede Sitzung beginnt in einer anderen Welt (im Vereinsdesign immer Blau-Weiss)
// anonyme Nutzungsstatistik (nur Zahlen, nie Namen – siehe track.js)
track('app_open', { version: VERSION });
preloadSprites(); // gezeichnete Spielfiguren gleich laden
// Spiele der ersten Herren und Damen (für die Einladungen nach einer Übung)
fetch('data/spiele.csv').then((r) => (r.ok ? r.text() : '')).then((csv) => { app.matches = parseMatches(csv); }).catch(() => {});

// Beim ersten Besuch nach dem Namen fragen (solange der Spieler noch „Spieler 1“ heißt und nichts gespielt hat)
function askName() {
  const p = app.profile;
  const fresh = p && /^Spieler \d+$/.test(p.name) && !p.history?.length && !config.nameAsked;
  $('#name-ask').hidden = !fresh;
  $('#hero-ready').hidden = fresh;
  // solange gefragt wird, nur die Frage zeigen
  for (const el of document.querySelectorAll('.hero > #start-note, .hero > .actions')) el.hidden = fresh;
  if (fresh) setTimeout(() => $('#name-input').focus(), 50);
}
// Gesicherte Spieler nach jedem Speichern mit dem Server abgleichen (ohne Namen, siehe cloud.js)
const codesMade = () => { saveConfig(); playersPanel.render(); };
afterSave.add(() => syncProfiles(config.profiles, codesMade));
// gleich beim Start: Spieler, die noch keinen Code haben (z. B. von vor der Umstellung), bekommen jetzt einen
ensureCodes(config.profiles).then((made) => made && codesMade());

/** Den neuen Code groß zeigen – mit der Bitte, ihn aufzuschreiben. */
export function showCode(id) {
  $('#code-value').textContent = formatCode(id);
  $('#code-box').hidden = false;
  $('#code-ok').focus();
}
$('#code-ok').onclick = () => { $('#code-box').hidden = true; };

const nameMsg = (t) => { $('#name-msg').textContent = t; };
$('#name-ask').onsubmit = async (e) => {
  e.preventDefault();
  const name = $('#name-input').value.trim();
  if (!name) return $('#name-input').focus();
  nameMsg('');
  app.profile.name = name.slice(0, 14);
  // Punktestände unter einem Code sichern (ohne Namen). Ist der Server nicht erreichbar, holt
  // syncProfiles das später nach – der Code steht dann unter „Spieler“.
  try { showCode(await createCloud(app.profile)); } catch { /* später */ }
  config.nameAsked = true;
  saveConfig();
  refreshSetup();
  app.menu();
  askName();
  // gleich zum Ausprobieren einladen – ohne Kamera und Beamer, mit der Maus als Ball
  const hint = $('#try-hint');
  hint.textContent = `Schön, dass du da bist, ${app.profile.name}! Probier es gleich aus – ohne Kamera und Beamer, einfach mit der Maus als Ball.`;
  hint.hidden = false;
  $('#btn-mouse').classList.add('invite');
};
$('#name-skip').onclick = () => { config.nameAsked = true; saveConfig(); askName(); };
$('#restore-open').onclick = () => { $('#restore').hidden = !$('#restore').hidden; if (!$('#restore').hidden) $('#restore-code').focus(); };

/** Spieler mit Code zurückholen; ersetzt einen frischen, noch leeren Spieler, sonst kommt er dazu. */
export async function restorePlayer(code, name) {
  const p = await restoreCloud(code, name.slice(0, 14));
  const fresh = app.profile && /^Spieler \d+$/.test(app.profile.name) && !app.profile.history?.length;
  const same = config.profiles.findIndex((x) => x.cloud === p.cloud);
  if (same >= 0) config.profiles[same] = p;
  else if (fresh) config.profiles[config.profiles.indexOf(app.profile)] = p;
  else config.profiles.push(p);
  config.current = p.id;
  config.nameAsked = true;
  saveConfig();
  refreshSetup();
  app.menu();
  askName();
  return p;
}
$('#restore-go').onclick = async () => {
  const name = $('#name-input').value.trim();
  if (!name) { nameMsg('Bitte oben deinen Vornamen eingeben.'); return $('#name-input').focus(); }
  try {
    const p = await restorePlayer($('#restore-code').value, name);
    setMessage(`Willkommen zurück, ${p.name}! Deine Punkte und Abzeichen sind wieder da.`);
  } catch (err) {
    nameMsg(err.status === 404 ? 'Diesen Code gibt es nicht – bitte genau abschreiben.' : err.status ? err.message : 'Der Server ist gerade nicht erreichbar.');
  }
};
askName();

// „Für offline speichern“: alle Dateien einmal laden, damit die App ohne Internet ganz läuft
{
  const btn = $('#btn-offline'), status = $('#offline-status'), bar = $('#offline-progress');
  const mb = (b) => (b / 1e6).toFixed(0);
  const showLast = () => {
    const at = lastSaved();
    status.textContent = at ? tr(`Zuletzt gespeichert am ${new Date(at).toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE')}`) : '';
  };
  if (!offlineSupported()) {
    btn.disabled = true;
    status.textContent = tr('Dieser Browser kann die App nicht offline speichern.');
  } else { showLast(); refreshOffline(VERSION); }
  btn.onclick = async () => {
    if (!navigator.onLine) { status.textContent = tr('Dafür braucht es einmal Internet.'); return; }
    btn.disabled = true;
    bar.hidden = false;
    bar.value = 0;
    try {
      const r = await saveOffline(({ done, total, bytes }) => {
        bar.value = done / total;
        status.textContent = tr(`Speichere … ${Math.round((100 * done) / total)} % (${mb(bytes)} MB)`);
      }, VERSION);
      status.textContent = r.failed
        ? tr(`${r.failed} Dateien fehlen noch – bitte nochmal tippen.`)
        : tr(`Fertig: alles gespeichert (${mb(r.size)} MB). Die App geht jetzt auch ohne Internet.`);
    } catch {
      status.textContent = tr('Das hat nicht geklappt – bitte später nochmal versuchen.');
    }
    btn.disabled = false;
    bar.hidden = true;
  };
}

// Robins Vorstellung zurücksetzen und gleich abspielen (zum Ansehen des Videos)
$('#btn-intro').onclick = () => {
  if (!app.profile) return;
  app.profile.metCoach = false;
  saveConfig();
  if (!source) { mode = 'mouse'; setFakeBall(false); }
  startPlaying();
  app.menu();
};

// Sprachumschalter oben (Startseite und Einrichtung)
for (const b of document.querySelectorAll('.lang-switch button')) {
  b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  b.onclick = () => {
    if (b.dataset.lang === lang) return;
    // nach dem Neuladen genau hier weitermachen: Startseite (mit Scroll-Position) oder derselbe Reiter
    const w = $('#welcome');
    try { sessionStorage.setItem('hockeyskills.back', JSON.stringify({ welcome: !w.hidden, scroll: w.hidden ? scrollY : w.scrollTop })); } catch { /* egal */ }
    setLang(b.dataset.lang);
  };
}

$('#version').textContent = `Version ${VERSION} · ${versionTime()}`;
$('#version').title = 'Was ist neu?';
// Englisch: nur Einträge mit englischem Text (en), ältere zeigen nur Version und Zeit
$('#changelog-list').replaceChildren(...CHANGELOG.slice(0, 8).map((c) => {
  const li = document.createElement('li');
  li.append(Object.assign(document.createElement('span'), { className: 'cl-v', textContent: `${c.v} · ${versionTime(c)}` }), ` ${english ? c.en ?? '' : c.text}`);
  return li;
}));
$('#version').onclick = () => {
  const box = $('#changelog');
  box.hidden = !box.hidden;
  $('#version').setAttribute('aria-expanded', String(!box.hidden));
};
// Reiter „Spieler“: Zählung der eigenen Links und Stände der Freunde frisch vom Server
document.addEventListener('tabshow', (e) => { if (e.detail === 'players') playersPanel.refreshOnline(); });
// Robin: farbig, in Schwarz-Weiß (Kontrast) oder aus – falls die Kamera ihn für den Ball hält.
// Aus: Die Figur zeichnet nichts, Sprechblasen und Ansagen bleiben.
function coachMode() { return config.coach === false ? 'aus' : ['farbe', 'kontrast', 'aus'].includes(config.coach) ? config.coach : 'farbe'; }
function applyCoach() { coachFigure.hidden = coachMode() === 'aus'; coachFigure.contrast = coachMode() === 'kontrast'; }
applyCoach();
showTab = initTabs();
// hockeyakademie.com/training (leitet auf ?training weiter), auch mit einem geteilten Plan: #plan=…
{
  const shared = /[#&]plan=([\w-]+)/.exec(location.hash)?.[1];
  if (new URLSearchParams(location.search).has('training') || shared) {
    showTab('training');
    if (shared) trainingPanel.openShared(shared);
    history.replaceState(null, '', location.pathname);
  }
}
sound.muted = config.muted;
voice.enabled = config.voice;
// Ton freischalten: Browser spielen Ton oft erst nach einem Tippen ab. Jedes Tippen schaltet frei und
// holt eine gesperrte Ansage nach; solange gesperrt ist, zeigt ein Knopf „Ton an“, was zu tun ist.
const soundBtn = $('#sound-unlock');
const unlockAudio = () => { voice.unlock(); sound.resume(); soundBtn.hidden = true; };
['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, unlockAudio, { capture: true }));
voice.onBlocked = () => { soundBtn.hidden = false; };
music.enabled = config.music;
buildSetup();
app.menu();
startHowTo($('#howto'));
showSetup(true);
engine.start();
if (SIM) {
  startCamera();
} else if (navigator.permissions?.query) {
  // Kamera nur dann sofort starten, wenn der Zugriff schon früher erlaubt wurde.
  navigator.permissions.query({ name: 'camera' })
    .then((p) => { if (p.state === 'granted') startCamera(config.cameraId); })
    .catch(() => {});
}

// Offline-Betrieb: Einmal online geladen, startet die App danach auch ohne Internet.
if ('serviceWorker' in navigator && !SIM) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
