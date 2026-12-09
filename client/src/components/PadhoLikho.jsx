// "Padho-Likho": read any paper aloud in your own language, or say something and get
// it written in another language. For farmers who don't read or write, or who need
// to deal with a buyer, office or relative in another language.
import { useRef, useState } from 'react';
import { readPhoto, translate, detectLang, scriptLang, canTranslate, TRANSLATABLE, LANG_NAMES } from '../translate.js';
import { useVoiceInput, errorText } from '../voice.js';
import { LevelBar } from './Composer.jsx';

const S = {
  hi: {
    title: 'पढ़ो-लिखो', read: '📷 पढ़कर सुनाओ', write: '✍️ लिखकर दो',
    readSub: 'नोटिस, बिल, बीज का पैकेट, SMS, कोई भी कागज़। फ़ोटो लीजिए, ऐप पढ़कर आपकी भाषा में सुनाएगा।',
    pick: 'फ़ोटो लीजिए या चुनिए', reading: 'पढ़ रहे हैं…', found: 'इसमें लिखा है', listen: '🔊 सुनिए', inMine: '🔊 मेरी भाषा में सुनाओ', check: '🔒 धोखा तो नहीं? जांचें',
    noText: 'इस फ़ोटो में साफ़ लिखाई नहीं मिली। कागज़ सीधा रखकर, रोशनी में फिर फ़ोटो लीजिए।', ocrFail: 'फ़ोटो पढ़ने का औज़ार लोड नहीं हुआ। इंटरनेट चालू करके फिर कोशिश करें।',
    writeSub: 'अपनी भाषा में बोलिए। ऐप उसे दूसरी भाषा में लिख देगा, जैसे व्यापारी, दफ़्तर या रिश्तेदार के लिए।',
    yourWords: 'आपकी बात', to: 'किस भाषा में लिखूं?', speak: 'बोलिए', stop: 'रुकिए', make: 'लिखो', copy: '📋 कॉपी', copied: '✓ कॉपी हुआ', wa: '💬 WhatsApp',
    noTr: 'इस ब्राउज़र में अनुवाद नहीं है। कंप्यूटर पर Chrome (नया वर्ज़न) में खोलिए।', ph: 'यहां बोलिए (Wispr Flow से) या लिखिए…', translating: 'लिख रहे हैं…',
  },
  en: {
    title: 'Read & Write', read: '📷 Read it to me', write: '✍️ Write it for me',
    readSub: 'A notice, bill, seed packet, SMS, any paper. Take a photo and the app reads it out in your language.',
    pick: 'Take or choose a photo', reading: 'Reading…', found: 'It says', listen: '🔊 Listen', inMine: '🔊 Read it in my language', check: '🔒 Is it a fraud? Check',
    noText: 'No clear text found. Hold the paper flat, in good light, and try again.', ocrFail: "The photo reader didn't load. Turn on the internet and try again.",
    writeSub: 'Speak in your language. The app writes it in another language, for a trader, an office or a relative.',
    yourWords: 'What you said', to: 'Write it in', speak: 'Speak', stop: 'Stop', make: 'Write', copy: '📋 Copy', copied: '✓ Copied', wa: '💬 WhatsApp',
    noTr: 'This browser cannot translate. Open the app in Chrome (latest) on a computer.', ph: 'Speak here (with Wispr Flow) or type…', translating: 'Writing…',
  },
};

export default function PadhoLikho({ lang, meta, onSpeak, onCheckFraud, onClose }) {
  const t = S[lang] || S.hi;
  const [tab, setTab] = useState('read');
  const [ocr, setOcr] = useState(null); // { text, lang }
  const [progress, setProgress] = useState(null);
  const [msg, setMsg] = useState(null);
  const [words, setWords] = useState('');
  const [target, setTarget] = useState(lang === 'en' ? 'hi' : 'en');
  const [out, setOut] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const file = useRef(null);
  const speechCode = meta?.languages?.find((x) => x.code === lang)?.speech || 'hi-IN';
  const voice = useVoiceInput({ wispr: !!meta?.wispr?.enabled, lang, speechLang: speechCode, app: 'farmer', onFinal: (said) => setWords((w) => (w ? `${w} ${said}` : said)), onError: (c) => setMsg(errorText(c, lang)) });

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setMsg(null);
    setOcr(null);
    setProgress(0);
    try {
      const text = await readPhoto(f, lang, setProgress);
      if (!text || text.replace(/\W/g, '').length < 4) setMsg(t.noText);
      else {
        const l = await detectLang(text);
        setOcr({ text, lang: l });
        onSpeak(text, l);
      }
    } catch {
      setMsg(t.ocrFail);
    } finally {
      setProgress(null);
    }
  };

  const readInMine = async () => {
    if (!ocr) return;
    if (ocr.lang === lang) return onSpeak(ocr.text, lang);
    const tr = await translate(ocr.text, ocr.lang, lang);
    if (tr) onSpeak(tr, lang);
    else setMsg(t.noTr);
  };

  const write = async () => {
    if (!words.trim()) return;
    setBusy(true);
    setMsg(null);
    const from = scriptLang(words) === 'en' ? (lang === 'en' ? 'en' : 'hi') : scriptLang(words);
    const tr = await translate(words, TRANSLATABLE.includes(from) ? from : 'hi', target);
    setBusy(false);
    if (tr == null) return setMsg(t.noTr);
    setOut(tr);
  };

  const copy = async () => { try { await navigator.clipboard.writeText(out); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ } };

  return (
    <div id="answer" className="rise mx-auto mt-10 max-w-3xl scroll-mt-4 rounded-[28px] bg-white p-6 shadow-sm ring-1 ring-paper-200">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-100 text-3xl" aria-hidden>📖</span>
        <p className="text-xl font-bold">{t.title}</p>
        <button type="button" onClick={onClose} className="ml-auto rounded-full bg-paper-100 px-4 py-2 text-[15px] font-semibold hover:bg-hara-100">← {lang === 'en' ? 'Home' : 'होम'}</button>
      </div>
      <div className="mb-5 inline-flex rounded-full bg-paper-100 p-1 text-[16px] font-semibold" role="tablist">
        {['read', 'write'].map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-5 py-2 ${tab === k ? 'bg-white shadow-sm' : 'text-mitti-500'}`}>{t[k]}</button>
        ))}
      </div>

      {tab === 'read' ? (
        <div>
          <p className="text-[17px] text-mitti-600">{t.readSub}</p>
          <button type="button" onClick={() => file.current?.click()} disabled={progress != null} className="mt-4 flex h-28 w-full flex-col items-center justify-center gap-1 rounded-3xl border-2 border-dashed border-hara-500/50 bg-hara-100/50 text-xl font-bold text-hara-800 transition hover:bg-hara-100 disabled:opacity-70">
            <span className="text-4xl" aria-hidden>📷</span>
            {progress != null ? `${t.reading} ${Math.round(progress * 100)}%` : t.pick}
          </button>
          <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} aria-label={t.pick} />
          {ocr && (
            <div className="mt-5">
              <p className="mb-2 text-[15px] font-semibold text-mitti-500">{t.found} ({LANG_NAMES[ocr.lang] || ocr.lang})</p>
              <p className="max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl bg-paper-100 p-4 text-[18px] leading-relaxed">{ocr.text}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => onSpeak(ocr.text, ocr.lang)} className="h-12 rounded-full bg-hara-600 px-5 text-lg font-semibold text-white">{t.listen}</button>
                {ocr.lang !== lang && <button type="button" onClick={readInMine} className="h-12 rounded-full bg-white px-5 text-lg font-semibold ring-1 ring-paper-200">{t.inMine}</button>}
                <button type="button" onClick={() => onCheckFraud(ocr.text)} className="h-12 rounded-full bg-kumkum-100 px-5 text-lg font-semibold text-kumkum-600">{t.check}</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>
          <p className="text-[17px] text-mitti-600">{t.writeSub}</p>
          <div className="mt-4 flex items-start gap-3">
            <button type="button" onClick={() => (voice.listening ? voice.stop() : voice.start())} disabled={voice.busy} aria-label={voice.listening ? t.stop : t.speak}
              className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-white shadow-lg ${voice.listening ? 'bg-genda-500' : 'bg-hara-600'}`}>
              {voice.listening ? <LevelBar level={voice.level || 0.4} className="h-7" /> : <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>}
            </button>
            <textarea value={words} onChange={(e) => setWords(e.target.value)} rows={3} placeholder={t.ph} aria-label={t.yourWords}
              className="min-w-0 flex-1 resize-y rounded-2xl bg-paper-100 p-4 text-lg outline-none ring-1 ring-paper-200 focus:ring-2 focus:ring-lilac-600" />
          </div>
          <p className="mb-2 mt-4 text-[15px] font-semibold text-mitti-500">{t.to}</p>
          <div className="flex flex-wrap gap-2">
            {TRANSLATABLE.map((l) => (
              <button key={l} type="button" onClick={() => setTarget(l)} aria-pressed={target === l} className={`rounded-full px-4 py-2 text-[16px] font-semibold ${target === l ? 'bg-mitti-700 text-white' : 'bg-white ring-1 ring-paper-200'}`}>{LANG_NAMES[l]}</button>
            ))}
          </div>
          <button type="button" onClick={write} disabled={!words.trim() || busy} className="mt-4 h-12 rounded-full bg-hara-600 px-6 text-lg font-semibold text-white disabled:opacity-40">{busy ? t.translating : t.make}</button>
          {out && (
            <div className="mt-5">
              <p className="whitespace-pre-wrap rounded-2xl bg-sky-100 p-4 text-xl leading-relaxed">{out}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => onSpeak(out, target)} className="h-11 rounded-full bg-white px-4 font-semibold ring-1 ring-paper-200">{t.listen}</button>
                <button type="button" onClick={copy} className="h-11 rounded-full bg-white px-4 font-semibold ring-1 ring-paper-200">{copied ? t.copied : t.copy}</button>
                <a href={`https://wa.me/?text=${encodeURIComponent(out)}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-full bg-[#25D366] px-4 font-semibold text-white">{t.wa}</a>
              </div>
            </div>
          )}
          {!canTranslate() && <p className="mt-3 text-[14px] text-mitti-500">ℹ️ {t.noTr}</p>}
        </div>
      )}
      {msg && <p role="alert" className="mt-4 rounded-2xl bg-genda-100 px-4 py-3">{msg}</p>}
    </div>
  );
}
