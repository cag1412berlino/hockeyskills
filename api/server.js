// Vereinsserver der Hockey Akademie: speichert anonyme Statistik (welche Übungen wie oft, Ballkontakte,
// Minuten …) und auf Wunsch die Spieldaten eines Kindes unter einem Code – ohne Namen.
// Läuft hinter Caddy (deploy/Caddyfile) unter /api/. Einstellungen über Umgebungsvariablen:
//   DB_HOST, DB_USER, DB_PASSWORD, DB_NAME (Standard hockey), API_PORT (Standard 8787)
//
//   GET  /api/health             läuft der Server?
//   POST /api/event              ein Ereignis zählen { event, params, lang }
//   GET  /api/stats              Zahlen für alle (Statistik-Seite)
//   POST /api/profile            neuen Spieler speichern { data } -> { id }
//   GET  /api/profile/CODE       Spieldaten zurückholen
//   POST /api/profile/CODE       Spieldaten aktualisieren { data }
//   POST /api/profile/CODE/delete  Spieldaten löschen
import { createServer } from 'node:http';
import mysql from 'mysql2/promise';
import { newId, normalizeId, cleanProfile, cleanEvent, Limiter } from './logic.js';

const db = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'hockey',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'hockey',
  connectionLimit: 5,
});
const limit = new Limiter();
let statsCache = { at: 0, body: null };

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*', // keine Cookies, nichts Geheimes – jede Seite darf fragen
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function readBody(req, max = 500_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const parts = [];
    req.on('data', (c) => { size += c.length; if (size > max) { reject(new Error('zu groß')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch { resolve(null); } });
    req.on('error', reject);
  });
}

async function stats() {
  if (statsCache.body && Date.now() - statsCache.at < 60_000) return statsCache.body;
  const one = async (sql, args = []) => (await db.query(sql, args))[0];
  const [totals] = await one(`SELECT
      SUM(event = 'game_end' AND practice = 0) AS rounds,
      SUM(event = 'game_end' AND practice = 1) AS tried,
      COALESCE(SUM(IF(event = 'game_end' AND practice = 0, touches, 0)), 0) AS touches,
      COALESCE(SUM(IF(event = 'game_end' AND practice = 0, seconds, 0)), 0) AS seconds,
      COALESCE(SUM(IF(event = 'game_result' AND practice = 0, stars, 0)), 0) AS stars,
      SUM(event = 'badge_earned') AS badges,
      SUM(event = 'training_end') AS trainings,
      SUM(event = 'duel_start') AS duels,
      SUM(event = 'app_open') AS opens
    FROM events`);
  const games = await one(`SELECT game, COUNT(*) AS rounds, COALESCE(SUM(touches), 0) AS touches,
      COALESCE(SUM(seconds), 0) AS seconds, ROUND(AVG(score)) AS avg_score, MAX(score) AS best
    FROM events WHERE event = 'game_end' AND practice = 0 AND game IS NOT NULL
    GROUP BY game ORDER BY rounds DESC`);
  const days = await one(`SELECT DATE(at) AS day, COUNT(*) AS rounds, COALESCE(SUM(touches), 0) AS touches
    FROM events WHERE event = 'game_end' AND practice = 0 AND at >= CURDATE() - INTERVAL 29 DAY
    GROUP BY DATE(at) ORDER BY day`);
  const [today] = await one(`SELECT COUNT(*) AS rounds, COALESCE(SUM(touches), 0) AS touches, COALESCE(SUM(seconds), 0) AS seconds
    FROM events WHERE event = 'game_end' AND practice = 0 AND at >= CURDATE()`);
  const [saved] = await one('SELECT COUNT(*) AS n FROM profiles');
  const num = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v == null ? 0 : Number(v)]));
  const body = {
    totals: { ...num(totals), saved: Number(saved.n) },
    today: num(today),
    games: games.map((g) => ({ ...num(g), game: g.game })),
    days: days.map((d) => ({ day: new Date(d.day).toISOString().slice(0, 10), rounds: Number(d.rounds), touches: Number(d.touches) })),
    at: new Date().toISOString(),
  };
  statsCache = { at: Date.now(), body };
  return body;
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const path = url.pathname.replace(/\/+$/, '');
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').split(',')[0].trim();
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (path === '/api/health') return send(res, 200, { ok: true });

  if (path === '/api/event' && req.method === 'POST') {
    if (!limit.allow(`ev:${ip}`, 2000)) return send(res, 429, { error: 'zu viele' });
    const row = cleanEvent(await readBody(req, 10_000));
    if (!row) return send(res, 400, { error: 'unbekanntes Ereignis' });
    await db.query('INSERT INTO events SET ?', [row]);
    return send(res, 200, { ok: true });
  }

  if (path === '/api/stats' && req.method === 'GET') return send(res, 200, await stats());

  if (path === '/api/profile' && req.method === 'POST') {
    if (!limit.allow(`new:${ip}`, 30)) return send(res, 429, { error: 'zu viele' });
    const data = cleanProfile((await readBody(req))?.data);
    if (!data) return send(res, 400, { error: 'keine gültigen Daten' });
    for (let i = 0; i < 5; i++) {
      const id = newId();
      try {
        await db.query('INSERT INTO profiles (id, data) VALUES (?, ?)', [id, data]);
        return send(res, 200, { id });
      } catch (e) {
        if (e.code !== 'ER_DUP_ENTRY') throw e; // Code schon vergeben: neuer Versuch
      }
    }
    return send(res, 500, { error: 'kein freier Code' });
  }

  const del = path.match(/^\/api\/profile\/([^/]+)\/delete$/);
  if (del && req.method === 'POST') {
    const id = normalizeId(del[1]);
    if (!id || !limit.allow(`del:${ip}`, 30)) return send(res, 404, { error: 'Code unbekannt' });
    await db.query('DELETE FROM profiles WHERE id = ?', [id]);
    return send(res, 200, { ok: true });
  }

  const m = path.match(/^\/api\/profile\/([^/]+)$/);
  if (m) {
    const id = normalizeId(m[1]);
    // Raten bremsen: wenige Abrufe je Stunde und Adresse
    if (!limit.allow(`get:${ip}`, req.method === 'GET' ? 60 : 2000)) return send(res, 429, { error: 'zu viele Versuche – bitte später nochmal' });
    if (!id) return send(res, 404, { error: 'Code unbekannt' });
    if (req.method === 'GET') {
      const [rows] = await db.query('SELECT data, updated_at FROM profiles WHERE id = ?', [id]);
      if (!rows.length) return send(res, 404, { error: 'Code unbekannt' });
      const data = typeof rows[0].data === 'string' ? JSON.parse(rows[0].data) : rows[0].data;
      return send(res, 200, { id, data, updated: rows[0].updated_at });
    }
    if (req.method === 'POST') {
      const data = cleanProfile((await readBody(req))?.data);
      if (!data) return send(res, 400, { error: 'keine gültigen Daten' });
      const [r] = await db.query('UPDATE profiles SET data = ? WHERE id = ?', [data, id]);
      return r.affectedRows ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Code unbekannt' });
    }
  }
  return send(res, 404, { error: 'nicht gefunden' });
}

const port = Number(process.env.API_PORT) || 8787;
createServer((req, res) => {
  handle(req, res).catch((e) => {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: 'Serverfehler' });
  });
}).listen(port, '127.0.0.1', () => console.log(`Vereinsserver läuft auf Port ${port}`));
