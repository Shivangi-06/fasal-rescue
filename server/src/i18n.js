import { opening } from './welcome.js';
// Spoken/displayed replies, composed from the language packs in ./lang.
import { str, label, fill, pack } from './lang/index.js';

const rupees = (n) => Number(n || 0).toLocaleString('en-IN');

/** Pilot villages have Hindi + English names; other languages get Hindi (Devanagari) or English. */
export function villageName(villages, id, lang) {
  const v = villages.find((x) => x.id === id);
  if (!v) return id;
  return v[lang] ?? (lang === 'mr' ? v.hi : v.en);
}

export function placeText(req, villages, lang) {
  if (!req.village) return '';
  if (req.village === 'gps' || req.village.startsWith('gps:')) return str(lang, 'placeGps');
  if (req.village.startsWith('custom:')) return str(lang, 'placeCustom', { name: req.placeName });
  return str(lang, 'placeKnown', { name: villageName(villages, req.village, lang) });
}

export function deadlineText(dl, lang) {
  if (!dl) return '';
  const d = pack(lang).labels.deadline;
  if (dl.id === 'days') return fill(d.days, { n: dl.value });
  if (dl.id === 'hours') return fill(d.hours, { n: dl.value });
  return label(lang, 'deadline', dl.id);
}

export function areaText(fs, lang) {
  if (!fs) return '';
  const base = `${fs.value} ${label(lang, 'units', fs.unit)}`;
  return fs.unit === 'acre' ? base : `${base} (≈${fs.acres} ${label(lang, 'units', 'acre')})`;
}

export function resourcesText(req, lang) {
  const parts = (req.machinery || []).map((m) => label(lang, 'machines', m));
  if (req.labour > 0) parts.push(str(lang, 'labourN', { n: req.labour }));
  if (parts.length <= 1) return parts[0] || '';
  return parts.slice(0, -1).join(', ') + str(lang, 'and') + parts.at(-1);
}

/** Short "what I understood" line used after the first utterance. */
export function understoodText(req, lang) {
  const bits = [];
  if (req.crop) bits.push(str(lang, 'cropOf', { crop: label(lang, 'crops', req.crop) }));
  if (req.emergency) bits.push(label(lang, 'threats', req.emergency));
  const res = resourcesText(req, lang);
  if (res) bits.push(str(lang, 'need', { x: res }));
  if (req.deadline) bits.push(str(lang, 'by', { x: deadlineText(req.deadline, lang) }));
  return bits.length ? str(lang, 'understood', { items: bits.join(', ') }) : '';
}

export function readbackText(req, villages, lang) {
  const threat = req.emergency && req.emergency !== 'ready' ? label(lang, 'threats', req.emergency) : null;
  return str(lang, 'readback', {
    crop: label(lang, 'crops', req.crop),
    area: areaText(req.farmSize, lang),
    assumed: req.farmSize?.assumedUnit ? str(lang, 'assumedAcre') : '',
    place: placeText(req, villages, lang),
    deadline: deadlineText(req.deadline, lang),
    reason: threat ? str(lang, 'reason', { threat: lang === 'en' ? threat.toLowerCase() : threat }) : '',
    resources: resourcesText(req, lang),
  });
}

export function itemSpeech(item, lang) {
  if (item.type === 'labour') return str(lang, 'itemLabour', { name: item.name, n: item.workers, eta: item.etaMinutes });
  return str(lang, 'itemMachine', { name: item.name, machine: label(lang, 'machines', item.type), eta: item.etaMinutes });
}

export const T = {
  welcome: (lang) => opening(lang),
  empty: (lang) => str(lang, 'empty'),
  ask: (field, lang) => str(lang, `ask_${field}`),
  retry: (field, lang) => str(lang, 'sorry') + str(lang, `ask_${field}`) + ' ' + str(lang, `hint_${field}`),
  updated: (lang) => str(lang, 'updated'),
  whatToChange: (lang) => str(lang, 'whatToChange'),
  reviewUnclear: (lang) => str(lang, 'reviewUnclear'),
  plan: (plan, lang) => {
    if (!plan.feasible) return str(lang, 'noProviders');
    let warn = '';
    if (plan.unfulfilled.length) warn += str(lang, 'warnUnfulfilled');
    if (plan.warnings.some((w) => w.code === 'late_arrival')) {
      // the finish, not only the arrival, is what misses the deadline: say how long the work takes (hi/en)
      const late = plan.items.find((i) => !i.meetsDeadline && i.workHours);
      const hrs = late ? Math.round(late.etaMinutes / 60 + late.workHours) : null;
      if (late && lang === 'hi') warn += `ध्यान दें: ${late.name} का काम लगभग ${hrs} घंटे में पूरा होगा, आपकी समय-सीमा तक नहीं। `;
      else if (late && lang === 'en') warn += `Note: ${late.name} will need about ${hrs} hours to finish, past your deadline. `;
      else warn += str(lang, 'warnLate');
    }
    // outside the 5 pilot villages the providers are examples, and the farmer must hear that
    if (plan.pilotArea === false) warn += lang === 'en' ? 'Your village is outside the pilot area, so these providers are examples, not real people. ' : lang === 'hi' ? 'आपका गांव पायलट इलाके से बाहर है, इसलिए ये प्रदाता उदाहरण हैं, असली लोग नहीं। ' : '';
    if (plan.warnings.some((w) => w.code === 'labour_slow')) warn += str(lang, 'warnSlow');
    return str(lang, 'planReady', { list: plan.items.map((i) => itemSpeech(i, lang)).join('; '), total: rupees(plan.totalCost), warn });
  },
  planUnclear: (lang) => str(lang, 'planUnclear'),
  booked: (b, lang) => str(lang, 'booked', { id: b.id }),
  cancelled: (item, backup, lang) => (backup
    ? str(lang, 'cancelledBackup', { name: item.name, item: itemSpeech(backup, lang), cost: rupees(backup.cost) })
    : str(lang, 'cancelledNone', { name: item.name })),
  backupAccepted: (backup, lang) => str(lang, 'backupAccepted', { name: backup.name, eta: backup.etaMinutes }),
  backupDeclined: (lang) => str(lang, 'backupDeclined'),
  backupUnclear: (lang) => str(lang, 'backupUnclear'),
  status: (view, lang) => {
    const active = view.items.filter((i) => !['cancelled', 'dropped'].includes(i.status));
    return str(lang, 'status', { arrived: active.filter((i) => i.status === 'arrived').length, active: active.length });
  },
  bookedHelp: (lang) => str(lang, 'bookedHelp'),
};
