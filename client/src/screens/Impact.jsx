// /impact: live impact numbers for funders, officers and judges.
// Written like a farmer's khata (account book): every line is a count, with how it is counted.
// Numbers come from /api/impact, which carries no names, phones or villages.
import { useEffect, useState } from 'react';
import Mark from '../components/Mark.jsx';
import { api } from '../api.js';

const LANG = { hi: 'हिन्दी', en: 'English', bn: 'বাংলা', mr: 'मराठी', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ' };
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const num = (n) => Number(n || 0).toLocaleString('en-IN');

const LINES = [
  { key: 'rescues', hi: 'फसल बचाव बुक हुए', en: 'Harvest rescues booked', show: (m) => num(m.rescues), sub: (m) => `${num(m.acres)} acres of standing crop` },
  { key: 'claims', hi: 'बीमा क्लेम 72 घंटे में', en: 'Crop-insurance claims prepared', show: (m) => num(m.claims), sub: (m) => `${num(m.claimsInTime)} started inside the 72-hour window` },
  { key: 'rupees', hi: 'ठगी से बचाए पैसे', en: 'Rupees flagged before loss', show: (m) => inr(m.rupees), sub: () => 'Short bills plus sales below MSP' },
  { key: 'fraud', hi: 'धोखे पकड़े', en: 'Scams caught', show: (m) => num(m.fraud), sub: () => 'Red or amber, with 1930 to call' },
  { key: 'arzi', hi: 'अर्ज़ियाँ लिखी गईं', en: 'Applications written', show: (m) => num(m.arzi), sub: () => 'PM-Kisan, power, ration, land, water' },
  { key: 'health', hi: 'सेहत की सलाह', en: 'Health questions triaged', show: (m) => num(m.health), sub: (m) => `${num(m.health108)} sent straight to 108` },
  { key: 'lessons', hi: 'सीखने के पाठ', en: 'Lessons opened', show: (m) => num(m.lessons), sub: () => 'Counting, insurance, spraying, fraud, PM-Kisan' },
  { key: 'khata', hi: 'खाते की बातें', en: 'Account-book entries', show: (m) => num(m.khata), sub: () => 'Sales and costs, said aloud' },
];

export default function Impact() {
  const [m, setM] = useState(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    document.title = 'Fasal Rescue: impact';
    let alive = true;
    const load = () => api.impact().then((d) => { if (alive) { setM(d); setErr(false); } }).catch(() => alive && setErr(true));
    load();
    const id = setInterval(load, 10000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const langs = m ? Object.entries(m.languages).sort((a, b) => b[1] - a[1]) : [];
  const top = langs[0]?.[1] || 1;

  return (
    <div className="min-h-screen bg-paper-100 px-5 py-8 text-mitti-700">
      <header className="mx-auto flex max-w-5xl items-center gap-3">
        <Mark size={44} />
        <p className="whitespace-nowrap text-xl font-bold sm:text-2xl">Fasal Rescue</p>
        <a href="/story" className="ml-auto hidden rounded-full px-4 py-2 font-semibold hover:bg-white sm:block">Story</a>
        <a href="/qr" className="hidden rounded-full px-4 py-2 font-semibold hover:bg-white sm:block">Scan to try</a>
        <a href="/" className="ml-auto whitespace-nowrap rounded-full sm:ml-0 bg-mitti-700 px-4 py-2 font-semibold text-white">Open the app</a>
      </header>

      <main className="mx-auto mt-8 max-w-5xl">
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">हिसाब: कितने किसानों का काम बना</h1>
        <p className="mt-2 max-w-2xl text-xl text-mitti-600">
          The impact ledger. Counted live from this server, refreshed every 10 seconds, with no names, phone numbers or villages in it.
        </p>

        {err && !m && <p className="mt-8 rounded-3xl bg-kumkum-100 p-5 text-lg">The server is not answering. Start it, then reload this page.</p>}

        {m && (
          <>
            <section aria-label="Impact ledger" className="mt-8 overflow-hidden rounded-[32px] bg-white shadow-sm ring-1 ring-paper-200">
              <div className="flex items-baseline justify-between gap-4 bg-hara-100 px-6 py-5 sm:px-8">
                <p className="text-2xl font-bold sm:text-3xl">{num(m.farmers)} किसान · farmers helped</p>
                <p className="text-right text-[15px] text-mitti-600">last {m.windowDays} days{m.mitra ? ` · ${num(m.mitra)} via Kisan Mitra` : ''}</p>
              </div>
              <ol>
                {LINES.map((l) => (
                  <li key={l.key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-t border-paper-200 px-6 py-4 sm:grid-cols-[1.2fr_1fr_auto] sm:px-8">
                    <span>
                      <span className="block text-xl font-semibold">{l.hi}</span>
                      <span className="block text-[15px] text-mitti-500">{l.en}</span>
                    </span>
                    <span className="hidden text-[15px] text-mitti-600 sm:block">{l.sub(m)}</span>
                    <span className="text-right font-display text-3xl font-bold tabular-nums sm:text-4xl">{l.show(m)}</span>
                    <span className="col-span-2 mt-1 text-[14px] text-mitti-600 sm:hidden">{l.sub(m)}</span>
                  </li>
                ))}
              </ol>
            </section>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <section className="rounded-[32px] bg-white p-6 shadow-sm ring-1 ring-paper-200 sm:p-8">
                <h2 className="text-2xl font-bold">भाषाएँ · Languages spoken</h2>
                {langs.length === 0 && <p className="mt-3 text-mitti-500">No one has spoken yet.</p>}
                <ul className="mt-4 space-y-2.5">
                  {langs.map(([code, n]) => (
                    <li key={code} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3">
                      <span className="text-lg">{LANG[code] || code}</span>
                      <span className="h-3 rounded-full bg-paper-200"><span className="block h-3 rounded-full bg-hara-600" style={{ width: `${(n / top) * 100}%` }} /></span>
                      <span className="text-right tabular-nums">{n}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="rounded-[32px] bg-lilac-100 p-6 sm:p-8">
                <h2 className="text-2xl font-bold">Spoken through Wispr Flow</h2>
                <p className="mt-3 font-display text-6xl font-bold tabular-nums text-lilac-600">{m.wisprShare}%</p>
                <p className="mt-2 text-lg text-mitti-600">{num(m.wisprMessages)} of {num(m.messages)} spoken messages came in through Wispr Flow mode.</p>
              </section>
            </div>

            <details className="mt-5 rounded-[32px] bg-white p-6 ring-1 ring-paper-200 sm:p-8">
              <summary className="cursor-pointer text-xl font-bold">How each number is counted</summary>
              <dl className="mt-4 grid gap-3 text-[16px]">
                {Object.entries(m.definitions).map(([k, v]) => (
                  <div key={k} className="grid gap-1 sm:grid-cols-[10rem_1fr]">
                    <dt className="font-semibold">{k}</dt>
                    <dd className="text-mitti-600">{v}</dd>
                  </div>
                ))}
              </dl>
            </details>

            <p className="mt-5 rounded-3xl bg-genda-100 p-5 text-[17px] leading-relaxed">
              Honest note: today these counts include demo and test conversations. Real numbers begin with the first district pilot.
              Conversations are erased after {m.windowDays} days, and any farmer can say “मेरा डेटा मिटाओ” to erase theirs at once.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
