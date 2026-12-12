// Live two-sided mode: real providers (harvester owners, labour-group leaders) open the
// partner app on their own phone. When a farmer books and one of the chosen providers is
// online, that provider gets a real job offer instead of the simulated timeline, and
// answers by voice ("haan, aa raha hoon" / "nahi") or with a button. Accepting starts the
// farmer's live map; declining finds a backup the farmer approves by voice, as before.
import crypto from 'node:crypto';
import { simulateCancellation } from './dialog.js';
import { extract } from './nlu.js';
import { label } from './lang/index.js';
import { normalize } from './text.js';

const ONLINE_MS = 12_000; // a provider is online while the app has polled within this window

const ACCEPTED = {
  hi: (n, m) => `${n} ने आपका काम स्वीकार कर लिया है। वे लगभग ${m} मिनट में पहुंचेंगे।`,
  en: (n, m) => `${n} has accepted your job and will reach in about ${m} minutes.`,
  mr: (n, m) => `${n} यांनी तुमचे काम स्वीकारले आहे. ते सुमारे ${m} मिनिटांत पोहोचतील.`,
  bn: (n, m) => `${n} আপনার কাজ গ্রহণ করেছেন। প্রায় ${m} মিনিটে পৌঁছাবেন।`,
  ta: (n, m) => `${n} உங்கள் வேலையை ஏற்றுக்கொண்டார். சுமார் ${m} நிமிடத்தில் வருவார்.`,
  te: (n, m) => `${n} మీ పనిని అంగీకరించారు. సుమారు ${m} నిమిషాల్లో చేరుకుంటారు.`,
  kn: (n, m) => `${n} ನಿಮ್ಮ ಕೆಲಸ ಒಪ್ಪಿಕೊಂಡಿದ್ದಾರೆ. ಸುಮಾರು ${m} ನಿಮಿಷದಲ್ಲಿ ತಲುಪುತ್ತಾರೆ.`,
  gu: (n, m) => `${n} એ તમારું કામ સ્વીકાર્યું છે. લગભગ ${m} મિનિટમાં પહોંચશે.`,
  pa: (n, m) => `${n} ਨੇ ਤੁਹਾਡਾ ਕੰਮ ਮਨਜ਼ੂਰ ਕਰ ਲਿਆ ਹੈ। ਲਗਭਗ ${m} ਮਿੰਟ ਵਿੱਚ ਪਹੁੰਚਣਗੇ।`,
  or: (n, m) => `${n} ଆପଣଙ୍କ କାମ ଗ୍ରହଣ କରିଛନ୍ତି। ପ୍ରାୟ ${m} ମିନିଟରେ ପହଞ୍ଚିବେ।`,
};

// spoken replies from a provider; Hinglish and Devanagari
const YES_RE = /(^|\s)(haan|han|ha|haa|ji|yes|ok|okay|theek|thik|chalo|aa raha|aa rahi|aata|aayenge|accept|हां|हाँ|हा|जी|ठीक|चलो|आ रहा|आ रही|आता|आएंगे|आऊंगा|मंज़ूर|मंजूर)(\s|$|[,.!।])/;
const NO_RE = /(^|\s)(nahi|nahin|nai|no|busy|mat|nahin aa|नहीं|नही|ना|व्यस्त|मत)(\s|$|[,.!।])/;

export function replyIntent(text) {
  const t = ` ${normalize(String(text || '')).toLowerCase()} `;
  const no = NO_RE.test(t);
  const yes = YES_RE.test(t);
  if (no) return 'decline'; // "nahi aa paunga" contains "aa" too: a no wins
  if (yes) return 'accept';
  const ext = extract(String(text || ''), { villages: [], lang: 'hi' });
  if (ext.no) return 'decline';
  if (ext.yes) return 'accept';
  return null;
}

function placeName(req, db) {
  const v = req.village;
  if (!v) return '';
  if (v.startsWith('custom:')) return v.slice(7);
  const p = db.villages.find((x) => x.id === v);
  return p ? p.hi || p.en : v;
}

export class LiveHub {
  constructor(store, db) {
    this.store = store;
    this.db = db;
    this.seen = new Map(); // providerId -> last poll time
    this.jobs = new Map(); // jobId -> { sessionId, providerId }
    db.isOnline = (id) => this.isOnline(id); // matching prefers live providers
  }

  heartbeat(providerId, now = Date.now()) {
    this.seen.set(providerId, now);
  }

  isOnline(providerId, now = Date.now()) {
    const t = this.seen.get(providerId);
    return t != null && now - t < ONLINE_MS;
  }

  online(now = Date.now()) {
    return [...this.seen.keys()].filter((id) => this.isOnline(id, now));
  }

  /** After any farmer turn: offer newly booked items to providers who are online. */
  sync(session, now = Date.now()) {
    const b = session?.booking;
    if (!b) return;
    for (const item of b.items) {
      if (item.liveChecked) continue;
      item.liveChecked = true;
      if (['cancelled', 'dropped'].includes(item.status) || !this.isOnline(item.providerId, now)) continue;
      item.live = true;
      item.jobId = 'J' + crypto.randomBytes(4).toString('hex');
      item.offeredAt = now;
      this.jobs.set(item.jobId, { sessionId: session.id, providerId: item.providerId });
      b.events.push({ at: now, code: 'offered_live', providerId: item.providerId });
    }
  }

  find(jobId) {
    const ref = this.jobs.get(jobId);
    if (!ref) return null;
    const session = this.store.get(ref.sessionId);
    const item = session?.booking?.items.find((i) => i.jobId === jobId);
    if (!session || !item) return null;
    return { session, item, providerId: ref.providerId };
  }

  jobView(session, item) {
    const req = session.request || {};
    const acres = req.farmSize?.acres;
    const crop = req.crop ? label('hi', 'crops', req.crop) : 'फसल';
    const place = placeName(req, this.db);
    const hours = req.deadline?.hours;
    const status = item.status === 'cancelled' || item.status === 'dropped' ? 'closed' : item.declinedAt ? 'declined' : item.acceptedAt ? 'accepted' : 'offered';
    const need = item.type === 'labour' ? `${item.workers} मज़दूर` : label('hi', 'machines', item.type);
    const deadline = hours == null ? '' : hours <= 12 ? `${hours} घंटे के अंदर` : hours <= 30 ? 'कल तक' : `${Math.round(hours / 24)} दिन में`;
    const prompt = `नया काम! ${place} में ${acres ? `${acres} एकड़ ` : ''}${crop}, ${need} चाहिए, ${deadline}। कमाई लगभग ${item.cost} रुपये। क्या आप जाएंगे? हां या नहीं बोलिए।`;
    return {
      jobId: item.jobId,
      status,
      type: item.type,
      workers: item.workers ?? null,
      need,
      crop,
      place,
      acres: acres ?? null,
      deadline,
      cost: item.cost,
      etaMinutes: item.etaMinutes,
      distanceKm: item.distanceKm,
      offeredAt: item.offeredAt,
      acceptedAt: item.acceptedAt ?? null,
      prompt,
    };
  }

  jobsFor(providerId) {
    const out = [];
    for (const [jobId, ref] of this.jobs) {
      if (ref.providerId !== providerId) continue;
      const f = this.find(jobId);
      if (!f) {
        this.jobs.delete(jobId);
        continue;
      }
      out.push(this.jobView(f.session, f.item));
    }
    return out.sort((a, b) => b.offeredAt - a.offeredAt);
  }

  /** The provider's answer, by voice text or button. Returns { result, session }. */
  answer(providerId, jobId, { action, text } = {}, now = Date.now()) {
    const f = this.find(jobId);
    if (!f || f.providerId !== providerId) return { result: 'not_found' };
    const { session, item } = f;
    const closed = item.declinedAt || ['cancelled', 'dropped'].includes(item.status);
    // accepted, then something went wrong ("मशीन खराब हो गई, नहीं आ पाऊंगा"): the farmer is told and offered a backup
    if (item.acceptedAt && !closed) {
      const wants = action === 'withdraw' || (!action && replyIntent(text) === 'decline');
      if (!wants) return { result: 'already_answered', session };
      item.withdrawnAt = now;
    } else if (item.acceptedAt || closed) return { result: 'already_answered', session };
    const intent = item.withdrawnAt ? 'decline' : action === 'accept' || action === 'decline' ? action : replyIntent(text);
    if (!intent) return { result: 'unclear', session };

    if (intent === 'accept') {
      item.acceptedAt = now;
      item.startedAt = now - 3000; // skip straight to "accepted"; travel starts in 3 s
      session.booking.events.push({ at: now, code: 'provider_accepted', providerId });
      const msg = (ACCEPTED[session.lang] || ACCEPTED.en)(item.name, item.etaMinutes);
      session.transcript.push({ role: 'assistant', text: msg, at: now, live: true });
      session.updatedAt = now;
      return { result: 'accepted', session };
    }

    item.declinedAt = now;
    session.booking.events.push({ at: now, code: item.withdrawnAt ? 'provider_withdrew' : 'provider_declined', providerId });
    const idx = session.booking.items.indexOf(item);
    if (session.stage === 'backup_pending') {
      item.status = 'dropped';
    } else {
      simulateCancellation(session, this.db, idx, now); // marks it cancelled, offers a backup to the farmer
      const last = session.transcript[session.transcript.length - 1];
      if (last?.role === 'assistant') last.live = true;
    }
    session.updatedAt = now;
    return { result: item.withdrawnAt ? 'withdrawn' : 'declined', session };
  }

  /** Pilot providers a demo phone can sign in as. */
  roster(now = Date.now()) {
    return this.db.providers.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      village: p.village,
      villageName: placeName({ village: p.village }, this.db),
      workers: p.workers ?? null,
      online: this.isOnline(p.id, now),
    }));
  }
}
