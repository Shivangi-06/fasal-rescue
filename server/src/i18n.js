// Spoken/displayed replies in Hindi (Devanagari, best for hi-IN text-to-speech) and English.
import { CROPS, EMERGENCIES, MACHINES, AREA_UNITS } from './nlu.js';

const PILOT_VILLAGES = { hi: 'ओरमांझी, कांके, नामकुम, बेड़ो और मांडर', en: 'Ormanjhi, Kanke, Namkum, Bero and Mandar' };
const DEADLINE_LABEL = {
  tonight: { hi: 'आज रात', en: 'tonight' },
  today: { hi: 'आज', en: 'today' },
  tomorrow: { hi: 'कल', en: 'tomorrow' },
  dayafter: { hi: 'परसों', en: 'the day after tomorrow' },
};
const rupees = (n) => n.toLocaleString('en-IN');

export function villageName(villages, id, lang) {
  const v = villages.find((x) => x.id === id);
  return v ? v[lang] : id;
}

export function deadlineText(dl, lang) {
  if (!dl) return '';
  if (DEADLINE_LABEL[dl.id]) return DEADLINE_LABEL[dl.id][lang];
  if (dl.id === 'days') return lang === 'hi' ? `${dl.value} दिन` : `${dl.value} day${dl.value > 1 ? 's' : ''}`;
  if (dl.id === 'hours') return lang === 'hi' ? `${dl.value} घंटे` : `${dl.value} hours`;
  return '';
}

export function areaText(fs, lang) {
  if (!fs) return '';
  const u = AREA_UNITS[fs.unit];
  const base = `${fs.value} ${u[lang]}`;
  return fs.unit === 'acre' ? base : `${base} (≈${fs.acres} ${AREA_UNITS.acre[lang]})`;
}

export function resourcesText(req, lang) {
  const parts = (req.machinery || []).map((m) => MACHINES[m][lang]);
  if (req.labour > 0) parts.push(lang === 'hi' ? `${req.labour} मजदूर` : `${req.labour} labourers`);
  const joiner = lang === 'hi' ? ' और ' : ' and ';
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + joiner + parts.at(-1) : parts[0] || '';
}

/** Short "what I understood" line used after the first utterance. */
export function understoodText(req, villages, lang) {
  const bits = [];
  if (req.crop) bits.push(lang === 'hi' ? `${CROPS[req.crop].hi} की फसल` : `${CROPS[req.crop].en} crop`);
  if (req.emergency) bits.push(EMERGENCIES[req.emergency][lang]);
  const res = resourcesText(req, lang);
  if (res) bits.push(lang === 'hi' ? `ज़रूरत: ${res}` : `need: ${res}`);
  if (req.deadline) bits.push(lang === 'hi' ? `समय: ${deadlineText(req.deadline, lang)} तक` : `by ${deadlineText(req.deadline, lang)}`);
  if (!bits.length) return '';
  return lang === 'hi' ? `समझ गया — ${bits.join(', ')}। ` : `Understood — ${bits.join(', ')}. `;
}

export function readbackText(req, villages, lang) {
  const crop = CROPS[req.crop]?.[lang] ?? '';
  const village = villageName(villages, req.village, lang);
  const threat = req.emergency && req.emergency !== 'ready' ? EMERGENCIES[req.emergency][lang] : null;
  const assumed = req.farmSize?.assumedUnit ? (lang === 'hi' ? ' (मैंने एकड़ माना है)' : ' (I assumed acres)') : '';
  if (lang === 'hi') {
    return `आपकी ज़रूरत: ${crop} की फसल, ${areaText(req.farmSize, 'hi')}${assumed}, गांव ${village}। ` +
      `${deadlineText(req.deadline, 'hi')} तक चाहिए${threat ? `, क्योंकि ${threat} है` : ''}। ` +
      `${resourcesText(req, 'hi')}। क्या यह सही है? "हां" बोलिए, या जो बदलना है वह बताइए।`;
  }
  return `Your request: ${crop}, ${areaText(req.farmSize, 'en')}${assumed}, village ${village}. ` +
    `Needed by ${deadlineText(req.deadline, 'en')}${threat ? ` because of ${threat.toLowerCase()}` : ''}. ` +
    `${resourcesText(req, 'en')}. Is this correct? Say "yes", or tell me what to change.`;
}

const QUESTIONS = {
  crop: { hi: 'कौन सी फसल है? जैसे धान, गेहूं या मक्का।', en: 'Which crop is it? For example paddy, wheat or maize.' },
  resources: { hi: 'आपको क्या मदद चाहिए — हार्वेस्टर, ट्रैक्टर, मजदूर, या मंडी तक गाड़ी?', en: 'What help do you need — a harvester, tractor, labourers, or transport to the mandi?' },
  labour: { hi: 'कितने मजदूर चाहिए?', en: 'How many labourers do you need?' },
  village: { hi: 'आपका गांव कौन सा है?', en: 'Which village are you in?' },
  farmSize: { hi: 'खेत कितना बड़ा है? एकड़, बीघा या डिसमिल में बताइए।', en: 'How big is the field? Tell me in acres, bigha or decimal.' },
  deadline: { hi: 'काम कब तक होना चाहिए? आज, कल या परसों?', en: 'By when must the work be done? Today, tomorrow or the day after?' },
};

const RETRY_HINT = {
  crop: { hi: 'बस फसल का नाम बोलिए, जैसे "धान"।', en: 'Just say the crop name, like "paddy".' },
  resources: { hi: 'जैसे बोलिए: "हार्वेस्टर और पांच मजदूर"।', en: 'For example: "a harvester and five labourers".' },
  labour: { hi: 'बस संख्या बोलिए, जैसे "पांच"।', en: 'Just say a number, like "five".' },
  village: { hi: `अभी हम ${PILOT_VILLAGES.hi} में सेवा देते हैं।`, en: `We currently serve ${PILOT_VILLAGES.en}.` },
  farmSize: { hi: 'जैसे बोलिए: "दो एकड़" या "पचास डिसमिल"।', en: 'For example: "two acres" or "fifty decimal".' },
  deadline: { hi: 'जैसे बोलिए: "कल तक"।', en: 'For example: "by tomorrow".' },
};

function itemSpeech(item, lang) {
  const from = item.fromVillageName?.[lang] ?? item.fromVillage;
  if (item.type === 'labour') {
    return lang === 'hi' ? `${from} से ${item.workers} मजदूर, ${item.etaMinutes} मिनट में` : `${item.workers} labourers from ${from}, in ${item.etaMinutes} minutes`;
  }
  const m = MACHINES[item.type][lang];
  return lang === 'hi' ? `${from} के ${item.name} का ${m}, ${item.etaMinutes} मिनट में` : `${m} from ${item.name} in ${from}, in ${item.etaMinutes} minutes`;
}

export const T = {
  welcome: (lang) => (lang === 'hi'
    ? 'नमस्ते! मैं फसल रेस्क्यू हूं। अपनी समस्या बोलकर बताइए — कौन सी फसल है, क्या खतरा है, और क्या मदद चाहिए।'
    : "Namaste! I'm Fasal Rescue. Tell me your problem — your crop, the threat, and what help you need."),
  empty: (lang) => (lang === 'hi' ? 'कुछ सुनाई नहीं दिया। कृपया फिर से बोलिए।' : "I didn't hear anything. Please say that again."),
  ask: (field, lang) => QUESTIONS[field][lang],
  retry: (field, lang) => (lang === 'hi' ? 'माफ़ कीजिए, मैं समझ नहीं पाया। ' : "Sorry, I didn't catch that. ") + QUESTIONS[field][lang] + ' ' + RETRY_HINT[field][lang],
  unknownVillage: (name, lang) => (lang === 'hi'
    ? `माफ़ कीजिए, "${name}" अभी हमारे पायलट क्षेत्र में नहीं है। हम ${PILOT_VILLAGES.hi} में सेवा देते हैं। इनमें से सबसे पास वाला गांव बताइए।`
    : `Sorry, "${name}" is not in our pilot area yet. We serve ${PILOT_VILLAGES.en}. Please tell me the nearest of these.`),
  updated: (lang) => (lang === 'hi' ? 'ठीक है, बदल दिया। ' : 'Okay, updated. '),
  whatToChange: (lang) => (lang === 'hi'
    ? 'ठीक है। क्या बदलना है? जैसे "पांच नहीं, सात मजदूर" या "गांव कांके है"।'
    : 'Okay. What should I change? For example "not five, seven labourers" or "my village is Kanke".'),
  reviewUnclear: (lang) => (lang === 'hi' ? 'कृपया "हां" बोलिए अगर सब सही है, या बताइए क्या बदलना है।' : 'Please say "yes" if everything is right, or tell me what to change.'),
  plan: (plan, lang) => {
    if (!plan.feasible) {
      return lang === 'hi'
        ? 'माफ़ कीजिए, अभी आसपास कोई प्रदाता उपलब्ध नहीं है। आप ज़रूरत बदलकर देख सकते हैं, जैसे सिर्फ मजदूर।'
        : 'Sorry, no provider nearby is available right now. You can change the request, for example labour only.';
    }
    const list = plan.items.map((i) => itemSpeech(i, lang)).join(lang === 'hi' ? '; ' : '; ');
    const warn = [];
    if (plan.unfulfilled.length) warn.push(lang === 'hi' ? 'कुछ ज़रूरतें पूरी नहीं हो पाईं, स्क्रीन पर देखिए।' : 'Some needs could not be fully met; see the screen.');
    if (plan.warnings.some((w) => w.code === 'late_arrival')) warn.push(lang === 'hi' ? 'ध्यान दें: एक प्रदाता समय-सीमा के बाद पहुंच सकता है।' : 'Note: one provider may arrive after your deadline.');
    if (plan.warnings.some((w) => w.code === 'labour_slow')) warn.push(lang === 'hi' ? 'इतने मजदूरों से काम में समय लगेगा, मशीन या ज़्यादा मजदूर लेने पर विचार करें।' : 'With this many labourers the work will take longer; consider a machine or more labourers.');
    return lang === 'hi'
      ? `बचाव योजना तैयार है। ${list}। कुल अनुमानित खर्च ${rupees(plan.totalCost)} रुपये। ${warn.join(' ')} क्या मैं बुकिंग कन्फर्म करूं? "हां, कन्फर्म कर दो" बोलिए। (यह डेमो सिमुलेशन है)`
      : `Your rescue plan is ready. ${list}. Estimated total cost ${rupees(plan.totalCost)} rupees. ${warn.join(' ')} Shall I confirm the booking? Say "yes, confirm". (This is a demo simulation.)`;
  },
  planUnclear: (lang) => (lang === 'hi' ? 'बुकिंग के लिए "हां, कन्फर्म कर दो" बोलिए, या बदलाव बताइए।' : 'Say "yes, confirm" to book, or tell me a change.'),
  booked: (b, lang) => (lang === 'hi'
    ? `डेमो बुकिंग कन्फर्म हो गई। बुकिंग नंबर ${b.id}। प्रदाताओं को अनुरोध भेजा गया है (सिमुलेशन)। नीचे ट्रैकर में स्थिति देखिए।`
    : `Demo booking confirmed. Booking number ${b.id}. Requests have been sent to providers (simulated). Track progress below.`),
  cancelled: (item, backup, lang) => {
    if (!backup) {
      return lang === 'hi'
        ? `सूचना: ${item.name} ने बुकिंग रद्द कर दी। अभी कोई बैकअप उपलब्ध नहीं है। हम ढूंढते रहेंगे।`
        : `Alert: ${item.name} cancelled. No backup is available right now; we will keep searching.`;
    }
    return lang === 'hi'
      ? `सूचना: ${item.name} ने बुकिंग रद्द कर दी। बैकअप मिला — ${itemSpeech(backup, 'hi')}, खर्च ${rupees(backup.cost)} रुपये। क्या मैं इसे बुक करूं? "हां" या "नहीं" बोलिए।`
      : `Alert: ${item.name} cancelled. Backup found — ${itemSpeech(backup, 'en')}, cost ${rupees(backup.cost)} rupees. Shall I book it? Say "yes" or "no".`;
  },
  backupAccepted: (backup, lang) => (lang === 'hi'
    ? `बैकअप बुक हो गया (डेमो)। ${backup.name} लगभग ${backup.etaMinutes} मिनट में पहुंचेंगे।`
    : `Backup booked (demo). ${backup.name} will arrive in about ${backup.etaMinutes} minutes.`),
  backupDeclined: (lang) => (lang === 'hi' ? 'ठीक है, बैकअप बुक नहीं किया। बाकी बुकिंग चालू है।' : 'Okay, the backup was not booked. The rest of your booking continues.'),
  backupUnclear: (lang) => (lang === 'hi' ? 'बैकअप बुक करने के लिए "हां" या "नहीं" बोलिए।' : 'Say "yes" or "no" to the backup.'),
  status: (view, lang) => {
    const arrived = view.items.filter((i) => i.status === 'arrived').length;
    const active = view.items.filter((i) => !['cancelled', 'dropped'].includes(i.status)).length;
    return lang === 'hi'
      ? `${active} में से ${arrived} प्रदाता पहुंच चुके हैं। बाकी रास्ते में हैं।`
      : `${arrived} of ${active} providers have arrived. The rest are on the way.`;
  },
  bookedHelp: (lang) => (lang === 'hi'
    ? 'आपकी बुकिंग चल रही है। स्थिति जानने के लिए "स्थिति" बोलिए, या नए अनुरोध के लिए "नया" बोलिए।'
    : 'Your booking is in progress. Say "status" for an update, or "new" to start a new request.'),
};
