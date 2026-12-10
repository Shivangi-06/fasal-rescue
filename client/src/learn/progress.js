// Learning progress on this phone: lifetime XP, today's XP, the day streak, and the stars
// earned in each language lesson. Shared by the farm lessons and the language course.
const KEY = 'fr:learn';
const STARS = 'fr:lang';
export const GOAL = 30; // XP a day
const day = (offset = 0) => new Date(Date.now() - offset * 864e5).toLocaleDateString('en-CA');

const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

export function streakOf(days = []) {
  const set = new Set(days);
  let i = set.has(day()) ? 0 : set.has(day(1)) ? 1 : -1;
  let n = 0;
  while (i >= 0 && set.has(day(i))) { n += 1; i += 1; }
  return n;
}

export function progress() {
  const p = read(KEY);
  return { xp: p.xp || 0, streak: streakOf(p.days), todayXp: p.day === day() ? p.todayXp || 0 : 0, lastStamp: p.lastStamp };
}

/** Add XP once (a stamp stops the same answer counting twice). Tells open screens to refresh. */
export function addXp(n, stamp = null) {
  const cur = read(KEY);
  if (!n || (stamp && cur.lastStamp === stamp)) return progress();
  const d = day();
  write(KEY, {
    xp: (cur.xp || 0) + n,
    days: [...new Set([...(cur.days || []), d])].slice(-60),
    todayXp: cur.day === d ? (cur.todayXp || 0) + n : n,
    day: d,
    lastStamp: stamp ?? cur.lastStamp,
  });
  window.dispatchEvent(new Event('fr:learn'));
  return progress();
}

export const starsFor = (target) => read(STARS)[target] || {};
export function saveStars(target, lessonKey, stars) {
  const all = read(STARS);
  const mine = all[target] || {};
  mine[lessonKey] = Math.max(mine[lessonKey] || 0, stars);
  write(STARS, { ...all, [target]: mine });
}
