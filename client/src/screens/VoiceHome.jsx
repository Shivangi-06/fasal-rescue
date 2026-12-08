import { useEffect, useState } from 'react';
import { SAMPLES } from '../i18n.js';
import FarmerSays from '../components/Farmer.jsx';
import Crops from '../components/Crops.jsx';
import HeroScene from '../components/HeroScene.jsx';
import WisprFlow from '../components/WisprFlow.jsx';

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

export default function VoiceHome({ t, lang, session, meta, voice, onMic, onPhoto, send, busy, languages, onLang }) {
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
              voice.listening ? 'bg-genda-500 shadow-genda-500/30' : 'bg-hara-600 shadow-hara-900/20'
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

        <p className="text-2xl font-semibold text-mitti-700">{voice.busy ? t.wisprWriting : voice.listening ? (voice.engine === 'wispr' ? t.wisprListening : t.micListening) : t.micCta}</p>
        <p className="mt-1 max-w-md text-mitti-500" aria-live="polite">{voice.listening && voice.interim ? `“${voice.interim}”` : t.micHint}</p>
        {!voice.listening && !voice.busy && <TrySaying lang={lang} />}

        <div className="mt-8">
          <FarmerSays lang={lang} />
        </div>
        {!voice.supported && (
          <p className="mt-3 rounded-2xl bg-genda-100 px-4 py-2 text-[15px] text-mitti-700">
            {lang === 'hi' ? 'इस ब्राउज़र में आवाज़ पहचान नहीं है — नीचे Wispr Flow से बोलकर लिखें।' : 'No speech recognition in this browser. Dictate below with Wispr Flow.'}
          </p>
        )}
      </section>

      {/* latest reply */}
      {last && (
        <div key={last.at} className="rise mx-auto mt-10 max-w-2xl rounded-[28px] bg-white p-6 shadow-sm ring-1 ring-paper-200">
          {answered && lastUser && (
            <div className="mb-3 flex items-center gap-3">
              {lastUser.photo && <img src={lastUser.photo} alt="" className="h-16 w-16 rounded-2xl object-cover" />}
              {lastUser.text !== '📷' && <p className="text-[15px] font-medium text-mitti-500">{lastUser.text}</p>}
            </div>
          )}
          <p className="text-[18px] leading-relaxed text-mitti-700">{last.text}</p>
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
        </div>
      </section>

      {/* examples */}
      <section className="mt-12">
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
