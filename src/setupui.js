// Bedienung der Einrichtungsseite: Reiter umschalten und den gewählten Reiter merken.
// Alles Fachliche (Kamera, Ball, Kalibrierung, Spieler) steckt in main.js.
// Dazu die Bewegung der Seite: Die Markierung gleitet zum gewählten Reiter, der Inhalt kommt aus der
// Richtung, in die man blättert, Kennzahlen zählen hoch. Wer am Gerät „weniger Bewegung“ eingestellt
// hat, bekommt nur die Zustandswechsel ohne Bewegung.

const KEY = 'skiller-tab';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Zahlen in Elementen mit data-count zählen von 0 auf ihren Wert (einmal, wenn der Reiter aufgeht). */
function countUp(root) {
  if (calm()) return;
  for (const node of root.querySelectorAll('[data-count]')) {
    const end = Number(node.dataset.count);
    if (!Number.isFinite(end) || end <= 0) continue;
    const start = performance.now(), ms = 500 + Math.min(400, end * 4);
    const tick = (now) => {
      const k = Math.min(1, (now - start) / ms), eased = 1 - (1 - k) ** 3;
      node.textContent = Math.round(end * eased).toLocaleString('de-DE');
      if (k < 1 && node.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

/** Kleines Konfetti aus einem Element heraus (für den Moment, in dem alles eingerichtet ist). */
export function confetti(from) {
  if (calm() || !from?.animate) return;
  const box = from.getBoundingClientRect();
  const colors = ['#ffffff', '#8fbaff', '#1848c8', '#6ff0a8'];
  for (let i = 0; i < 26; i++) {
    const bit = document.createElement('i');
    bit.className = 'confetti-bit';
    bit.style.left = `${box.left + box.width / 2}px`;
    bit.style.top = `${box.top + box.height / 2}px`;
    bit.style.background = colors[i % colors.length];
    document.body.append(bit);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, far = 70 + Math.random() * 130;
    bit.animate([
      { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far}px) rotate(${Math.random() * 300}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${Math.cos(angle) * far * 1.15}px, ${Math.sin(angle) * far + 110}px) rotate(${300 + Math.random() * 300}deg)`, opacity: 0 },
    ], { duration: 950 + Math.random() * 350, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }).onfinish = () => bit.remove();
  }
}

export function initTabs() {
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  const pill = document.querySelector('.tab-pill');
  let current = null;
  /** Schiebt die Markierung unter den gewählten Reiter. */
  const place = (animate) => {
    const tab = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
    if (!pill || !tab || !tab.offsetWidth) return;
    pill.style.transition = animate && !calm() ? '' : 'none';
    pill.style.width = `${tab.offsetWidth}px`;
    pill.style.transform = `translateX(${tab.offsetLeft}px)`;
    pill.classList.add('ready');
  };
  const show = (id) => {
    const from = tabs.findIndex((t) => t.dataset.tab === current), to = tabs.findIndex((t) => t.dataset.tab === id);
    for (const t of tabs) {
      t.setAttribute('aria-selected', String(t.dataset.tab === id));
      // schmale Bildschirme: der gewählte Reiter bleibt in der Leiste sichtbar
      if (t.dataset.tab === id) t.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
    for (const p of panels) {
      const on = p.dataset.panel === id;
      p.hidden = !on;
      p.classList.remove('enter');
      if (on && current && current !== id) {
        // Inhalt kommt aus der Richtung, in die geblättert wurde
        p.style.setProperty('--dir', to > from ? 1 : -1);
        void p.offsetWidth; // Neustart der Animation
        p.classList.add('enter');
        countUp(p);
      }
    }
    place(current !== null);
    current = id;
    try { localStorage.setItem(KEY, id); } catch { /* ohne Speicher geht es auch */ }
  };
  for (const t of tabs) t.onclick = () => show(t.dataset.tab);
  for (const b of document.querySelectorAll('[data-goto]')) b.onclick = () => show(b.dataset.goto);
  window.addEventListener('resize', () => place(false));
  document.fonts?.ready?.then(() => place(false));
  let first = 'start';
  try { first = localStorage.getItem(KEY) || 'start'; } catch { /* egal */ }
  show(tabs.some((t) => t.dataset.tab === first) ? first : 'start');
  return Object.assign(show, { place: () => place(false) });
}

/** Menü-Knöpfe fürs Handy: klappen die Reiter (App) bzw. die Links (Startseite) auf und wieder zu. */
export function initBurgers() {
  const pairs = [[document.querySelector('.tabs-burger'), document.querySelector('#setup'), '#app-tabs button'],
    [document.querySelector('.w-burger'), document.querySelector('.w-nav'), '.w-nav-links a, .w-nav-links button']];
  for (const [btn, box, items] of pairs) {
    if (!btn || !box) continue;
    const cls = box.id === 'setup' ? 'menu-open' : 'open';
    const set = (on) => { box.classList.toggle(cls, on); btn.setAttribute('aria-expanded', String(on)); };
    btn.addEventListener('click', () => set(!box.classList.contains(cls)));
    // nach der Wahl wieder zuklappen (die Knöpfe behalten ihre eigene Aufgabe)
    for (const b of box.querySelectorAll(items)) b.addEventListener('click', () => set(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }
}
