// Reiter „Training“ in der Einrichtung: Trainingspläne anlegen, speichern und starten.
// Pläne liegen nur auf diesem Gerät (config.trainingPlans). Ein Link (hockeyakademie.com/training/#plan=…)
// gibt die Einstellungen weiter – ohne Spieler und Namen.
import { allCategories, allGames } from '../games/index.js';
import { newPlan, cleanPlan, planToCode, planFromCode, planSummary, planFromTemplate, TEMPLATES, ROUND_SECONDS, TOTAL_MINUTES, PAUSES, LEVELS } from '../trainer.js';
import { tr } from '../i18n.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter((k) => k != null && k !== ''));
  return n;
};
const secondsLabel = (s) => (s < 60 ? `${s} Sekunden` : s === 60 ? '1 Minute' : s % 60 ? `${s / 60} Minuten`.replace('.', ',') : `${s / 60} Minuten`);

/**
 * start(plan, mouse): Training auf dem Boden starten (mouse = zum Ausprobieren mit der Maus).
 * Liefert { openShared(code) } für Links auf einen Plan.
 */
export function initTrainingPanel({ config, saveConfig, start }) {
  if (!$('#plan-select')) return { openShared() {} };
  const games = allGames.filter((g) => !g.finale);
  config.trainingPlans = (Array.isArray(config.trainingPlans) ? config.trainingPlans : []).map((p) => cleanPlan(p, games));
  if (!config.trainingPlans.length) config.trainingPlans.push(newPlan(games.filter((g) => ['targets', 'slalom', 'pendulum', 'stop'].includes(g.id)), 'Mein Training'));
  if (!config.trainingPlans.some((p) => p.id === config.trainingPlan)) config.trainingPlan = config.trainingPlans[0].id;
  const plan = () => config.trainingPlans.find((p) => p.id === config.trainingPlan) ?? config.trainingPlans[0];
  const store = () => { saveConfig(); summary(); };
  const msg = (t) => { $('#plan-msg').textContent = t ? tr(t) : ''; };

  // feste Auswahllisten
  const fill = (sel, values, label) => sel.replaceChildren(...values.map((v) => el('option', { value: String(v), textContent: tr(label(v)) })));
  fill($('#plan-seconds'), ROUND_SECONDS, secondsLabel);
  fill($('#plan-pause'), PAUSES, (v) => `${v} Sekunden`);
  fill($('#plan-minutes'), TOTAL_MINUTES, (v) => (v ? `${v} Minuten` : 'jede Übung einmal'));

  const children = () => Math.max(1, plan().players.filter((id) => config.profiles.some((p) => p.id === id)).length);
  // Teile einzeln übersetzen (sonst bleibt im Englischen „etwa“ stehen)
  const summary = () => { $('#plan-summary').textContent = planSummary(plan(), children()).split(' · ').map(tr).join(' · '); };

  function renderGames() {
    const p = plan();
    const box = $('#plan-games');
    box.replaceChildren(...allCategories.map((cat) => {
      const list = cat.games.filter((g) => !g.finale);
      const head = el('div', { className: 'plan-cat-head' },
        el('b', { textContent: tr(cat.name) }),
        cat.id === 'bande' ? el('span', { className: 'muted', textContent: tr('braucht eine Bande') }) : cat.id === 'zuzweit' ? el('span', { className: 'muted', textContent: tr('zwei Kinder zusammen, zählt für niemanden') }) : '',
        el('button', { type: 'button', className: 'link', textContent: tr('alle'), onclick: () => { for (const g of list) if (!p.ids.includes(g.id)) p.ids.push(g.id); renderGames(); store(); } }),
        el('button', { type: 'button', className: 'link', textContent: tr('keine'), onclick: () => { p.ids = p.ids.filter((id) => !list.some((g) => g.id === id)); renderGames(); store(); } }));
      const rows = list.map((g) => {
        const on = p.ids.includes(g.id);
        const box = el('input', { type: 'checkbox', checked: on, onchange: () => {
          p.ids = box.checked ? [...p.ids, g.id] : p.ids.filter((id) => id !== g.id);
          lvl.disabled = !box.checked;
          store();
        } });
        const lvl = el('select', { disabled: !on, title: tr('Stufe nur für diese Übung'), onchange: () => {
          if (lvl.value) p.levels[g.id] = Number(lvl.value); else delete p.levels[g.id];
          store();
        } }, el('option', { value: '', textContent: tr('wie oben') }), ...LEVELS.map((l, i) => el('option', { value: String(i + 1), textContent: tr(l) })));
        lvl.value = p.levels[g.id] ? String(p.levels[g.id]) : '';
        lvl.setAttribute('aria-label', `${tr('Stufe')}: ${tr(g.name)}`);
        return el('div', { className: 'plan-game' }, el('label', {}, box, ' ', tr(g.name)), lvl);
      });
      return el('div', { className: 'plan-cat' }, head, el('div', { className: 'plan-game-list' }, ...rows));
    }));
  }

  function renderPlayers() {
    const p = plan();
    const box = $('#plan-players');
    box.replaceChildren(...config.profiles.map((pr) => {
      const c = el('input', { type: 'checkbox', checked: p.players.includes(pr.id), onchange: () => {
        p.players = c.checked ? [...p.players, pr.id] : p.players.filter((id) => id !== pr.id);
        store();
      } });
      return el('label', { className: 'plan-player' }, c, ' ', pr.name);
    }));
  }

  function render() {
    const p = plan();
    $('#plan-select').replaceChildren(...config.trainingPlans.map((x) => el('option', { value: x.id, textContent: x.name, selected: x.id === p.id })));
    $('#plan-name').value = p.name;
    for (const [id, key] of [['#plan-level', 'level'], ['#plan-order', 'order'], ['#plan-seconds', 'seconds'], ['#plan-reps', 'reps'], ['#plan-pause', 'pause'], ['#plan-minutes', 'minutes'], ['#plan-turn', 'turn']]) $(id).value = String(p[key]);
    $('#plan-delete').disabled = config.trainingPlans.length < 2;
    renderGames();
    renderPlayers();
    summary();
  }

  // Einstellungen übernehmen
  for (const [id, key, num] of [['#plan-level', 'level', 1], ['#plan-order', 'order', 0], ['#plan-seconds', 'seconds', 1], ['#plan-reps', 'reps', 1], ['#plan-pause', 'pause', 1], ['#plan-minutes', 'minutes', 1], ['#plan-turn', 'turn', 0]]) {
    $(id).onchange = (e) => { plan()[key] = num ? Number(e.target.value) : e.target.value; store(); };
  }
  $('#plan-name').oninput = (e) => {
    plan().name = e.target.value.slice(0, 40) || tr('Training');
    const opt = $('#plan-select').selectedOptions[0];
    if (opt) opt.textContent = plan().name;
    saveConfig();
  };
  $('#plan-select').onchange = (e) => { config.trainingPlan = e.target.value; saveConfig(); render(); msg(''); };
  $('#plan-new').onclick = () => {
    const p = newPlan([], tr('Neuer Plan'));
    config.trainingPlans.push(p);
    config.trainingPlan = p.id;
    saveConfig(); render(); $('#plan-name').select();
  };
  $('#plan-copy').onclick = () => {
    const p = cleanPlan({ ...structuredClone(plan()), id: newPlan().id, name: `${plan().name} (Kopie)` }, games);
    config.trainingPlans.push(p);
    config.trainingPlan = p.id;
    saveConfig(); render();
  };
  $('#plan-delete').onclick = () => {
    if (config.trainingPlans.length < 2 || !confirm(tr(`Plan „${plan().name}“ löschen?`))) return;
    config.trainingPlans = config.trainingPlans.filter((p) => p.id !== config.trainingPlan);
    config.trainingPlan = config.trainingPlans[0].id;
    saveConfig(); render();
  };
  const go = (mouse) => {
    const p = plan();
    if (!p.ids.length) return msg('Bitte zuerst mindestens eine Übung anhaken.');
    msg('');
    start(p, mouse);
  };
  $('#plan-start').onclick = () => go(false);
  $('#plan-try').onclick = () => go(true);
  $('#plan-link').onclick = async () => {
    const url = new URL(`training/#plan=${planToCode(plan())}`, location.href.replace(/[?#].*$/, '')).href;
    try { await navigator.clipboard.writeText(url); msg('Link kopiert – er enthält nur die Einstellungen, keine Namen.'); } catch { prompt(tr('Link zum Plan:'), url); }
  };
  // Fertige Vorlagen: legt einen neuen Plan an (die eigenen bleiben unverändert)
  $('#plan-templates').replaceChildren(...TEMPLATES.map((t) => {
    const p = planFromTemplate(t.id, games);
    return el('button', { type: 'button', className: 'plan-template', onclick: () => {
      const fresh = planFromTemplate(t.id, games);
      fresh.name = tr(t.name);
      // dieselben Kinder wie im bisher gewählten Plan übernehmen
      fresh.players = [...plan().players];
      config.trainingPlans.push(fresh);
      config.trainingPlan = fresh.id;
      saveConfig(); render();
      $('#plan-templates-box').open = false;
      msg(tr("Vorlage „{}“ übernommen – du kannst alles noch ändern.").replace("{}", tr(t.name)));
    } }, el('b', { textContent: tr(t.name) }), el('span', { textContent: tr(t.desc) }), el('small', { textContent: planSummary(p, 1).split(' · ').map(tr).join(' · ') }));
  }));
  document.addEventListener('tabshow', (e) => { if (e.detail === 'training') render(); });
  render();

  return {
    /** Plan aus einem Link übernehmen (als neuen Plan, die eigenen bleiben erhalten). */
    openShared(code) {
      const p = planFromCode(code, games);
      if (!p) return false;
      const same = config.trainingPlans.find((x) => planToCode(x) === planToCode(p));
      if (same) config.trainingPlan = same.id;
      else { config.trainingPlans.push(p); config.trainingPlan = p.id; }
      saveConfig(); render();
      msg(same ? 'Diesen Plan gibt es hier schon.' : 'Plan aus dem Link übernommen. Jetzt noch die Kinder auswählen.');
      return true;
    },
    render,
  };
}
