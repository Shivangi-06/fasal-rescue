// /qr: big QR codes for wherever the app is running, to put on the stage screen.
// One opens the farmer app; the other turns a judge's phone into the harvester
// owner's partner app, so they can hear the job and say "haan" themselves.
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Mark from '../components/Mark.jsx';

function Qr({ url, label, sub, tone }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#2b2b2b', light: '#ffffff' } }).then(setSvg).catch(() => setSvg(''));
  }, [url]);
  return (
    <figure className={`flex flex-col items-center rounded-[32px] p-6 sm:p-8 ${tone}`}>
      <div className="w-full max-w-[22rem] rounded-3xl bg-white p-4 shadow-sm" role="img" aria-label={`QR code: ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
      <figcaption className="mt-5 text-center">
        <span className="block text-2xl font-bold sm:text-3xl">{label}</span>
        <span className="mt-1 block text-lg text-mitti-600">{sub}</span>
        <a href={url} className="mt-2 block break-all text-[15px] text-mitti-500 underline underline-offset-4">{url.replace(/^https?:\/\//, '')}</a>
      </figcaption>
    </figure>
  );
}

export default function QrPage() {
  const origin = window.location.origin;
  const insecure = window.location.protocol !== 'https:' && !/^(localhost|127\.)/.test(window.location.hostname);
  useEffect(() => { document.title = 'Fasal Rescue: scan to try'; }, []);
  return (
    <div className="min-h-screen bg-paper-100 px-5 py-8 text-mitti-700">
      <header className="mx-auto flex max-w-5xl items-center gap-3">
        <Mark size={44} />
        <p className="whitespace-nowrap text-xl font-bold sm:text-2xl">Fasal Rescue</p>
        <a href="/impact" className="ml-auto hidden rounded-full px-4 py-2 font-semibold hover:bg-white sm:block">Impact</a>
        <a href="/" className="ml-auto whitespace-nowrap rounded-full sm:ml-0 bg-mitti-700 px-4 py-2 font-semibold text-white">Open the app</a>
      </header>
      <main className="mx-auto mt-8 max-w-5xl">
        <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl">Scan and try it on your phone</h1>
        <p className="mt-2 text-xl text-mitti-600">फोन से स्कैन कीजिए। बोलिए, और मदद बुक हो जाएगी।</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Qr url={`${origin}/?role=farmer`} label="🧑‍🌾 Be the farmer" sub="किसान बनिए: एक वाक्य बोलिए" tone="bg-hara-100" />
          <Qr url={`${origin}/?role=provider&id=P01`} label="🚜 Be the harvester owner" sub="हार्वेस्टर मालिक बनिए: काम आएगा, “हां” बोलिए" tone="bg-genda-100" />
        </div>
        {insecure && <p className="mt-6 rounded-2xl bg-genda-100 px-4 py-3">Phones only allow the microphone on an https link. Open this page from the hosted https address for the mic to work.</p>}
        <p className="mt-6 text-mitti-500">Providers and bookings are simulated for the demo. The partner app works with buttons too.</p>
      </main>
    </div>
  );
}
