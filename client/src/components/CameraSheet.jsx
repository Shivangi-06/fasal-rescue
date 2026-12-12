// The camera, on a phone or a laptop: live preview, one big button to click the photo,
// or pick one from the gallery / files. Falls back to the file picker if the camera
// is blocked or missing.
import { useCallback, useEffect, useRef, useState } from 'react';

const TXT = {
  hi: { title: 'फोटो खींचिए', hint: 'फसल, पत्ता, कीड़ा, बिल, नोटिस या मैसेज: कुछ भी', snap: 'फोटो लो', pick: 'गैलरी से चुनें', flip: 'कैमरा बदलें', close: 'बंद करें', noCam: 'कैमरा नहीं खुला। नीचे से फोटो चुनिए, या ब्राउज़र में कैमरा की इजाज़त दीजिए।' },
  en: { title: 'Take a photo', hint: 'Crop, leaf, pest, bill, notice or message: anything', snap: 'Take photo', pick: 'Choose from files', flip: 'Switch camera', close: 'Close', noCam: 'The camera did not open. Choose a photo below, or allow camera access in the browser.' },
};

export default function CameraSheet({ lang, onFile, onClose }) {
  const t = lang === 'en' ? TXT.en : TXT.hi;
  const video = useRef(null);
  const file = useRef(null);
  const stream = useRef(null);
  const [facing, setFacing] = useState('environment');
  const [state, setState] = useState('starting'); // starting | live | failed
  const [cams, setCams] = useState(0);

  const stop = () => { stream.current?.getTracks().forEach((tr) => tr.stop()); stream.current = null; };

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setState('failed'); return; }
      try {
        stop();
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
        if (!alive) { s.getTracks().forEach((tr) => tr.stop()); return; }
        stream.current = s;
        if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
        setState('live');
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (alive) setCams(devices.filter((d) => d.kind === 'videoinput').length);
      } catch {
        if (alive) setState('failed');
      }
    })();
    return () => { alive = false; };
  }, [facing]);

  useEffect(() => () => stop(), []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const snap = useCallback(() => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob((blob) => {
      if (!blob) return;
      stop();
      onFile(new File([blob], 'camera.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.9);
  }, [onFile]);

  const picked = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) { stop(); onFile(f); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={t.title}>
      <div className="flex max-h-[100dvh] w-full max-w-2xl flex-col overflow-y-auto rounded-t-[32px] bg-paper-100 shadow-2xl sm:max-h-[92dvh] sm:rounded-[32px]">
        <div className="flex items-center gap-3 px-5 pb-3 pt-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold text-mitti-700">📷 {t.title}</h2>
            <p className="text-[15px] text-mitti-500">{t.hint}</p>
          </div>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-white text-xl text-mitti-600 ring-1 ring-paper-200 hover:bg-paper-200" aria-label={t.close}>✕</button>
        </div>

        <div className="relative mx-5 aspect-[4/3] max-h-[52dvh] shrink overflow-hidden rounded-3xl bg-mitti-700">
          <video ref={video} playsInline muted className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''} ${state === 'live' ? '' : 'opacity-0'}`} />
          {state === 'starting' && <div className="absolute inset-0 grid place-items-center text-white"><div className="eq"><span /><span /><span /><span /></div></div>}
          {state === 'failed' && <p className="absolute inset-0 grid place-items-center p-6 text-center text-lg text-white">{t.noCam}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <button type="button" onClick={() => file.current?.click()} className="rounded-full bg-white px-4 py-3 text-[16px] font-semibold text-mitti-700 ring-1 ring-paper-200 hover:bg-paper-200">🖼️ {t.pick}</button>
          <button type="button" onClick={snap} disabled={state !== 'live'} aria-label={t.snap}
            className="grid h-20 w-20 place-items-center rounded-full bg-hara-600 text-3xl text-white shadow-lg ring-4 ring-hara-100 transition active:scale-95 disabled:opacity-40">📸</button>
          {cams > 1
            ? <button type="button" onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))} className="rounded-full bg-white px-4 py-3 text-[16px] font-semibold text-mitti-700 ring-1 ring-paper-200 hover:bg-paper-200">🔄 {t.flip}</button>
            : <span className="w-[7.5rem]" aria-hidden />}
        </div>
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={picked} />
      </div>
    </div>
  );
}
