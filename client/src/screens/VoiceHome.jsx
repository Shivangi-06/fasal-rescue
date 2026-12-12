import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { stopSpeaking } from '../voice.js';
import Pillars from '../components/Pillars.jsx';
import { TAGLINE } from '../ui/tagline.js';
import { SAMPLES } from '../i18n.js';
import Crops from '../components/Crops.jsx';
import HeroScene from '../components/HeroScene.jsx';
import SectionCard from '../components/SectionCards.jsx';
import PadhoLikho from '../components/PadhoLikho.jsx';
import WisprKit from '../components/WisprKit.jsx';
import { wisprSteps, wisprKey, focusSpeakingBar } from '../wisprMode.js';
import { Glyph, SECTION_ICON, TRY_ICON } from '../ui/icons.jsx';
import { AudioLines, Mic, Wheat, CloudRain, Thermometer, TriangleAlert, MapPin, Tractor, HardHat, Truck, CloudSunRain, Camera, Sprout, TrendingUp, Wallet, ShieldCheck, Banknote, Leaf, Phone } from 'lucide-react';

// The farmer's one-stop desk: big pictures for people who don't read. Each speaks
// its name when tapped, then the farmer just talks.
// one tap per service, for a noisy room or a first look; each is a real sentence a farmer would say
const TRY = [
  { key: 'hail', icon: '🛡️', hi: 'ओले से फसल खराब', en: 'Hail ruined my crop', text: 'कल रात ओले गिरे, मेरी 3 एकड़ गेहूं बर्बाद हो गई' },
  { key: 'msg', icon: '🔒', hi: 'यह मैसेज सही है?', en: 'Is this message real?', text: 'मैसेज आया है: आपका पीएम किसान बंद हो जाएगा, KYC के लिए लिंक पर OTP भेजें' },
  { key: 'price', icon: '⚖️', hi: 'सही भाव मिल रहा?', en: 'Am I getting a fair price?', text: 'व्यापारी गेहूं 2000 रुपये क्विंटल में ले रहा है' },
  { key: 'kist', icon: '📝', hi: 'किस्त नहीं आई', en: 'Instalment did not come', text: 'पीएम किसान की किस्त नहीं आई, मेरा नाम रमेश महतो है, गांव कांके' },
  { key: 'khata', icon: '📒', hi: 'बिक्री लिखो', en: 'Note a sale', text: 'दो क्विंटल धान 4200 में बेचा, खाद 1200 का लिया' },
  { key: 'yojana', icon: '🏛️', hi: 'मुझे कौन सी योजना मिलेगी?', en: 'Which schemes can I get?', text: 'कोई सरकारी योजना है मेरे लिए? दो एकड़ ज़मीन है, गेहूं उगाता हूं, एक भैंस है, उम्र 45, बिहार' },
  { key: 'english', icon: '🇬🇧', hi: 'इंग्लिश सीखो', en: 'Learn Hindi', text: 'मुझे इंग्लिश सिखाओ', enText: 'teach me Hindi' },
  { key: 'snake', icon: '❤️', hi: 'सांप ने काटा', en: 'Snake bite', text: 'खेत में सांप ने काट लिया' },
];

const SEVA = [
  { id: 'rescue', icon: '🌾', tone: 'hara', hi: ['फसल बचाओ', 'हार्वेस्टर, मज़दूर'], en: ['Save my harvest', 'Harvester, labour'] },
  { id: 'yojana', icon: '🏛️', tone: 'genda', hi: ['योजना मित्र', 'सरकार से क्या मिलेगा?'], en: ['Scheme finder', 'What can I get?'] },
  { id: 'claim', icon: '🛡️', tone: 'kumkum', hi: ['बीमा क्लेम', 'फसल खराब हुई?'], en: ['Insurance claim', 'Crop damaged?'] },
  { id: 'arzi', icon: '📝', tone: 'sky', hi: ['अर्ज़ी लिखवाओ', 'बोलो, अर्ज़ी तैयार'], en: ['Write my application', 'Speak, get a letter'] },
  { id: 'khata', icon: '📒', tone: 'genda', hi: ['हिसाब किताब', 'बिक्री और खर्च'], en: ['Account book', 'Sales and costs'] },
  { id: 'dhokha', icon: '🔒', tone: 'kumkum', hi: ['धोखा जांच', 'कॉल, मैसेज, भाव, बिल'], en: ['Fraud check', 'Calls, messages, prices, bills'] },
  { id: 'sehat', icon: '❤️', tone: 'blush', hi: ['सेहत', 'बीमारी, चोट, 108'], en: ['Health', 'Illness, injury, 108'] },
  { id: 'seekho', icon: '🎓', tone: 'lilac', hi: ['खेलो और सीखो', 'खेल, नए शब्द, इनाम'], en: ['Play & learn', 'Games, new words, rewards'] },
  { id: 'padho', icon: '📖', tone: 'sky', hi: ['पढ़ो-लिखो', 'पढ़कर सुनाओ, लिखकर दो'], en: ['Read & write', 'Read it to me, write it for me'] },
  { id: 'photo', icon: '📷', tone: 'paper', hi: ['फोटो दिखाओ', 'फसल या नोटिस'], en: ['Show a photo', 'Crop or notice'] },
];
const sevaText = (s, lang) => (lang === 'en' ? s.en : s.hi);

function SevaTiles({ lang, mode, busy, onSection, onPhoto, onMic, onSpeak, onPadho }) {
  return (
    <section className="mt-10 w-full" aria-label={lang === 'en' ? 'What do you need?' : 'आपको क्या चाहिए?'}>
      <p className="mb-3 text-center text-[17px] font-semibold text-mitti-700">{lang === 'en' ? 'What do you need?' : 'आपको क्या चाहिए?'}</p>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {SEVA.map((x) => {
          const [name, sub] = sevaText(x, lang);
          const active = mode === x.id;
          const go = () => {
            if (x.id === 'photo') { onSpeak(name); return onPhoto(); }
            if (x.id === 'ask') { onSpeak(name); return onMic(); }
            if (x.id === 'padho') { onSpeak(name); return onPadho(); }
            onSection(x.id);
          };
          return (
            <button key={x.id} type="button" onClick={go} disabled={busy} aria-pressed={active}
              className={`seva group flex items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[.98] disabled:opacity-60 sm:p-4 ${active ? 'ring-2 ring-hara-500' : 'ring-paper-200'}`}>
              <Glyph icon={SECTION_ICON[x.id]} tone={x.tone} />
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold leading-tight text-mitti-700">{name}</span>
                <span className="block truncate text-[13px] text-mitti-500">{sub}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ServiceChips({ ids, lang, busy, onPick }) {
  return (
    <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {ids.map((id) => SEVA.find((x) => x.id === id)).filter(Boolean).map((x) => (
        <button key={x.id} type="button" disabled={busy} onClick={() => onPick(x.id)}
          className="flex items-center gap-2 rounded-2xl bg-paper-100 p-2.5 text-left text-[15px] font-semibold text-mitti-700 ring-1 ring-paper-200 transition hover:ring-hara-500 disabled:opacity-60">
          <Glyph icon={SECTION_ICON[x.id]} tone={x.tone} size="sm" />{sevaText(x, lang)[0]}
        </button>
      ))}
    </div>
  );
}

// First visit: name and village, both optional; typed or dictated with Wispr Flow
function ProfileCard({ t, onSave }) {
  const [name, setName] = useState('');
  const [village, setVillage] = useState('');
  const [open, setOpen] = useState(false);
  const go = (e) => { e.preventDefault(); if (name.trim() || village.trim()) onSave({ name: name.trim(), village: village.trim() }); };
  // closed, it is one line: it must never push the big mic under the speaking bar
  if (!open) {
    return (
      <div className="rise mb-3 flex max-w-full items-center gap-1 rounded-full bg-white/90 py-1 pl-4 pr-1 text-left shadow-sm ring-1 ring-paper-200">
        <button type="button" onClick={() => setOpen(true)} className="min-w-0 truncate py-1.5 text-[15px] font-semibold text-hara-700">👋 {t.profileTitle.split(/[?？]/)[1]?.trim() || t.profileTitle} →</button>
        <button type="button" onClick={() => onSave(null)} className="shrink-0 rounded-full px-3 py-1.5 text-[14px] text-mitti-500 hover:bg-paper-100">{t.profileLater}</button>
      </div>
    );
  }
  return (
    <form onSubmit={go} className="rise mb-4 w-full max-w-2xl rounded-[24px] bg-white p-4 text-left shadow-sm ring-1 ring-paper-200">
      <p className="text-[17px] font-semibold text-mitti-700">{t.profileTitle}</p>
      <p className="text-[14px] text-mitti-500">{t.profileWhy}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.profileName} aria-label={t.profileName} autoComplete="name" maxLength={40}
          className="min-w-0 rounded-2xl bg-paper-100 px-4 py-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-hara-500" />
        <input value={village} onChange={(e) => setVillage(e.target.value)} placeholder={t.profileVillage} aria-label={t.profileVillage} maxLength={60}
          className="min-w-0 rounded-2xl bg-paper-100 px-4 py-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-hara-500" />
        <button type="submit" className="shrink-0 whitespace-nowrap rounded-full bg-hara-600 px-5 py-3 text-[16px] font-semibold text-white hover:bg-hara-700">{t.profileGo}</button>
        <button type="button" onClick={() => onSave(null)} className="shrink-0 whitespace-nowrap rounded-full px-4 py-3 text-[15px] font-medium text-mitti-500 hover:bg-paper-100">{t.profileLater}</button>
      </div>
    </form>
  );
}

const ICON = {
  harvester: Wheat, tractor: Tractor, labour: HardHat, transport: Truck,
  weather: CloudSunRain, photo: Camera, grow: Sprout, price: TrendingUp, pmkisan: Wallet, insurance: ShieldCheck, loan: Banknote, disease: Leaf, helpline: Phone,
};
const QUICK = ['weather', 'price', 'pmkisan', 'disease', 'insurance', 'loan', 'grow', 'helpline'];
const TONE = { sage: 'hara', butter: 'genda', blush: 'blush', sky: 'sky', lilac: 'lilac' };

// "Try saying…": one short phrase at a time, cycling through the languages the app understands.
const MANY = ['hi', 'ta', 'hinglish', 'bn', 'te', 'mr', 'kn', 'gu', 'pa', 'or', 'en'].map((k) => SAMPLES[k].split(/[,،।.]/)[0].trim());
// everyday asks, not only the rain: a greeting, a scheme, a message, a price, a lesson
const ASKS = {
  hi: ['यह मैसेज सही है?', 'कल बारिश है, हार्वेस्टर चाहिए', 'राम राम भाई', 'मुझे कौन सी योजना मिलेगी?', 'गेहूं का सही भाव क्या है?', 'मुझे अंग्रेज़ी सिखाओ', MANY[1], MANY[3]],
  en: ['Is this message real?', 'Rain tomorrow, I need a harvester', 'Hello', 'Which schemes can I get?', 'What is a fair price for wheat?', 'Teach me Hindi', MANY[1], MANY[0]],
};
function TrySaying({ lang }) {
  const PHRASES = ASKS[lang] || MANY;
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((k) => (k + 1) % PHRASES.length), 4000);
    return () => clearInterval(id);
  }, [PHRASES.length]);
  return (
    <p className="mt-3 h-7 text-[16px] text-mitti-500" aria-hidden>
      {lang === 'en' ? 'Try saying ' : 'जैसे: '}
      <span key={i} className="say-swap inline-block font-semibold text-hara-700">“{PHRASES[i % PHRASES.length]}”</span>
    </p>
  );
}


/** Today's weather for his village, from the same Open-Meteo forecast; says so plainly when it can't. */
function WeatherLine({ w, lang, onAsk }) {
  const en = lang === 'en';
  if (!w) return <p className="mt-3 h-9" aria-hidden />;
  if (w.status === 'ok') {
    return (
      <p className={`mt-3 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full px-4 py-2 text-[15px] font-medium ring-1 ${w.heavy ? 'bg-genda-100 text-mitti-700 ring-genda-500/40' : 'bg-white/80 text-mitti-600 ring-paper-200'}`}>
        {w.place && <span className="inline-flex items-center gap-1"><MapPin size={15} aria-hidden />{w.place}</span>}
        <span className="inline-flex items-center gap-1" title={en ? 'Chance of rain today' : 'आज बारिश की संभावना'}><CloudRain size={16} aria-hidden />{w.today.prob}%</span>
        <span className="inline-flex items-center gap-1"><Thermometer size={15} aria-hidden />{w.today.tmax}°</span>
        {w.heavy && <span className="inline-flex items-center gap-1 font-semibold text-genda-600"><TriangleAlert size={15} aria-hidden />{en ? 'Heavy rain likely' : 'भारी बारिश की संभावना'}</span>}
      </p>
    );
  }
  const msg = w.status === 'noplace'
    ? (en ? 'Add your village in Profile to see the weather' : 'मौसम देखने के लिए प्रोफ़ाइल में गांव लिखिए')
    : w.status === 'notfound'
      ? (en ? `No weather found for “${w.name}”. Try a nearby town in Profile` : `“${w.name}” का मौसम नहीं मिला। प्रोफ़ाइल में पास का कस्बा लिखिए`)
      : (en ? 'Weather is not available right now' : 'मौसम अभी नहीं मिल रहा');
  return (
    <button type="button" onClick={onAsk} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-4 py-2 text-[14px] text-mitti-500 ring-1 ring-paper-200 hover:ring-hara-500">
      <CloudRain size={15} aria-hidden />{msg}
    </button>
  );
}

/** Mic or Wispr Flow: one small chip (the big button is the mic); Wispr's own steps when it is chosen. */
function VoiceSwitch({ lang, wispr, voice }) {
  const en = lang === 'en';
  const pick = (on) => { wispr.set(on); if (on) requestAnimationFrame(() => focusSpeakingBar()); };
  return (
    <div className="mt-4 w-full max-w-md lg:mx-0">
      <button type="button" role="switch" aria-checked={wispr.on} onClick={() => pick(!wispr.on)}
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold ring-1 transition ${wispr.on ? 'bg-lilac-600 text-white ring-lilac-600' : 'bg-white text-lilac-600 ring-lilac-600/30 hover:bg-lilac-100'}`}>
        <AudioLines size={17} strokeWidth={2} aria-hidden />
        {wispr.on ? (en ? 'Wispr Flow on · switch to mic' : 'Wispr Flow चालू · माइक पर जाएं') : (en ? 'Use Wispr Flow instead' : 'Wispr Flow से बोलें')}
      </button>
      {!voice.supported && !wispr.on && <p className="mt-2 text-[13px] text-mitti-500">{en ? 'This browser has no speech recognition: type, or pick Wispr Flow.' : 'इस ब्राउज़र में माइक पहचान नहीं: लिखिए या Wispr Flow चुनिए।'}</p>}
      {wispr.on && (
        <ol className="rise mt-3 space-y-1.5 rounded-2xl bg-lilac-100 p-4 text-left text-[15px] leading-snug text-mitti-700">
          {wisprSteps(lang).map((x, k) => (
            <li key={k} className="flex gap-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lilac-600 text-[12px] font-bold text-white">{k + 1}</span><span>{x}</span></li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The one urgent job: rain, hail or storm coming. Forest green, never alarming red unless the forecast says so. */
function UrgentRescue({ lang, heavy, busy, onGo }) {
  const en = lang === 'en';
  return (
    <button type="button" onClick={onGo} disabled={busy}
      className={`mt-2 flex w-full max-w-3xl items-center gap-4 rounded-[26px] p-4 text-left shadow-sm transition hover:-translate-y-0.5 active:scale-[.99] sm:p-5 ${heavy ? 'bg-genda-500 text-mitti-700' : 'bg-hara-600 text-white'}`}>
      <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${heavy ? 'bg-white/40' : 'bg-white/15'}`}><Tractor size={28} strokeWidth={1.75} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[18px] font-semibold leading-tight sm:text-[20px]">{en ? 'Rain, hail or storm coming?' : 'बारिश, ओले या आंधी आने वाली है?'}</span>
        <span className={`mt-0.5 block text-[14px] sm:text-[15px] ${heavy ? 'text-mitti-700/80' : 'text-white/80'}`}>{en ? 'Save your harvest: call a harvester and workers now' : 'फसल बचाओ: हार्वेस्टर और मज़दूर अभी बुलाइए'}</span>
      </span>
      <span className={`hidden shrink-0 rounded-full px-4 py-2 text-[15px] font-semibold sm:inline ${heavy ? 'bg-mitti-700 text-white' : 'bg-white text-hara-600'}`}>{en ? 'Get help' : 'मदद बुलाएं'}</span>
    </button>
  );
}

// How will you speak? The phone or laptop mic, or Wispr Flow if it is installed there.
function VoiceMode({ lang, wispr, voice, onKit }) {
  const en = lang === 'en';
  const pick = (on) => {
    wispr.set(on);
    // Wispr Flow types where the cursor is: put it in the speaking bar (on a phone this opens the keyboard)
    if (on) requestAnimationFrame(() => focusSpeakingBar());
  };
  const Opt = ({ on, icon, title, sub }) => (
    <button type="button" role="radio" aria-checked={wispr.on === on} onClick={() => pick(on)}
      className={`flex flex-1 items-center gap-3 rounded-2xl p-3 text-left ring-1 transition ${wispr.on === on ? (on ? 'bg-lilac-600 text-white ring-lilac-600' : 'bg-hara-600 text-white ring-hara-600') : 'bg-white text-mitti-700 ring-paper-200 hover:ring-hara-500'}`}>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${wispr.on === on ? 'bg-white/20' : on ? 'bg-lilac-100 text-lilac-600' : 'bg-hara-100 text-hara-700'}`} aria-hidden>{icon}</span>
      <span className="min-w-0">
        <span className="block text-[16px] font-semibold leading-tight">{title}</span>
        <span className={`block text-[13px] leading-snug ${wispr.on === on ? 'text-white/85' : 'text-mitti-500'}`}>{sub}</span>
      </span>
    </button>
  );
  return (
    <div className="mt-6 w-full max-w-xl text-left">
      <p className="mb-2 text-center text-[15px] font-medium text-mitti-500">{en ? 'How will you speak?' : 'आप कैसे बोलेंगे?'}</p>
      <div role="radiogroup" aria-label={en ? 'How will you speak?' : 'आप कैसे बोलेंगे?'} className="flex flex-col gap-2 sm:flex-row">
        <Opt on={false} icon={<Mic size={20} strokeWidth={1.75} />} title={en ? 'Mic' : 'माइक'} sub={voice.supported ? (en ? "This phone or laptop's mic" : 'इसी फ़ोन या लैपटॉप का माइक') : (en ? 'Not in this browser: type, or use Wispr Flow' : 'इस ब्राउज़र में नहीं: लिखिए या Wispr Flow चुनिए')} />
        <Opt on icon={<AudioLines size={20} strokeWidth={1.75} />} title="Wispr Flow" sub={en ? 'If Wispr Flow is on this phone or laptop' : 'अगर इस फ़ोन या लैपटॉप में Wispr Flow है'} />
      </div>
      {!wispr.on && (
        <p className="mt-2 text-center"><button type="button" onClick={onKit} className="text-[14px] font-semibold text-lilac-600 underline underline-offset-4">{en ? 'Wispr Flow kit' : 'Wispr Flow किट'}</button></p>
      )}
      {wispr.on && (
        <div className="rise mt-3 rounded-2xl bg-lilac-100 p-4 text-mitti-700 ring-1 ring-lilac-600/20">
          <ol className="space-y-1.5 text-[15px] leading-snug">
            {wisprSteps(lang).map((x, i) => (
              <li key={i} className="flex gap-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lilac-600 text-[12px] font-bold text-white">{i + 1}</span><span>{x}</span></li>
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => focusSpeakingBar()} className="rounded-full bg-lilac-600 px-4 py-2 text-[15px] font-semibold text-white">{en ? 'Start speaking' : 'बोलना शुरू करें'}</button>
            <button type="button" onClick={onKit} className="rounded-full bg-white px-4 py-2 text-[15px] font-semibold text-lilac-600 ring-1 ring-lilac-600/30">{en ? 'Wispr Flow kit' : 'Wispr Flow किट'}</button>
          </div>
          {wispr.count > 0 && <p className="mt-2 text-[13px] text-mitti-500">{en ? `Spoken through Wispr Flow on this device: ${wispr.count}` : `इस डिवाइस पर Wispr Flow से बोले गए अनुरोध: ${wispr.count}`}</p>}
        </div>
      )}
    </div>
  );
}

export default function VoiceHome({ status, t, lang, session, meta, voice, onMic, onPhoto, send, busy, languages, more = [], speakLang = null, onLang, onSection, profile = null, askProfile = false, onProfile, rescue = null, onSpeak, onCheckFraud, translated = {}, wispr }) {
  const [padho, setPadho] = useState(false);
  const [kit, setKit] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [q, setQ] = useState('');
  const [weather, setWeather] = useState(null);
  const village = session.request?.village;
  const savedVillage = session.profile?.village || profile?.village || null;
  useEffect(() => {
    let off = false;
    api.weather(session.id).then((w) => { if (!off) setWeather(w); }).catch(() => { if (!off) setWeather({ status: 'unavailable' }); });
    return () => { off = true; };
  }, [session.id, village, savedVillage]);
  const goSection = (id) => { setPadho(false); setKit(false); showAnswer(onSection(id)); };
  const scrollToPanel = () => requestAnimationFrame(() => document.getElementById('answer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  // after a tap, bring the new answer into view (it appears near the top, far from the tiles)
  const showAnswer = (p) => Promise.resolve(p).finally(() => setTimeout(scrollToPanel, 60));
  const last = [...session.transcript].reverse().find((m) => m.role === 'assistant');
  const answered = session.transcript.length > 1 && last !== session.transcript[0];
  const fresh = session.transcript.length <= 1; // the greeting is the hero; the services are under the mic
  const name = profile?.name;
  const lastUser = [...session.transcript].reverse().find((m) => m.role === 'user');
  const L = (group, id) => meta?.labels?.[group]?.[id]?.[lang] ?? meta?.labels?.[group]?.[id]?.en ?? id;
  const labelOf = (id) => {
    if (id === 'photo') return t.photoCta;
    if (id === 'labour') return meta?.labels?.labourWord?.[lang] ?? 'labourers';
    if (['harvester', 'tractor', 'transport'].includes(id)) return L('machines', id);
    return L('helpTopics', id);
  };


  return (
    <div className="mx-auto max-w-5xl">
      {/* greeting, weather, one big voice button */}
      <section className="relative isolate flex flex-col items-center pt-3 text-center sm:pt-6 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-x-12 lg:pt-8 [@media(max-height:760px)]:pt-2">
        <HeroScene className="pointer-events-none absolute left-1/2 top-0 -z-10 h-full w-screen -translate-x-1/2 opacity-70" />
        <div className="flex w-full flex-col items-center lg:sticky lg:top-6">
        {askProfile && <ProfileCard t={t} onSave={onProfile} />}
        <h1 className="font-display text-[1.95rem] font-semibold leading-tight text-mitti-700 sm:text-[2.6rem]">
          {t.hello}{name ? `, ${name}${lang === 'hi' ? ' जी' : lang === 'pa' ? ' ਜੀ' : ''}` : ''}
        </h1>
        <p className="mt-1 text-[15px] font-medium text-hara-600">{TAGLINE[lang] || TAGLINE.hi}</p>
        <WeatherLine w={weather} lang={lang} onAsk={() => showAnswer(send(labelOf('weather'), 'tile'))} />
        <div className={`relative my-3 grid h-40 w-40 place-items-center sm:my-5 sm:h-52 sm:w-52 lg:h-60 lg:w-60 [@media(max-height:760px)]:my-2 [@media(max-height:760px)]:h-36 [@media(max-height:760px)]:w-36 ${voice.listening ? 'listening' : ''}`}>
          <Crops kind="wheat" className="absolute -left-10 bottom-0 h-24 w-20 sm:-left-20 sm:h-32 sm:w-24" />
          <Crops kind="paddy" className="absolute -right-10 bottom-0 h-24 w-20 sm:-right-20 sm:h-32 sm:w-24" />
          <span className={`blob absolute inset-2 ${voice.listening ? 'bg-genda-100' : 'bg-hara-100'}`} aria-hidden />
          <span className={`blob b2 absolute inset-8 opacity-80 ${voice.listening ? 'bg-genda-400/40' : 'bg-genda-100'}`} aria-hidden />
          <button
            type="button"
            onClick={onMic}
            disabled={busy || voice.busy}
            aria-label={t.micCta}
            aria-pressed={voice.listening}
            className={`relative grid h-24 w-24 place-items-center rounded-full text-white shadow-xl transition duration-300 hover:scale-105 active:scale-95 disabled:opacity-50 sm:h-28 sm:w-28 ${
              voice.listening ? 'bg-genda-500 shadow-genda-500/30' : wispr?.on ? 'bg-lilac-600 shadow-lilac-600/30' : 'bg-hara-600 shadow-hara-900/20'
            }`}
          >
            {voice.listening && (
              <>
                <span className="pulse-ring absolute inset-0 rounded-full bg-genda-500" aria-hidden />
                <span className="pulse-ring delay absolute inset-0 rounded-full bg-genda-500" aria-hidden />
              </>
            )}
            <span className="relative">
              {voice.listening ? (
                <span className="wave scale-150" aria-hidden><span /><span /><span /><span /><span /></span>
              ) : (
                <svg viewBox="0 0 24 24" className="h-11 w-11" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
              )}
            </span>
          </button>
        </div>

        <p className="flex items-center gap-3 text-xl font-semibold text-mitti-700" role="status" aria-live="polite">
          {status?.tone === 'work' && <span className="h-4 w-4 animate-spin rounded-full border-2 border-hara-200 border-t-hara-600" aria-hidden />}
          <span>{status && status.id !== 'ready' && status.id !== 'listening' ? status.text : voice.listening ? (voice.engine === 'wispr' ? t.wisprListening : t.micListening) : wispr?.on ? (lang === 'en' ? 'Speak with Wispr Flow' : 'Wispr Flow से बोलिए') : t.micCta}</span>
          {status?.id === 'speaking' && <button type="button" onClick={stopSpeaking} className="rounded-full bg-hara-600 px-3 py-1 text-[15px] font-bold text-white">■ {lang === 'en' ? 'Stop' : 'रोकें'}</button>}
        </p>
        {voice.listening && voice.interim && <p className="mt-1 max-w-md text-mitti-600" aria-live="polite">“{voice.interim}”</p>}
        <div className="hidden w-full flex-col items-center lg:flex">
          {!voice.listening && !voice.busy && <TrySaying lang={lang} />}
          {wispr && <VoiceSwitch lang={lang} wispr={wispr} voice={voice} />}
        </div>
        </div>

        <div className="flex w-full flex-col items-center lg:items-stretch">
        {/* urgent harvest help comes first, right under the mic; a running request takes its place */}
        <p className="mt-4 w-full max-w-3xl text-left text-[13px] font-semibold text-mitti-500 lg:mt-2">Fasal Rescue · {lang === 'en' ? 'urgent help' : 'तुरंत मदद'}</p>
        {rescue && (
          <button type="button" onClick={rescue.onOpen} className="rise mt-2 flex w-full max-w-3xl items-center gap-3 rounded-[24px] bg-hara-600 p-4 text-left text-white shadow-lg shadow-hara-900/10">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/20"><Wheat size={22} strokeWidth={1.75} aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold leading-tight">{rescue.words.running}</span>
              {rescue.booking && <span className="block text-[14px] text-white/85">{rescue.words.booked} {rescue.booking}</span>}
            </span>
            <span className="shrink-0 rounded-full bg-white px-4 py-2 text-[15px] font-semibold text-hara-700">{rescue.words.open} →</span>
          </button>
        )}
        {!rescue && <UrgentRescue lang={lang} heavy={weather?.heavy} busy={busy} onGo={() => goSection('rescue')} />}
        <div className="flex w-full flex-col items-center lg:hidden">
          {!voice.listening && !voice.busy && <TrySaying lang={lang} />}
          {wispr && <VoiceSwitch lang={lang} wispr={wispr} voice={voice} />}
        </div>

        <p className="mt-7 w-full max-w-3xl text-left text-[13px] font-semibold text-mitti-500">Kisan Companion · {lang === 'en' ? 'everyday help, learning and growth' : 'रोज़ की मदद, सीखना और आगे बढ़ना'}</p>
        <Pillars lang={lang} busy={busy} labelOf={labelOf} active={padho ? 'padho' : session.mode} onSpeak={onSpeak}
          onSection={goSection} onTopic={(id) => showAnswer(send(labelOf(id), 'tile'))} onPhoto={onPhoto}
          onPadho={() => { setKit(false); setPadho(true); scrollToPanel(); }}
          onCourse={() => showAnswer(send(lang === 'en' ? 'teach me Hindi' : 'मुझे इंग्लिश सिखाओ', 'tile'))} />
        {!voice.supported && (
          <p className="mt-4 rounded-2xl bg-genda-100 px-4 py-2 text-[15px] text-mitti-700">
            {lang === 'en' ? 'No speech recognition in this browser. Choose Wispr Flow above, or type below.' : 'इस ब्राउज़र में आवाज़ पहचान नहीं है। ऊपर Wispr Flow चुनिए या नीचे लिखिए।'}
          </p>
        )}
        </div>
      </section>

      {kit && <WisprKit lang={lang} apiOn={!!meta?.wispr?.enabled} onClose={() => setKit(false)} />}
      {padho && !kit && <PadhoLikho lang={lang} meta={meta} onSpeak={onSpeak} onClose={() => setPadho(false)} onCheckFraud={(text) => { setPadho(false); onCheckFraud(text); }} />}

      {/* latest reply */}
      {last && !fresh && !padho && !kit && (
        <div id="answer" key={last.at} className={`rise mx-auto mt-10 scroll-mt-4 rounded-[28px] bg-white p-6 shadow-sm ring-1 ring-paper-200 ${last.card ? 'max-w-3xl' : 'max-w-2xl'}`}>
          {last.mode && (() => {
            const sec = SEVA.find((x) => x.id === last.mode);
            return sec ? (
              <div className="mb-4 flex items-center gap-3">
                <Glyph icon={SECTION_ICON[sec.id]} tone={sec.tone} />
                <p className="text-lg font-semibold">{sevaText(sec, lang)[0]}</p>
                <button type="button" onClick={() => onSection('home')} className="ml-auto rounded-full bg-paper-100 px-4 py-2 text-[15px] font-semibold hover:bg-hara-100">← {lang === 'en' ? 'Home' : 'होम'}</button>
              </div>
            ) : null;
          })()}
          {answered && lastUser && (
            <div className="mb-3 flex items-center gap-3">
              {lastUser.photo && <img src={lastUser.photo} alt="" className="h-16 w-16 rounded-2xl object-cover" />}
              {lastUser.text !== '📷' && <p className="text-[15px] font-medium text-mitti-500">“{lastUser.text}”</p>}
              <InputBadge via={lastUser.via} lang={lang} />
            </div>
          )}
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="text-[18px] leading-relaxed text-mitti-700">{translated[last.at] || last.text}</p>
              {translated[last.at] && <p className="mt-2 text-[14px] text-mitti-500">{last.text}</p>}
            </div>
            <button type="button" className="shrink-0 rounded-full bg-paper-100 px-3 py-1.5 text-sm hover:bg-hara-100" onClick={() => onSpeak(translated[last.at] || last.text, translated[last.at] ? lang : undefined)} aria-label={lang === 'en' ? 'Listen again' : 'फिर से सुनें'}>🔊</button>
          </div>
          {last.card?.type === 'services' && <ServiceChips ids={last.card.ids} lang={lang} busy={busy} onPick={(id) => { setPadho(false); setKit(false); onSection(id); }} />}
          {last.card && last.card.type !== 'services' && <div className="mt-5"><SectionCard card={last.card} lang={lang === 'en' ? 'en' : 'hi'} userLang={speakLang || lang} onSpeak={onSpeak} send={send} /></div>}
          {last.mode && (
            <p className="mt-5 flex items-center gap-2 rounded-2xl bg-hara-100 px-4 py-3 text-[16px] font-semibold text-hara-800">
              <span aria-hidden>🎙️</span>{wispr?.on ? `${lang === 'en' ? 'Keep talking with Wispr Flow' : 'Wispr Flow से बोलते रहिए'}: ${wisprKey(lang)}` : lang === 'en' ? 'Tap the mic and keep talking.' : 'माइक दबाइए और बोलते रहिए।'}
            </p>
          )}
        </div>
      )}


      <p className="mt-10 text-center text-[15px]">
        <a href="/?tour=1" className="font-semibold text-hara-700 underline underline-offset-4 hover:text-hara-900">{lang === 'en' ? 'How to use the app' : 'ऐप कैसे चलाएं? गाइड देखें'}</a>
        <span className="mx-2 text-mitti-500" aria-hidden>·</span>
        <a href="/story" className="font-semibold text-hara-700 underline underline-offset-4 hover:text-hara-900">{lang === 'en' ? 'Story: a day in Kanke' : 'कहानी: एक दिन कांके में'}</a>
      </p>
      <p className="mt-3 text-center text-[13px] text-mitti-500">Weather data: Open-Meteo.com (CC BY 4.0)</p>
    </div>
  );
}

/** How the farmer's words arrived, said only as far as it is known (the server checks Wispr Flow). */
function InputBadge({ via, lang }) {
  const en = lang === 'en';
  if (via === 'wispr') return <span className="shrink-0 rounded-full bg-lilac-600 px-2.5 py-0.5 text-[12px] font-bold text-white" title={en ? 'Transcribed by the Wispr Flow API' : 'Wispr Flow API ने लिखा'}>🟣 Wispr Flow</span>;
  if (via === 'mic') return <span className="shrink-0 rounded-full bg-paper-100 px-2.5 py-0.5 text-[12px] font-semibold text-mitti-600">🎙️ {en ? 'device mic' : 'फ़ोन का माइक'}</span>;
  if (via === 'burst') return <span className="shrink-0 rounded-full bg-paper-100 px-2.5 py-0.5 text-[12px] font-semibold text-mitti-600" title={en ? 'Arrived all at once: Wispr Flow dictation or a paste' : 'एक साथ आया: Wispr Flow से बोला या चिपकाया'}>{en ? 'dictated or pasted' : 'बोलकर लिखा या चिपकाया'}</span>;
  return null;
}
