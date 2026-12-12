// Resource matching: turns a farmer's request into a coordinated rescue plan
// from the local (simulated) provider database.

const SPEED_KMPH = { harvester: 18, reaper: 20, tractor: 22, thresher: 20, transport: 30, labour: 25 };
const ROAD_FACTOR = 1.3; // straight-line -> road distance
const PERSON_DAYS_PER_ACRE = { withMachine: 3, manual: 20 };
const WORK_HOURS_PER_DAY = 8;

import { haversineKm } from './geo.js';
import { networkFor } from './network.js';

export { haversineKm };

function roadKm(villages, from, to) {
  const a = villages.find((v) => v.id === from);
  const b = villages.find((v) => v.id === to);
  if (!a || !b) return 25;
  if (a.id === b.id) return 3; // within the same village
  return Math.round(haversineKm(a, b) * ROAD_FACTOR * 10) / 10;
}

function machineCost(p, acres) {
  const a = Math.max(acres, 0.5);
  switch (p.rateUnit) {
    case 'per_acre':
      return { cost: Math.round(p.rate * Math.max(a, 1)), basis: { qty: Math.max(a, 1), unit: 'acre' } };
    case 'per_hour': {
      const hours = Math.max(2, Math.ceil(a / (p.acresPerHour || 0.7)));
      return { cost: p.rate * hours, basis: { qty: hours, unit: 'hour' } };
    }
    case 'per_trip': {
      const trips = Math.max(1, Math.ceil(a / 3));
      return { cost: p.rate * trips, basis: { qty: trips, unit: 'trip' } };
    }
    default:
      return { cost: p.rate, basis: { qty: 1, unit: 'job' } };
  }
}

function workHours(p, acres) {
  if (p.type === 'transport') return 1;
  return Math.round((Math.max(acres, 0.5) / (p.acresPerHour || 0.7)) * 10) / 10;
}

/** Score candidates of one type; best first. */
export function rankProviders({ providers, villages, type, village, acres, deadlineHours, exclude = [], isOnline = null, busy = null }) {
  return providers
    .filter((p) => p.type === type && p.availableInHours != null && !exclude.includes(p.id) && !busy?.has(p.id))
    .map((p) => {
      const distanceKm = p.distanceKm ?? roadKm(villages, p.village, village);
      const travelH = distanceKm / SPEED_KMPH[type];
      const etaHours = Math.round((p.availableInHours + travelH) * 100) / 100;
      const wh = type === 'labour' ? 0 : workHours(p, acres);
      const finishHours = etaHours + wh;
      return { provider: p, distanceKm, etaHours, workHours: wh, finishHours, meetsDeadline: finishHours <= deadlineHours, online: Boolean(isOnline?.(p.id)) };
    })
    // providers with the partner app open come first among those who can finish in time
    .sort((a, b) => Number(b.meetsDeadline) - Number(a.meetsDeadline) || Number(b.online) - Number(a.online) || a.etaHours - b.etaHours || a.provider.rate - b.provider.rate);
}

function toItem(c, villages, extra = {}) {
  const v = villages.find((x) => x.id === c.provider.village);
  // pilot villages carry Hindi + English names; generated networks only have a distance
  return {
    providerId: c.provider.id,
    name: c.provider.name,
    type: c.provider.type,
    phone: c.provider.phone,
    rating: c.provider.rating,
    fromVillage: c.provider.village,
    fromVillageName: v ? { en: v.en, hi: v.hi } : null,
    distanceKm: c.distanceKm,
    etaMinutes: Math.max(10, Math.round(c.etaHours * 60)),
    workHours: c.workHours,
    meetsDeadline: c.meetsDeadline,
    rate: c.provider.rate,
    rateUnit: c.provider.rateUnit,
    ...extra,
  };
}

/** Build a single machine item, optionally excluding provider ids (used for backups). */
export function matchMachine(ctx, type, exclude = []) {
  const ranked = rankProviders({ ...ctx, type, exclude });
  const busyCount = busyOfType(ctx, type, exclude);
  if (!ranked.length) return { item: null, considered: 0, busy: busyCount };
  const best = ranked[0];
  const { cost, basis } = machineCost(best.provider, ctx.acres);
  const costs = ranked.map((c) => machineCost(c.provider, ctx.acres).cost);
  return { item: toItem(best, ctx.villages, { cost, basis, why: whyChosen(best, ranked, { cost, cheapest: cost <= Math.min(...costs), busy: busyCount }) }), considered: ranked.length, busy: busyCount };
}

/** How many providers of this type were skipped because another farmer has booked them. */
function busyOfType(ctx, type, exclude) {
  if (!ctx.busy?.size) return 0;
  return ctx.providers.filter((p) => p.type === type && ctx.busy.has(p.id) && !exclude.includes(p.id)).length;
}

/** The reasons this provider came first, in the order the ranking used them. */
function whyChosen(best, ranked, { cheapest = false, busy = 0 } = {}) {
  const minKm = Math.min(...ranked.map((c) => c.distanceKm));
  return {
    onTime: best.meetsDeadline,
    online: best.online,
    nearest: best.distanceKm <= minKm,
    cheapest,
    rating: best.provider.rating ?? null,
    considered: ranked.length,
    busy,
  };
}

/** Combine labour groups until the required head-count is met. */
export function matchLabour(ctx, needed, hasMachine, exclude = []) {
  const ranked = rankProviders({ ...ctx, type: 'labour', exclude });
  const items = [];
  let remaining = needed;
  const personDays = Math.max(1, ctx.acres) * (hasMachine ? PERSON_DAYS_PER_ACRE.withMachine : PERSON_DAYS_PER_ACRE.manual);
  const days = Math.max(1, Math.ceil(personDays / Math.max(needed, 1)));
  const busy = busyOfType(ctx, 'labour', exclude);
  for (const c of ranked) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, c.provider.workers);
    remaining -= take;
    const cost = take * c.provider.rate * days;
    items.push(toItem(c, ctx.villages, { workers: take, days, cost, basis: { qty: take * days, unit: 'worker_day' }, why: whyChosen(c, ranked, { busy }) }));
  }
  return { items, shortfall: Math.max(0, remaining), days, considered: ranked.length };
}

/**
 * @param {object} request  { crop, village, farmSize:{acres}, machinery:[], labour, deadline:{hours} }
 * @param {{providers:Array, villages:Array}} db
 */
/** Matching context (provider network + farm details) for a request. */
export function contextFor(request, db, sessionId = null) {
  const net = networkFor(request, db);
  // providers already booked by another farmer are not offered again until their job is done
  const busy = sessionId && db.busyFor ? db.busyFor(sessionId) : null;
  return { providers: net.providers, villages: net.villages, village: net.village, acres: request.farmSize?.acres ?? 1, deadlineHours: request.deadline?.hours ?? 24, pilot: net.pilot, isOnline: db.isOnline || null, busy };
}

export function buildPlan(request, db, { exclude = [], sessionId = null } = {}) {
  const ctx = contextFor(request, db, sessionId);
  const { deadlineHours } = ctx;

  const items = [];
  const unfulfilled = [];
  const warnings = [];
  let considered = 0;

  for (const type of request.machinery || []) {
    const { item, considered: n } = matchMachine(ctx, type, exclude);
    considered += n;
    if (item) items.push(item);
    else unfulfilled.push({ type });
  }

  const machineBooked = items.some((i) => ['harvester', 'reaper'].includes(i.type));
  if (request.labour > 0) {
    const lab = matchLabour(ctx, request.labour, machineBooked, exclude);
    considered += lab.considered;
    items.push(...lab.items);
    if (lab.shortfall > 0) unfulfilled.push({ type: 'labour', shortfall: lab.shortfall });
    if (lab.days * WORK_HOURS_PER_DAY > deadlineHours || (lab.days > 1 && deadlineHours <= 24)) {
      warnings.push({ code: 'labour_slow', days: lab.days });
    }
  }
  if (items.some((i) => !i.meetsDeadline)) warnings.push({ code: 'late_arrival' });

  const total = items.reduce((s, i) => s + i.cost, 0);
  const lastArrival = items.length ? Math.max(...items.map((i) => i.etaMinutes)) : null;
  const firstArrival = items.length ? Math.min(...items.map((i) => i.etaMinutes)) : null;

  return {
    items,
    unfulfilled,
    warnings,
    totalCost: total,
    firstArrivalMinutes: firstArrival,
    allArrivedMinutes: lastArrival,
    providersConsidered: considered,
    feasible: items.length > 0,
    pilotArea: ctx.pilot,
    simulated: true,
  };
}
