import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSession, handleMessage, bookingView, simulateCancellation } from './dialog.js';
import { SessionStore } from './store.js';
import { CROPS, EMERGENCIES, MACHINES, AREA_UNITS } from './nlu.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(here, '..', 'data');

export function loadDb() {
  return {
    providers: JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'providers.json'), 'utf8')),
    villages: JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'villages.json'), 'utf8')),
  };
}

/** Public view of a session (adds live tracker state). */
function view(session) {
  return { ...session, booking: bookingView(session.booking) };
}

export function createApp({ storeFile = null, staticDir = null } = {}) {
  const db = loadDb();
  const store = new SessionStore(storeFile);
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));

  const getSession = (req, res) => {
    const s = store.get(req.params.id);
    if (!s) res.status(404).json({ error: 'session_not_found' });
    return s;
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, providers: db.providers.length, villages: db.villages.length, keysRequired: false });
  });

  app.get('/api/meta', (_req, res) => {
    const labels = (dict) => Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, { en: v.en, hi: v.hi }]));
    res.json({
      villages: db.villages.map(({ id, en, hi }) => ({ id, en, hi })),
      providerCount: db.providers.length,
      labels: { crops: labels(CROPS), emergencies: labels(EMERGENCIES), machines: labels(MACHINES), units: labels(AREA_UNITS) },
      simulated: true,
    });
  });

  app.get('/api/providers', (_req, res) => res.json(db.providers));

  app.post('/api/sessions', (req, res) => {
    const s = store.save(createSession(req.body?.lang));
    res.status(201).json(view(s));
  });

  app.get('/api/sessions/:id', (req, res) => {
    const s = getSession(req, res);
    if (s) res.json(view(s));
  });

  app.patch('/api/sessions/:id', (req, res) => {
    const s = getSession(req, res);
    if (!s) return;
    if (req.body?.lang && ['hi', 'en'].includes(req.body.lang)) s.lang = req.body.lang;
    s.updatedAt = Date.now();
    res.json(view(store.save(s)));
  });

  app.post('/api/sessions/:id/messages', (req, res) => {
    const s = getSession(req, res);
    if (!s) return;
    const text = req.body?.text;
    if (typeof text !== 'string') return res.status(400).json({ error: 'text_required' });
    if (text.length > 1000) return res.status(413).json({ error: 'text_too_long' });
    const { reply } = handleMessage(s, text, db);
    store.save(s);
    res.json({ reply, session: view(s) });
  });

  app.post('/api/sessions/:id/simulate-cancel', (req, res) => {
    const s = getSession(req, res);
    if (!s) return;
    try {
      const idx = Number.isInteger(req.body?.itemIndex) ? req.body.itemIndex : null;
      const reply = simulateCancellation(s, db, idx);
      store.save(s);
      res.json({ reply, session: view(s) });
    } catch (err) {
      res.status(409).json({ error: err.message });
    }
  });

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir, { index: 'index.html', maxAge: '1h' }));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  } else {
    app.get('/', (_req, res) => res.type('text').send('Fasal Rescue API is running. Build the client (npm run build in /client) to see the app.'));
  }

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.type === 'entity.parse.failed' ? 'invalid_json' : 'server_error' });
  });

  return app;
}
