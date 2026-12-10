import { useEffect, useState } from 'react';
import { SAMPLES } from '../i18n.js';
import FarmerSays from '../components/Farmer.jsx';
import Crops from '../components/Crops.jsx';
import HeroScene from '../components/HeroScene.jsx';
import WisprFlow from '../components/WisprFlow.jsx';
import SectionCard from '../components/SectionCards.jsx';
import PadhoLikho from '../components/PadhoLikho.jsx';
import WisprKit from '../components/WisprKit.jsx';
import { wisprKey } from '../wisprMode.js';

// The farmer's one-stop desk: big pictures for people who don't read. Each speaks
// its name when tapped, then the farmer just talks.
// one tap per service, for a noisy room or a first look; each is a real sentence a farmer would say
const TRY = [
  { icon: '🛡️', hi: 'ओले से फसल खराब', en: 'Hail ruined my crop', text: 'कल रात ओले गिरे, मेरी 3 एकड़ गेहूं बर्बाद हो गई' },
  { icon: '🔒', hi: 'यह मैसेज सही है?', en: 'Is this message real?', text: 'मैसेज आया है: आपका पीएम किसान बंद हो जाएगा, KYC के लिए लिंक पर OTP भेजें' },
  { icon: '⚖️', hi: 'सही भाव मिल रहा?', en: 'Am I getting a fair price?', text: 'व्यापारी गेहूं 2000 रुपये क्विंटल में ले रहा है' },
  { icon: '📝', hi: 'किस्त नहीं आई', en: 'Instalment did not come', text: 'पीएम किसान की किस्त नहीं आई, मेरा नाम रमेश महतो है, गांव कांके' },
  { icon: '📒', hi: 'बिक्री लिखो', en: 'Note a sale', text: 'दो क्विंटल धान 4200 में बेचा, खाद 1200 का लिया' },
  { icon: '🏛️', hi: 'मुझे कौन सी योजना मिलेगी?', en: 'Which schemes can I get?', text: 'कोई सरकारी योजना है मेरे लिए? दो एकड़ ज़मीन है, गेहूं उगाता हूं, एक भैंस है, उम्र 45, बिहार' },
  { icon: '🇬🇧', hi: 'इंग्लिश सीखो', en: 'Learn Hindi', text: 'मुझे इंग्लिश सिखाओ', enText: 'teach me Hindi' },
  { icon: '❤️', hi: 'सांप ने काटा', en: 'Snake bite', text: 'खेत में सांप ने काट लिया' },
];

const SEVA = [
  { id: 'rescue', icon: '🌾', bg: 'bg-hara-100', hi: ['फसल बचाओ', 'हार्वेस्टर, मज़दूर'], en: ['Save my harvest', 'Harvester, labour'] },
  { id: 'yojana', icon: '🏛️', bg: 'bg-genda-100', hi: ['योजना मित्र', 'सरकार से क्या मिलेगा?'], en: ['Scheme finder', 'What can I get?'] },
  { id: 'claim', icon: '🛡️', bg: 'bg-kumkum-100', hi: ['बीमा क्लेम', 'फसल खराब हुई?'], en: ['Insurance claim', 'Crop damaged?'] },
  { id: 'arzi', icon: '📝', bg: 'bg-sky-100', hi: ['अर्ज़ी लिखवाओ', 'बोलो, अर्ज़ी तैयार'], en: ['Write my application', 'Speak, get a letter'] },
  { id: 'khata', icon: '📒', bg: 'bg-genda-100', hi: ['हिसाब किताब', 'बिक्री और खर्च'], en: ['Account book', 'Sales and costs'] },
  { id: 'dhokha', icon: '🔒', bg: 'bg-kumkum-100', hi: ['धोखा जांच', 'कॉल, मैसेज, भाव, बिल'], en: ['Fraud check', 'Calls, messages, prices, bills'] },
  { id: 'sehat', icon: '❤️', bg: 'bg-blush-100', hi: ['सेहत', 'बीमारी, चोट, 108'], en: ['Health', 'Illness, injury, 108'] },
  { id: 'seekho', icon: '🎓', bg: 'bg-lilac-100', hi: ['सीखो', 'सुनो और जीतो'], en: ['Learn', 'Listen and win'] },
  { id: 'padho', icon: '📖', bg: 'bg-sky-100', hi: ['पढ़ो-लिखो', 'पढ़कर सुनाओ, लिखकर दो'], en: ['Read & write', 'Read it to me, write it for me'] },
  { id: 'photo', icon: '📷', bg: 'bg-white', hi: ['फोटो दिखाओ', 'फसल या नोटिस'], en: ['Show a photo', 'Crop or notice'] },
  { id: 'ask', icon: '💬', bg: 'bg-white', hi: ['कुछ भी पूछो', 'मौसम, भाव, सलाह'], en: ['Ask anything', 'Weather, prices, advice'] },
];
const sevaText = (s, lang) => (lang === 'en' ? s.en : s.hi);

function SevaTiles({ lang, mode, busy, onSection, onPhoto, onMic, onSpeak, onPadho }) {
  return (
    <section className="mt-10 w-full" aria-label={lang === 'en' ? 'What do you need?' : 'आपको क्या चाहिए?'}>
      <p className="mb-3 text-center text-xl font-semibold text-mitti-700">{lang === 'en' ? 'Or tap a picture' : 'या तस्वीर दबाइए'}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
              className={`seva group flex min-h-[9.5rem] flex-col items-center justify-center rounded-[28px] p-4 text-center shadow-sm ring-1 transition duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-[.97] disabled:opacity-60 ${x.bg} ${active ? 'ring-4 ring-hara-500' : 'ring-paper-200'}`}>
              <span className="text-[3.4rem] leading-none transition duration-200 group-hover:scale-110" aria-hidden>{x.icon}</span>
              <span className="mt-2 text-[19px] font-bold leading-tight text-mitti-700">{name}</span>
              <span className="text-[14px] text-mitti-500">{sub}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const ICON = {
  harvester: '🌾', tractor: '🚜', labour: '👷', transport: '🛻',
  weather: '🌦️', photo: '📷', grow: '🌱', price: '📈', pmkisan: '💰', insurance: '🛡️', loan: '🏦', disease: '🌿', helpline: '📞',
};
const BG = { sage: 'bg-hara-100', butter: 'bg-genda-100', blush: 'bg-blush-100', sky: 'bg-sky-100', lilac: 'bg-lilac-100' };
const H = { tall: 'h-60', mid: 'h-48', short: 'h-36' };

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
      className={`tile-in group mb-4 flex w-full break-inside-avoid flex-col justify-between rounded-[28px] p-5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-mitti-700/10 active:scale-[.98] disabled:opacity-50 ${BG[color]} ${H[size]}`}
    >
      <span className="text-[13px] font-medium text-mitti-600">{tag}</span>
      <span className="text-5xl transition duration-300 group-hover:scale-110" aria-hidden>{icon}</span>
      <span>
        <span className="block text-[19px] font-semibold leading-snug text-mitti-700">{label}</span>
        {sub && <span className="mt-1 block text-[14px] leading-snug text-mitti-600">{sub}</span>}
      </span>
    </button>
  );
}

// "Try saying…": one short phrase at a time, cycling through the languages the app understands.
const PHRASES = ['hi', 'ta', 'hinglish', 'bn', 'te', 'mr', 'kn', 'gu', 'pa', 'or', 'en'].map((k) => SAMPLES[k].split(/[,،।.]/)[0].trim());
function TrySaying({ lang }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((k) => (k + 1) % PHRASES.length), 5000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="mt-3 h-7 text-[16px] text-mitti-500" aria-hidden>
      {lang === 'en' ? 'Try saying ' : 'जैसे: '}
      <span key={i} className="say-swap inline-block font-semibold text-hara-700">“{PHRASES[i]}…”</span>
    </p>
  );
}

function WisprModeCard({ lang, wispr, onKit }) {
  const en = lang === 'en';
  return (
    <div className={`mt-6 w-full max-w-xl rounded-[24px] p-4 text-left ring-1 transition ${wispr.on ? 'bg-lilac-600 text-white ring-lilac-600' : 'bg-white ring-paper-200'}`}>
      <div className="flex items-center gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl ${wispr.on ? 'bg-white/20' : 'bg-lilac-100'}`} aria-hidden>🟣</span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold leading-tight">{en ? 'Wispr Flow mode' : 'Wispr Flow मोड'}</p>
          <p className={`text-[14px] leading-snug ${wispr.on ? 'text-white/85' : 'text-mitti-500'}`}>
            {wispr.on ? `${wisprKey(lang)}. ${en ? 'It sends by itself.' : 'अपने-आप चला जाएगा।'}` : en ? 'Have Wispr Flow on this phone or laptop? Make it the mic for everything.' : 'इस फोन या लैपटॉप पर Wispr Flow है? हर काम का माइक उसे बनाइए।'}
          </p>
        </div>
        <button type="button" role="switch" aria-checked={wispr.on} onClick={() => wispr.set(!wispr.on)} aria-label={en ? 'Wispr Flow mode' : 'Wispr Flow मोड'}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${wispr.on ? 'bg-white' : 'bg-paper-200'}`}>
          <span className={`absolute top-1 h-6 w-6 rounded-full transition-all ${wispr.on ? 'left-7 bg-lilac-600' : 'left-1 bg-white shadow'}`} />
        </button>
      </div>
      <button type="button" onClick={onKit} className={`mt-3 w-full rounded-full px-4 py-2 text-[15px] font-semibold ${wispr.on ? 'bg-white text-lilac-600' : 'bg-lilac-100 text-mitti-700'}`}>
        {en ? 'Open the Wispr Flow kit: dictionary, snippets, Command Mode, Whisper Mode…' : 'Wispr Flow किट खोलें: डिक्शनरी, स्निपेट, Command Mode, Whisper Mode…'}
      </button>
      {wispr.on && wispr.count > 0 && (
        <p className="mt-2 text-[14px] text-white/85">{en ? `Requests spoken through Wispr Flow on this device: ${wispr.count}` : `इस डिवाइस पर Wispr Flow से बोले गए अनुरोध: ${wispr.count}`}</p>
      )}
    </div>
  );
}

export default function VoiceHome({ t, lang, session, meta, voice, onMic, onPhoto, send, busy, languages, more = [], speakLang = null, onLang, onSection, onSpeak, onCheckFraud, translated = {}, wispr }) {
  const [padho, setPadho] = useState(false);
  const [kit, setKit] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [q, setQ] = useState('');
  const scrollToPanel = () => requestAnimationFrame(() => document.getElementById('answer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  const last = [...session.transcript].reverse().find((m) => m.role === 'assistant');
  const answered = session.transcript.length > 1 && last !== session.transcript[0];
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
        <h2 className="font-display max-w-3xl text-[2.4rem] leading-[1.1] text-mitti-700 sm:text-6xl">{t.tagline}</h2>
        <p className="mt-2 text-lg text-mitti-500">{lang === 'en' ? 'Kheti ki har zaroorat, bas ek awaaz par' : 'Every farm need, one voice away'}</p>

        <div className={`relative my-8 grid h-64 w-64 place-items-center sm:h-72 sm:w-72 ${voice.listening ? 'listening' : ''}`}>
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
            className={`relative grid h-28 w-28 place-items-center rounded-full text-white shadow-xl transition duration-300 hover:scale-105 active:scale-95 disabled:opacity-50 sm:h-32 sm:w-32 ${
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

        <p className="text-2xl font-semibold text-mitti-700">{voice.busy ? t.wisprWriting : voice.listening ? (voice.engine === 'wispr' ? t.wisprListening : t.micListening) : wispr?.on ? (lang === 'en' ? 'Speak with Wispr Flow' : 'Wispr Flow से बोलिए') : t.micCta}</p>
        <p className="mt-1 max-w-md text-mitti-500" aria-live="polite">{voice.listening && voice.interim ? `“${voice.interim}”` : t.micHint}</p>
        {!voice.listening && !voice.busy && <TrySaying lang={lang} />}

        {wispr && <WisprModeCard lang={lang} wispr={wispr} onKit={() => { setPadho(false); setKit(true); scrollToPanel(); }} />}
        <SevaTiles lang={lang} mode={padho ? 'padho' : session.mode} busy={busy} onSection={(id) => { setPadho(false); setKit(false); onSection(id); }} onPhoto={onPhoto} onMic={onMic} onSpeak={onSpeak}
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
      {last && !padho && !kit && (
        <div id="answer" key={last.at} className={`rise mx-auto mt-10 scroll-mt-4 rounded-[28px] bg-white p-6 shadow-sm ring-1 ring-paper-200 ${last.card ? 'max-w-3xl' : 'max-w-2xl'}`}>
          {last.mode && (() => {
            const sec = SEVA.find((x) => x.id === last.mode);
            return sec ? (
              <div className="mb-4 flex items-center gap-3">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl text-3xl ${sec.bg}`} aria-hidden>{sec.icon}</span>
                <p className="text-xl font-bold">{sevaText(sec, lang)[0]}</p>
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
          {last.card && <div className="mt-5"><SectionCard card={last.card} lang={lang === 'en' ? 'en' : 'hi'} userLang={speakLang || lang} onSpeak={onSpeak} send={send} /></div>}
          {last.mode && (
            <p className="mt-5 flex items-center gap-2 rounded-2xl bg-hara-100 px-4 py-3 text-[16px] font-semibold text-hara-800">
              <span aria-hidden>🎙️</span>{lang === 'en' ? 'Tap the mic and keep talking.' : 'माइक दबाइए और बोलते रहिए।'}
            </p>
          )}
        </div>
      )}

      {/* Wispr Flow: dictate instead of typing */}
      <WisprFlow lang={lang} />

      {/* the board */}
      <section className="mt-12 columns-2 gap-4 sm:columns-3 lg:columns-4" aria-label={`${t.bookHelp}, ${t.findOut}, ${t.askExpert}`}>
        {BOARD.map((b, i) => (
          <Tile key={b.id} i={i} icon={ICON[b.id]} label={labelOf(b.id)} tag={tagOf[b.group]} color={b.color} size={b.size} busy={busy} onClick={() => (b.id === 'photo' ? onPhoto() : send(labelOf(b.id)))} sub={b.id === 'photo' ? t.photoSub : null} />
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
            <p className="text-[15px] text-mitti-600">{lang === 'en' ? 'Speak in any language Wispr Flow hears. Fasal Rescue answers in the same language (needs the AI key); screens stay simple.' : 'Wispr Flow जो भी भाषा सुनता है, उसमें बोलिए। Fasal Rescue उसी भाषा में जवाब देगा (AI key चाहिए)।'}</p>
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
            <button key={x.icon} type="button" disabled={busy} onClick={() => { send(lang === 'en' && x.enText ? x.enText : x.text); scrollToPanel(); }}
              className="rounded-full bg-white px-4 py-2.5 text-[16px] font-semibold text-mitti-700 shadow-sm ring-1 ring-paper-200 transition hover:ring-hara-500 disabled:opacity-50">
              <span aria-hidden>{x.icon}</span> {lang === 'en' ? x.en : x.hi}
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
              onClick={() => send(s.text)}
              className="rounded-[24px] bg-white p-4 text-left text-[15px] text-mitti-600 shadow-sm ring-1 ring-paper-200 transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50"
            >
              <span className="mb-1 block text-[13px] font-semibold text-hara-600">{s.label}</span>
              <span className="line-clamp-3">{s.text}</span>
            </button>
          ))}
        </div>
      </section>

      <p className="mt-10 text-center text-[15px]">
        <a href="/story" className="font-semibold text-hara-700 underline underline-offset-4 hover:text-hara-900">{lang === 'en' ? 'The story behind Fasal Rescue' : 'फसल रेस्क्यू की कहानी देखें'}</a>
      </p>
      <p className="mt-3 text-center text-[13px] text-mitti-500">Weather data: Open-Meteo.com (CC BY 4.0)</p>
    </div>
  );
}
