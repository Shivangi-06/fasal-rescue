import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSession, bookingView, simulateCancellation, setLocation } from './dialog.js';
import { SessionStore } from './store.js';
import { CROP_IDS, THREAT_IDS, MACHINE_IDS, UNIT_FACTORS } from './nlu.js';
import { LANG_CODES, PACKS, isLang, languageList } from './lang/index.js';
import { networkFor } from './network.js';
import { T } from './i18n.js';
import { respond } from './assistant.js';
import { aiConfig, aiStatus } from './ai.js';
import { topicLabels, uiStrings } from './helpdesk.js';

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

export function createApp({ storeFile = null, staticDir = null, svc = null } = {}) {
  const db = loadDb();
  // services for the help desk: live weather (Open-Meteo, no key) and optional AI (key from .env)
  const services = svc ?? { fetch: process.env.OFFLINE === '1' ? null : globalThis.fetch, ai: aiConfig() };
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
    res.json({ ok: true, providers: db.providers.length, villages: db.villages.length, keysRequired: false, ai: aiStatus(services.ai), weather: services.fetch ? 'open-meteo' : 'offline' });
  });

  // labels[group][id][lang] for every supported language
  const labelsFor = (group, ids) => Object.fromEntries(ids.map((id) => [id, Object.fromEntries(LANG_CODES.map((l) => [l, PACKS[l].labels[group]?.[id] ?? PACKS.en.labels[group][id]]))]));
  const meta = {
    languages: languageList(),
    villages: db.villages.map(({ id, en, hi }) => ({ id, en, hi })),
    providerCount: db.providers.length,
    labels: {
      crops: labelsFor('crops', CROP_IDS),
      emergencies: labelsFor('threats', THREAT_IDS),
      machines: labelsFor('machines', MACHINE_IDS),
      units: labelsFor('units', Object.keys(UNIT_FACTORS)),
      deadline: labelsFor('deadline', ['tonight', 'today', 'tomorrow', 'dayafter', 'days', 'hours']),
      labourWord: Object.fromEntries(LANG_CODES.map((l) => [l, PACKS[l].labels.labourWord])),
      helpTopics: topicLabels(),
    },
    helpUi: uiStrings(),
    ai: aiStatus(services.ai),
    simulated: true,
  };
  app.get('/api/meta', (_req, res) => res.json(meta));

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
    if (req.body?.lang && isLang(req.body.lang)) {
      s.lang = req.body.lang;
      // before the farmer has spoken, greet them again in the language they picked
      if (s.stage === 'start') s.transcript = [{ role: 'assistant', text: T.welcome(s.lang), at: Date.now() }];
    }
    s.updatedAt = Date.now();
    res.json(view(store.save(s)));
  });

  app.post('/api/sessions/:id/messages', async (req, res, next) => {
    try {
      const s = getSession(req, res);
      if (!s) return;
      const text = req.body?.text;
      if (typeof text !== 'string') return res.status(400).json({ error: 'text_required' });
      if (text.length > 1000) return res.status(413).json({ error: 'text_too_long' });
      const { reply, kind } = await respond(s, text, db, services);
      store.save(s);
      res.json({ reply, kind: kind ?? 'rescue', session: view(s) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/sessions/:id/location', (req, res) => {
    const s = getSession(req, res);
    if (!s) return;
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return res.status(400).json({ error: 'invalid_location' });
    }
    const { reply } = setLocation(s, db, lat, lng);
    store.save(s);
    res.json({ reply, session: view(s) });
  });

  // providers that serve this session's place (pilot dataset or simulated local network)
  app.get('/api/sessions/:id/network', (req, res) => {
    const s = getSession(req, res);
    if (!s) return;
    const net = networkFor(s.request, db);
    res.json({ pilot: net.pilot, providers: net.providers });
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
