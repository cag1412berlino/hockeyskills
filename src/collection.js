// Sammlung: alle Sammelstücke aus der Schatzkiste. Was man schon hat, lässt sich hier an- und ablegen.
import { DwellButton, icons, text, title, caption, star, drawHat } from './ui.js';
import { coachFigure } from './coachfigure.js';
import { ButtonScene } from './scenebase.js';
import { ITEMS, todaysMissions } from './quests.js';
import { trailColors } from './engine.js';

/** Kleines Bild eines Sammelstücks für den Knopf. */
function itemIcon(item, owned) {
  return (ctx, r) => {
    ctx.globalAlpha = owned ? 1 : 0.28;
    if (item.kind === 'hat') {
      ctx.save();
      ctx.scale(r / 82, r / 82);
      ctx.translate(-2, 62);
      drawHat(ctx, item.id);
      ctx.restore();
    } else {
      // Schweif: eine Reihe kleiner werdender Punkte in den Farben des Schweifs
      const colors = trailColors(item.id.replace('trail_', ''));
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(r * (0.42 - i * 0.2), r * (-0.12 + Math.sin(i * 1.2) * 0.14), r * (0.2 - i * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };
}

export class CollectionScene extends ButtonScene {
  hideNote = true; // unten steht eine eigene Infozeile
  plain = true;

  layout() {
    const { app } = this;
    const { w } = this.field;
    const p = app.profile;
    const colors = app.palette();
    const cols = 5, cell = Math.min(180, (w - 80) / cols);
    this.buttons = ITEMS.map((item, idx) => {
      // obere Reihe Schweife, untere Reihe Kopfbedeckungen
      const row = item.kind === 'trail' ? 0 : 1;
      const col = ITEMS.filter((it) => it.kind === item.kind).indexOf(item);
      const owned = !!p.items[item.id];
      const on = p.gear[item.kind] === item.id;
      return new DwellButton({
        x: w / 2 + (col - (cols - 1) / 2) * cell, y: 300 + row * 250, r: 58,
        // vorhandene Stücke auf weißem Aufnäher (dort sind ihre Farben gut zu sehen), fehlende als blaues Fragezeichen
        color: owned ? '#fff' : colors[0],
        icon: owned ? itemIcon(item, true) : (ctx, r) => {
          // fehlende Stücke: das Fragezeichen wackelt neugierig
          ctx.save();
          ctx.rotate(Math.sin(this.time * 2.4 + idx * 1.3) * 0.18);
          text(ctx, '?', 0, r * 0.06 + Math.sin(this.time * 3 + idx) * r * 0.05, r * 1.1, '#fff', 'center', 0, 600);
          ctx.restore();
        },
        label: owned ? item.name.replace(/-Schweif$/, '') : '',
        sub: on ? 'angelegt' : '',
        onActivate: owned ? this.act(() => {
          p.gear[item.kind] = on ? null : item.id; // noch einmal wählen legt es wieder ab
          app.save();
          app.applyGear();
          this.layout();
        }) : () => app.sound.tick(),
      });
    });
    this.buttons.push(new DwellButton({ x: 90, y: 920, r: 54, icon: icons.back, onActivate: this.act(() => app.profileScene()) }));
  }

  draw(ctx) {
    const { app } = this;
    const { w } = this.field;
    const c = app.palette();
    const p = app.profile;
    const have = ITEMS.filter((it) => p.items[it.id]).length;
    title(ctx, 'Sammlung', w / 2, 80, 70, c[1]);
    text(ctx, `${have} von ${ITEMS.length} Sammelstücken · Ballschweife oben, Mützen für den Trainer unten`, w / 2, 142, 26, '#fff', 'center', 0, 500);
    super.draw(ctx);
    // Tagesaufgaben: der Weg zur nächsten Schatzkiste
    const quest = todaysMissions(p, app.categories, app.today());
    const x0 = 175;
    const done3 = quest.list.filter((m) => m.n >= m.target).length;
    text(ctx, 'Deine Tagesaufgaben für heute', x0, 752, 40, '#fff', 'left', 0, 700);
    text(ctx, quest.chest ? `Alle ${quest.list.length} geschafft – die Schatzkiste ist offen! Morgen gibt es neue Aufgaben und eine neue Kiste.`
      : `Schaffe alle ${quest.list.length}, dann öffnet sich die Schatzkiste mit einem neuen Sammelstück.`,
    x0, 798, 24, '#dbe6ff', 'left', 0, 500);
    // je Aufgabe: Haken, Text und ein Balken, der sich beim Öffnen füllt
    const barX = Math.min(w - 560, x0 + 760), grow = 1 - (1 - Math.min(1, Math.max(0, (this.time - 0.4) / 1))) ** 3;
    quest.list.forEach((m, i) => {
      const done = m.n >= m.target, y = 852 + i * 46;
      ctx.beginPath();
      ctx.arc(x0 + 14, y, 15, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      if (done) {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x0 + 7, y); ctx.lineTo(x0 + 12, y + 6); ctx.lineTo(x0 + 22, y - 6);
        ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = 'hsl(224 70% 10%)'; ctx.stroke();
      }
      text(ctx, m.text, x0 + 44, y, 28, '#fff', 'left', 0, 500);
      const k = Math.min(1, m.n / m.target) * grow;
      ctx.beginPath();
      ctx.roundRect(barX, y - 9, 200, 18, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fill();
      if (k > 0) {
        ctx.beginPath();
        ctx.roundRect(barX, y - 9, Math.max(18, 200 * k), 18, 9);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
      if (!done && m.target > 1) caption(ctx, `${m.n.toLocaleString('de-DE')} / ${m.target.toLocaleString('de-DE')}`, barX + 214, y, 20, '#fff', 'left');
    });
    // die Schatzkiste: wackelt, je näher sie ist; offen glitzert sie
    const cx = barX + 380, cy = 880;
    ctx.save();
    ctx.translate(cx, cy + Math.sin(this.time * 2) * 4);
    if (!quest.chest) ctx.rotate(Math.sin(this.time * (6 + done3 * 4)) * 0.03 * (1 + done3 * 1.5));
    icons.chest(ctx, 100);
    ctx.restore();
    if (quest.chest) for (let k = 0; k < 5; k++) star(ctx, cx + Math.cos(this.time + k * 1.26) * 80, cy - 20 + Math.sin(this.time * 1.3 + k * 1.26) * 50, 8 + 4 * Math.sin(this.time * 4 + k), '#ffffff');
    else caption(ctx, `${done3} von ${quest.list.length}`, cx, cy + 74, 22, '#fff', 'center');
    if (quest.chest && !this.cheered) { coachFigure.react('jubel', 3); this.cheered = true; }
    coachFigure.draw(ctx, w - 130, 1000, 430, { crop: 0.5 });
  }
}
