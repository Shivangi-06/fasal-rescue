// One app, three kinds of people. The first screen asks who you are, the answer is
// remembered on the device, and anyone can switch from the header.
const KEY = 'fr:role';
export const ROLES = ['farmer', 'provider', 'mitra'];
export const getRole = () => { try { const r = localStorage.getItem(KEY); return ROLES.includes(r) ? r : null; } catch { return null; } };
export const saveRole = (r) => { try { if (r) localStorage.setItem(KEY, r); else localStorage.removeItem(KEY); } catch { /* storage off */ } };

/**
 * Who to show on this load. Old links (/provider, /mitra) and QR codes (?role=…)
 * still work; they all land on the one app at "/".
 * Returns { role, save } — save=false for a one-off view (a farmer's screen opened
 * from the Kisan Mitra desk), so the device's own role is not changed.
 */
export function roleFromUrl() {
  const { pathname, search } = window.location;
  const q = new URLSearchParams(search);
  let role = null;
  let save = true;
  if (pathname.startsWith('/provider')) role = 'provider';
  else if (pathname.startsWith('/mitra')) role = 'mitra';
  if (ROLES.includes(q.get('role'))) role = q.get('role');
  if (q.get('session')) { role = 'farmer'; save = false; }
  if (role === 'provider' && q.get('id')) { try { localStorage.setItem('fr:partner', q.get('id')); } catch { /* storage off */ } }
  return { role, save };
}
