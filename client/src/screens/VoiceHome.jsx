import { useEffect, useState } from 'react';
import { SAMPLES } from '../i18n.js';
import FarmerSays from '../components/Farmer.jsx';
import Crops from '../components/Crops.jsx';
import HeroScene from '../components/HeroScene.jsx';
import SectionCard from '../components/SectionCards.jsx';
import PadhoLikho from '../components/PadhoLikho.jsx';
import WisprKit from '../components/WisprKit.jsx';
import { wisprSteps, wisprKey, focusSpeakingBar } from '../wisprMode.js';
import { Glyph, SECTION_ICON, TRY_ICON } from '../ui/icons.jsx';
import { AudioLines, Mic, Wheat, Tractor, HardHat, Truck, CloudSunRain, Camera, Sprout, TrendingUp, Wallet, ShieldCheck, Banknote, Leaf, Phone } from 'lucide-react';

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
  { id: 'ask', icon: '💬', tone: 'paper', hi: ['कुछ भी पूछो', 'मौसम, भाव, सलाह'], en: ['Ask anything', 'Weather, prices, advice'] },
];
const sevaText = (s, lang) => (lang === 'en' ? s.en : s.hi);

function SevaTiles({ lang, mode, busy, onSection, onPhoto, onMic, onSpeak, onPadho }) {
  return (
    <section className="mt-10 w-full" aria-label={lang === 'en' ? 'What do you need?' : 'आपको क्या चाहिए?'}>
      <p className="mb-3 text-center text-[15px] font-medium text-mitti-500">{lang === 'en' ? 'Or tap what you need' : 'या जो चाहिए, उसे दबाइए'}</p>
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
  const go = (e) => { e.preventDefault(); if (name.trim() || village.trim()) onSave({ name: name.trim(), village: village.trim() }); };
  return (
    <form onSubmit={go} className="rise mb-6 w-full max-w-2xl rounded-[24px] bg-white p-4 text-left shadow-sm ring-1 ring-paper-200">
      <p className="text-[17px] font-semibold text-mitti-700">{t.profileTitle}</p>
      <p className="text-[14px] text-mitti-500">{t.profileWhy}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.profileName} aria-label={t.profileName} autoComplete="name" maxLength={40}
          className="rounded-2xl bg-paper-100 px-4 py-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-hara-500" />
        <input value={village} onChange={(e) => setVillage(e.target.value)} placeholder={t.profileVillage} aria-label={t.profileVillage} maxLength={60}
          className="rounded-2xl bg-paper-100 px-4 py-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-hara-500" />
        <button type="submit" className="rounded-full bg-hara-600 px-5 py-3 text-[16px] font-semibold text-white hover:bg-hara-700">{t.profileGo}</button>
        <button type="button" onClick={() => onSave(null)} className="rounded-full px-4 py-3 text-[15px] font-medium text-mitti-500 hover:bg-paper-100">{t.profileLater}</button>
      </div>
    </form>
  );
}

const ICON = {
  harvester: Wheat, tractor: Tractor, labour: HardHat, transport: Truck,
  weather: CloudSunRain, photo: Camera, grow: Sprout, price: TrendingUp, pmkisan: Wallet, insurance: ShieldCheck, loan: Banknote, disease: Leaf, helpline: Phone,
};
const TONE = { sage: 'hara', butter: 'genda', blush: 'blush', sky: 'sky', lilac: 'lilac' };

// The board: one tile per service, in a varied rhythm of heights and colours.
const BOARD = [
  { id: 'photo', group: 'expert', color: 'blush', size: 'tall' },
  { id: 'harvester', group: 'book', color: 'sage', size: 'tall' },
  { id: 'weather', group: 'know', color: 'sky', size: 'mid' },
  { id: 'tractor', group: 'book', color: 'butter', size: 'short' },
  { id: 'pmkisan', group: 'know', color: 'butter', size: 'mid' },
  { id: 'labour', group: 'book', color: 'blush', size: 'mid' },
  { id: 'price', group: 'know', color: 'lilac', size: 'short' },
  { id: 'transport', group: 'book', color: 'sky', size: 'tall' },
  { id: 'disease', group: 'expert', color: 'sage', size: 'mid' },
  { id: 'insurance', group: 'know', color: 'blush', size: 'short' },
  { id: 'loan', group: 'know', color: 'lilac', size: 'mid' },
  { id: 'grow', group: 'know', color: 'sage', size: 'short' },
  { id: 'helpline', group: 'expert', color: 'butter', size: 'short' },
];

function Tile({ label, sub, tag, icon, color, size, i, onClick, busy }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      style={{ animationDelay: `${120 + i * 60}ms` }}
      className="tile-in group flex w-full items-start gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-paper-200 transition duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[.98] disabled:opacity-50"
    >
      <Glyph icon={icon} tone={TONE[color]} />
      <span className="min-w-0">
        <span className="block text-[12px] font-medium text-mitti-500">{tag}</span>
        <span className="block text-[16px] font-semibold leading-snug text-mitti-700">{label}</span>
        {sub && <span className="mt-0.5 block text-[13px] leading-snug text-mitti-500">{sub}</span>}
      </span>
    </button>
  );
}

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

export default function VoiceHome({ t, lang, session, meta, voice, onMic, onPhoto, send, busy, languages, more = [], speakLang = null, onLang, onSection, profile = null, askProfile = false, onProfile, onSpeak, onCheckFraud, translated = {}, wispr }) {
  const [padho, setPadho] = useState(false);
  const [kit, setKit] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [q, setQ] = useState('');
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
  const tagOf = { book: t.bookHelp, know: t.findOut, expert: t.askExpert };

  const third = lang === 'en' ? { key: 'ta', label: 'தமிழ்', text: SAMPLES.ta } : { key: 'en', label: 'English', text: SAMPLES.en };
  const samples = [
    { key: lang, label: languages.find((l) => l.code === lang)?.name || lang, text: SAMPLES[lang] },
    { key: 'hinglish', label: 'Hinglish', text: SAMPLES.hinglish },
    third,
  ].filter((s) => s.text);

  return (
    <div className="mx-auto max-w-5xl">
      {/* hero: one sentence, one button */}
      <section className="relative isolate flex flex-col items-center pt-6 text-center sm:pt-10">
        <HeroScene className="pointer-events-none absolute left-1/2 top-0 -z-10 h-full w-screen -translate-x-1/2" />
        {askProfile && <ProfileCard t={t} onSave={onProfile} />}
        <h2 className="font-display max-w-2xl text-[1.85rem] font-semibold leading-tight text-mitti-700 sm:text-[2.6rem]">
          {t.hello}{name ? `, ${name}${lang === 'hi' ? ' जी' : lang === 'pa' ? ' ਜੀ' : ''}` : ''}
        </h2>
        <p className="mt-1 text-[1.2rem] font-medium text-mitti-600 sm:text-[1.35rem]">{t.askToday}</p>
        <p className="mt-1 text-[15px] text-mitti-500">{t.tagline}</p>

        <div className={`relative my-6 grid h-52 w-52 place-items-center sm:h-60 sm:w-60 ${voice.listening ? 'listening' : ''}`}>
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

        <p className="text-xl font-semibold text-mitti-700">{voice.busy ? t.wisprWriting : voice.listening ? (voice.engine === 'wispr' ? t.wisprListening : t.micListening) : wispr?.on ? (lang === 'en' ? 'Speak with Wispr Flow' : 'Wispr Flow से बोलिए') : t.micCta}</p>
        <p className="mt-1 max-w-md text-mitti-500" aria-live="polite">{voice.listening && voice.interim ? `“${voice.interim}”` : t.micHint}</p>
        {!voice.listening && !voice.busy && <TrySaying lang={lang} />}

        {wispr && <VoiceMode lang={lang} wispr={wispr} voice={voice} onKit={() => { setPadho(false); setKit(true); scrollToPanel(); }} />}
        <SevaTiles lang={lang} mode={padho ? 'padho' : session.mode} busy={busy} onSection={(id) => { setPadho(false); setKit(false); showAnswer(onSection(id)); }} onPhoto={onPhoto} onMic={onMic} onSpeak={onSpeak}
          onPadho={() => { setKit(false); setPadho(true); scrollToPanel(); }} />
        <div className="mt-8">
          <FarmerSays lang={lang} />
        </div>
        {!voice.supported && (
          <p className="mt-3 rounded-2xl bg-genda-100 px-4 py-2 text-[15px] text-mitti-700">
            {lang === 'hi' ? 'इस ब्राउज़र में आवाज़ पहचान नहीं है — नीचे Wispr Flow से बोलकर लिखें।' : 'No speech recognition in this browser. Dictate below with Wispr Flow.'}
          </p>
        )}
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
              {lastUser.via === 'wispr' && <span className="shrink-0 rounded-full bg-lilac-600 px-2.5 py-0.5 text-[12px] font-bold text-white">🟣 Wispr Flow</span>}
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


      {/* the board */}
      <p className="mb-3 mt-12 text-center text-[15px] font-medium text-mitti-500">{lang === 'en' ? 'More help' : 'और मदद'}</p>
      <section className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 lg:grid-cols-3" aria-label={`${t.bookHelp}, ${t.findOut}, ${t.askExpert}`}>
        {BOARD.map((b, i) => (
          <Tile key={b.id} i={i} icon={ICON[b.id]} label={labelOf(b.id)} tag={tagOf[b.group]} color={b.color} size={b.size} busy={busy} onClick={() => (b.id === 'photo' ? onPhoto() : showAnswer(send(labelOf(b.id), 'tile')))} sub={b.id === 'photo' ? t.photoSub : null} />
        ))}
      </section>
      <p className="mt-2 text-center text-[14px] text-mitti-500">{meta?.ai?.enabled ? t.aiOn : t.aiOff}</p>

      {/* language */}
      <section className="mt-12 text-center">
        <p className="mb-3 text-[15px] font-medium text-mitti-500">{t.chooseLang}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {languages.map((l) => (
            <button
              key={l.code}
              onClick={() => onLang(l.code)}
              aria-pressed={l.code === lang}
              className={`rounded-full px-4 py-2 text-[16px] font-medium transition ${
                l.code === lang ? 'bg-mitti-700 text-white' : 'bg-white text-mitti-700 ring-1 ring-paper-200 hover:ring-hara-500'
              }`}
            >
              {l.name}
            </button>
          ))}
          {/* every other language Wispr Flow hears */}
          {speakLang && <span className="rounded-full bg-lilac-600 px-4 py-2 text-[16px] font-medium text-white">🟣 {more.find((l) => l.code === speakLang)?.name}</span>}
          <button type="button" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen}
            className="rounded-full bg-lilac-100 px-4 py-2 text-[16px] font-semibold text-lilac-600 ring-1 ring-lilac-600/30 hover:ring-lilac-600">
            🌐 {lang === 'en' ? `${more.filter((l) => !l.native).length}+ more languages` : `${more.filter((l) => !l.native).length}+ और भाषाएं`}
          </button>
        </div>
        {moreOpen && (
          <div className="mx-auto mt-4 max-w-3xl rounded-3xl bg-white p-4 text-left shadow-sm ring-1 ring-paper-200">
            <p className="text-[15px] text-mitti-600">{lang === 'en' ? 'Speak in any language Wispr Flow hears. Bolo Kisan answers in the same language (needs the AI key); screens stay simple.' : 'Wispr Flow जो भी भाषा सुनता है, उसमें बोलिए। बोलो किसान उसी भाषा में जवाब देगा (AI key चाहिए)।'}</p>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={lang === 'en' ? 'Search: Malayalam, Urdu, Swahili…' : 'खोजिए: मलयालम, उर्दू, Swahili…'}
              className="mt-3 w-full rounded-2xl bg-paper-100 px-4 py-3 text-[16px] outline-none ring-1 ring-paper-200 focus:ring-lilac-600" aria-label="Search languages" />
            <div className="mt-3 flex max-h-72 flex-wrap gap-2 overflow-y-auto">
              {more.filter((l) => !l.native && (!q || `${l.name} ${l.en}`.toLowerCase().includes(q.toLowerCase()))).map((l) => (
                <button key={l.code} type="button" onClick={() => { onLang(l.code); setMoreOpen(false); }} aria-pressed={l.code === speakLang} title={l.en}
                  className={`rounded-full px-3 py-1.5 text-[15px] ${l.code === speakLang ? 'bg-lilac-600 text-white' : 'bg-paper-100 text-mitti-700 hover:bg-lilac-100'}`}>
                  {l.name}{l.name !== l.en && <span className="ml-1 text-[13px] opacity-70">{l.en}</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* every service in one tap */}
      <section className="mt-12" aria-label={lang === 'en' ? 'Try in one tap' : 'एक टैप में आज़माइए'}>
        <p className="mb-3 text-center text-[15px] font-medium text-mitti-500">{lang === 'en' ? 'No mic? Try any service in one tap' : 'माइक नहीं? किसी भी सेवा को एक टैप में आज़माइए'}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {TRY.map((x) => (
            <button key={x.key} type="button" disabled={busy} onClick={() => showAnswer(send(lang === 'en' && x.enText ? x.enText : x.text, 'tile'))}
              className="inline-flex items-center gap-2 rounded-full bg-white py-2 pl-2 pr-4 text-[15px] font-medium text-mitti-700 ring-1 ring-paper-200 transition hover:ring-hara-500 disabled:opacity-50">
              <Glyph icon={TRY_ICON[x.key]} size="sm" tone="paper" className="rounded-full" />{lang === 'en' ? x.en : x.hi}
            </button>
          ))}
        </div>
      </section>

      {/* examples */}
      <section className="mt-8">
        <p className="mb-3 text-center text-[15px] font-medium text-mitti-500">{t.samples}</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {samples.map((s) => (
            <button
              key={s.key}
              disabled={busy}
              onClick={() => showAnswer(send(s.text, 'tile'))}
              className="rounded-[24px] bg-white p-4 text-left text-[15px] text-mitti-600 shadow-sm ring-1 ring-paper-200 transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50"
            >
              <span className="mb-1 block text-[13px] font-semibold text-hara-600">{s.label}</span>
              <span className="line-clamp-3">{s.text}</span>
            </button>
          ))}
        </div>
      </section>

      <p className="mt-10 text-center text-[15px]">
        <a href="/?tour=1" className="font-semibold text-hara-700 underline underline-offset-4 hover:text-hara-900">{lang === 'en' ? 'How to use the app' : 'ऐप कैसे चलाएं? गाइड देखें'}</a>
        <span className="mx-2 text-mitti-500" aria-hidden>·</span>
        <a href="/story" className="font-semibold text-hara-700 underline underline-offset-4 hover:text-hara-900">{lang === 'en' ? 'How Fasal Rescue grew into Bolo Kisan' : 'फसल रेस्क्यू से बोलो किसान तक: कहानी देखें'}</a>
      </p>
      <p className="mt-3 text-center text-[13px] text-mitti-500">Weather data: Open-Meteo.com (CC BY 4.0)</p>
    </div>
  );
}
