import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSession, bookingView, simulateCancellation, setLocation } from './dialog.js';
import { SessionStore } from './store.js';
import { LiveHub } from './live.js';
import { CROP_IDS, THREAT_IDS, MACHINE_IDS, UNIT_FACTORS } from './nlu.js';
import { LANG_CODES, PACKS, isLang, languageList } from './lang/index.js';
import { networkFor } from './network.js';
import { T } from './i18n.js';
import { respond, respondPhoto, openSection } from './assistant.js';
import { arziFromDictation, SECTION_IDS } from './sections.js';
import { aiConfig, aiStatus, translateAI, translateBatch } from './ai.js';
import { topicLabels, uiStrings, sessionPlace, geocode, forecast } from './helpdesk.js';
import { busyProviders } from './dialog.js';
import { wisprConfig, wisprStatus, transcribe, checkAudio, dictionaryFor } from './wispr.js';
import { ttsConfig, ttsStatus, synthesize } from './tts.js';
import { impactSummary, isDeleteRequest } from './impact.js';
import { wisprLang, isSpeakOnly } from './lang/wispr-langs.js';
import { opening, SERVICES_CARD } from './welcome.js';
import { tokenize, detectVillage } from './nlu.js';
import { createMitraSessions, mitraCard, confirmMitra } from './mitra.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(here, '..', 'data');
const MAX_PHOTO_B64 = 6_000_000; // ~4.5 MB image; the app resizes photos to well under this
const MAX_AUDIO_B64 = 4_400_000; // ~100 s of 16 kHz mono 16-bit WAV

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

export function createApp({ storeFile = null, staticDir = null, svc = null, rateLimit = Number(process.env.RATE_LIMIT) || 240 } = {}) {
  const db = loadDb();
  // services for the help desk: live weather (Open-Meteo, no key) and optional AI (key from .env)
  const services = svc ?? { fetch: process.env.OFFLINE === '1' ? null : globalThis.fetch, ai: aiConfig(), wispr: wisprConfig(), tts: ttsConfig() };
  const wispr = services.wispr ?? null;
  const tts = services.tts ?? null;
  const dictionary = dictionaryFor(db);
  const store = new SessionStore(storeFile);
  const live = new LiveHub(store, db); // real providers on their own phones
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render and tunnels sit in front: use the real client IP
  // basic security headers (no extra dependency)
  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN',
      'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self)',
    });
    next();
  });
  // simple per-IP limit on writes, so one phone or script cannot flood the server
  const hits = new Map();
  app.use((req, res, next) => {
    if (req.method === 'GET' || !req.path.startsWith('/api/')) return next();
    const now = Date.now();
    const key = req.ip || 'x';
    const h = hits.get(key);
    if (!h || now - h.start > 60_000) hits.set(key, { start: now, n: 1 });
    else if (++h.n > rateLimit) {
      res.set('Retry-After', String(Math.ceil((h.start + 60_000 - now) / 1000)));
      return res.status(429).json({ error: 'too_many_requests' });
    }
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start > 60_000) hits.delete(k);
    next();
  });
  const smallJson = express.json({ limit: '20kb' });
  const photoJson = express.json({ limit: '8mb' });
  const audioJson = express.json({ limit: '6mb' });
  const mitraJson = express.json({ limit: '40kb' });
  const bigBody = (p) => p.endsWith('/photo') || p === '/api/voice/transcribe' || p.startsWith('/api/mitra/');
  app.use((req, res, next) => (bigBody(req.path) ? next() : smallJson(req, res, next)));

  const getSession = (req, res) => {
    const s = store.get(req.params.id);
    if (!s) res.status(404).json({ error: 'session_not_found' });
    return s;
  };

  // text Wispr Flow really transcribed (built-in mic), kept briefly so a message can be
  // marked "spoken through Wispr Flow" only when that is established, never on the client's word
  const wisprHeard = new Map();
  const heardKey = (t) => String(t || '').normalize('NFC').trim().toLowerCase();
  const rememberWispr = (text) => {
    const now = Date.now();
    for (const [k, at] of wisprHeard) if (now - at > 120000) wisprHeard.delete(k);
    if (text) wisprHeard.set(heardKey(text), now);
  };
  const inputMethod = (claimed, text) => {
    if (claimed === 'wispr') return wisprHeard.has(heardKey(text)) ? 'wispr' : 'burst';
    return ['mic', 'burst'].includes(claimed) ? claimed : undefined;
  };

  // a provider booked by one farmer is not offered to another until the job is done
  db.busyFor = (sessionId) => busyProviders(store.all(), sessionId);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, providers: db.providers.length, villages: db.villages.length, keysRequired: false, ai: aiStatus(services.ai), wispr: wisprStatus(wispr), tts: ttsStatus(tts), weather: services.fetch ? 'open-meteo' : 'offline' });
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
    wispr: wisprStatus(wispr),
    tts: ttsStatus(tts),
    simulated: true,
  };
  app.get('/api/meta', (_req, res) => res.json(meta));
  // words to add to the Wispr Flow dictionary: villages, providers, crops, schemes
  app.get('/api/wispr/dictionary', (_req, res) => res.json({ words: dictionary }));

  app.get('/api/providers', (_req, res) => res.json(db.providers));

  // course words and screens in any Wispr Flow language (made once by the AI, then cached)
  const packs = new Map();
  app.post('/api/translate', async (req, res, next) => {
    try {
      const l = wisprLang(req.body?.to);
      const items = req.body?.items;
      if (!l || !items || typeof items !== 'object') return res.status(400).json({ error: 'bad_request' });
      const entries = Object.entries(items).filter(([k, v]) => typeof v === 'string' && k.length <= 40 && v.length <= 200).slice(0, 150);
      if (!services.ai) return res.status(503).json({ error: 'ai_off' });
      const key = `${l.code}:${JSON.stringify(entries)}`;
      if (!packs.has(key)) {
        if (packs.size > 200) packs.clear();
        packs.set(key, translateBatch(Object.fromEntries(entries), l.en, { cfg: services.ai, fetchImpl: services.fetch }).catch((e) => { packs.delete(key); throw e; }));
      }
      res.json({ to: l.code, items: await packs.get(key) });
    } catch (err) {
      next(err);
    }
  });

  // live impact numbers, with no personal data (see impact.js for definitions)
  app.get('/api/impact', (_req, res) => res.json(impactSummary(store.all())));

  // privacy: the farmer can erase their conversation at any time
  app.delete('/api/sessions/:id', (req, res) => {
    const gone = store.remove(req.params.id);
    res.status(gone ? 200 : 404).json({ deleted: gone });
  });

  app.post('/api/sessions', (req, res) => {
    const s = store.save(createSession(req.body?.lang));
    res.status(201).json(view(s));
  });

  app.get('/api/sessions/:id', (req, res) => {
    const s = getSession(req, res);
    if (s) res.json(view(s));
  });

  app.patch('/api/sessions/:id', async (req, res, next) => {
    try {
      const s = getSession(req, res);
      if (!s) return;
      if (req.body?.lang && isLang(req.body.lang)) {
        s.lang = req.body.lang;
        s.speak = null;
        // before the farmer has spoken, greet them again in the language they picked
        if (s.stage === 'start') s.transcript = [{ role: 'assistant', text: opening(s.lang, s.profile?.name), card: SERVICES_CARD, at: Date.now() }];
      } else if (req.body?.speak && isSpeakOnly(req.body.speak)) {
        // any other Wispr Flow language: screens in its base language, voice in his own
        const l = wisprLang(req.body.speak);
        s.speak = l.code;
        s.lang = l.base;
        if (s.stage === 'start') {
          let text = `${T.welcome(s.lang)} (${l.name})`;
          if (services.ai) text = await translateAI(T.welcome(s.lang), l.en, { cfg: services.ai, fetchImpl: services.fetch }).catch(() => text);
          s.transcript = [{ role: 'assistant', text, lang: l.code, card: SERVICES_CARD, at: Date.now() }];
        }
      }
      // a light sign-in: his name for a warm greeting, his village so he is not asked again
      if (req.body?.profile && typeof req.body.profile === 'object') {
        const clip = (v, n) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, n) : '');
        const name = clip(req.body.profile.name, 40);
        const village = clip(req.body.profile.village, 60);
        s.profile = { name: name || null, village: village || null };
        // no rescue under way: the request's village follows the profile (a changed village replaces the old one)
        if (village && (s.stage === 'start' || !s.request.village)) {
          const hit = detectVillage(tokenize(village), db.villages);
          s.request.village = hit.village || null;
        }
        if (s.stage === 'start' && s.transcript.length <= 1 && !s.speak) s.transcript = [{ role: 'assistant', text: opening(s.lang, s.profile.name), card: SERVICES_CARD, at: Date.now() }];
      }
      s.updatedAt = Date.now();
      res.json(view(store.save(s)));
    } catch (err) {
      next(err);
    }
  });

  // picture tiles on the home screen: open a section by tap, then speak
  app.post('/api/sessions/:id/section', (req, res) => {
    const s = getSession(req, res);
    if (!s) return;
    const id = req.body?.section;
    if (![...SECTION_IDS, 'home', 'rescue'].includes(id)) return res.status(400).json({ error: 'unknown_section' });
    if (!['start', 'booked'].includes(s.stage) && id !== 'home') return res.status(409).json({ error: 'rescue_in_progress' });
    const { reply } = openSection(s, id, db);
    store.save(s);
    res.json({ reply, kind: 'section', session: view(s) });
  });

  // Kisan Mitra: dictate a farmer's problem with Wispr Flow, get a formal application
  app.post('/api/mitra/arzi', mitraJson, (req, res) => {
    const text = req.body?.text;
    if (typeof text !== 'string' || text.trim().split(/\s+/).length < 3) return res.status(400).json({ error: 'text_required' });
    if (text.length > 2000) return res.status(413).json({ error: 'text_too_long' });
    const lang = req.body?.lang === 'en' ? 'en' : 'hi';
    res.json(arziFromDictation(text, lang, db));
  });

  app.post('/api/sessions/:id/messages', async (req, res, next) => {
    try {
      const s = getSession(req, res);
      if (!s) return;
      const text = req.body?.text;
      if (typeof text !== 'string') return res.status(400).json({ error: 'text_required' });
      if (text.length > 1000) return res.status(413).json({ error: 'text_too_long' });
      if (isDeleteRequest(text)) {
        store.remove(s.id);
        const reply = s.lang === 'en'
          ? 'Done. Your conversation has been deleted from our server. You can start fresh any time.'
          : 'हो गया। आपकी पूरी बातचीत हमारे सर्वर से मिटा दी गई है। जब चाहें, फिर से शुरू कीजिए।';
        return res.json({ reply, kind: 'deleted', deleted: true });
      }
      const before = s.transcript.length;
      const { reply, kind } = await respond(s, text, db, services, { tile: req.body?.tile === true });
      // how the words arrived: Wispr Flow (verified above), the device mic, or a dictated/pasted burst
      const via = inputMethod(req.body?.via, text);
      if (via) {
        const mine = s.transcript.slice(before).find((m) => m.role === 'user');
        if (mine) mine.via = via;
      }
      live.sync(s);
      store.save(s);
      res.json({ reply, kind: kind ?? 'rescue', session: view(s) });
    } catch (err) {
      next(err);
    }
  });

  // A photo of a crop, pest or notice: { image: "data:image/jpeg;base64,...", text?, thumb? }
  app.post('/api/sessions/:id/photo', photoJson, async (req, res, next) => {
    try {
      const s = getSession(req, res);
      if (!s) return;
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(req.body?.image || '');
      if (!m) return res.status(400).json({ error: 'image_required' });
      if (m[2].length > MAX_PHOTO_B64) return res.status(413).json({ error: 'image_too_large' });
      const text = typeof req.body.text === 'string' ? req.body.text.slice(0, 500) : '';
      const thumb = typeof req.body.thumb === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(req.body.thumb) && req.body.thumb.length <= 40000 ? req.body.thumb : null;
      const ocr = typeof req.body.ocr === 'string' ? req.body.ocr.slice(0, 2000) : '';
      const { reply, kind } = await respondPhoto(s, { image: { mime: m[1], data: m[2] }, text, thumb, ocr }, db, services);
      store.save(s);
      res.json({ reply, kind, session: view(s) });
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
  // the home screen's weather line: the same Open-Meteo forecast the help desk uses, read-only
  app.get('/api/sessions/:id/weather', async (req, res) => {
    const s = store.get(req.params.id);
    if (!s) return res.status(404).json({ error: 'session_not_found' });
    let place = sessionPlace(s, db.villages);
    if (!place) return res.json({ status: 'noplace' });
    if (!services.fetch) return res.json({ status: 'offline' });
    try {
      if (place.query) {
        const asked = place;
        place = await geocode(place.query, services.fetch);
        // a village is saved but the map service doesn't know it: say so, don't ask for it again
        if (!place) return res.json({ status: asked.fromProfile ? 'notfound' : 'noplace', name: asked.query });
      }
      const days = await forecast(place.lat, place.lng, services.fetch);
      const heavy = days.slice(0, 2).some((d) => d.rain >= 20 || (d.prob >= 70 && d.rain >= 10));
      res.json({ status: 'ok', place: place.name || null, today: days[0], tomorrow: days[1], heavy, source: 'Open-Meteo' });
    } catch {
      res.json({ status: 'unavailable' });
    }
  });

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
      live.sync(s);
      store.save(s);
      res.json({ reply, session: view(s) });
    } catch (err) {
      res.status(409).json({ error: err.message });
    }
  });

  // ---- Wispr Flow mic: the app records 16 kHz WAV, we transcribe it with Wispr Flow
  // optional server voice for languages the browser can't speak (Sarvam, key on the server)
  app.get('/api/tts', (_req, res) => res.json(ttsStatus(tts)));
  app.post('/api/tts', async (req, res) => {
    if (!tts || !services.fetch) return res.status(503).json({ error: 'tts_not_configured' });
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const lang = typeof req.body?.lang === 'string' ? req.body.lang : '';
    if (!text.trim()) return res.status(400).json({ error: 'text_required' });
    if (text.length > 3000) return res.status(413).json({ error: 'text_too_long' });
    try {
      const out = await synthesize(tts, services.fetch, { text, lang, pace: req.body?.rate });
      res.json(out);
    } catch (err) {
      if (err.status === 400) return res.status(400).json({ error: err.message });
      console.error('[tts] failed:', err.message);
      res.status(502).json({ error: 'tts_failed' });
    }
  });

  app.post('/api/voice/transcribe', audioJson, async (req, res) => {
    if (!wispr || !services.fetch) return res.status(503).json({ error: 'wispr_not_configured' });
    const bad = checkAudio(req.body?.audio, MAX_AUDIO_B64);
    if (bad) return res.status(bad === 'audio_too_long' ? 413 : 400).json({ error: bad });
    const lang = isLang(req.body?.lang) || wisprLang(req.body?.lang) ? req.body.lang : 'hi'; // any Wispr Flow language
    try {
      const out = await transcribe(wispr, services.fetch, { audio: req.body.audio, lang, dictionary, appName: req.body?.app === 'mitra' ? 'Bolo Kisan · Kisan Mitra desk' : 'Bolo Kisan' });
      rememberWispr(out.text);
      res.json({ ...out, engine: 'wispr-flow' });
    } catch (err) {
      console.error('[wispr] transcription failed:', err.message);
      res.status(502).json({ error: 'wispr_failed' });
    }
  });

  // ---- Kisan Mitra desk: one dictation -> one rescue per farmer
  app.post('/api/mitra/bookings', mitraJson, (req, res) => {
    const text = req.body?.text;
    if (typeof text !== 'string' || !text.trim()) return res.status(400).json({ error: 'text_required' });
    if (text.length > 4000) return res.status(413).json({ error: 'text_too_long' });
    const lang = isLang(req.body?.lang) ? req.body.lang : 'hi';
    const { preamble, sessions } = createMitraSessions(text, lang, db);
    for (const s of sessions) store.save(s);
    res.status(201).json({ preamble, farmers: sessions.map(mitraCard) });
  });

  const mitraSessions = (ids) => (Array.isArray(ids) ? ids : []).slice(0, 20).map((id) => store.get(String(id))).filter((s) => s?.source === 'mitra');

  app.post('/api/mitra/cards', mitraJson, (req, res) => {
    res.json({ farmers: mitraSessions(req.body?.ids).map(mitraCard) });
  });

  // confirm on the farmers' behalf (the Kisan Mitra read the plan out to them)
  app.post('/api/mitra/confirm', mitraJson, (req, res) => {
    const out = mitraSessions(req.body?.ids).map((s) => {
      confirmMitra(s, db);
      live.sync(s);
      store.save(s);
      return mitraCard(s);
    });
    res.json({ farmers: out });
  });

  // ---- partner app: harvester owners and labour-group leaders on their own phones
  const providerId = (req, res) => {
    const p = db.providers.find((x) => x.id === req.params.pid);
    if (!p) res.status(404).json({ error: 'provider_not_found' });
    return p?.id;
  };

  app.get('/api/provider/roster', (_req, res) => res.json({ providers: live.roster() }));

  // polled every ~1.5 s by the partner app; also marks the provider online
  app.get('/api/provider/:pid/jobs', (req, res) => {
    const pid = providerId(req, res);
    if (!pid) return;
    live.heartbeat(pid);
    res.json({ providerId: pid, online: true, jobs: live.jobsFor(pid) });
  });

  // the provider's answer: { action: "accept" | "decline" } or { text: "haan, aa raha hoon" }
  app.post('/api/provider/:pid/jobs/:jobId', (req, res) => {
    const pid = providerId(req, res);
    if (!pid) return;
    live.heartbeat(pid);
    const text = typeof req.body?.text === 'string' ? req.body.text.slice(0, 300) : undefined;
    const { result, session } = live.answer(pid, req.params.jobId, { action: req.body?.action, text });
    if (result === 'not_found') return res.status(404).json({ error: 'job_not_found' });
    if (session) {
      live.sync(session); // a decline may have offered a backup to another live provider
      store.save(session);
    }
    res.json({ result, jobs: live.jobsFor(pid) });
  });

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir, { index: 'index.html', maxAge: '1h' }));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  } else {
    app.get('/', (_req, res) => res.type('text').send('Bolo Kisan (Fasal Rescue) API is running. Build the client (npm run build in /client) to see the app.'));
  }

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.type === 'entity.parse.failed' ? 'invalid_json' : err.type === 'entity.too.large' ? 'too_large' : 'server_error' });
  });

  return app;
}
