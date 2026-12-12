// A light sign-in: just a name and a village, kept on this device so the farmer is
// greeted by name and not asked for his village again. No password, no phone number.
const KEY = 'fr:profile';
const SKIP = 'fr:profile-skip';

export function readProfile() {
  try { const p = JSON.parse(localStorage.getItem(KEY) || 'null'); return p && (p.name || p.village) ? p : null; } catch { return null; }
}
export function storeProfile(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); localStorage.removeItem(SKIP); } catch { /* private mode */ }
}
export function profileSkipped() {
  try { return localStorage.getItem(SKIP) === '1'; } catch { return false; }
}
export function skipProfile() {
  try { localStorage.setItem(SKIP, '1'); } catch { /* private mode */ }
}
