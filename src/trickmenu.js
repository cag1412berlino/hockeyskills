// Auswahl beim Tricktrainer: Runde auf Zeit oder Dauertraining zu einem Thema.
import { DwellButton, icons, title, text, tone } from './ui.js';
import { ButtonScene, grid } from './scenebase.js';
import { TOPICS, variants } from './games/tricks.js';
import { ball, stopwatch } from './iconart.js';

/** Symbol eines Themas: der Weg seines typischen Tricks um den Verteidiger – Ball am Start, Pfeil am Ende. */
function topicIcon(topicId, lefty = false) {
  if (topicId === 'runde') return stopwatch;
  // Jedes Thema zeigt seinen typischen Trick in der richtigen Richtung
  const name = TOPICS.find((t) => t.id === topicId)?.icon;
  const v = variants(3, topicId, lefty).find((x) => x.move.name === name) ?? variants(3, topicId, lefty)[0];
  const raw = v.move.pts.map(([x, y]) => [x * v.mirror, y]);
  // in den Knopf einpassen (Verteidiger bei 0,0 gehört mit dazu)
  const xs = [0, ...raw.map((q) => q[0])], ys = [0, ...raw.map((q) => q[1])];
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const chain = topicId === 'kette', all = topicId === 'alle';
  return (ctx, r) => {
    const k = (r * (chain ? 0.95 : 1.15)) / span;
    const P = raw.map(([x, y]) => [(x - cx) * k, (y - cy) * k]);
    const draw = (pts, dx = 0, dy = 0, alpha = 1) => {
      const d = [(0 - cx) * k + dx, (0 - cy) * k + dy];
      // Verteidiger: zarte Scheibe mit Ring
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(d[0], d[1], r * 0.15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
      ctx.lineWidth = r * 0.035; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.arc(d[0], d[1] - r * 0.035, r * 0.05, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
      // Weg
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = r * 0.07; ctx.strokeStyle = '#fff';
      ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x + dx, y + dy)); ctx.stroke();
      // Pfeilspitze am Ende
      const [x1, y1] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 2];
      const a = Math.atan2(y1 - y0, x1 - x0), h = r * 0.17;
      ctx.beginPath();
      ctx.moveTo(x1 + dx + Math.cos(a) * h * 0.4, y1 + dy + Math.sin(a) * h * 0.4);
      ctx.lineTo(x1 + dx + Math.cos(a + 2.5) * h, y1 + dy + Math.sin(a + 2.5) * h);
      ctx.lineTo(x1 + dx + Math.cos(a - 2.5) * h, y1 + dy + Math.sin(a - 2.5) * h);
      ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.globalAlpha = 1;
      ball(ctx, pts[0][0] + dx, pts[0][1] + dy, r * 0.13 * (chain ? 0.85 : 1));
    };
    if (chain) {
      // zwei Verteidiger hintereinander: zweiter Trick etwas versetzt und zarter
      draw(P, r * 0.22, -r * 0.3, 0.5);
      draw(P, -r * 0.22, r * 0.22);
    } else draw(P);
    if (all) sparkle(ctx, r * 0.5, -r * 0.5, r * 0.12);
  };
}

/** kleines Funkeln (vier Zacken) */
function sparkle(ctx, x, y, s) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, k = i % 2 ? 0.3 : 1; ctx.lineTo(x + Math.cos(a) * s * k, y + Math.sin(a) * s * k); }
  ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
}

export class TrickMenuScene extends ButtonScene {
  constructor(app, game) {
    super(app);
    this.game = game;
  }

  layout() {
    const { app } = this;
    const colors = app.palette();
    const accent = app.accentOf(this.game);
    const items = [{ id: 'runde', name: 'Runde auf Zeit' }, ...TOPICS];
    this.buttons = grid(items, this.field.w, (t, x, y, r, i) => new DwellButton({
      x, y: y + 20, r: r * 0.92, color: i === 0 ? '#fff' : accent ?? colors[i % 4],
      icon: topicIcon(t.id, !!app.profile.lefty), label: t.name, sub: i === 0 ? 'mit Sternen' : '',
      onActivate: this.act(() => (t.id === 'runde' ? app.trickLevels(this.game) : app.trickTopic(t.id))),
    }));
    this.buttons.push(new DwellButton({ x: 90, y: 920, r: 54, icon: icons.back, onActivate: this.act(() => app.menu()) }));
  }

  draw(ctx) {
    const { w } = this.field;
    const c = this.app.accentOf(this.game) ?? this.app.palette()[1];
    title(ctx, 'Tricks', w / 2, 82, 76, c);
    text(ctx, 'Runde auf Zeit – oder ein Thema üben, so lange du magst. Aufhören: Ball aufs X.', w / 2, 148, 22, tone(c, 85), 'center', 0, 400);
    super.draw(ctx);
  }
}
