// Display helpers built on the label dictionaries served by /api/meta.
export const lbl = (meta, group, id, lang) => meta?.labels?.[group]?.[id]?.[lang] ?? meta?.labels?.[group]?.[id]?.en ?? id;

export function villageLabel(meta, id, lang) {
  const v = meta?.villages?.find((x) => x.id === id);
  if (!v) return id;
  return v[lang] ?? (lang === 'mr' ? v.hi : v.en);
}

export function placeLabel(meta, req, lang, t) {
  if (!req.village) return null;
  if (req.village.startsWith('gps')) return `📍 ${t.useLocation ? 'GPS' : ''}`.trim();
  if (req.village.startsWith('custom:')) return req.placeName;
  return villageLabel(meta, req.village, lang);
}

export function deadlineLabel(meta, dl, lang) {
  if (!dl) return null;
  if (dl.id === 'days' || dl.id === 'hours') return lbl(meta, 'deadline', dl.id, lang).replace('{n}', dl.value);
  return lbl(meta, 'deadline', dl.id, lang);
}

export function urgency(req) {
  const threat = req.emergency && req.emergency !== 'ready';
  const h = req.deadline?.hours;
  if (h != null && h <= 24 && threat) return 'high';
  if (h != null && h <= 48) return 'medium';
  if (threat) return 'medium';
  return null;
}

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
