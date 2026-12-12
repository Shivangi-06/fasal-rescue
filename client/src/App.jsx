import { useCallback, useEffect, useRef, useState } from 'react';
import { sections as sectionApi, api } from './api.js';
import { getUI } from './i18n.js';
import { readProfile, storeProfile, profileSkipped, skipProfile } from './profile.js';
import { readUiLang } from './screens/Welcome.jsx';
import { ArrowLeft } from 'lucide-react';
import BottomNav from './shell/BottomNav.jsx';
import Tasks from './shell/Tasks.jsx';
import Profile from './shell/Profile.jsx';
import { useVoiceInput, speak, stopSpeaking, errorText, useSpeaking } from './voice.js';
import { voiceStatus, statusWords } from './shell/voiceStatus.js';
import { voiceWords } from './shell/voiceWords.js';
import { isVoiceOn, setVoiceOn } from './speech.js';
import Header from './components/Header.jsx';
import Composer from './components/Composer.jsx';
import { preparePhoto } from './photo.js';
import { translate, readPhoto } from './translate.js';
import CameraSheet from './components/CameraSheet.jsx';
import { useWisprMode, focusSpeakingBar } from './wisprMode.js';
import Transcript from './components/Transcript.jsx';
import Stepper from './components/Stepper.jsx';
import VoiceHome from './screens/VoiceHome.jsx';
import Assessment from './screens/Assessment.jsx';
import Matching from './screens/Matching.jsx';
import RescuePlan from './screens/RescuePlan.jsx';
import Tracker from './screens/Tracker.jsx';

const SESSION_KEY = 'fasal-rescue-session';
const MATCHING_MS = 2600;
const SCREEN_FOR_STAGE = { start: 'home', collecting: 'assess', review: 'assess', plan: 'plan', booked: 'track', backup_pending: 'track' };
// Stages where the app is waiting for the farmer's spoken answer (hands-free re-opens the mic).
const LISTEN_STAGES = ['collecting', 'review', 'plan', 'backup_pending'];

function readStoredSession() {
  // the Kisan Mitra desk opens a farmer's rescue with /?session=<id>
  const fromLink = new URLSearchParams(window.location.search).get('session');
  if (fromLink) {
    window.history.replaceState(null, '', window.location.pathname);
    return fromLink;
  }
  try { return localStorage.getItem(SESSION_KEY); } catch { return null; }
}
function storeSession(id) {
  try { localStorage.setItem(SESSION_KEY, id); } catch { /* private mode: state lives on the server only */ }
}

const HOME_WORDS = {
  hi: { home: 'होम', back: 'होम पर जाएं', running: 'आपका बचाव अनुरोध चल रहा है', booked: 'बुकिंग', open: 'देखें' },
  en: { home: 'Home', back: 'Go home', running: 'Your rescue request is in progress', booked: 'Booking', open: 'Open' },
  bn: { home: 'হোম', back: 'হোমে যান', running: 'আপনার উদ্ধার অনুরোধ চলছে', booked: 'বুকিং', open: 'দেখুন' },
  mr: { home: 'होम', back: 'होमवर जा', running: 'तुमची मदत विनंती सुरू आहे', booked: 'बुकिंग', open: 'पाहा' },
  te: { home: 'హోమ్', back: 'హోమ్‌కు వెళ్ళండి', running: 'మీ సహాయ అభ్యర్థన జరుగుతోంది', booked: 'బుకింగ్', open: 'చూడండి' },
  ta: { home: 'முகப்பு', back: 'முகப்புக்குச் செல்', running: 'உங்கள் உதவிக் கோரிக்கை நடக்கிறது', booked: 'பதிவு', open: 'பார்' },
  gu: { home: 'હોમ', back: 'હોમ પર જાઓ', running: 'તમારી મદદની વિનંતી ચાલુ છે', booked: 'બુકિંગ', open: 'જુઓ' },
  kn: { home: 'ಮುಖಪುಟ', back: 'ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ', running: 'ನಿಮ್ಮ ನೆರವಿನ ವಿನಂತಿ ನಡೆಯುತ್ತಿದೆ', booked: 'ಬುಕಿಂಗ್', open: 'ನೋಡಿ' },
  pa: { home: 'ਹੋਮ', back: 'ਹੋਮ ਤੇ ਜਾਓ', running: 'ਤੁਹਾਡੀ ਮਦਦ ਬੇਨਤੀ ਚੱਲ ਰਹੀ ਹੈ', booked: 'ਬੁਕਿੰਗ', open: 'ਵੇਖੋ' },
  or: { home: 'ହୋମ', back: 'ହୋମକୁ ଯାଆନ୍ତୁ', running: 'ଆପଣଙ୍କ ସାହାଯ୍ୟ ଅନୁରୋଧ ଚାଲିଛି', booked: 'ବୁକିଂ', open: 'ଦେଖନ୍ତୁ' },
};
const homeWords = (lang) => HOME_WORDS[lang] || HOME_WORDS.hi;

export default function App({ onSwitchRole, onLogout }) {
  const [session, setSession] = useState(null);
  const [meta, setMeta] = useState(null);
  const [profile, setProfile] = useState(() => readProfile());
  const [atHome, setAtHome] = useState(false); // the farmer stepped back home in the middle of a rescue
  const [tab, setTab] = useState('home'); // bottom navigation: home · tasks · profile (camera opens the sheet)
  const [profileOff, setProfileOff] = useState(() => profileSkipped());
  const saveProfile = useCallback(async (p) => {
    if (!p) { skipProfile(); setProfileOff(true); return; }
    storeProfile(p);
    setProfile(p);
    if (session) {
      const next = await api.setProfile(session.id, p).catch(() => null);
      if (next) setSession(next);
    }
  }, [session]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [photo, setPhoto] = useState(null); // { image, thumb } waiting to be sent
  const fileRef = useRef(null);
  const [camOpen, setCamOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [muted, setMuted] = useState(() => !isVoiceOn()); // remembered across visits
  const [matching, setMatching] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [wisprOff, setWisprOff] = useState(false); // Wispr Flow failed: use the device mic
  const [translated, setTranslated] = useState({}); // message time -> reply in the farmer's language
  const wispr = useWisprMode(); // Wispr Flow as the app's voice layer
  const [toast, setToast] = useState(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const voiceRef = useRef(null);
  const speaking = useSpeaking();
  // network: say plainly when the connection drops, and when it is back
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => { setOnline(false); stopSpeaking(); voiceRef.current?.stop?.(); };
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);

  const lang = session?.lang || 'hi';
  const t = getUI(lang);
  const langInfo = meta?.languages?.find((l) => l.code === lang);
  // a Wispr Flow language beyond the app's 10: screens in its base language, voice in his own
  const speakLang = session?.speak || null;
  const speakInfo = speakLang ? meta?.wispr?.languages?.find((l) => l.code === speakLang) : null;
  const speechCode = speakInfo?.speech || langInfo?.speech || (lang === 'en' ? 'en-IN' : 'hi-IN');
  const voiceLang = speakLang || lang;
  const wisprHears = !!meta?.wispr?.languages?.some((l) => l.code === voiceLang);

  /** Speak a reply; in hands-free mode re-open the mic when it finishes. */
  const say = useCallback((text, l, stage) => {
    const reopen = () => {
      if (handsFreeRef.current && LISTEN_STAGES.includes(stage)) setTimeout(() => voiceRef.current?.start(), 350);
    };
    if (!isVoiceOn()) return reopen(); // one switch: header mute and Profile → Voice
    // the farmer is talking (mic open): never read over him, the mic would hear the app's own voice
    if (voiceRef.current?.listening) {
      setNotice({ kind: 'info', text: statusWords(l).heldBack });
      return;
    }
    // an answer in Malayalam or Urdu (heard through Wispr Flow) is read in that language
    if (/[\u0D00-\u0D7F]/.test(text)) l = 'ml';
    else if (/[\u0600-\u06FF]/.test(text)) l = 'ur';
    const code = meta?.languages?.find((x) => x.code === l)?.speech || meta?.wispr?.languages?.find((x) => x.code === l)?.speech || { ml: 'ml-IN', ur: 'ur-IN' }[l];
    // no voice for this language on this device (and no server voice): say so in his own
    // language, keep the reply on screen, offer to try again; never read it in another language
    speak(text, l, code, {
      onEnd: reopen,
      onFail: ({ reason }) => {
        const w = voiceWords(l);
        const msg = reason === 'blocked' ? w.blocked : reason === 'no_voice' ? `${w.none} ${w.help}` : w.none;
        setNotice({ kind: 'warn', text: msg, action: { label: w.listen, run: () => { setNotice(null); say(text, l, stage); } } });
      },
    });
  }, [meta]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- bootstrap: restore or create a session
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        api.meta().then((m) => !cancelled && setMeta(m)).catch(() => {});
        const stored = readStoredSession();
        let s = null;
        if (stored) s = await api.getSession(stored).catch(() => null);
        if (!s) {
          s = await api.createSession(readUiLang() || 'hi');
          storeSession(s.id);
          // a returning farmer: greet him by name, remember his village
          const p = readProfile();
          if (p) s = await api.setProfile(s.id, p).catch(() => s);
        }
        if (!cancelled) setSession(s);
      } catch {
        if (!cancelled) setNotice({ kind: 'error', text: getUI('hi').serverDown + ' / ' + getUI('en').serverDown });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ---- live tracker refresh
  const seenRef = useRef({ id: null, n: 0 }); // how much of this session's transcript the farmer has heard
  if (session && seenRef.current.id !== session.id) seenRef.current = { id: session.id, n: session.transcript.length };
  else if (session) seenRef.current.n = Math.max(seenRef.current.n, session.transcript.length);
  const stage = session?.stage;
  useEffect(() => {
    if (!session || !['booked', 'backup_pending'].includes(stage)) return;
    const id = setInterval(() => api.getSession(session.id).then((next) => {
      // a live partner answered: speak the news the farmer has not heard yet
      const fresh = next.transcript.slice(seenRef.current.n).filter((m) => m.role === 'assistant' && m.live);
      seenRef.current = { id: next.id, n: next.transcript.length };
      setSession(next);
      if (fresh.length) say(fresh[fresh.length - 1].text, next.lang, next.stage);
    }).catch(() => {}), 1500);
    return () => clearInterval(id);
  }, [session?.id, stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyReply = useCallback((prev, reply, next) => {
    if (prev.stage === 'review' && next.stage === 'plan') {
      setMatching(true);
      setTimeout(() => setMatching(false), MATCHING_MS);
    }
    if (next.lang !== prev.lang) {
      const name = meta?.languages?.find((l) => l.code === next.lang)?.name;
      if (name) {
        setToast(`🌐 ${name}`);
        setTimeout(() => setToast(null), 3500);
      }
    }
    setSession(next);
    // sections answer in Hindi or English; speak them back in the farmer's own language when the browser can
    const lastMsg = next.transcript.at(-1);
    if (lastMsg?.role === 'assistant' && lastMsg.lang) return say(reply, lastMsg.lang, next.stage); // already in his language
    if (lastMsg?.role === 'assistant' && lastMsg.mode && !['hi', 'en'].includes(next.lang)) {
      translate(reply, 'hi', next.lang).then((tr) => {
        // no translation (no AI key): don't read Hindi to a Bengali or Tamil farmer; tell him in his language
        if (!tr) { const w = voiceWords(next.lang); setNotice({ kind: 'info', text: w.hindiOnly }); return say(w.hindiOnly, next.lang, next.stage); }
        setTranslated((m) => ({ ...m, [lastMsg.at]: tr }));
        say(tr, next.lang, next.stage);
      });
      return;
    }
    say(reply, next.lang, next.stage);
  }, [meta, say]);

  const sendPhoto = useCallback(async (text = '') => {
    if (!session || !photo || busy) return;
    setBusy(true);
    setNotice(null);
    const prev = session;
    const shot = photo;
    setPhoto(null);
    setSession((s) => ({ ...s, transcript: [...s.transcript, { role: 'user', text: text ? `📷 ${text}` : '📷', photo: shot.thumb, at: Date.now(), pending: true }] }));
    try {
      // no AI key on the server: the phone reads the words in the photo itself,
      // so a bill, notice or scam SMS is still read out and checked
      let ocr = '';
      if (!meta?.ai?.enabled) {
        setReading(true);
        ocr = await readPhoto(shot.image, session.lang, null, 55).catch(() => '');
        setReading(false);
      }
      const { reply, session: next } = await api.photo(session.id, shot.image, shot.thumb, text, ocr);
      applyReply(prev, reply, next);
    } catch {
      setPhoto(shot);
      setSession((s) => ({ ...s, transcript: s.transcript.filter((m) => !m.pending) }));
      setNotice({ kind: 'error', text: t.serverDown });
    } finally {
      setReading(false);
      setBusy(false);
    }
  }, [session, photo, busy, applyReply, t, meta]);

  const pickPhoto = useCallback(() => setCamOpen(true), []);
  const onCameraFile = useCallback(async (file) => {
    setCamOpen(false);
    try {
      setPhoto(await preparePhoto(file));
      setNotice(null);
    } catch {
      setNotice({ kind: 'warn', text: t.photoBad });
    }
  }, [t]);

  // picture tiles: open a section (insurance claim, application, accounts, health, learning)
  const openSection = useCallback(async (id) => {
    if (!session || busy) return;
    stopSpeaking();
    setNotice(null);
    try {
      const prev = session;
      const { reply, session: next } = await sectionApi.open(session.id, id);
      applyReply(prev, reply, next);
      requestAnimationFrame(() => document.getElementById('answer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      setNotice({ kind: 'error', text: t.serverDown });
    }
  }, [session, busy, applyReply, t]);
  const speakText = useCallback((text, l) => say(text, l || lang, null), [say, lang]);
  // "Is this a fraud?" from a photo that was read out
  const checkFraud = useCallback(async (text) => {
    if (!session) return;
    try {
      await sectionApi.open(session.id, 'dhokha');
      const prev = session;
      const { reply, session: next } = await api.send(session.id, text.slice(0, 900));
      applyReply(prev, reply, next);
      requestAnimationFrame(() => document.getElementById('answer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      setNotice({ kind: 'error', text: t.serverDown });
    }
  }, [session, applyReply, t]);
  const onPhotoFile = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPhoto(await preparePhoto(file));
      setNotice(null);
    } catch {
      setNotice({ kind: 'warn', text: t.photoBad });
    }
  }, [t]);

  const send = useCallback(async (text, how) => {
    if (photo) return sendPhoto(text?.trim() || '');
    if (!session || !text?.trim() || busy) return;
    // how the words arrived. "Wispr Flow" only for the built-in Wispr Flow mic (the server checks it
    // against what Wispr Flow really transcribed); a phrase that lands in the box all at once may be
    // Wispr Flow dictation or a paste, so it is marked as exactly that
    const via = how === 'wispr' ? 'wispr' : how === 'mic' ? 'mic' : how === 'burst' ? 'burst' : undefined;
    if (via === 'wispr') wispr.bump();
    const tile = how === 'tile'; // a tapped tile: a fresh choice, not an answer to the last question
    setBusy(true);
    setNotice(null);
    const prev = session;
    setSession((s) => ({ ...s, transcript: [...s.transcript, { role: 'user', text, at: Date.now(), pending: true, via }] }));
    try {
      const res = await api.send(session.id, text, tile ? 'tile' : via);
      if (res.deleted) {
        // "मेरा डेटा मिटाओ": the server erased this conversation; start a clean one
        const fresh = await api.createSession(session.lang).catch(() => null);
        if (fresh) { storeSession(fresh.id); setSession({ ...fresh, transcript: [...fresh.transcript, { role: 'assistant', text: res.reply, at: Date.now() }] }); } else { try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ } }
        say(res.reply, session.lang, 'start');
        return;
      }
      applyReply(prev, res.reply, res.session);
    } catch {
      // nothing was sent: keep his words so one tap sends them again
      setSession((s) => ({ ...s, transcript: s.transcript.filter((m) => !m.pending) }));
      setNotice({ kind: 'error', text: navigator.onLine === false ? statusWords(lang).offline : t.serverDown, resend: text });
    } finally {
      setBusy(false);
    }
  }, [session, busy, applyReply, t, photo, sendPhoto, wispr, say, lang]);

  const onVoiceError = useCallback((code) => {
    setHandsFree(false);
    if (code === 'wispr_failed' || code === 'wispr_not_configured' || code === 'unsupported') {
      if (meta?.wispr?.enabled && !wisprOff) {
        setWisprOff(true);
        if (code !== 'unsupported') return setNotice({ kind: 'warn', text: errorText(code, lang), retry: true });
      }
    }
    setNotice({ kind: 'warn', text: errorText(code, lang), retry: code === 'no-speech' || code === 'default' });
  }, [lang, meta, wisprOff]);

  const voice = useVoiceInput({ wispr: !!meta?.wispr?.enabled && !wisprOff && wisprHears, lang: voiceLang, speechLang: speechCode, app: 'farmer', onFinal: send, onError: onVoiceError });
  voiceRef.current = voice;
  const pageLang = session?.lang;
  useEffect(() => { if (pageLang) document.documentElement.lang = pageLang; }, [pageLang]);
  // a new rescue step (review, plan, booked) brings its screen back
  const stageNow = session?.stage;
  useEffect(() => { setAtHome(false); }, [stageNow]);

  const toggleMic = useCallback(() => {
    setNotice(null);
    // Wispr Flow mode: the mic is Wispr Flow; put the cursor where it types
    if (wispr.on && !voice.listening) {
      stopSpeaking();
      focusSpeakingBar(); // the chip above the speaking bar shows the Wispr Flow key
      return;
    }
    if (voice.busy) return; // Wispr Flow is still writing
    if (voice.listening) {
      voice.stop();
      setHandsFree(false);
    } else {
      setHandsFree(true); // first tap turns on hands-free conversation mode
      voice.start();
    }
  }, [voice, wispr]);

  const switchLang = async (l) => {
    if (!session || l === (speakLang || lang)) return;
    stopSpeaking();
    voice.stop();
    const native = meta?.languages?.some((x) => x.code === l);
    const next = await (native ? api.setLang(session.id, l) : api.setSpeak(session.id, l)).catch(() => null);
    if (!next) return;
    setSession(next);
    if (next.stage === 'start') say(next.transcript[0].text, next.transcript[0].lang || next.lang, next.stage);
  };

  const shareLocation = () => {
    if (!navigator.geolocation) return setNotice({ kind: 'warn', text: t.locationFailed });
    setNotice({ kind: 'info', text: t.locating });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setNotice(null);
        try {
          const prev = session;
          const { reply, session: next } = await api.setLocation(session.id, pos.coords.latitude, pos.coords.longitude);
          applyReply(prev, reply, next);
        } catch {
          setNotice({ kind: 'error', text: t.serverDown });
        }
      },
      () => setNotice({ kind: 'warn', text: t.locationFailed }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };

  const reset = async () => {
    stopSpeaking();
    voice.stop();
    setHandsFree(false);
    let s = await api.createSession(lang).catch(() => null);
    if (!s) return setNotice({ kind: 'error', text: t.serverDown });
    storeSession(s.id);
    if (profile) s = await api.setProfile(s.id, profile).catch(() => s);
    setSession(s);
    setMatching(false);
    setNotice(null);
    say(s.transcript[0].text, s.lang, s.stage);
  };

  const cancelDemo = async () => {
    if (!session) return;
    try {
      const prev = session;
      const { reply, session: next } = await api.simulateCancel(session.id);
      applyReply(prev, reply, next);
    } catch {
      /* already pending or nothing to cancel */
    }
  };

  if (!session) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        {notice ? <p className="max-w-sm text-kumkum-600">{notice.text}</p> : <div className="eq text-hara-600"><span /><span /><span /><span /></div>}
      </div>
    );
  }

  const stageScreen = matching ? 'matching' : SCREEN_FOR_STAGE[session.stage] || 'home';
  const screen = atHome ? 'home' : stageScreen;
  const goHome = () => { stopSpeaking(); setHandsFree(false); voice.stop(); setAtHome(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const backToRescue = () => { setTab('home'); setAtHome(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onTab = (id) => {
    if (id === 'camera') return pickPhoto();
    stopSpeaking();
    setTab(id);
    window.scrollTo({ top: 0 });
  };
  const forgetMe = async () => {
    await api.forget(session.id).catch(() => null);
    await reset();
    setTab('home');
    setToast(lang === 'en' ? 'Your data was deleted.' : 'आपका डेटा मिटा दिया गया।');
    setTimeout(() => setToast(null), 3500);
  };
  const H = homeWords(lang);
  const status = voiceStatus({ lang, online, voice, speaking, busy, matching, stage: session.stage, pendingField: session.pendingField });
  const lastAssistant = [...session.transcript].reverse().find((m) => m.role === 'assistant');
  const common = { session, meta, t, lang, send, busy };

  return (
    <div className="flex min-h-full flex-col lg:pl-24">
      <Header onHome={tab === 'home' && screen !== 'home' ? goHome : null} homeLabel={H.home} profile={profile} t={t} lang={speakLang || lang} languages={meta?.languages || []} more={meta?.wispr?.languages || []} onLang={switchLang} muted={muted} onMute={() => { stopSpeaking(); setMuted((m) => { setVoiceOn(m); return !m; }); }} onReset={null} />
      {tab === 'home' && screen !== 'home' && <div className="mx-auto w-full max-w-6xl"><Stepper screen={screen} t={t} /></div>}

      {toast && (
        <div className="rise fixed left-1/2 top-4 z-30 -translate-x-1/2 rounded-full bg-hara-800 px-5 py-2 text-sm font-semibold text-paper-50 shadow-xl" role="status">
          {toast}
        </div>
      )}

      {tab === 'tasks' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-36 pt-4 md:px-6">
          <Tasks session={session} lang={lang} onOpenRescue={backToRescue} onHome={() => onTab('home')} onReplay={(text) => say(text, lang, null)} onReset={async () => { await reset(); setTab('home'); }} />
        </main>
      )}
      {tab === 'profile' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-36 pt-4 md:px-6">
          <Profile lang={lang} profile={profile} onProfile={saveProfile} languages={meta?.languages || []} more={meta?.wispr?.languages || []} speakLang={speakLang} onLang={switchLang} wispr={wispr} meta={meta} onSwitchRole={onSwitchRole} onForget={forgetMe} onLogout={onLogout} />
        </main>
      )}
      {tab === 'home' && (
      <main className={`mx-auto grid w-full max-w-6xl flex-1 gap-5 px-4 pb-56 md:px-6 lg:pb-32 ${screen === 'home' ? 'pt-0' : 'pt-2 lg:grid-cols-[1fr_340px]'}`}>
        <section className="min-w-0">
          {screen !== 'home' && (
            <button type="button" onClick={goHome} className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[16px] font-semibold text-mitti-700 shadow-sm ring-1 ring-paper-200 hover:ring-hara-500">
              <ArrowLeft size={18} aria-hidden /> {H.back}
            </button>
          )}
          {lastAssistant && screen !== 'home' && (
            <div className="rise mb-5 flex items-start gap-4 rounded-[28px] bg-white p-5 text-mitti-700 shadow-sm ring-1 ring-paper-200" key={lastAssistant.at}>
              <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-hara-100 text-hara-700" aria-hidden>
                <span className="wave h-4"><span /><span /><span /></span>
              </span>
              <p className="text-[18px] leading-relaxed">{lastAssistant.text}</p>
              <button className="ml-auto shrink-0 rounded-full bg-paper-100 px-3 py-1.5 text-sm hover:bg-hara-100" onClick={() => say(lastAssistant.text, lang, null)} aria-label="Replay">🔊</button>
            </div>
          )}
          {screen === 'home' && <VoiceHome {...common} status={status} voice={voice} onMic={toggleMic} onPhoto={pickPhoto} languages={meta?.languages || []} more={meta?.wispr?.languages || []} speakLang={speakLang} onLang={switchLang} onSection={openSection} rescue={stageScreen !== 'home' ? { stage: session.stage, booking: session.booking?.id, onOpen: backToRescue, words: H } : null} profile={profile} askProfile={!profile && !profileOff} onProfile={saveProfile} onSpeak={speakText} onCheckFraud={checkFraud} translated={translated} wispr={wispr} />}
          {screen === 'assess' && <Assessment {...common} onMic={toggleMic} onLocation={shareLocation} />}
          {screen === 'matching' && <Matching {...common} />}
          {screen === 'plan' && <RescuePlan {...common} />}
          {screen === 'track' && <Tracker {...common} onCancelDemo={cancelDemo} onReset={reset} />}
          <p className="mt-8 text-center text-[14px] text-mitti-600">
            {t.simulated}
            {session.plan && session.plan.pilotArea === false ? ` ${t.simulatedArea}` : ''}
          </p>
        </section>
        {screen !== 'home' && <Transcript transcript={session.transcript} t={t} />}
      </main>
      )}

      {tab === 'home' && <Composer
        lift
        micHidden={screen === 'home' && !voice.listening}
        wisprOn={wispr.on}
        lang={lang}
        t={t}
        voice={voice}
        onMic={toggleMic}
        onSend={send}
        busy={busy}
        notice={notice}
        onDismiss={() => setNotice(null)}
        handsFree={handsFree}
        onHandsFree={() => setHandsFree((h) => !h)}
        status={screen === 'home' ? null : status}
        onStopSpeaking={stopSpeaking}
        stopWord={statusWords(lang).stop}
        resendWord={statusWords(lang).resend}
        photo={photo}
        reading={reading}
        onPickPhoto={pickPhoto}
        onClearPhoto={() => { setPhoto(null); setNotice(null); }}
      />}
      <BottomNav lang={lang} tab={tab} onTab={onTab} badge={stageScreen !== 'home' && tab !== 'tasks'} />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhotoFile} aria-label={t.addPhoto} />
      {camOpen && <CameraSheet lang={lang} onFile={onCameraFile} onClose={() => setCamOpen(false)} />}
    </div>
  );
}
