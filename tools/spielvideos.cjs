// Nimmt für die Seite „Spiele“ (spiele.html) jedes Spiel kurz auf: Ein Bot spielt, Playwright filmt,
// ffmpeg schneidet daraus ein kurzes Video (MP4) und ein Standbild (WebP) in assets/spiele/.
// Aufruf (lokaler Server muss laufen, z. B. PORT=8765 node server.js):
//   node tools/spielvideos.cjs [id,id,…]
// Braucht Playwright (mit Chromium) und ffmpeg.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const OUT = path.join(__dirname, '..', 'assets', 'spiele');
const START = 5.5, LENGTH = 7; // Sekunden: Aufnahme ab Spielstart (nach Countdown), Länge des Videos

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spielvideos-'));
  const browser = await chromium.launch();
  const probe = await browser.newPage();
  await probe.goto(BASE);
  const all = await probe.evaluate(async () => (await import('./src/games/index.js')).allGames.map((g) => g.id));
  await probe.close();
  const only = process.argv[2]?.split(',');
  for (const id of all.filter((x) => !only || only.includes(x))) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage();
    await p.addInitScript(() => {
      sessionStorage.setItem('skill-academy-begruesst', '1');
      localStorage.setItem('hockeyskills.api', 'http://127.0.0.1:9/api');
      localStorage.setItem('hockeyskills.v1', JSON.stringify({ profiles: [{ id: 'p1', name: 'Toni', metCoach: true }], nameAsked: true, demos: false, sound: false, voice: false, pairKid: 'aus', board: 'full' }));
    });
    await p.goto(BASE + '?lang=de');
    await p.waitForTimeout(600);
    await p.evaluate(() => document.querySelector('#btn-mouse').click());
    await p.waitForTimeout(1500);
    await p.evaluate(async (id) => {
      const { Bot, SKILLS, goals } = await import('./src/bots.js');
      const app = window.hockey, eng = app.engine;
      eng.note = () => null; // kein „Übungsmodus“-Hinweis im Video
      const bot = new Bot(SKILLS.strong, { x: eng.field.w / 2, y: eng.field.h * 0.6 });
      let last = performance.now();
      eng.ballProvider = () => {
        const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const sc = eng.scene;
        if (sc?.instance && goals[id]) bot.step(dt, goals[id](sc.instance, bot.ball));
        const f = eng.field, c = Math.cos(f.rot), s = Math.sin(f.rot);
        const dx = (bot.ball.x - f.w / 2) * f.scale, dy = (bot.ball.y - f.h / 2) * f.scale;
        return { x: (dx * c - dy * s + f.x + f.pw / 2) / eng.canvas.width, y: (dx * s + dy * c + f.y + f.ph / 2) / eng.canvas.height };
      };
      app.play(app.allGames.find((g) => g.id === id), 2);
      // das X zum Beenden gehört nicht ins Video
      const hide = setInterval(() => { const sc = eng.scene; if (sc?.exit) { sc.exit.draw = () => {}; clearInterval(hide); } }, 20);
    }, id);
    // Die Spielfläche selbst aufnehmen (MediaRecorder auf dem Canvas), ab START für LENGTH Sekunden
    await p.waitForTimeout(START * 1000);
    const b64 = await p.evaluate((ms) => new Promise((resolve) => {
      const canvas = document.querySelector('canvas');
      const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 12e6 });
      const parts = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = async () => {
        const buf = new Uint8Array(await new Blob(parts).arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        resolve(btoa(s));
      };
      rec.start();
      setTimeout(() => rec.stop(), ms);
    }), (LENGTH + 0.3) * 1000);
    await ctx.close();
    const raw = path.join(tmp, `${id}.webm`);
    fs.writeFileSync(raw, Buffer.from(b64, 'base64'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-t', String(LENGTH), '-vf', 'scale=640:-2:flags=lanczos,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', path.join(OUT, `${id}.mp4`)]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '3', '-i', raw, '-frames:v', '1', '-vf', 'scale=960:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '78', path.join(OUT, `${id}.webp`)]);
    fs.rmSync(raw);
    console.log(id, Math.round(fs.statSync(path.join(OUT, `${id}.mp4`)).size / 1024), 'KB');
  }
  await browser.close();
})();
