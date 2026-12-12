// Provider networks. The 5 Jharkhand pilot villages use the hand-made dataset in
// data/providers.json. Any other village (or a GPS location) gets a deterministic,
// clearly simulated network, so the same place always shows the same providers.
import { haversineKm } from './geo.js';

const TEMPLATE = [
  { type: 'harvester', name: 'Kisan Custom Hiring Centre', rate: [1800, 2400], rateUnit: 'per_acre', acresPerHour: 1.0 },
  { type: 'harvester', name: 'Annadata Combine Service', rate: [1900, 2500], rateUnit: 'per_acre', acresPerHour: 0.9 },
  { type: 'harvester', name: 'FPO Machinery Bank', rate: [1700, 2200], rateUnit: 'per_acre', acresPerHour: 1.1 },
  { type: 'tractor', name: 'Sahyog Tractor Seva', rate: [650, 900], rateUnit: 'per_hour', acresPerHour: 0.75 },
  { type: 'tractor', name: 'Krishi Yantra Bank', rate: [600, 850], rateUnit: 'per_hour', acresPerHour: 0.7 },
  { type: 'reaper', name: 'Green Field Reaper Service', rate: [900, 1200], rateUnit: 'per_acre', acresPerHour: 0.6 },
  { type: 'thresher', name: 'Jai Kisan Thresher', rate: [450, 600], rateUnit: 'per_hour', acresPerHour: 0.7 },
  { type: 'transport', name: 'Mandi Link Transport', rate: [900, 1400], rateUnit: 'per_trip' },
  { type: 'transport', name: 'Gaon Trolley Service', rate: [800, 1200], rateUnit: 'per_trip' },
  { type: 'labour', name: 'Mahila Shram Samuh', rate: [350, 450], rateUnit: 'per_worker_day', workers: [4, 8] },
  { type: 'labour', name: 'Kisan Mazdoor Dal', rate: [350, 450], rateUnit: 'per_worker_day', workers: [3, 6] },
  { type: 'labour', name: 'Gram Shramik Sangh', rate: [340, 430], rateUnit: 'per_worker_day', workers: [5, 10] },
  { type: 'labour', name: 'Yuva Kamgar Group', rate: [380, 480], rateUnit: 'per_worker_day', workers: [2, 5] },
];
const AVAILABILITY = [0, 0.25, 0.5, 0.5, 0.75, 1, 1.5, null];

function hashString(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const between = (r, [lo, hi], step = 50) => Math.round((lo + r() * (hi - lo)) / step) * step;

export function generateNetwork(seedKey) {
  const r = rng(hashString(seedKey));
  const providers = TEMPLATE.map((t, i) => {
    const p = {
      id: `S${String(i + 1).padStart(2, '0')}`,
      name: t.name,
      type: t.type,
      village: null,
      phone: `9XXXXX${String(100 + i)}`,
      rate: between(r, t.rate, t.rateUnit === 'per_worker_day' ? 10 : 50),
      rateUnit: t.rateUnit,
      acresPerHour: t.acresPerHour ?? null,
      availableInHours: AVAILABILITY[Math.floor(r() * AVAILABILITY.length)],
      rating: Math.round((4 + r() * 0.9) * 10) / 10,
      distanceKm: Math.round((2 + r() * 28) * 10) / 10,
      simulated: true,
    };
    if (t.workers) p.workers = Math.round(t.workers[0] + r() * (t.workers[1] - t.workers[0]));
    return p;
  });
  // outside the pilot only (clearly labelled examples): keep one available example of every type
  for (const type of new Set(TEMPLATE.map((t) => t.type))) {
    const ofType = providers.filter((p) => p.type === type);
    if (!ofType.some((p) => p.availableInHours != null)) ofType[0].availableInHours = 1;
  }
  return providers;
}

/** Nearest pilot village to a GPS point, if within maxKm. */
export function nearestPilotVillage(villages, lat, lng, maxKm = 12) {
  let best = null;
  for (const v of villages) {
    const d = haversineKm({ lat, lng }, v);
    if (d <= maxKm && (!best || d < best.d)) best = { id: v.id, d };
  }
  return best?.id ?? null;
}

/** The provider network that serves a request's place. */
export function networkFor(request, db) {
  const v = request.village;
  if (v && db.villages.some((x) => x.id === v)) return { providers: db.providers, villages: db.villages, village: v, pilot: true };
  return { providers: generateNetwork(v || 'unknown'), villages: [], village: v, pilot: false };
}
