// Farmer help desk: answers common questions in the farmer's language without any API key.
// Weather comes live from Open-Meteo (free, no key); everything else is curated, fact-checked text.
import { HELP, TOPICS, WEATHER_FILLER } from './lang/help.js';
import { pack, fill, label } from './lang/index.js';
import { KNOW, CROP_FACTS, SYMPTOMS } from './lang/knowledge.js';
import { normalize, compileKeywords, keywordIndex, PEST_KEYWORDS, DEADLINE_KEYWORDS, isStopWord, detectVillage, parseNumber, RAIN_KEYWORDS, tokenize } from './nlu.js';

const LANGS = Object.keys(HELP);
const help = (lang) => HELP[lang] || HELP.en;

// Every topic's keywords from all languages, plus the topic labels (so tapping a chip works).
const TOPIC_KW = Object.fromEntries(TOPICS.map((t) => [t, compileKeywords([
  ...LANGS.flatMap((l) => HELP[l].kw[t] || []),
  ...LANGS.map((l) => HELP[l].labels[t]),
])]));
const SYMPTOM_KW = Object.fromEntries(SYMPTOMS.map((s) => [s, compileKeywords(Object.values(KNOW).flatMap((k) => k.symKw[s] || []))]));
TOPIC_KW.disease = [...TOPIC_KW.disease, ...PEST_KEYWORDS, ...Object.values(SYMPTOM_KW).flat()];
const FILLER = new Set(WEATHER_FILLER.map(normalize));
const RAIN_WORDS = RAIN_KEYWORDS;

/** Which help topic (if any) a message is about. Order = priority. */
export function detectTopic(tokens) {
  const order = ['weather', 'pmkisan', 'insurance', 'loan', 'helpline', 'price', 'disease', 'grow'];
  for (const t of order) if (keywordIndex(tokens, TOPIC_KW[t]) >= 0) return t;
  return null;
}

export function topicLabels() {
  return Object.fromEntries(TOPICS.map((t) => [t, Object.fromEntries(LANGS.map((l) => [l, HELP[l].labels[t]]))]));
}
export const uiStrings = () => Object.fromEntries(LANGS.map((l) => [l, HELP[l].ui]));

/** Which visible crop symptom (yellow leaves, spots, holes, wilting) a message describes, if any. */
export function detectSymptom(tokens) {
  for (const s of SYMPTOMS) if (keywordIndex(tokens, SYMPTOM_KW[s]) >= 0) return s;
  return null;
}
const know = (lang) => KNOW[lang] || KNOW.en;
export const symptomAnswer = (symptom, lang) => know(lang).sym[symptom];
export const photoOfflineAnswer = (lang) => know(lang).photoOffline;
export const photoErrorAnswer = (lang) => know(lang).photoError;

function monthRange([a, b], locale) {
  const f = new Intl.DateTimeFormat(locale, { month: 'long' });
  const m = (n) => f.format(new Date(2026, n - 1, 15));
  return a === b ? m(a) : `${m(a)}–${m(b)}`;
}

/** Crop guide: season, sowing months, duration and water need, from offline facts. */
export function growAnswer(crop, lang) {
  const k = know(lang);
  const facts = CROP_FACTS[crop];
  if (!facts) return k.askCrop;
  const locale = `${lang}-IN`;
  return fill(k.grow, {
    crop: label(lang, 'crops', crop),
    season: k.season[facts.season],
    sow: facts.sow ? facts.sow.map((r) => monthRange(r, locale)).join(' / ') : k.anyTime,
    days: `${facts.days[0]}–${facts.days[1]}`,
    water: k.water[facts.water],
  });
}

export const staticAnswer = (topic, lang) => help(lang).a[topic] ?? HELP.en.a[topic];
export const menuAnswer = (lang) => help(lang).a.menu;
export const aiErrorAnswer = (lang) => help(lang).a.aiError;

// ---------------------------------------------------------------- weather
const cache = new Map();
const CACHE_MS = 30 * 60 * 1000;
const TIMEOUT_MS = 8000;

async function getJson(fetchImpl, url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { signal: ctrl.signal, headers: { 'user-agent': 'FasalRescue/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function geocode(name, fetchImpl) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&format=json&countryCode=IN`;
  const data = await getJson(fetchImpl, url);
  const r = data?.results?.[0];
  return r ? { lat: r.latitude, lng: r.longitude, name: r.name } : null;
}

export async function forecast(lat, lng, fetchImpl) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.days;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}`
    + '&daily=precipitation_sum,precipitation_probability_max,temperature_2m_max&timezone=Asia%2FKolkata&forecast_days=3';
  const d = (await getJson(fetchImpl, url)).daily;
  const days = d.time.map((date, i) => ({
    date,
    rain: Math.round((d.precipitation_sum?.[i] ?? 0) * 10) / 10,
    prob: Math.round(d.precipitation_probability_max?.[i] ?? 0),
    tmax: Math.round(d.temperature_2m_max?.[i] ?? 0),
  }));
  cache.set(key, { at: Date.now(), days });
  return days;
}

/** Where should the forecast be for? Message first, then the farmer's known place. */
export function sessionPlace(session, villages) {
  const r = session.request;
  const k = villages.find((x) => x.id === r.village);
  if (k) return { lat: k.lat, lng: k.lng, name: k.en };
  if (r.coords) return { lat: r.coords.lat, lng: r.coords.lng, name: null };
  if (r.placeName) return { query: r.placeName };
  // no rescue under way: the village saved in the farmer's profile
  const saved = session.profile?.village;
  if (saved) {
    const v = detectVillage(tokenize(saved), villages);
    const p = v.village && villages.find((x) => x.id === v.village);
    if (p) return { lat: p.lat, lng: p.lng, name: p.en };
    return { query: saved, fromProfile: true };
  }
  return null;
}

export function weatherPlace(tokens, session, villages) {
  const v = detectVillage(tokens, villages);
  if (v.village) { const k = villages.find((x) => x.id === v.village); return { lat: k.lat, lng: k.lng, name: k.en }; }
  if (v.villageUnknown) return { query: v.villageUnknown };
  // drop the words that make up the weather question itself; what is left may be a place name
  const used = new Set();
  tokens.forEach((_, i) => {
    for (let len = 3; len >= 1; len--) {
      const span = tokens.slice(i, i + len);
      if (span.length === len && keywordIndex(span, TOPIC_KW.weather) === 0) for (let j = 0; j < len; j++) used.add(i + j);
    }
  });
  const leftover = tokens.filter((t, i) => !used.has(i) && !FILLER.has(t) && !isStopWord(t)
    && keywordIndex([t], DEADLINE_KEYWORDS) < 0 && keywordIndex([t], RAIN_WORDS) < 0 && parseNumber(t) == null);
  if (leftover.length >= 1 && leftover.length <= 3) return { query: leftover.join(' '), fallback: sessionPlace(session, villages) };
  return sessionPlace(session, villages);
}

const cap = (s) => (/^[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s);

export function weatherText(days, placeName, lang) {
  const h = help(lang).w;
  const dl = pack(lang).labels.deadline;
  const names = [dl.today, dl.tomorrow, dl.dayafter];
  const lines = days.slice(0, 3).map((d, i) => fill(h.day, { day: cap(names[i]), rain: d.rain, prob: d.prob, tmax: d.tmax }));
  const heavy = days.some((d) => d.rain >= 20 || (d.prob >= 70 && d.rain >= 10));
  return fill(h.intro, { place: placeName || pack(lang).strings.placeGps }) + lines.join('; ') + '. ' + (heavy ? h.heavy : h.dry);
}

/** Full weather answer; never throws. */
export async function weatherAnswer(tokens, session, villages, lang, fetchImpl) {
  const h = help(lang).w;
  const place = weatherPlace(tokens, session, villages);
  if (!place) return { text: h.ask, needsPlace: true };
  if (!fetchImpl) return { text: h.fail };
  try {
    let p = place;
    if (place.query) {
      p = await geocode(place.query, fetchImpl);
      if (!p && place.fallback) p = place.fallback.query ? await geocode(place.fallback.query, fetchImpl) : place.fallback;
      if (!p) return { text: h.ask, needsPlace: true };
    }
    const days = await forecast(p.lat, p.lng, fetchImpl);
    return { text: weatherText(days, p.name, lang), days, place: p };
  } catch {
    return { text: h.fail };
  }
}
