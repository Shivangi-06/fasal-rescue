// Kisan Mitra desk (/mitra): a village helper speaks many farmers' needs in one go.
// The built-in Wispr Flow mic writes it down (or the Wispr Flow app types it into the
// box), and Fasal Rescue makes one rescue per farmer: matched, priced, and booked.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, mitra } from '../api.js';
import { useVoiceInput, errorText } from '../voice.js';
import { LevelBar } from '../components/Composer.jsx';
import Mark from '../components/Mark.jsx';
import { ArziCard } from '../components/SectionCards.jsx';
import WisprKit from '../components/WisprKit.jsx';

const S = {
  hi: {
    title: 'किसान मित्र डेस्क',
    lead: 'एक बार बोलिए, सबकी बुकिंग',
    sub: 'कई किसानों की ज़रूरत एक साथ बोलिए। Wispr Flow लिखेगा, और बोलो किसान हर किसान की अलग बुकिंग बनाएगा। (डेमो: प्रदाता और बुकिंग सिमुलेटेड हैं।)',
    placeholder: 'जैसे: सब किसान कांके के हैं, कल सुबह बारिश है। रमेश जी, तीन एकड़ धान, हार्वेस्टर चाहिए। सुनीता देवी, दो एकड़ गेहूं, चार मज़दूर…',
    speak: 'बोलिए',
    stop: 'रुकिए',
    listening: 'Wispr Flow सुन रहा है… सारे किसान बोलिए, फिर रुकिए',
    listeningDevice: 'सुन रहे हैं… बोलिए',
    writing: 'Wispr Flow लिख रहा है…',
    viaApp: 'Wispr Flow ऐप से भी इसी बॉक्स में बोल सकते हैं: Windows पर Ctrl + Win, Mac पर fn दबाकर रखें।',
    badge: 'आवाज़: Wispr Flow',
    deviceBadge: 'आवाज़: फोन का माइक (Wispr Flow API key नहीं जुड़ी)',
    make: 'बुकिंग बनाएं',
    making: 'बना रहे हैं…',
    sample: 'उदाहरण भरें',
    clear: 'साफ़ करें',
    farmers: (n) => `${n} किसान`,
    ready: (n) => `${n} तैयार`,
    needInfo: (n) => `${n} को जानकारी चाहिए`,
    booked: (n) => `${n} बुक`,
    confirmAll: 'सबकी बुकिंग पक्की करें',
    confirmNote: 'किसानों को प्लान सुनाकर उनकी हां लेकर ही पक्का करें।',
    farmer: (n) => `किसान ${n}`,
    shared: 'साझा',
    ask: 'जवाब बोलें या लिखें',
    send: 'भेजें',
    open: 'किसान की स्क्रीन खोलें',
    stages: { collecting: 'जानकारी अधूरी', review: 'तैयार, पुष्टि बाकी', plan: 'प्लान तैयार', booked: 'बुक हो गया', backup_pending: 'बैकअप का इंतज़ार' },
    item: { requested: 'जवाब का इंतज़ार', accepted: 'स्वीकार किया', en_route: 'रास्ते में', arrived: 'पहुंच गए', cancelled: 'रद्द', dropped: 'हटाया' },
    live: 'लाइव',
    acres: 'एकड़',
    labour: (n) => `${n} मज़दूर`,
    cost: 'कुल खर्च',
    nothing: 'इसमें किसी किसान की ज़रूरत नहीं मिली। फसल, ज़मीन और मदद बोलिए।',
    failed: 'सर्वर से जुड़ नहीं पाए। फिर कोशिश करें।',
    back: 'किसान ऐप',
    empty: 'बोलकर या लिखकर शुरू करें। हर किसान का नाम "जी" या "देवी" के साथ लें, तो अलग करना आसान होगा।',
  },
  en: {
    title: 'Kisan Mitra desk',
    lead: 'Speak once, book for everyone',
    sub: "Say several farmers' needs in one go. Wispr Flow writes it down, and Bolo Kisan makes a separate booking for each farmer. (Demo: providers and bookings are simulated.)",
    placeholder: 'For example: All farmers are from Kanke, rain tomorrow morning. Ramesh ji, three acres paddy, needs a harvester. Sunita devi, two acres wheat, four labourers…',
    speak: 'Speak',
    stop: 'Stop',
    listening: 'Wispr Flow is listening… say every farmer, then pause',
    listeningDevice: 'Listening… speak now',
    writing: 'Wispr Flow is writing…',
    viaApp: 'You can also dictate into this box with the Wispr Flow app: hold Ctrl + Win on Windows or fn on Mac.',
    badge: 'Voice by Wispr Flow',
    deviceBadge: 'Voice by the device mic (Wispr Flow API key not set)',
    make: 'Make bookings',
    making: 'Working…',
    sample: 'Fill an example',
    clear: 'Clear',
    farmers: (n) => `${n} farmer${n === 1 ? '' : 's'}`,
    ready: (n) => `${n} ready`,
    needInfo: (n) => `${n} need details`,
    booked: (n) => `${n} booked`,
    confirmAll: 'Confirm all bookings',
    confirmNote: 'Read each plan to the farmer and confirm only after they say yes.',
    farmer: (n) => `Farmer ${n}`,
    shared: 'shared',
    ask: 'Say or type the answer',
    send: 'Send',
    open: "Open the farmer's screen",
    stages: { collecting: 'Details missing', review: 'Ready to confirm', plan: 'Plan ready', booked: 'Booked', backup_pending: 'Waiting on backup' },
    item: { requested: 'Waiting for reply', accepted: 'Accepted', en_route: 'On the way', arrived: 'Arrived', cancelled: 'Cancelled', dropped: 'Dropped' },
    live: 'Live',
    acres: 'acres',
    labour: (n) => `${n} labourers`,
    cost: 'Total',
    nothing: "No farmer's need was found in this. Say the crop, land and help needed.",
    failed: "Couldn't reach the server. Please try again.",
    back: 'Farmer app',
    empty: 'Start by speaking or typing. Say each name with "ji" or "devi" so farmers are easy to tell apart.',
  },
};

const TABS = {
  hi: { book: '🌾 बुकिंग', arzi: '📝 अर्ज़ी', arziLead: 'बोलिए, अर्ज़ी तैयार', arziSub: 'किसान की समस्या उसकी ज़बान में Wispr Flow से बोलिए। बोलो किसान सही दफ़्तर के नाम पूरी अर्ज़ी लिख देगा।', arziMake: 'अर्ज़ी बनाएं', arziPh: 'जैसे: मेरा नाम रमेश महतो है, कांके गांव। मेरी पीएम किसान की दो किस्तें नहीं आईं, eKYC हो चुका है…', missing: 'अर्ज़ी में भरना बाकी:', name: 'नाम', village: 'गांव' },
  en: { book: '🌾 Bookings', arzi: '📝 Application', arziLead: 'Speak, get an application', arziSub: "Say the farmer's problem in their words with Wispr Flow. Bolo Kisan writes a full application to the right office.", arziMake: 'Write application', arziPh: "For example: My name is Ramesh Mahto, Kanke village. Two PM-Kisan installments haven't come, eKYC is done…", missing: 'Still to fill in:', name: 'name', village: 'village' },
};
const ARZI_SAMPLE = {
  hi: 'मेरा नाम रमेश महतो है, कांके गांव। मेरी पीएम किसान सम्मान निधि की पिछली दो किस्तें नहीं आई हैं, जबकि eKYC हो चुका है और बैंक खाता आधार से जुड़ा है।',
  en: "My name is Ramesh Mahto, Kanke village. My last two PM-Kisan installments haven't come, though eKYC is done and the bank account is linked to Aadhaar.",
};

const SAMPLE = {
  hi: 'सब किसान कांके के हैं, कल सुबह बारिश आने वाली है। रमेश जी, तीन एकड़ धान, हार्वेस्टर चाहिए। सुनीता देवी, दो एकड़ गेहूं, चार मज़दूर। मोहन जी ओरमांझी से, मक्का, हार्वेस्टर और दो मज़दूर।',
  en: 'All farmers are from Kanke, rain is coming tomorrow morning. Ramesh ji, three acres paddy, needs a harvester. Sunita devi, two acres wheat, four labourers. Mohan ji from Ormanjhi, maize, a harvester and two labourers.',
};
const ICON = { harvester: '🌾', reaper: '✂️', tractor: '🚜', thresher: '⚙️', transport: '🛻', labour: '👷' };
const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

export default function MitraDesk({ onSwitchRole }) {
  const [lang, setLang] = useState('hi');
  const [meta, setMeta] = useState(null);
  const [text, setText] = useState('');
  const [cards, setCards] = useState([]);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState(null);
  const [target, setTarget] = useState('main'); // where dictated text goes: the main box or a farmer's card
  const [answers, setAnswers] = useState({});
  const [tab, setTab] = useState('book'); // book | arzi
  const [kit, setKit] = useState(false);
  const [arzi, setArzi] = useState(null);
  const t = S[lang];
  const tt = TABS[lang];

  useEffect(() => { api.meta().then(setMeta).catch(() => setNotice(S.hi.failed)); }, []);

  const onFinal = useCallback((said) => {
    if (target === 'main') setText((v) => (v.trim() ? `${v.trim()} ${said}` : said));
    else setAnswers((a) => ({ ...a, [target]: said }));
  }, [target]);
  const onError = useCallback((code) => setNotice(errorText(code, lang)), [lang]);
  const [wisprOff, setWisprOff] = useState(false);
  const wisprOn = !!meta?.wispr?.enabled && !wisprOff;
  const voice = useVoiceInput({ wispr: wisprOn, lang, speechLang: lang === 'en' ? 'en-IN' : 'hi-IN', app: 'mitra', onFinal, onError: (c) => { if (c === 'wispr_failed' || c === 'wispr_not_configured') setWisprOff(true); onError(c); } });

  const mic = (where) => {
    setNotice(null);
    if (voice.busy) return;
    if (voice.listening) return voice.stop();
    setTarget(where);
    setTimeout(() => voice.start(), 0);
  };

  const make = async () => {
    if (!text.trim() || working) return;
    if (tab === 'arzi') {
      setWorking(true);
      setNotice(null);
      try { setArzi(await mitra.arzi(text, lang)); } catch { setNotice(t.failed); } finally { setWorking(false); }
      return;
    }
    setWorking(true);
    setNotice(null);
    try {
      const { farmers } = await mitra.bookings(text, lang);
      setCards(farmers);
      if (!farmers.length) setNotice(t.nothing);
    } catch {
      setNotice(t.failed);
    } finally {
      setWorking(false);
    }
  };

  const confirmAll = async () => {
    const ids = cards.filter((c) => ['review', 'plan'].includes(c.stage)).map((c) => c.id);
    if (!ids.length) return;
    setWorking(true);
    try {
      const { farmers } = await mitra.confirm(ids);
      setCards((cs) => cs.map((c) => farmers.find((f) => f.id === c.id) || c));
    } catch {
      setNotice(t.failed);
    } finally {
      setWorking(false);
    }
  };

  const answer = async (id) => {
    const said = (answers[id] || '').trim();
    if (!said) return;
    try {
      await api.send(id, said);
      const { farmers } = await mitra.cards([id]);
      setCards((cs) => cs.map((c) => (c.id === id ? farmers[0] || c : c)));
      setAnswers((a) => ({ ...a, [id]: '' }));
    } catch {
      setNotice(t.failed);
    }
  };

  // keep booked cards moving (providers accepting, on the way, arrived)
  const idsRef = useRef([]);
  idsRef.current = cards.map((c) => c.id);
  const anyBooked = cards.some((c) => c.stage === 'booked' || c.stage === 'backup_pending');
  useEffect(() => {
    if (!anyBooked) return;
    const id = setInterval(() => {
      mitra.cards(idsRef.current).then(({ farmers }) => setCards((cs) => cs.map((c) => farmers.find((f) => f.id === c.id) || c))).catch(() => {});
    }, 2000);
    return () => clearInterval(id);
  }, [anyBooked]);

  const counts = {
    ready: cards.filter((c) => ['review', 'plan'].includes(c.stage)).length,
    info: cards.filter((c) => c.missing).length,
    booked: cards.filter((c) => c.stage === 'booked' || c.stage === 'backup_pending').length,
  };
  const mainListening = voice.listening && target === 'main';
  const mainBusy = voice.busy && target === 'main';

  return (
    <div className="min-h-screen bg-paper-100 pb-16 text-mitti-700">
      <header className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-4">
        <Mark size={40} />
        <div className="min-w-[12rem] flex-1">
          <p className="text-lg font-bold leading-tight">{t.title}</p>
          <p className="text-sm text-mitti-500">Bolo Kisan</p>
        </div>
        <div className="flex rounded-full bg-white p-1 text-sm font-semibold ring-1 ring-paper-200" role="group" aria-label="Language">
          {['hi', 'en'].map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} className={`rounded-full px-3 py-1 ${lang === l ? 'bg-hara-600 text-white' : 'text-mitti-600'}`}>{l === 'hi' ? 'हिंदी' : 'English'}</button>
          ))}
        </div>
        <button type="button" onClick={() => setKit((k) => !k)} aria-pressed={kit} className="rounded-full bg-lilac-600 px-3 py-1.5 text-sm font-semibold text-white">🟣 {lang === 'en' ? 'Wispr kit' : 'Wispr किट'}</button>
        {onSwitchRole && <button type="button" onClick={onSwitchRole} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-paper-200 hover:ring-hara-500">👤 {lang === 'en' ? 'Switch' : 'बदलें'}</button>}
      </header>

      <main className="mx-auto max-w-5xl px-4">
        {kit && <div className="-mt-6 mb-6"><WisprKit lang={lang} apiOn={wisprOn} onClose={() => setKit(false)} /></div>}
        <section className="rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-paper-200 sm:p-7">
          <div className="mb-5 inline-flex rounded-full bg-paper-100 p-1 text-[16px] font-semibold" role="tablist">
            {['book', 'arzi'].map((k) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setText(''); setNotice(null); }}
                className={`rounded-full px-5 py-2 transition ${tab === k ? 'bg-white text-mitti-700 shadow-sm' : 'text-mitti-500'}`}>{tt[k]}</button>
            ))}
          </div>
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{tab === 'arzi' ? tt.arziLead : t.lead}</h1>
          <p className="mt-2 max-w-2xl text-lg text-mitti-600">{tab === 'arzi' ? tt.arziSub : t.sub}</p>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => mic('main')}
                disabled={voice.busy}
                aria-pressed={mainListening}
                aria-label={mainListening ? t.stop : t.speak}
                className={`relative grid h-24 w-24 shrink-0 place-items-center rounded-full text-white shadow-xl transition active:scale-95 disabled:opacity-60 ${mainListening ? 'bg-genda-500 shadow-genda-500/30' : 'bg-hara-600 shadow-hara-900/20 hover:bg-hara-700'}`}
              >
                {mainListening && <span className="pulse-ring absolute inset-0 rounded-full bg-genda-500" aria-hidden />}
                {wisprOn && <span className="absolute right-1 top-1 h-4 w-4 rounded-full bg-lilac-600 ring-2 ring-white" aria-hidden />}
                <span className="relative">
                  {mainBusy ? (
                    <span className="block h-8 w-8 animate-spin rounded-full border-[3px] border-white/40 border-t-white" aria-hidden />
                  ) : mainListening ? (
                    <LevelBar level={voice.level || 0.4} className="h-9" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-10 w-10" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
                  )}
                </span>
              </button>
              <span className="text-sm font-semibold">{mainListening ? t.stop : t.speak}</span>
            </div>

            <div className="min-w-0 flex-1">
              <p className={`mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${wisprOn ? 'bg-lilac-100 text-mitti-700' : 'bg-paper-100 text-mitti-500'}`}>
                {wisprOn && <span className="h-2 w-2 rounded-full bg-lilac-600" aria-hidden />}
                {wisprOn ? t.badge : t.deviceBadge}
              </p>
              <label htmlFor="dictation" className="sr-only">{t.lead}</label>
              <textarea
                id="dictation"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                maxLength={4000}
                placeholder={tab === 'arzi' ? tt.arziPh : t.placeholder}
                className="w-full resize-y rounded-2xl bg-paper-100 p-4 text-lg leading-relaxed outline-none ring-1 ring-paper-200 placeholder:text-mitti-500 focus:ring-2 focus:ring-hara-500"
              />
              <p className="mt-1 min-h-6 text-sm text-mitti-500" aria-live="polite">
                {mainBusy ? t.writing : mainListening ? (wisprOn ? t.listening : t.listeningDevice) : t.viaApp}
              </p>
              <p className="text-[14px] text-mitti-500">
                {lang === 'en'
                  ? '🔒 Many farmers? Turn on Wispr Flow hands-free lock. 📝 Or paste the recap of an FPO meeting from Wispr Flow Notetaker.'
                  : '🔒 कई किसानों की लंबी बात? Wispr Flow का hands-free lock चालू कीजिए। 📝 या FPO बैठक का Wispr Flow Notetaker वाला सार यहां पेस्ट कीजिए।'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={make} disabled={!text.trim() || working} className="h-12 rounded-full bg-mitti-700 px-6 text-base font-semibold text-white hover:bg-black disabled:opacity-30">
                  {working ? t.making : tab === 'arzi' ? tt.arziMake : t.make}
                </button>
                <button type="button" onClick={() => setText((tab === 'arzi' ? ARZI_SAMPLE : SAMPLE)[lang])} className="h-12 rounded-full px-4 font-semibold text-hara-700 ring-1 ring-hara-500/40 hover:bg-hara-100">{t.sample}</button>
                {text && <button type="button" onClick={() => { setText(''); setCards([]); setArzi(null); }} className="h-12 rounded-full px-4 font-semibold text-mitti-500 hover:text-mitti-700">{t.clear}</button>}
              </div>
            </div>
          </div>
          {notice && <p role="alert" className="mt-4 rounded-2xl bg-genda-100 px-4 py-3 text-hara-900">{notice}</p>}
        </section>

        {tab === 'arzi' ? (
          arzi && (
            <section className="mt-6 rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-paper-200 sm:p-7" aria-live="polite">
              {arzi.missing?.length > 0 && <p className="mb-4 rounded-2xl bg-genda-100 px-4 py-3 font-semibold">{tt.missing} {arzi.missing.map((m) => tt[m]).join(', ')}</p>}
              <ArziCard c={arzi.card} lang={lang} />
            </section>
          )
        ) : cards.length > 0 ? (
          <section className="mt-6" aria-live="polite">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-xl font-bold">{t.farmers(cards.length)}</p>
              {counts.ready > 0 && <span className="rounded-full bg-hara-100 px-3 py-1 text-sm font-semibold text-hara-800">{t.ready(counts.ready)}</span>}
              {counts.info > 0 && <span className="rounded-full bg-genda-100 px-3 py-1 text-sm font-semibold text-hara-900">{t.needInfo(counts.info)}</span>}
              {counts.booked > 0 && <span className="rounded-full bg-sky-100 px-3 py-1 text-sm font-semibold text-mitti-700">{t.booked(counts.booked)}</span>}
              {counts.ready > 0 && (
                <button type="button" onClick={confirmAll} disabled={working} className="ml-auto h-11 rounded-full bg-hara-600 px-5 font-semibold text-white hover:bg-hara-700 disabled:opacity-40">{t.confirmAll}</button>
              )}
            </div>
            {counts.ready > 0 && <p className="mt-1 text-sm text-mitti-500">{t.confirmNote}</p>}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {cards.map((c) => (
                <FarmerCard
                  key={c.id}
                  c={c}
                  t={t}
                  lang={lang}
                  meta={meta}
                  answer={answers[c.id] || ''}
                  onAnswer={(v) => setAnswers((a) => ({ ...a, [c.id]: v }))}
                  onSend={() => answer(c.id)}
                  onMic={() => mic(c.id)}
                  listening={voice.listening && target === c.id}
                  busy={voice.busy && target === c.id}
                />
              ))}
            </div>
          </section>
        ) : (
          <p className="mt-6 max-w-2xl text-mitti-500">{t.empty}</p>
        )}
      </main>
    </div>
  );
}

function FarmerCard({ c, t, lang, meta, answer, onAnswer, onSend, onMic, listening, busy }) {
  const L = meta?.labels;
  const r = c.request;
  const pick = (group, id) => L?.[group]?.[id]?.[lang] ?? id;
  const village = r.village ? (meta?.villages?.find((v) => v.id === r.village)?.[lang] || r.placeName || r.village.replace(/^custom:/, '')) : null;
  const shared = (f) => (c.inherited.includes(f) ? <sup className="ml-1 text-[10px] font-bold uppercase text-hara-700">↑ {t.shared}</sup> : null);
  const needs = [...(r.machinery || []).map((m) => `${ICON[m] || ''} ${pick('machines', m)}`), r.labour > 0 ? `${ICON.labour} ${t.labour(r.labour)}` : null].filter(Boolean);
  const tone = c.stage === 'booked' ? 'ring-sky-100' : c.missing ? 'ring-genda-400' : 'ring-paper-200';

  return (
    <article className={`flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-2 ${tone}`}>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-hara-100 text-lg font-bold text-hara-800">{c.no}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold leading-tight">{c.name || t.farmer(c.no)}</h2>
          <p className="mt-0.5 line-clamp-2 text-sm text-mitti-500">“{c.said}”</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${c.stage === 'booked' ? 'bg-sky-100 text-mitti-700' : c.missing ? 'bg-genda-100 text-hara-900' : 'bg-hara-100 text-hara-800'}`}>{t.stages[c.stage] || c.stage}</span>
      </div>

      <dl className="mt-4 flex flex-wrap gap-2 text-sm">
        {r.crop && <Chip>{pick('crops', r.crop)}</Chip>}
        {r.farmSize && <Chip>{r.farmSize.acres} {t.acres}</Chip>}
        {village && <Chip>📍 {village}{shared('village')}</Chip>}
        {needs.map((n) => <Chip key={n}>{n}</Chip>)}
        {r.deadline && <Chip>⏰ {pick('deadline', r.deadline.id)}{shared('deadline')}</Chip>}
        {r.emergency && r.emergency !== 'ready' && <Chip tone="warn">{pick('emergencies', r.emergency)}{shared('emergency')}</Chip>}
      </dl>

      {c.missing && (
        <div className="mt-4 rounded-2xl bg-genda-100/60 p-3">
          <p className="text-[15px] font-semibold text-hara-900">{c.reply.split(/(?<=[.?!।])\s/).filter((x) => x.includes('?')).pop() || c.reply}</p>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" onClick={onMic} disabled={busy} aria-label={t.ask} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white ${listening ? 'bg-genda-500' : 'bg-hara-600'}`}>
              {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : listening ? <span className="h-3 w-3 rounded-sm bg-white" /> : (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
              )}
            </button>
            <input value={answer} onChange={(e) => onAnswer(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSend()} placeholder={t.ask} aria-label={t.ask} className="h-10 min-w-0 flex-1 rounded-full bg-white px-4 outline-none ring-1 ring-paper-200 focus:ring-hara-500" />
            <button type="button" onClick={onSend} disabled={!answer.trim()} className="h-10 rounded-full bg-mitti-700 px-4 text-sm font-semibold text-white disabled:opacity-30">{t.send}</button>
          </div>
        </div>
      )}

      {c.plan && c.stage === 'plan' && (
        <p className="mt-4 text-[15px]"><span className="font-semibold">{t.cost}: {inr(c.plan.totalCost)}</span> · {c.plan.items.map((i) => i.name).join(', ')}</p>
      )}

      {c.booking && (
        <ul className="mt-4 space-y-2">
          {c.booking.items.map((i, k) => (
            <li key={k} className="flex items-center gap-2 text-[15px]">
              <span aria-hidden>{ICON[i.type] || '•'}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{i.name}</span>
              {i.live && <span className="rounded-full bg-kumkum-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">{t.live}</span>}
              <span className="text-mitti-500">{t.item[i.status] || i.status}</span>
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-paper-200" aria-hidden><span className="block h-full bg-hara-600 transition-all" style={{ width: `${Math.round((i.status === 'arrived' ? 1 : i.progress || 0) * 100)}%` }} /></span>
            </li>
          ))}
        </ul>
      )}

      <a href={`/?session=${c.id}`} target="_blank" rel="noreferrer" className="mt-auto pt-4 text-sm font-semibold text-hara-700 underline-offset-4 hover:underline">{t.open} ↗</a>
    </article>
  );
}

function Chip({ children, tone }) {
  return <span className={`rounded-full px-3 py-1 font-medium ${tone === 'warn' ? 'bg-kumkum-100 text-kumkum-600' : 'bg-paper-100 text-mitti-700'}`}>{children}</span>;
}
