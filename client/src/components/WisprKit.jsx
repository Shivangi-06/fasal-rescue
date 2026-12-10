// Wispr Flow kit: every Wispr Flow feature, put to work for a farmer or a Kisan Mitra.
// Wispr Flow runs on the person's own device; this kit sets it up for farm life
// (dictionary words, snippets, styles) and shows where each feature helps here.
import { useEffect, useState } from 'react';
import { wisprKey } from '../wisprMode.js';

const SNIPPETS = {
  hi: [
    ['kisan parichay', 'नाम: ____, पिता का नाम: ____, गांव: ____, मोबाइल: ____, खसरा नंबर: ____, बैंक खाता: ____', 'हर अर्ज़ी और बीमा पत्र के खाली हिस्से एक शब्द में भर जाते हैं'],
    ['fasal madad', 'कल सुबह बारिश है। मेरी ____ एकड़ ____ की फसल तैयार है। हार्वेस्टर और ____ मज़दूर चाहिए। गांव ____।', 'बारिश की रात मदद की पूरी बात एक बोल में'],
    ['bima number', 'फसल बीमा हेल्पलाइन: 14447 (नुकसान 72 घंटे के अंदर बताएं)', ''],
    ['dhokha number', 'साइबर धोखा हेल्पलाइन: 1930, शिकायत: cybercrime.gov.in', ''],
    ['mitra sign', '— किसान मित्र ____, ग्राम ____, मोबाइल ____', 'किसान मित्र अपनी हर अर्ज़ी के नीचे'],
  ],
  en: [
    ['kisan parichay', 'Name: ____, Father\'s name: ____, Village: ____, Mobile: ____, Khasra no.: ____, Bank account: ____', 'Fills the blanks of every application and insurance letter in one word'],
    ['fasal madad', 'Rain tomorrow morning. My ____ acres of ____ are ready. I need a harvester and ____ labourers. Village ____.', 'The whole rain-night request in one cue'],
    ['bima number', 'Crop insurance helpline: 14447 (report loss within 72 hours)', ''],
    ['dhokha number', 'Cyber fraud helpline: 1930, report at cybercrime.gov.in', ''],
    ['mitra sign', '— Kisan Mitra ____, village ____, mobile ____', 'For a Kisan Mitra to sign every application'],
  ],
};

function Copy({ text, label }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1400); } catch { /* blocked */ } }}
      className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold ring-1 ring-paper-200 hover:ring-lilac-600">{ok ? '✓' : `📋 ${label}`}</button>
  );
}

// Wispr Flow's South Asian languages (docs.wisprflow.ai): app = full app, ai = AI answers, phone = phone mic
const WISPR_LANGS = [
  { n: 'हिन्दी', kind: 'app' }, { n: 'Hinglish', kind: 'app' }, { n: 'English', kind: 'app' }, { n: 'বাংলা', kind: 'app' }, { n: 'मराठी', kind: 'app' },
  { n: 'தமிழ்', kind: 'app' }, { n: 'తెలుగు', kind: 'app' }, { n: 'ಕನ್ನಡ', kind: 'app' }, { n: 'ગુજરાતી', kind: 'app' }, { n: 'ਪੰਜਾਬੀ', kind: 'app' },
  { n: 'മലയാളം', kind: 'ai' }, { n: 'اردو', kind: 'ai' }, { n: 'অসমীয়া', kind: 'ai' }, { n: 'سنڌي', kind: 'ai' }, { n: 'संस्कृतम्', kind: 'ai' },
  { n: 'ଓଡ଼ିଆ', kind: 'phone' },
];

export default function WisprKit({ lang, apiOn, onClose }) {
  const en = lang === 'en';
  const [words, setWords] = useState([]);
  useEffect(() => { fetch('/api/wispr/dictionary').then((r) => r.json()).then((d) => setWords(d.words || [])).catch(() => {}); }, []);
  const S = (hi, e) => (en ? e : hi);
  const card = 'rounded-3xl bg-white p-5 ring-1 ring-paper-200';
  const feat = (icon, title, body, extra) => (
    <section className={card}>
      <p className="text-xl font-bold"><span aria-hidden>{icon}</span> {title}</p>
      <p className="mt-1 text-[16px] leading-relaxed text-mitti-600">{body}</p>
      {extra}
    </section>
  );
  return (
    <div id="answer" className="rise mx-auto mt-10 max-w-3xl scroll-mt-4 rounded-[28px] bg-lilac-100 p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lilac-600 text-2xl text-white" aria-hidden>🟣</span>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{S('Wispr Flow किट', 'Wispr Flow kit')}</p>
          <p className="text-[14px] text-mitti-600">{S('Wispr Flow की हर खूबी, खेती के काम में', 'Every Wispr Flow feature, put to work on the farm')}</p>
        </div>
        {onClose && <button type="button" onClick={onClose} className="rounded-full bg-white px-4 py-2 text-[15px] font-semibold">← {S('होम', 'Home')}</button>}
      </div>
      <div className="grid gap-3">
        {feat('🗣️', S('हर जगह बोलिए', 'Speak anywhere'), S(`Wispr Flow हर बॉक्स में लिखता है: इस ऐप में, WhatsApp में, सरकारी फॉर्म में। ${wisprKey(lang)}। Wispr Flow मोड चालू हो तो ऐप अपने-आप भेज देता है।`, `Wispr Flow types into any box: this app, WhatsApp, a government form. ${wisprKey(lang)}. With Wispr Flow mode on, the app sends it by itself.`))}
        {feat('🌐', S('हर भारतीय भाषा जो Wispr Flow सुनता है', 'Every Indian language Wispr Flow hears'), S('Wispr Flow 100+ भाषाएं लिखता है। इनमें से 14 दक्षिण एशिया की हैं। हरी वाली में ऐप पूरा काम करता है; नीली वाली में AI उसी भाषा में जवाब देता है (AI key चाहिए)। ओड़िया Wispr की सूची में नहीं है, तो उसके लिए फ़ोन का माइक लगता है।', 'Wispr Flow writes 100+ languages; 14 are South Asian. In the green ones the app does everything; in the blue ones the AI answers in the same language (needs the AI key). Odia is not on Wispr\'s list, so Odia uses the phone\'s mic.'),
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {WISPR_LANGS.map((l) => (
              <li key={l.n} className={`rounded-full px-3 py-1 text-[14px] font-semibold ${l.kind === 'app' ? 'bg-hara-100 text-hara-800' : l.kind === 'ai' ? 'bg-sky-100 text-sky-700' : 'bg-paper-200 text-mitti-600'}`}>{l.n}{l.kind === 'phone' ? ' 📱' : ''}</li>
            ))}
          </ul>)}
        {feat('🧹', S('अपने-आप साफ़', 'Cleans itself'), S('"अं… मतलब… नहीं नहीं, साढ़े तीन एकड़" बोलने पर भी Wispr Flow साफ़ वाक्य लिखता है, सुधार वाली बात रखकर। तो ऐप को सही ज़मीन और सही रकम मिलती है।', 'Say "umm… I mean… no, three and a half acres" and Wispr Flow writes a clean sentence with the corrected detail, so the app gets the right land and the right amount.'))}
        {feat('📖', S('डिक्शनरी: गांव, फसल, योजना के नाम', 'Dictionary: villages, crops, schemes'), S(`ये ${words.length} शब्द Wispr Flow की डिक्शनरी में जोड़ें, ताकि "ओरमांझी", "खतौनी", "PMFBY" हमेशा सही लिखे जाएं। FPO या किसान मित्र टीम एक ही डिक्शनरी सबसे बांट सकती है।`, `Add these ${words.length} words to the Wispr Flow dictionary so "Ormanjhi", "khatauni" and "PMFBY" are always spelled right. An FPO or Kisan Mitra team can share one dictionary with everyone.`),
          <div className="mt-3">
            <p className="max-h-28 overflow-auto rounded-2xl bg-paper-100 p-3 text-[14px] leading-relaxed text-mitti-600">{words.join(' · ')}</p>
            <div className="mt-2"><Copy text={words.join('\n')} label={S('सब कॉपी करें', 'Copy all')} /></div>
          </div>)}
        {feat('⚡', S('स्निपेट्स: एक शब्द, पूरी बात', 'Snippets: one cue, the whole text'), S('Wispr Flow में ये स्निपेट जोड़ें। फिर बस "kisan parichay" बोलिए और पूरा परिचय लिख जाएगा।', 'Add these snippets in Wispr Flow. Then just say "kisan parichay" and the whole introduction appears.'),
          <ul className="mt-3 space-y-2">
            {SNIPPETS[en ? 'en' : 'hi'].map(([cue, text, why]) => (
              <li key={cue} className="flex items-start gap-3 rounded-2xl bg-paper-100 p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-lilac-600">“{cue}”</p>
                  <p className="text-[15px]">{text}</p>
                  {why && <p className="text-[13px] text-mitti-500">{why}</p>}
                </div>
                <Copy text={text} label={S('कॉपी', 'Copy')} />
              </li>
            ))}
          </ul>)}
        {feat('✍️', S('स्टाइल: अर्ज़ी में औपचारिक, WhatsApp में सहज', 'Styles: formal letters, casual chats'), S('Wispr Flow में Documents/Email के लिए "Formal" और Messages के लिए "Casual" चुनिए। अर्ज़ी अफ़सर वाली भाषा में, व्यापारी को मैसेज रोज़ की भाषा में।', 'In Wispr Flow, set Documents/Email to "Formal" and Messages to "Casual". Applications read like an officer expects; messages to a trader read like everyday speech.'))}
        {feat('🪄', S('Command Mode: बोलकर अर्ज़ी बदलिए', 'Command Mode: edit a letter by voice'), S('अर्ज़ी में "🪄 Command Mode" दबाइए, फिर Command Mode की कुंजी दबाकर बोलिए: "इसे और विनम्र बनाओ", "Translate this into Tamil", "छोटा करो"। (Wispr Flow Pro में; हैकाथॉन में हर प्रतिभागी को Pro मिला है।)', 'Press "🪄 Command Mode" on a letter, hold the Command Mode key and say: "make this more polite", "translate this into Tamil", "make it shorter". (Wispr Flow Pro; every hackathon builder got Pro.)'))}
        {feat('🤫', S('Whisper Mode: धीरे बोलिए', 'Whisper Mode: speak quietly'), S('व्यापारी सामने खड़ा है और भाव जांचना है? अस्पताल में रात है? फुसफुसाकर बोलिए, Wispr Flow फिर भी लिख देगा।', 'Trader standing right there while you check his price? At a hospital at night? Whisper, and Wispr Flow still writes it.'))}
        {feat('🔒', S('Hands-free lock: लंबी बात बिना कुंजी पकड़े', 'Hands-free lock: long dictation without holding a key'), S('किसान मित्र 10 किसानों की बात एक साथ बोल रहे हैं? Hands-free lock चालू कीजिए, कुंजी पकड़े रहने की ज़रूरत नहीं।', 'A Kisan Mitra speaking for 10 farmers at once? Turn on hands-free lock; no need to keep holding the key.'))}
        {feat('📝', S('Notetaker: गांव की बैठक से बुकिंग', 'Notetaker: from a village meeting to bookings'), S('FPO या ग्राम सभा की बैठक Wispr Flow Notetaker से रिकॉर्ड कीजिए। उसका सार किसान मित्र डेस्क में डालिए, हर किसान की बुकिंग बन जाएगी।', 'Record an FPO or gram sabha meeting with Wispr Flow Notetaker. Paste its recap into the Kisan Mitra desk and every farmer gets a booking.'))}
        {feat('🔌', S('ऐप में Wispr Flow माइक (API)', 'Wispr Flow mic inside the app (API)'), apiOn ? S('चालू है: ऐप का माइक सीधे Wispr Flow से लिखता है।', 'On: the app\'s own mic writes through Wispr Flow.') : S('API key मिलते ही ऐप का अपना माइक भी Wispr Flow से चलेगा (Wispr टीम से मंज़ूरी चाहिए)। तब तक ऊपर वाला Wispr Flow मोड इस्तेमाल करें।', 'Once an API key is approved by Wispr, the app\'s own mic runs on Wispr Flow too. Until then, use Wispr Flow mode above.'))}
      </div>
    </div>
  );
}
