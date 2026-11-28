import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { UI } from './i18n.js';
import { useSpeechRecognition, speak, stopSpeaking, ERROR_TEXT } from './voice.js';
import Header from './components/Header.jsx';
import Composer from './components/Composer.jsx';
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

function readStoredSession() {
  try { return localStorage.getItem(SESSION_KEY); } catch { return null; }
}
function storeSession(id) {
  try { localStorage.setItem(SESSION_KEY, id); } catch { /* private mode: state lives on the server only */ }
}

export default function App() {
  const [session, setSession] = useState(null);
  const [meta, setMeta] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [muted, setMuted] = useState(false);
  const [matching, setMatching] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const lang = session?.lang || 'hi';
  const t = UI[lang];

  const say = useCallback((text, l) => {
    if (!mutedRef.current) speak(text, l);
  }, []);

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
          s = await api.createSession('hi');
          storeSession(s.id);
        }
        if (!cancelled) setSession(s);
      } catch {
        if (!cancelled) setNotice({ kind: 'error', text: UI.hi.serverDown + ' / ' + UI.en.serverDown });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ---- live tracker refresh
  const stage = session?.stage;
  useEffect(() => {
    if (!session || !['booked', 'backup_pending'].includes(stage)) return;
    const id = setInterval(() => {
      api.getSession(session.id).then(setSession).catch(() => {});
    }, 1500);
    return () => clearInterval(id);
  }, [session?.id, stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback(async (text) => {
    if (!session || !text?.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    const prevStage = session.stage;
    // optimistic transcript line so the farmer sees their words immediately
    setSession((s) => ({ ...s, transcript: [...s.transcript, { role: 'user', text, at: Date.now(), pending: true }] }));
    try {
      const { reply, session: next } = await api.send(session.id, text);
      if (prevStage === 'review' && next.stage === 'plan') {
        setMatching(true);
        setTimeout(() => setMatching(false), MATCHING_MS);
      }
      setSession(next);
      say(reply, next.lang);
    } catch (err) {
      setSession((s) => ({ ...s, transcript: s.transcript.filter((m) => !m.pending) }));
      setNotice({ kind: 'error', text: err.code === 'session_not_found' ? t.serverDown : t.serverDown });
    } finally {
      setBusy(false);
    }
  }, [session, busy, say, t]);

  const onVoiceError = useCallback((code) => {
    const msg = (ERROR_TEXT[code] || ERROR_TEXT.default)[lang];
    setNotice({ kind: 'warn', text: msg, retry: code === 'no-speech' || code === 'default' });
  }, [lang]);

  const voice = useSpeechRecognition({ lang, onFinal: send, onError: onVoiceError });

  const toggleMic = useCallback(() => {
    setNotice(null);
    if (voice.listening) voice.stop();
    else voice.start();
  }, [voice]);

  const switchLang = async (l) => {
    if (!session || l === lang) return;
    stopSpeaking();
    const next = await api.setLang(session.id, l).catch(() => null);
    if (next) setSession(next);
  };

  const reset = async () => {
    stopSpeaking();
    voice.stop();
    const s = await api.createSession(lang).catch(() => null);
    if (!s) return setNotice({ kind: 'error', text: t.serverDown });
    storeSession(s.id);
    setSession(s);
    setMatching(false);
    setNotice(null);
    say(s.transcript[0].text, s.lang);
  };

  const cancelDemo = async () => {
    if (!session) return;
    try {
      const { reply, session: next } = await api.simulateCancel(session.id);
      setSession(next);
      say(reply, next.lang);
    } catch {
      /* already pending or nothing to cancel */
    }
  };

  if (!session) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center">
        {notice ? <p className="max-w-sm text-alert-600">{notice.text}</p> : <div className="eq text-forest-600"><span /><span /><span /><span /></div>}
      </div>
    );
  }

  const screen = matching ? 'matching' : SCREEN_FOR_STAGE[session.stage] || 'home';
  const lastAssistant = [...session.transcript].reverse().find((m) => m.role === 'assistant');
  const common = { session, meta, t, lang, send, busy };

  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col">
      <Header t={t} lang={lang} onLang={switchLang} muted={muted} onMute={() => { stopSpeaking(); setMuted((m) => !m); }} onReset={reset} />
      <Stepper screen={screen} t={t} />

      <main className="grid flex-1 gap-5 px-4 pb-44 pt-2 md:px-6 lg:grid-cols-[1fr_340px]">
        <section className="min-w-0">
          {lastAssistant && screen !== 'home' && (
            <div className="rise mb-4 flex items-start gap-3 rounded-2xl bg-forest-700 p-4 text-cream-50 shadow-lg shadow-forest-900/10" key={lastAssistant.at}>
              <span className="mt-0.5 text-2xl" aria-hidden>🗣️</span>
              <p className="text-[17px] leading-snug">{lastAssistant.text}</p>
              <button className="ml-auto shrink-0 rounded-full bg-forest-600 px-3 py-1 text-sm hover:bg-forest-500" onClick={() => speak(lastAssistant.text, lang)} aria-label="Replay">🔊</button>
            </div>
          )}
          {screen === 'home' && <VoiceHome {...common} voice={voice} onMic={toggleMic} />}
          {screen === 'assess' && <Assessment {...common} onMic={toggleMic} />}
          {screen === 'matching' && <Matching {...common} />}
          {screen === 'plan' && <RescuePlan {...common} />}
          {screen === 'track' && <Tracker {...common} onCancelDemo={cancelDemo} onReset={reset} />}
          <p className="mt-6 rounded-xl border border-dashed border-earth-500/50 bg-sun-100/60 px-4 py-2 text-center text-sm text-earth-700">
            ⓘ {t.simulated}
          </p>
        </section>
        <Transcript transcript={session.transcript} t={t} />
      </main>

      <Composer
        t={t}
        voice={voice}
        onMic={toggleMic}
        onSend={send}
        busy={busy}
        notice={notice}
        onDismiss={() => setNotice(null)}
        hideMic={screen === 'home'}
      />
    </div>
  );
}
