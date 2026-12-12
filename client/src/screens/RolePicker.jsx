import { speak as speakOut } from '../speech.js';
import { readUiLang } from './Welcome.jsx';
// "Who are you?" — the one door into Fasal Rescue. Big pictures, spoken labels,
// nothing to read.
import { useEffect, useState } from 'react';
import Mark from '../components/Mark.jsx';
import { Glyph, ROLE_ICON } from '../ui/icons.jsx';
import { BRAND } from '../ui/brand.js';
import { Lock, Download, ChevronRight } from 'lucide-react';

// Android Chrome offers "install"; we show our own big button for it
function useInstall() {
  const [prompt, setPrompt] = useState(null);
  useEffect(() => {
    const on = (e) => { e.preventDefault(); setPrompt(e); };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);
  return prompt && (async () => { prompt.prompt(); await prompt.userChoice.catch(() => null); setPrompt(null); });
}

const CHOICES = [
  { id: 'farmer', icon: '🧑‍🌾', hi: ['मैं किसान हूं', 'फसल बचानी है, सवाल पूछना है, कोई भी काम'], en: ["I'm a farmer", 'Save my harvest, ask anything, get things done'], tone: 'hara', big: true },
  { id: 'provider', icon: '🚜', hi: ['सेवा साथी', 'मशीन या मज़दूर वाला: काम लेना, कमाई करना'], en: ['Seva Saathi', 'Machine or labour provider: get jobs, earn'], tone: 'genda' },
  { id: 'mitra', icon: '🗣️', hi: ['किसान मित्र', 'कई किसानों की मदद करता हूं'], en: ['Kisan Mitra', 'I help many farmers'], tone: 'lilac' },
];

// the role cards are Hindi/English: speak them only to a Hindi or English user (never Hindi to others)
function speak(text, textEn) {
  const l = readUiLang() || 'hi';
  if (l === 'hi') speakOut(text, 'hi');
  else if (l === 'en') speakOut(textEn, 'en');
}

export default function RolePicker({ onPick }) {
  const install = useInstall();
  return (
    <div className="min-h-screen bg-paper-100 px-5 py-8 text-mitti-700">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          <Mark size={40} />
          <span>
            <span className="block text-xl font-bold leading-tight">{BRAND.en}</span>
            <span className="block text-[13px] text-mitti-500">{BRAND.hi} · {BRAND.tagline.hi}</span>
          </span>
          {install && (
            <button type="button" onClick={install} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-hara-600 px-4 py-2 text-[14px] font-semibold text-white shadow-sm hover:bg-hara-700"><Download size={16} aria-hidden /> फोन पर लगाएं</button>
          )}
        </div>
        <h1 className="mt-10 font-display text-[2rem] font-semibold leading-tight sm:text-[2.4rem]">आप कौन हैं?</h1>
        <p className="mt-1 text-[16px] text-mitti-500">Who are you? · एक दबाइए</p>
        <div className="mt-6 grid gap-3">
          {CHOICES.map((c) => (
            <button key={c.id} type="button" onClick={() => { speak(c.hi[0], c.en[0]); onPick(c.id); }}
              className={`group flex items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 transition hover:-translate-y-0.5 hover:shadow-md active:scale-[.99] sm:p-5 ${c.big ? 'ring-2 ring-hara-500' : 'ring-paper-200'}`}>
              <Glyph icon={ROLE_ICON[c.id]} tone={c.tone} size="lg" />
              <span className="min-w-0 flex-1">
                <span className="block text-[19px] font-semibold leading-tight">{c.hi[0]}</span>
                <span className="mt-0.5 block text-[15px] text-mitti-600">{c.hi[1]}</span>
                <span className="mt-0.5 block text-[13px] text-mitti-500">{c.en[0]} · {c.en[1]}</span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-mitti-500 transition group-hover:translate-x-0.5" aria-hidden />
            </button>
          ))}
        </div>
        <details className="mt-8 rounded-3xl bg-white/70 p-5 text-[16px] text-mitti-600 ring-1 ring-paper-200">
          <summary className="flex cursor-pointer items-center gap-2 font-semibold text-mitti-700"><Lock size={16} aria-hidden /> आपकी जानकारी सुरक्षित है · Your data</summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>हम सिर्फ़ आपकी बोली हुई बात का लिखा हुआ रूप रखते हैं, आवाज़ की रिकॉर्डिंग नहीं। We keep only the text of what you say, never the audio.</li>
            <li>बातचीत 3 दिन बाद अपने-आप मिट जाती है। Conversations are deleted automatically after 3 days.</li>
            <li>कभी भी बोलिए “मेरा डेटा मिटाओ”, सब तुरंत मिट जाएगा। Say “delete my data” any time and it is erased at once.</li>
            <li>हम आपकी जानकारी बेचते नहीं, न विज्ञापन दिखाते हैं। We never sell your data or show ads.</li>
            <li>गिनती (कितने किसानों की मदद हुई) बिना नाम-पते के होती है। Impact counts carry no names or places.</li>
          </ul>
        </details>
      </div>
    </div>
  );
}
