// Display helpers built on the label dictionaries served by /api/meta.
export const lbl = (meta, group, id, lang) => meta?.labels?.[group]?.[id]?.[lang] ?? id;

export function villageLabel(meta, id, lang) {
  return meta?.villages?.find((v) => v.id === id)?.[lang] ?? id;
}

export function deadlineLabel(dl, lang) {
  if (!dl) return null;
  const map = {
    tonight: ['आज रात', 'Tonight'], today: ['आज', 'Today'], tomorrow: ['कल', 'Tomorrow'], dayafter: ['परसों', 'Day after tomorrow'],
  };
  if (map[dl.id]) return map[dl.id][lang === 'hi' ? 0 : 1];
  if (dl.id === 'days') return lang === 'hi' ? `${dl.value} दिन में` : `In ${dl.value} days`;
  if (dl.id === 'hours') return lang === 'hi' ? `${dl.value} घंटे में` : `In ${dl.value} hours`;
  return null;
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
