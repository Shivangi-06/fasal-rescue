// Impact numbers for funders and government: counted from the sessions on this server,
// with no names, phone numbers, villages or message text in the output.
// Every number has a plain definition so it can be audited.
import { SECTION_IDS } from './sections.js';

const DELETE_RE = /(मेरा|मेरी|हमारा)\s*(सारा\s*|सारी\s*)?(डेटा|डाटा|जानकारी|बातचीत)\s*(मिटा|हटा|डिलीट)|mera\s*(sara\s*)?(data|deta|jaankari)\s*(mita|hata|delete)|delete\s*(all\s*)?my\s*(data|chat|information)|erase\s*my\s*data/i;

// "मेरा डेटा मिटाओ" / "delete my data": the farmer can erase their own record by voice
export function isDeleteRequest(text) {
  return typeof text === 'string' && DELETE_RE.test(text);
}

export const DEFINITIONS = {
  farmers: 'Separate farmer conversations on this server in the last 3 days (one phone = one conversation).',
  rescues: 'Harvest rescues where machines or workers were booked.',
  acres: 'Total acres of crop in those booked rescues, as the farmer said them.',
  claims: 'Crop-loss claims prepared with a 72-hour countdown and a ready letter (PMFBY, 14447).',
  claimsInTime: 'Of those, claims started while time was still left inside the 72 hours.',
  arzi: 'Formal applications written for the farmer (PM-Kisan, power, ration, land, water, other).',
  rupees: 'Money the farmer was about to lose and was warned about: short payment on a bill plus sale below MSP.',
  fraud: 'Scam checks that came back red or amber, with the 1930 cyber-fraud helpline.',
  health: 'Health questions triaged; red ones were routed to 108.',
  lessons: 'Lessons and quizzes opened in Seekho.',
  khata: 'Account-book entries summarised by voice.',
  wisprShare: 'Share of the farmers\' spoken messages that came in through Wispr Flow.',
};

export function impactSummary(sessions, now = Date.now()) {
  const out = {
    farmers: 0, rescues: 0, acres: 0, claims: 0, claimsInTime: 0, arzi: 0,
    rupees: 0, fraud: 0, health: 0, health108: 0, lessons: 0, khata: 0,
    messages: 0, wisprMessages: 0, languages: {}, sections: Object.fromEntries(SECTION_IDS.map((id) => [id, 0])),
    mitra: 0,
  };
  for (const s of sessions) {
    if (!s || !Array.isArray(s.transcript)) continue;
    const spoke = s.transcript.some((m) => m.role === 'user');
    if (!spoke) continue;
    out.farmers += 1;
    if (s.source === 'mitra') out.mitra += 1;
    out.languages[s.lang] = (out.languages[s.lang] || 0) + 1;
    if (s.booking) {
      out.rescues += 1;
      out.acres += Number(s.request?.farmSize?.acres) || 0;
    }
    for (const m of s.transcript) {
      if (m.role === 'user') {
        out.messages += 1;
        if (m.via === 'wispr') out.wisprMessages += 1;
      }
      if (m.mode && out.sections[m.mode] != null) out.sections[m.mode] += 1;
      const c = m.card;
      if (!c || typeof c !== 'object') continue;
      if (c.type === 'claim') { out.claims += 1; if (c.hoursLeft > 0) out.claimsInTime += 1; }
      if (c.type === 'arzi') out.arzi += 1;
      if (c.type === 'bill') out.rupees += Number(c.short) || 0;
      if (c.type === 'daam') out.rupees += Number(c.loss) || 0;
      if (c.type === 'dhokha' && (c.level === 'red' || c.level === 'amber')) out.fraud += 1;
      if (c.type === 'sehat') { out.health += 1; if (c.call === '108') out.health108 += 1; }
      if (c.type === 'seekho') out.lessons += 1;
      if (c.type === 'khata') out.khata += 1;
    }
  }
  out.acres = Math.round(out.acres * 10) / 10;
  out.wisprShare = out.messages ? Math.round((out.wisprMessages / out.messages) * 100) : 0;
  return { at: new Date(now).toISOString(), windowDays: 3, ...out, definitions: DEFINITIONS };
}
