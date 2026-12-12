// /story: one day in Kanke, told as a story. Three people (Sunil the farmer, Ramesh the
// harvester owner, Meena the Kisan Mitra) and every feature of Bolo Kisan, scene by scene.
// Each scene plays its animation once when it scrolls into view.
import { useEffect, useRef, useState } from 'react';
import { FarmerFigure, MitraFigure } from '../components/Farmer.jsx';
import Mark from '../components/Mark.jsx';
import { BellRing, Check, CloudRain, Mic, Phone as PhoneIcon, ShieldAlert, Star, Tractor, Volume2, Flame, Camera, FileText, Landmark } from 'lucide-react';

const GITHUB = 'https://github.com/Shivangi-06/fasal-rescue';
const VIDEO = 'https://youtu.be/7CPKVCHoaFg';

function useInView(ref, threshold = 0.3) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    if (!('IntersectionObserver' in window)) { setSeen(true); return undefined; }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen, threshold]);
  return seen;
}

/** one scene: time, title, a few lines, and its animated picture */
function Scene({ id, time, title, children, art, tint = 'bg-paper-100', flip = false, dark = false }) {
  const ref = useRef(null);
  const seen = useInView(ref);
  return (
    <section id={id} ref={ref} className={`st ${seen ? 'in' : ''} ${tint} ${dark ? 'text-white' : 'text-mitti-700'} px-5 py-16 sm:py-24`}>
      <div className={`mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-2 ${flip ? 'md:[&>*:first-child]:order-2' : ''}`}>
        <div className="st-up">
          <p className={`text-[15px] font-semibold ${dark ? 'text-genda-100' : 'text-hara-700'}`}>{time}</p>
          <h2 className="font-display mt-1 text-[2rem] font-semibold leading-tight sm:text-[2.6rem]">{title}</h2>
          <div className={`mt-4 space-y-3 text-[17px] leading-relaxed ${dark ? 'text-white/85' : 'text-mitti-600'}`}>{children}</div>
        </div>
        <div className="relative min-h-[300px]">{art}</div>
      </div>
    </section>
  );
}

const d = (s) => ({ '--d': `${s}s` });
const Bubble = ({ who = 'them', children, delay = 0, className = '' }) => (
  <p style={d(delay)} className={`st-pop w-fit max-w-[18rem] rounded-2xl px-4 py-2.5 text-[15px] leading-snug shadow-sm ${who === 'me' ? 'ml-auto rounded-br-md bg-hara-600 text-white' : 'rounded-bl-md bg-white text-mitti-700 ring-1 ring-paper-200'} ${className}`}>{children}</p>
);
const Phone = ({ children, className = '', label }) => (
  <div className={`w-56 rounded-[30px] bg-mitti-700 p-2 shadow-xl ${className}`}>
    <div className="min-h-[240px] rounded-[24px] bg-paper-100 p-3 sm:min-h-[300px]">
      {label && <p className="mb-2 text-center text-[11px] font-semibold text-mitti-500">{label}</p>}
      {children}
    </div>
  </div>
);
const Wheat = ({ n = 18, storm = false }) => (
  <div className="absolute inset-x-0 bottom-0 flex h-28 items-end justify-around overflow-hidden" aria-hidden>
    {Array.from({ length: n }, (_, i) => (
      <span key={i} className={`st-sway block w-1.5 rounded-t-full ${storm ? 'bg-genda-600' : 'bg-genda-500'}`} style={{ height: `${60 + ((i * 37) % 45)}%`, animationDelay: `${-(i % 5) * 0.4}s` }} />
    ))}
  </div>
);

const CAST = [
  { who: 'Sunil', role: 'Farmer · 2 acres of wheat', line: 'Speaks Hindi. Types slowly. Has one evening before the rain.', fig: <FarmerFigure size={96} /> },
  { who: 'Ramesh Mahto', role: 'Seva Saathi · harvester owner', line: 'Looking for work nearby. Answers jobs by voice.', fig: <FarmerFigure size={96} turban={['#5d8fb0', '#8fb3cc']} gamcha="#d9a441" kurta="#e7eef2" /> },
  { who: 'Meena', role: 'Kisan Mitra · village helper', line: 'Helps forty families with bookings, letters and schemes.', fig: <MitraFigure size={96} /> },
];

export default function Story() {
  useEffect(() => { document.title = 'Bolo Kisan · a day in Kanke'; }, []);
  const heroRef = useRef(null);
  const heroIn = useInView(heroRef, 0.1);
  return (
    <div className="bg-paper-100">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <a href="/" className="flex items-center gap-2 text-lg font-semibold text-mitti-700"><Mark size={32} /> Bolo Kisan</a>
        <a href="/start" className="rounded-full bg-hara-600 px-4 py-2 text-[15px] font-semibold text-white hover:bg-hara-700">Try the app</a>
      </header>

      {/* the cast */}
      <section ref={heroRef} className={`st ${heroIn ? 'in' : ''} px-5 pb-16 pt-8 text-center sm:pb-24`}>
        <p className="st-up text-[15px] font-semibold text-hara-700">बोलो किसान · a story in ten scenes</p>
        <h1 className="st-up font-display mx-auto mt-2 max-w-3xl text-[2.6rem] font-semibold leading-[1.05] text-mitti-700 sm:text-[4rem]" style={d(0.1)}>One village. One day.<br />Three people. One voice.</h1>
        <p className="st-up mx-auto mt-4 max-w-xl text-[18px] text-mitti-600" style={d(0.2)}>Follow Sunil, Ramesh and Meena through a day in Kanke, Jharkhand, and see everything Bolo Kisan does, built with Wispr Flow.</p>
        <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
          {CAST.map((c, i) => (
            <div key={c.who} style={d(0.35 + i * 0.18)} className="st-pop flex flex-col items-center rounded-[28px] bg-white p-5 ring-1 ring-paper-200">
              <div className="farmer-bob">{c.fig}</div>
              <p className="mt-2 text-[20px] font-semibold text-mitti-700">{c.who}</p>
              <p className="text-[14px] font-semibold text-hara-700">{c.role}</p>
              <p className="mt-1 text-[15px] text-mitti-500">{c.line}</p>
            </div>
          ))}
        </div>
        <a href="#s1" className="st-up mt-10 inline-block text-[16px] font-semibold text-hara-700 underline underline-offset-4" style={d(1)}>Begin the story ↓</a>
      </section>

      <Scene id="s1" time="6:00 PM · Sunil's field" title="Rain tomorrow. The wheat is still standing." tint="bg-[#e9e4dc]"
        art={(
          <div className="relative h-[320px] overflow-hidden rounded-[32px] bg-gradient-to-b from-[#9aa3ad] to-[#d9d3c6]">
            <div className="st-drift absolute left-6 top-6 h-16 w-48 rounded-full bg-[#6b7280]" style={d(0.2)} />
            <div className="st-drift absolute right-4 top-14 h-14 w-40 rounded-full bg-[#5b6470]" style={d(0.5)} />
            <Wheat storm />
            <div className="absolute bottom-6 left-6"><FarmerFigure size={80} /></div>
            <div className="st-pop absolute right-5 top-28 w-52 rounded-2xl bg-white p-3 shadow-lg" style={d(1)}>
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-kumkum-600"><BellRing size={14} className="st-ring" /> Weather alert</p>
              <p className="mt-1 text-[17px] font-semibold text-mitti-700">कल सुबह भारी बारिश</p>
            </div>
          </div>
        )}>
        <p>Sunil has four months of work on two acres. The forecast says heavy rain at dawn.</p>
        <p>He needs a harvester and four workers by morning. Every app he knows wants typing, English and forms.</p>
      </Scene>

      <Scene id="s2" time="6:04 PM · First time in the app" title="No password. Just his language and his name." flip
        art={(
          <div className="flex justify-center">
            <Phone label="Bolo Kisan">
              <div className="grid grid-cols-2 gap-1.5">
                {['हिन्दी', 'English', 'বাংলা', 'தமிழ்'].map((l, i) => (
                  <span key={l} style={d(0.2 + i * 0.1)} className={`st-pop rounded-xl px-2 py-2 text-center text-[13px] font-semibold ${i === 0 ? 'bg-hara-600 text-white' : 'bg-white ring-1 ring-paper-200'}`}>{l}</span>
                ))}
              </div>
              <div className="st-pop mt-3 flex items-end gap-1" style={d(0.9)}>
                <FarmerFigure size={54} />
                <span className="mb-5 rounded-xl bg-white px-2 py-1 text-[13px] font-semibold text-hara-800 ring-1 ring-paper-200">नमस्ते, सुनील जी!</span>
              </div>
              <p className="st-pop mt-3 text-center text-[12px] text-mitti-500" style={d(1.3)}>बस बोलिए · या तस्वीर दबाइए · पहले पक्का, फिर काम</p>
              <span className="st-pop mx-auto mt-3 grid h-14 w-14 place-items-center rounded-full bg-hara-600 text-white" style={d(1.6)}><Mic size={24} /></span>
            </Phone>
          </div>
        )}>
        <p>He picks हिन्दी, says his name and village. Each step reads itself aloud, so he does not need to read.</p>
        <p>A four-card tour shows him how it works: just speak, or tap a picture, and the app checks before it acts. He chooses <b>Wispr Flow</b> as his voice.</p>
      </Scene>

      <Scene id="s3" time="6:06 PM · He just speaks" title="He talks like he talks. Wispr Flow writes it clean." tint="bg-lilac-100"
        art={(
          <div className="relative rounded-[32px] bg-white p-5 ring-1 ring-paper-200">
            <div className="flex items-end gap-3">
              <FarmerFigure size={78} />
              <div className="mb-6 flex-1">
                <span className="st-pop inline-flex items-center gap-1.5 rounded-full bg-lilac-600 px-3 py-1 text-[12px] font-semibold text-white" style={d(0.1)}><span className="h-2 w-2 animate-pulse rounded-full bg-white" /> Wispr Flow is listening</span>
                <p className="st-strike mt-2 text-[14px] italic text-mitti-500" style={d(0.5)}>“Umm… haan, toh kal subah baarish aa rahi hai na, toh mere do acre gehun, nahi nahi, haan do acre, uske liye harvester chahiye, aur, uh, chaar mazdoor bhi…”</p>
              </div>
            </div>
            <p className="st-up mt-3 rounded-2xl bg-hara-600 px-4 py-3 text-[16px] font-medium text-white" style={d(2)}>कल सुबह बारिश है। दो एकड़ गेहूं के लिए हार्वेस्टर और चार मज़दूर चाहिए, गांव कांके।</p>
            <p className="st-pop mt-2 text-right text-[12px] font-semibold text-lilac-600" style={d(2.4)}>🟣 Spoken through Wispr Flow · sent by itself</p>
          </div>
        )}>
        <p>He holds Ctrl + Win on the laptop, or taps the Flow bubble on his phone, and speaks the way he speaks: pauses, “umm”, a correction halfway.</p>
        <p>Wispr Flow turns it into one clean sentence and the app sends it on its own. No buttons to find.</p>
      </Scene>

      <Scene id="s4" time="6:06 PM · Bolo Kisan understands" title="One sentence fills six fields." flip
        art={(
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {[['🌾 गेहूं', 'bg-hara-100'], ['📏 2 एकड़', 'bg-paper-200'], ['🌧️ कल सुबह', 'bg-kumkum-100'], ['🚜 हार्वेस्टर', 'bg-genda-100'], ['👷 4 मज़दूर', 'bg-sky-100'], ['📍 कांके', 'bg-lilac-100']].map(([t, c], i) => (
                <span key={t} style={d(0.2 + i * 0.18)} className={`st-pop rounded-full px-4 py-2 text-[16px] font-semibold text-mitti-700 ${c}`}>{t}</span>
              ))}
            </div>
            <Bubble delay={1.5}><Volume2 size={14} className="mr-1 inline text-hara-700" />गेहूं, 2 एकड़, कल सुबह तक, हार्वेस्टर और 4 मज़दूर, कांके। सही है?</Bubble>
            <Bubble who="me" delay={2.3}><Check size={14} className="mr-1 inline" />हां, सही है</Bubble>
          </div>
        )}>
        <p>Our own language rules, in 10 Indian languages, pull out the crop, land, deadline, machine, workers and village. They work even with no AI.</p>
        <p>Before anything is booked, it reads it all back and waits for “हां”. One word fixes one mistake.</p>
      </Scene>

      <Scene id="s5" time="6:08 PM · Ramesh's phone rings" title="The harvester owner says yes by voice." tint="bg-genda-100"
        art={(
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Phone label="Ramesh · Seva Saathi app" className="st-left">
              <div className="st-pop rounded-2xl bg-white p-3 ring-1 ring-paper-200" style={d(0.4)}>
                <p className="text-[11px] font-bold text-kumkum-600">नया काम · 1.2 km</p>
                <p className="text-[15px] font-semibold">गेहूं · 2 एकड़ · कांके</p>
                <p className="text-[13px] text-mitti-500">कल सुबह 6 बजे तक · ₹4,400</p>
              </div>
              <div className="mt-3 flex items-end gap-1">
                <FarmerFigure size={46} turban={['#5d8fb0', '#8fb3cc']} gamcha="#d9a441" kurta="#e7eef2" />
                <span className="st-pop mb-4 rounded-xl bg-lilac-600 px-2 py-1 text-[12px] font-semibold text-white" style={d(1.2)}>🟣 “हां, आ जाऊंगा”</span>
              </div>
            </Phone>
            <div className="st-pop text-3xl text-mitti-500" style={d(1.6)}><span className="sm:hidden">↓</span><span className="hidden sm:inline">→</span></div>
            <Phone label="Sunil" className="st-right">
              <div className="st-pop mt-6 rounded-2xl bg-hara-600 p-3 text-white" style={d(1.9)}>
                <p className="flex items-center gap-1 text-[13px] font-semibold"><Check size={14} /> Ramesh ji accepted</p>
                <p className="text-[20px] font-bold">₹4,400</p>
                <p className="text-[12px] text-white/85">Arrives in 30 min · 4 workers too</p>
              </div>
            </Phone>
          </div>
        )}>
        <p>The app ranks nearby harvesters and labour teams by distance, availability and price, then sends the job to Ramesh's own phone, in Hindi.</p>
        <p>Ramesh answers by voice. Sunil sees it accepted, live. If anyone cancels, a backup is offered at once.</p>
      </Scene>

      <Scene id="s6" time="5:30 AM · Next morning" title="The last row is in. Then the rain." flip tint="bg-[#dfe7df]"
        art={(
          <div className="relative h-[320px] overflow-hidden rounded-[32px] bg-gradient-to-b from-[#f3d9b1] to-[#f6efe2]">
            <div className="st-fade absolute right-6 top-6 h-20 w-20 rounded-full bg-genda-500" style={d(0)} />
            <div className="absolute inset-x-0 bottom-20 h-1 border-b-2 border-dashed border-mitti-500/40" />
            <span className="st-drive absolute bottom-20 left-0 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[14px] font-semibold text-mitti-700 shadow" style={d(0.3)}><Tractor size={20} className="text-hara-700" /> Ramesh's harvester</span>
            <Wheat n={14} />
            <div className="st-fade absolute inset-0 bg-[#6b7280]/40" style={d(2.4)} />
            <div className="st-rain absolute inset-0" style={d(2.6)} aria-hidden>{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s` }} />)}</div>
            <span className="st-stamp absolute left-1/2 top-1/3 -translate-x-1/2 rounded-2xl bg-hara-600 px-5 py-3 text-[20px] font-bold text-white shadow-lg" style={d(2.9)}><Check size={20} className="mr-1 inline" />फसल बच गई</span>
          </div>
        )}>
        <p>A tracker shows the harvester on its way. By 9 AM the wheat is cut and covered.</p>
        <p>The rain comes at ten. Four months of work, saved by one sentence.</p>
      </Scene>

      <Scene id="s7" time="11:00 AM · A message, a trader, a photo" title="Nobody can fool Sunil now."
        art={(
          <div className="space-y-3">
            <div>
              <Bubble delay={0.2}>📩 “Your PM-Kisan account will be blocked. Share OTP now.”</Bubble>
              <span className="st-stamp ml-auto mt-1 block w-fit rotate-3 rounded-xl border-4 border-kumkum-600 bg-white px-3 py-1 text-[18px] font-black text-kumkum-600" style={d(0.9)}><ShieldAlert size={16} className="mr-1 inline" />धोखा · 1930</span>
            </div>
            <div>
              <Bubble delay={1.4}>🧑‍💼 “गेहूं ₹2,000 क्विंटल, ले लो।”</Bubble>
              <span className="st-stamp ml-auto mt-1 block w-fit rounded-xl bg-hara-600 px-3 py-1.5 text-[15px] font-bold text-white" style={d(2)}>MSP ₹2,585 · कम मत बेचो</span>
            </div>
            <div className="st-pop flex items-center gap-2 rounded-2xl bg-white p-3 text-[14px] ring-1 ring-paper-200" style={d(2.6)}><Camera size={18} className="text-hara-700" /> A photo of an SMS he can't read: the phone reads it out and warns him. Works with no AI key.</div>
          </div>
        )}>
        <p>A scam message asks for his OTP. Bolo Kisan marks it as fraud and gives the 1930 helpline.</p>
        <p>A trader offers ₹2,000 a quintal. The app tells him the support price is ₹2,585.</p>
      </Scene>

      <Scene id="s8" time="2:00 PM · Meena's desk" title="One Kisan Mitra, forty families, one voice." flip tint="bg-lilac-100"
        art={(
          <div className="flex items-end gap-3">
            <div className="shrink-0"><MitraFigure size={96} /></div>
            <div className="flex-1 space-y-2">
              {['सुनीता देवी · 2 एकड़ गेहूं · 4 मज़दूर', 'रमेश जी · 3 एकड़ धान · हार्वेस्टर', 'बिरसा जी · पीएम-किसान अर्ज़ी'].map((t, i) => (
                <p key={t} style={d(0.3 + i * 0.35)} className="st-pop flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[14px] ring-1 ring-paper-200"><Check size={15} className="text-hara-700" />{t}</p>
              ))}
              <div className="st-pop rounded-xl bg-white p-3 ring-1 ring-paper-200" style={d(1.5)}>
                <p className="flex items-center gap-1 text-[12px] font-bold text-mitti-500"><FileText size={13} /> अर्ज़ी तैयार</p>
                <p className="st-type text-[13px] text-mitti-700" style={d(1.8)}>सेवा में, जिला कृषि अधिकारी, रांची…</p>
              </div>
              <p className="st-pop flex items-center gap-2 rounded-xl bg-genda-100 px-3 py-2 text-[14px] font-semibold" style={d(2.6)}><Landmark size={15} /> 4 schemes found for Birsa ji, age 64</p>
            </div>
          </div>
        )}>
        <p>Meena speaks one sentence for many farmers and Bolo Kisan books each of them. She dictates a problem and gets a full application, addressed to the right office.</p>
        <p>Yojana Mitra finds the schemes each family is owed, the papers they need, and where to go.</p>
      </Scene>

      <Scene id="s9" time="8:00 PM · After dinner" title="Sunil plays, and learns the words for the mandi."
        art={(
          <div className="flex flex-col items-center gap-4">
            <div className="st-flip relative h-36 w-56" style={d(0.3)}>
              <div className="st-face absolute inset-0 grid place-items-center rounded-3xl bg-white text-[28px] font-bold ring-1 ring-paper-200">🥔 आलू</div>
              <div className="st-back absolute inset-0 grid place-items-center rounded-3xl bg-hara-600 text-[28px] font-bold text-white">potato</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="st-pop rounded-full bg-white px-4 py-1.5 text-[18px] font-bold text-genda-600 ring-1 ring-paper-200" style={d(1.4)}>+10 XP</span>
              <span className="st-pop flex items-center gap-1 text-[18px] font-bold text-genda-600" style={d(1.7)}><Flame size={20} className="g-flame" /> 5</span>
            </div>
            <div className="flex gap-1 text-genda-500">{[0, 1, 2].map((k) => <Star key={k} size={34} fill="currentColor" className="st-pop" style={d(2 + k * 0.2)} />)}</div>
          </div>
        )}>
        <p>“खेलो और सीखो”: short games with pictures and sound. English or Hindi taught from his own language, with the words he needs at the bank, the mandi and the doctor.</p>
        <p>Spray safety, PM-Kisan, crop insurance and fraud, as quick lessons with hearts, streaks and stars.</p>
      </Scene>

      <Scene id="s10" time="Everywhere" title="In his language. And in 96 others." tint="bg-mitti-700" dark
        art={(
          <div className="overflow-hidden rounded-[32px] bg-white/5 py-8">
            {[0, 1].map((row) => (
              <div key={row} className={`st-marquee ${row ? 'st-marquee-r' : ''} flex gap-3 whitespace-nowrap py-2 text-[22px] font-semibold`}>
                {[...Array(2)].flatMap((_, k) => ['नमस्ते', 'வணக்கம்', 'నమస్కారం', 'নমস্কার', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'નમસ્તે', 'ನಮಸ್ಕಾರ', 'ନମସ୍କାର', 'नमस्कार', 'Hello', 'السلام علیکم', 'നമസ്കാരം', 'Habari', 'Bonjour'].map((w) => <span key={`${k}${w}`} className="rounded-full bg-white/10 px-4 py-2">{w}</span>))}
              </div>
            ))}
            <p className="mt-6 text-center text-[16px] text-genda-100">10 Indian languages understood directly · all 97 Wispr Flow languages through translation</p>
          </div>
        )}>
        <p>A Malayalam, Urdu or Swahili speaker gets the full app: he speaks his language, Bolo Kisan works in the background, and he hears the answer in his own words.</p>
        <p>Only text is kept, never audio. “मेरा डेटा मिटाओ” erases it.</p>
      </Scene>

      {/* how it grew + try it */}
      <section className="px-5 py-20 text-center text-mitti-700">
        <h2 className="font-display text-[2rem] font-semibold sm:text-[2.6rem]">It began as one rescue before the rain.</h2>
        <div className="mx-auto mt-8 grid max-w-4xl gap-3 text-left sm:grid-cols-3">
          {[
            ['Fasal Rescue', 'One farmer, one storm: book a harvester and workers by voice.'],
            ['Helpers joined', 'Machine owners answer by voice; Kisan Mitras book and write for many.'],
            ['Bolo Kisan', 'Eight services, games, schemes and fraud checks, in 97 languages.'],
          ].map(([h, t], i) => (
            <div key={h} className="rounded-[24px] bg-white p-5 ring-1 ring-paper-200">
              <p className="text-[13px] font-bold text-hara-700">Step {i + 1}</p>
              <p className="mt-1 text-[19px] font-semibold">{h}</p>
              <p className="mt-1 text-[15px] text-mitti-500">{t}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <a href="/start" className="rounded-full bg-hara-600 px-6 py-3.5 text-[17px] font-semibold text-white shadow-lg shadow-hara-900/10 hover:bg-hara-700">Try it as Sunil</a>
          <a href="/?role=provider" className="rounded-full bg-white px-6 py-3.5 text-[17px] font-semibold ring-1 ring-paper-200 hover:ring-hara-500">Be Ramesh · Seva Saathi</a>
          <a href="/?role=mitra" className="rounded-full bg-white px-6 py-3.5 text-[17px] font-semibold ring-1 ring-paper-200 hover:ring-hara-500">Be Meena · Kisan Mitra</a>
        </div>
        <p className="mt-6 text-[15px]"><a href={VIDEO} className="font-semibold text-hara-700 underline underline-offset-4">Watch the demo</a> · <a href={GITHUB} className="font-semibold text-hara-700 underline underline-offset-4">Code on GitHub</a></p>
        <p className="mx-auto mt-8 max-w-2xl text-[13px] text-mitti-500">Sunil, Ramesh and Meena are story characters. Providers, prices and bookings in the demo are simulated; scheme amounts and support prices are from official sources.</p>
      </section>
    </div>
  );
}
