// The four pillars on the farmer's home. Every service already in the app lives under one
// of them; nothing new is added. Speaking still works for everything: the pillars are only
// for a farmer who would rather tap.
import { useState } from 'react';
import { Wheat, IndianRupee, HandHeart, GraduationCap, ChevronRight, CloudSunRain, Sprout, Leaf, Camera, ShieldCheck, TrendingUp, Wallet, Banknote, Phone, Languages, BookOpenText } from 'lucide-react';
import { Glyph, SECTION_ICON } from '../ui/icons.jsx';

const SEC = {
  rescue: { hi: 'फसल बचाओ', en: 'Save my harvest', subHi: 'हार्वेस्टर, मशीन, मज़दूर', subEn: 'Harvester, machines, labour' },
  claim: { hi: 'बीमा क्लेम', en: 'Insurance claim', subHi: 'फसल खराब हुई? 72 घंटे', subEn: 'Crop damaged? 72 hours' },
  dhokha: { hi: 'धोखा जांच', en: 'Fraud check', subHi: 'कॉल, मैसेज, भाव', subEn: 'Calls, messages, prices' },
  khata: { hi: 'हिसाब किताब', en: 'Account book', subHi: 'बिक्री और खर्च', subEn: 'Sales and costs' },
  yojana: { hi: 'योजना मित्र', en: 'Scheme finder', subHi: 'सरकार से क्या मिलेगा', subEn: 'What you can get' },
  arzi: { hi: 'अर्ज़ी लिखवाओ', en: 'Write an application', subHi: 'बोलो, अर्ज़ी तैयार', subEn: 'Speak, get a letter' },
  sehat: { hi: 'सेहत', en: 'Health', subHi: 'बीमारी, चोट, 108', subEn: 'Illness, injury, 108' },
  seekho: { hi: 'खेलो और सीखो', en: 'Play & learn', subHi: 'खेती के खेल और पाठ', subEn: 'Farm games and lessons' },
};
const TOPIC_ICON = { weather: CloudSunRain, grow: Sprout, disease: Leaf, insurance: ShieldCheck, price: TrendingUp, pmkisan: Wallet, loan: Banknote, helpline: Phone };

// what lives where: a section (opens its guided flow), a topic (one answer), or an action
export const PILLARS = [
  { id: 'fasal', icon: Wheat, tone: 'hara', hi: 'फसल', en: 'Fasal · Crops', subHi: 'कटाई, मशीन, मौसम, बीमा', subEn: 'Harvest, machines, weather, insurance',
    items: [['section', 'rescue'], ['topic', 'weather'], ['topic', 'grow'], ['topic', 'disease'], ['photo', 'photo'], ['section', 'claim'], ['topic', 'insurance']] },
  { id: 'paisa', icon: IndianRupee, tone: 'genda', hi: 'पैसा', en: 'Paisa · Money', subHi: 'मंडी भाव, MSP, धोखा, हिसाब', subEn: 'Mandi prices, MSP, fraud, accounts',
    items: [['topic', 'price'], ['section', 'dhokha'], ['section', 'khata']] },
  { id: 'sahayata', icon: HandHeart, tone: 'sky', hi: 'सहायता', en: 'Sahayata · Support', subHi: 'योजना, अर्ज़ी, लोन, सेहत', subEn: 'Schemes, applications, loans, health',
    items: [['section', 'yojana'], ['topic', 'pmkisan'], ['topic', 'loan'], ['section', 'arzi'], ['section', 'sehat'], ['topic', 'helpline']] },
  { id: 'seekho', icon: GraduationCap, tone: 'lilac', hi: 'सीखो', en: 'Seekho · Learn', subHi: 'खेल, भाषा, पढ़ना-लिखना', subEn: 'Games, languages, reading',
    items: [['section', 'seekho'], ['course', 'course'], ['padho', 'padho']] },
];
const TONE_BG = { hara: 'bg-hara-100 text-hara-600', genda: 'bg-genda-100 text-genda-600', sky: 'bg-sky-100 text-sky-700', lilac: 'bg-lilac-100 text-lilac-600' };

export default function Pillars({ lang, busy, labelOf, active, onSection, onTopic, onPhoto, onPadho, onCourse, onSpeak }) {
  const en = lang === 'en';
  const [open, setOpen] = useState(null);
  const pillar = PILLARS.find((p) => p.id === open);
  const itemText = ([kind, id]) => {
    if (kind === 'section') return [en ? SEC[id].en : SEC[id].hi, en ? SEC[id].subEn : SEC[id].subHi];
    if (kind === 'topic') return [labelOf(id), null];
    if (kind === 'photo') return [en ? 'Show a crop photo' : 'फसल की फोटो दिखाओ', en ? 'Ask about a pest or disease' : 'कीड़ा, रोग या दाग पूछिए'];
    if (kind === 'course') return [en ? 'Learn Hindi' : 'अंग्रेज़ी सीखो', en ? 'From your own language' : 'अपनी भाषा से, खेल-खेल में'];
    return [en ? 'Read & write' : 'पढ़ो-लिखो', en ? 'Read it to me, write it for me' : 'पढ़कर सुनाओ, लिखकर दो'];
  };
  const run = (item) => {
    const [kind, id] = item;
    onSpeak?.(itemText(item)[0]);
    if (kind === 'section') return onSection(id);
    if (kind === 'topic') return onTopic(id);
    if (kind === 'photo') return onPhoto();
    if (kind === 'course') return onCourse();
    return onPadho();
  };
  return (
    <section className="mt-2 w-full max-w-3xl" aria-label={en ? 'Services' : 'सेवाएं'}>
      <div className="grid grid-cols-2 gap-3">
        {PILLARS.map((p) => {
          const Icon = p.icon;
          const on = open === p.id;
          return (
            <button key={p.id} type="button" onClick={() => { setOpen(on ? null : p.id); if (!on) onSpeak?.(en ? p.en : p.hi); }} aria-expanded={on} aria-label={en ? p.en : p.hi} aria-describedby={`pil-${p.id}`}
              className={`group flex flex-col items-start gap-2 rounded-[26px] p-4 text-left ring-1 transition duration-200 active:scale-[.98] sm:flex-row sm:items-center sm:gap-4 sm:p-5 ${on ? 'bg-hara-600 text-white ring-hara-600' : 'bg-white text-mitti-700 ring-paper-200 hover:-translate-y-0.5 hover:shadow-md'}`}>
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl sm:h-14 sm:w-14 ${on ? 'bg-white/15 text-white' : TONE_BG[p.tone]}`}><Icon size={26} strokeWidth={1.75} aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-[20px] font-semibold leading-tight sm:text-[22px]">{en ? p.en : p.hi}</span>
                <span id={`pil-${p.id}`} className={`mt-0.5 block text-[13px] leading-snug sm:text-[14px] ${on ? 'text-white/80' : 'text-mitti-500'}`}>{en ? p.subEn : p.subHi}</span>
              </span>
            </button>
          );
        })}
      </div>
      {pillar && (
        <div key={pillar.id} className="rise mt-3 overflow-hidden rounded-[26px] bg-white text-left ring-1 ring-paper-200">
          <ul className="divide-y divide-paper-200">
            {pillar.items.map((item) => {
              const [kind, id] = item;
              const [name, sub] = itemText(item);
              const TopicIcon = TOPIC_ICON[id];
              return (
                <li key={id}>
                  <button type="button" disabled={busy} onClick={() => run(item)} aria-pressed={active === id}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-paper-100 disabled:opacity-60">
                    {kind === 'section' ? <Glyph icon={SECTION_ICON[id]} tone={pillar.tone} size="sm" />
                      : <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${TONE_BG[pillar.tone]}`}>
                          {kind === 'topic' && TopicIcon ? <TopicIcon size={18} strokeWidth={1.75} aria-hidden /> : kind === 'photo' ? <Camera size={18} aria-hidden /> : kind === 'course' ? <Languages size={18} aria-hidden /> : <BookOpenText size={18} aria-hidden />}
                        </span>}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-semibold text-mitti-700">{name}</span>
                      {sub && <span className="block text-[14px] text-mitti-500">{sub}</span>}
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-mitti-500" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
