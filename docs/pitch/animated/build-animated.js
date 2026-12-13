// Bolo Kisan finale pitch deck (6 main slides + 2 backup), built with pptxgenjs.
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const Lu = require('react-icons/lu');
const { applyTheme } = require('/root/.claude/skills/synced/0b8a3094-3e5d-49e0-9709-2465360b55f4_915362ae-b9aa-41bd-94c7-7aab899fe494/pptx/scripts/apply_theme.js');

const A = '/home/claude/deck/assets/';
const HEX = { green: '174C36', ivory: 'F8F5E8', gold: 'E4B34F', sage: 'A8C29D', earth: '39372D', red: 'B4412E', lilac: '6D4AFF', white: 'FFFFFF', deep: '0F3325', mist: 'E3EBDD' };
const THEME = {
  name: 'Bolo Kisan', headFontFace: 'Calibri', bodyFontFace: 'Calibri',
  colors: { dk1: HEX.earth, lt1: HEX.white, dk2: HEX.green, lt2: HEX.ivory, accent1: HEX.green, accent2: HEX.gold, accent3: HEX.sage, accent4: HEX.earth, accent5: HEX.red, accent6: HEX.lilac, hlink: HEX.green, folHlink: HEX.earth },
};
const HI = 'Nirmala UI';

async function icon(name, color, px = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Lu[name], { color: '#' + color, size: px, strokeWidth: 2 }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
  pres.title = 'Bolo Kisan · Finale pitch'; pres.author = 'Shivangi Kumari'; pres.company = 'Bolo Kisan';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;

  pres.defineSlideMaster({ title: 'LIGHT', background: { color: C.background2 },
    objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.38, w: 12.1, h: 0.85, fontSize: 34, bold: true, color: C.text2, valign: 'middle', align: 'left', margin: 0 }, text: '' } }],
    slideNumber: { x: 12.3, y: 7.05, w: 0.5, h: 0.3, fontSize: 10, color: C.text1, align: 'right' } });
  pres.defineSlideMaster({ title: 'DARK', background: { color: C.text2 },
    objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.38, w: 12.1, h: 0.95, fontSize: 30, bold: true, color: C.background1, valign: 'middle', align: 'left', margin: 0 }, text: '' } }],
    slideNumber: { x: 12.3, y: 7.05, w: 0.5, h: 0.3, fontSize: 10, color: C.accent3, align: 'right' } });
  pres.defineSlideMaster({ title: 'HERO', background: { color: C.text2 }, objects: [] });

  const SL = []; const _add = pres.addSlide.bind(pres);
  pres.addSlide = (o) => { const sl = _add(o); SL.push([sl, o.masterName]); return sl; };
  const ic = {};
  for (const [k, n, c] of [['lang', 'LuLanguages', HEX.gold], ['scatter', 'LuSplit', HEX.gold], ['clock', 'LuClock', HEX.gold], ['gov', 'LuLandmark', HEX.gold],
    ['wheat', 'LuWheat', HEX.white], ['rupee', 'LuIndianRupee', HEX.white], ['help', 'LuHandHeart', HEX.white], ['learn', 'LuGraduationCap', HEX.white],
    ['check', 'LuCircleCheck', HEX.gold], ['checkG', 'LuCircleCheck', HEX.green], ['mic', 'LuMic', HEX.green], ['warn', 'LuTriangleAlert', HEX.red],
    ['shield', 'LuShieldCheck', HEX.green], ['search', 'LuSearch', HEX.gold], ['rain', 'LuCloudRain', HEX.white], ['phone', 'LuPhoneCall', HEX.green], ['users', 'LuUsers', HEX.green]]) ic[k] = await icon(n, c);

  const text = (s, t, o) => s.addText(t, { isTextBox: true, margin: 0, ...o });
  const card = (s, x, y, w, h, fill, extra = {}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: fill, width: 0 }, ...extra });
  const soft = () => ({ type: 'outer', color: '0F3325', blur: 10, offset: 3, angle: 90, opacity: 0.18 });

  // ------------------------------------------------------------ 1 · problem
  pres.addSection({ title: 'Pitch' });
  let s = pres.addSlide({ masterName: 'HERO', sectionTitle: 'Pitch' });
  s.addImage({ objectName: 'static-hero', path: A + 'hero.png', x: 0, y: 0, w: 7.9, h: 7.5, sizing: { type: 'cover', w: 7.9, h: 7.5 }, altText: 'Illustration: storm clouds over a wheat field in Jharkhand, with Sunil standing in his crop' });
  s.addShape(pres.shapes.RECTANGLE, { objectName: 'static-shade', x: 0, y: 0, w: 7.9, h: 3.55, fill: { color: HEX.deep, transparency: 30 }, line: { color: HEX.deep, width: 0 } });
  text(s, 'Scaler × Wispr Flow · India Runs on Voice', { x: 0.6, y: 0.45, w: 7, h: 0.3, fontSize: 13, bold: true, color: C.accent2 });
  s.addText('What if one voice could save an entire harvest?', { isTextBox: true, margin: 0, x: 0.6, y: 0.85, w: 6.9, h: 1.55, fontSize: 40, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: 'top' });
  text(s, '“We order food and book cabs by voice. Why can’t a farmer book a harvester the same way?”', { x: 0.6, y: 2.5, w: 6.7, h: 0.85, fontSize: 16, italic: true, color: C.background2 });
  // right panel
  const stats = [['168 million', 'farm holdings in India', 'Agriculture Census 2021-22 (released Dec 2026): 168.11 M'],
                 ['88%', 'are small or marginal (under 2 ha)', 'Agriculture Census 2021-22: 88.44%'],
                 ['₹1.53 lakh crore', 'lost after harvest every year', 'NABCONS study for MoFPI, 2022 (ref. 2020-22)']];
  stats.forEach(([big, lab, src], i) => {
    const y = 0.45 + i * 1.18;
    text(s, big, { x: 8.4, y, w: 4.6, h: 0.6, fontSize: 36, bold: true, color: C.accent2 });
    text(s, lab, { x: 8.4, y: y + 0.6, w: 4.6, h: 0.3, fontSize: 15, color: C.background1 });
    text(s, src, { x: 8.4, y: y + 0.88, w: 4.6, h: 0.22, fontSize: 10, color: C.accent3 });
  });
  text(s, 'Why it is hard today', { x: 8.4, y: 4.12, w: 4.6, h: 0.32, fontSize: 15, bold: true, color: C.background1 });
  [['lang', 'Apps expect typing, menus and reading'], ['scatter', 'Machines, labour and transport are scattered'], ['clock', 'Hours of phone calls to find who is free'], ['gov', 'Schemes and money advice are hard to reach']]
    .forEach(([k, t], i) => { const y = 4.55 + i * 0.47; s.addImage({ data: ic[k], x: 8.4, y: y + 0.03, w: 0.28, h: 0.28, altText: '' }); text(s, t, { x: 8.82, y, w: 4.2, h: 0.36, fontSize: 14, color: C.background1, valign: 'middle' }); });
  text(s, 'First users: small and marginal farmers in rural Jharkhand. Field validation is planned; no interviews yet.', { x: 8.4, y: 6.5, w: 4.6, h: 0.55, fontSize: 11, color: C.accent3 });
  s.addNotes(`Imagine this. It's 6 in the evening in Kanke, Jharkhand. Sunil has two acres of ripe wheat. Heavy rain is coming at 10 tomorrow morning.
We can order food and book a cab by voice in seconds. But Sunil has to call person after person to find a free harvester.
He is not alone. India has 168 million farm holdings, and 88 percent are small or marginal. After harvest, India loses about 1.53 lakh crore rupees of produce every year.
The problem is not only machines. Apps expect typing and menus. Services are scattered. Finding who is free takes hours. And schemes and money advice are hard to reach.
I'm from Jharkhand, so I chose to start with small and marginal farmers there. Sunil is a fictional farmer. We have not done field interviews yet; that is our first pilot step.
Sources: Agriculture Census 2021-22 (released December 2026); NABCONS post-harvest loss study for the Ministry of Food Processing Industries, 2022.`);

  // ------------------------------------------------------------ 2 · ecosystem
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Pitch' });
  s.addText('From Fasal Rescue to Bolo Kisan', { placeholder: 'title' });
  const P = [['fig_sunil.png', 'Kisan', 'requests', 'Farmers ask for machines, labour, money help, schemes and learning'],
             ['fig_ramesh.png', 'Seva Saathi', 'provides', 'Machine, labour and transport owners get jobs and accept by voice'],
             ['fig_meena.png', 'Kisan Mitra', 'assists', 'Village helpers book for many farmers, even without smartphones']];
  P.forEach(([f, n, v, d], i) => {
    const x = 0.6 + i * 2.78;
    card(s, x, 1.45, 2.58, 2.6, C.background1, { shadow: soft() });
    s.addShape(pres.shapes.OVAL, { x: x + 0.79, y: 1.6, w: 1.0, h: 1.0, fill: { color: HEX.mist }, line: { color: HEX.mist, width: 0 } });
    s.addImage({ path: A + f, x: x + 0.86, y: 1.66, w: 0.86, h: 1.075, altText: `${n} illustration` });
    text(s, [{ text: n, options: { bold: true, color: C.text2 } }, { text: '  ' + v, options: { color: C.accent2, bold: true } }], { x: x + 0.2, y: 2.82, w: 2.2, h: 0.36, fontSize: 18, align: 'center' });
    text(s, d, { x: x + 0.2, y: 3.2, w: 2.2, h: 0.75, fontSize: 12, color: C.text1, align: 'center' });
  });
  card(s, 0.6, 4.25, 8.14, 0.72, C.text2);
  s.addImage({ data: ic.rain, x: 0.8, y: 4.43, w: 0.36, h: 0.36, altText: '' });
  text(s, [{ text: 'Fasal Rescue, the flagship: ', options: { bold: true, color: C.accent2 } }, { text: 'one spoken sentence → harvester and labour booked before the rain', options: { color: C.background1 } }], { x: 1.3, y: 4.25, w: 7.3, h: 0.72, fontSize: 15, valign: 'middle' });
  const PL = [['wheat', 'Fasal', 'Harvest, machines, weather, insurance'], ['rupee', 'Paisa', 'Mandi prices, MSP, fraud check, accounts'], ['help', 'Sahayata', 'Schemes, applications, loans, health'], ['learn', 'Seekho', 'Farm games, languages, reading']];
  PL.forEach(([k, n, d], i) => {
    const x = 0.6 + i * 2.065;
    card(s, x, 5.15, 1.93, 1.65, C.background1, { shadow: soft() });
    s.addShape(pres.shapes.OVAL, { x: x + 0.18, y: 5.3, w: 0.52, h: 0.52, fill: { color: [HEX.green, 'B8862B', '2E6A8E', HEX.lilac][i] }, line: { width: 0, color: HEX.white } });
    s.addImage({ data: ic[k], x: x + 0.3, y: 5.42, w: 0.28, h: 0.28, altText: '' });
    text(s, n, { x: x + 0.82, y: 5.32, w: 1.0, h: 0.48, fontSize: 16, bold: true, color: C.text2, valign: 'middle' });
    text(s, d, { x: x + 0.18, y: 5.95, w: 1.62, h: 0.75, fontSize: 12, color: C.text1 });
  });
  s.addImage({ path: A + 'p_home.png', x: 9.7, y: 1.35, w: 2.68, h: 5.4, altText: 'Real screenshot: Bolo Kisan farmer home screen in Hindi with the microphone and Fasal Rescue card' });
  text(s, '10 languages understood directly · +86 via Wispr Flow (optional translation)', { x: 9.2, y: 6.82, w: 3.0, h: 0.45, fontSize: 10, color: C.text1, align: 'center' });
  s.addNotes(`Bolo Kisan started as Fasal Rescue: one button for a harvest emergency. Building it, we saw the farmer is only one side.
So now there are three connected people. The Kisan requests. The Seva Saathi, a machine or labour owner, provides and accepts jobs by voice. And the Kisan Mitra, a village helper, books for many families, including people without smartphones.
Fasal Rescue is still the flagship: one sentence, and a harvester and labour are booked before the rain.
Around it are four pillars. Fasal: harvest, machines, weather and insurance. Paisa: mandi prices, MSP, fraud checks and accounts. Sahayata: schemes, applications, loans and health. Seekho: farm games, languages and reading.
It understands 10 Indian languages directly. Wispr Flow can bring 86 more, but those need the optional AI translation. The screenshot is the real app.`);

  // ------------------------------------------------------------ 3 · competition
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Pitch' });
  s.addText('Beyond information. From voice to action.', { placeholder: 'title' });
  text(s, 'Today farmers rely on: phone calls and contacts · local middlemen · advisory apps · machine-rental apps · government portals · village service centres', { x: 0.6, y: 1.3, w: 12.1, h: 0.4, fontSize: 14, color: C.text1 });
  const CO = [['DeHaat', 'Crop advice, inputs, mandi rates and weather; voice calls in regional languages; large network of DeHaat centres'],
              ['AgroStar', 'Agri-doctor advice through the app or a missed call; photo-based help; app works on 2G and offline'],
              ['CHC Farm Machinery (Govt.)', 'Rent machines from Custom Hiring Centres; SMS on booking and cancellation; many languages'],
              ['General voice assistants', 'Answer questions by voice; not linked to local machine owners, labour or bookings']];
  CO.forEach(([n, d], i) => {
    const x = 0.6 + (i % 2) * 3.55, y = 1.95 + Math.floor(i / 2) * 1.85;
    card(s, x, y, 3.4, 1.7, C.background1, { shadow: soft() });
    text(s, n, { x: x + 0.22, y: y + 0.16, w: 3.0, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
    text(s, d, { x: x + 0.22, y: y + 0.55, w: 3.0, h: 1.05, fontSize: 12, color: C.text1 });
  });
  text(s, 'What they do well, from their public pages (Dec 2026). They are strong at advice, inputs and listings.', { x: 0.6, y: 5.75, w: 6.95, h: 0.3, fontSize: 10, color: C.text1, transparency: 25 });
  card(s, 0.6, 6.12, 6.95, 0.78, HEX.mist);
  text(s, [{ text: 'Proposed pilot targets (not users): ', options: { bold: true, color: C.text2 } }, { text: '5 villages · 100 farmers · 20 providers · 5 Kisan Mitras', options: { color: C.text1 } }], { x: 0.8, y: 6.12, w: 6.6, h: 0.78, fontSize: 13, valign: 'middle' });
  card(s, 7.85, 1.95, 4.85, 4.95, C.text2);
  text(s, 'What Bolo Kisan adds', { x: 8.1, y: 2.1, w: 4.4, h: 0.4, fontSize: 18, bold: true, color: C.accent2 });
  ['Natural Hindi, Hinglish and 10 languages', 'Many needs in one spoken sentence', 'Deadline-aware matching: beat the rain first', 'Farmer and provider connected live', 'No double booking: re-checked at “yes”', 'Cancellation → backup offered at once', 'Kisan Mitra: assisted access for families', 'Core rescue works with no paid AI']
    .forEach((t, i) => { const y = 2.62 + i * 0.47; s.addImage({ data: ic.check, x: 8.1, y: y + 0.04, w: 0.26, h: 0.26, altText: '' }); text(s, t, { x: 8.5, y, w: 4.05, h: 0.36, fontSize: 14, color: C.background1, valign: 'middle' }); });
  s.addNotes(`How do farmers solve this today? Phone calls, contacts, middlemen, advisory apps, rental apps, government portals and village centres.
The existing players are good. DeHaat gives advice, inputs, mandi rates and regional-language calls through a big centre network. AgroStar gives agri-doctor advice by app or missed call. The government's CHC Farm Machinery app lets farmers rent machines from custom hiring centres. Voice assistants answer questions.
What we add is action, not just information. One natural sentence can carry many needs. We rank providers by who can finish before the deadline. Farmer and provider are connected live. We re-check availability at the moment of yes, so there is no double booking. If someone cancels, the next on-time provider is offered at once. Kisan Mitras bring in families without smartphones. And the core rescue needs no paid AI.
Why would a farmer switch? Less typing, fewer calls, and one place that actually gets the job done.
Our long-term edge could be trusted local provider networks, Kisan Mitra distribution, real fulfilment data and better dialect support. That is a goal, not a moat yet.
Pilot targets are proposed: 5 villages, 100 farmers, 20 providers, 5 Kisan Mitras.`);

  // ------------------------------------------------------------ 4 · technical depth + demo
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Pitch' });
  s.addText('Wispr Flow turns speech into text. Bolo Kisan turns text into action.', { placeholder: 'title' });
  const F1 = [['Farmer speaks', 0], ['Wispr Flow', 2], ['Language engine', 1], ['Extract needs', 1], ['Deadline-aware match', 1]];
  const F2 = [['Farmer confirms', 0], ['Provider accepts', 0], ['Booking tracked', 1], ['Backup on cancel', 1]];
  const chip = (t, kind, x, y, w) => {
    const fill = kind === 2 ? HEX.lilac : kind === 1 ? HEX.ivory : HEX.deep;
    card(s, x, y, w, 0.62, fill, kind === 0 ? { line: { color: HEX.sage, width: 1 } } : {});
    text(s, t, { x, y, w, h: 0.62, fontSize: 14, bold: true, align: 'center', valign: 'middle', color: kind === 1 ? C.text2 : C.background1 });
  };
  F1.forEach(([t, k], i) => { chip(t, k, 0.6 + i * 2.48, 1.55, 2.1); if (i < 4) text(s, '→', { x: 2.72 + i * 2.48, y: 1.55, w: 0.34, h: 0.62, fontSize: 18, color: C.accent2, align: 'center', valign: 'middle' }); });
  F2.forEach(([t, k], i) => { chip(t, k, 1.84 + i * 2.48, 2.45, 2.1); if (i < 3) text(s, '→', { x: 3.96 + i * 2.48, y: 2.45, w: 0.34, h: 0.62, fontSize: 18, color: C.accent2, align: 'center', valign: 'middle' }); });
  text(s, 'Ivory = built by us  ·  Lilac = Wispr Flow  ·  Outlined = people', { x: 0.6, y: 3.18, w: 7, h: 0.25, fontSize: 10, color: C.accent3 });
  text(s, 'Built from scratch, no AI needed', { x: 0.6, y: 3.55, w: 6.2, h: 0.35, fontSize: 16, bold: true, color: C.accent2 });
  const B = ['Rule-based understanding in 10 languages', 'Crop, acres, village, deadline, needs', 'Corrections: “दो नहीं, तीन एकड़”', 'Rank: deadline → free → arrival → price', 'Conflict check at confirmation (one lock)', 'Booking lifecycle and live status', 'Cancellation recovery with reconfirmation', 'Kisan Mitra: many farmers in one dictation'];
  B.forEach((t, i) => text(s, [{ text: '✓  ', options: { color: C.accent2, bold: true } }, { text: t, options: { color: C.background1 } }], { x: 0.6 + (i >= 4 ? 3.3 : 0), y: 3.98 + (i % 4) * 0.4, w: 3.2, h: 0.36, fontSize: 12, valign: 'middle' }));
  const ST = [['145', 'server tests pass'], ['54/54', 'voice-routing checks*'], ['10', 'core languages'], ['3', 'connected roles']];
  ST.forEach(([n, l], i) => {
    const x = 7.35 + (i % 2) * 2.7, y = 3.55 + Math.floor(i / 2) * 1.08;
    card(s, x, y, 2.55, 0.95, HEX.deep);
    text(s, n, { x: x + 0.18, y: y + 0.08, w: 2.2, h: 0.5, fontSize: 28, bold: true, color: C.accent2 });
    text(s, l, { x: x + 0.18, y: y + 0.58, w: 2.25, h: 0.3, fontSize: 12, color: C.background1 });
  });
  text(s, '* simulated speech engine; real-device audio is checked by ear, separately', { x: 7.35, y: 5.72, w: 5.3, h: 0.25, fontSize: 10, color: C.accent3 });
  text(s, 'React 19 · Vite 7 · Tailwind 4 · Node.js · Express · Wispr Flow · Web Speech API · tesseract.js (on-device) · Open-Meteo · optional Sarvam voice and Gemini/Claude translation · node:test · Playwright checks · Docker · built with help from Claude', { x: 0.6, y: 5.72 + 0.0, w: 6.4, h: 0.55, fontSize: 10, color: C.accent3 });
  card(s, 0.6, 6.35, 12.1, 0.68, HEX.gold);
  text(s, [{ text: 'LIVE DEMO  ', options: { bold: true, color: C.text2 } }, { text: 'Speak. Understand. Decide. Act.', options: { bold: true, color: C.text1 } }, { text: '    Hinglish via Wispr Flow → needs extracted → match and confirm → provider accepts → cancel and backup', options: { color: C.text1 } }],
    { x: 0.85, y: 6.35, w: 11.7, h: 0.68, fontSize: 15, valign: 'middle' });
  s.addNotes(`Wispr Flow turns speech into text. Bolo Kisan turns that text into action.
The farmer speaks. Wispr Flow cleans it into text. Then everything else is ours: our language engine pulls out crop, acres, village, deadline, machines and labour, in 10 languages, with no AI. It handles corrections like "not two, three acres".
Then matching: first, can they finish before the rain? Then, are they available? Then, who arrives first? Only then, price. The farmer confirms. The provider accepts by voice. We track the booking. If the provider cancels, we offer a backup and ask the farmer again.
Availability is re-checked at the moment of yes, inside one lock, so two farmers can't book the same machine.
145 server tests pass. 54 voice-routing checks pass in a simulated browser. That is not the same as listening; real-device audio we check by ear.
Stack: React, Vite and Tailwind on the front; Node and Express on the server; Wispr Flow and the Web Speech API for voice; optional Sarvam voice and optional Gemini or Claude translation. Docker to run it. I built it with help from Claude.
Now let me show you. [Switch to the app.]`);

  // ------------------------------------------------------------ 5 · risks
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Pitch' });
  s.addText('What happens when things go wrong?', { placeholder: 'title' });
  const R = [['Speech errors, dialects', 'Every request is read back; nothing is booked without “yes”.', 'Dialect testing in the pilot'],
             ['Wispr Flow unavailable', 'Browser mic or typing; same engine.', '—'],
             ['AI cost or outage', 'Core rescue is rule-based; AI only for optional translation.', '—'],
             ['Regional voice missing', 'Bundled clips → device voice → optional Sarvam → note in own language.', 'Test voices on farmers’ phones'],
             ['Provider cancels', 'Next on-time provider offered; farmer reconfirms.', 'Provider reliability scores'],
             ['Double booking', 'Re-checked at “yes”; tested with simultaneous confirmations.', 'Shared database lock for many servers'],
             ['Privacy and consent', 'Name and village only; delete my data; keys stay on server.', 'Consent screen, encrypted storage'],
             ['Weak internet', 'Light app; engine runs on one small server.', 'Offline mode and phone-call (IVR) access'],
             ['Money and health advice', 'Guidance, not decisions; official links; 108, 112, 1930.', 'Expert review of all advice']];
  R.forEach(([t, now, next], i) => {
    const x = 0.6 + (i % 3) * 2.95, y = 1.42 + Math.floor(i / 3) * 1.88;
    card(s, x, y, 2.8, 1.75, C.background1, { shadow: soft() });
    text(s, t, { x: x + 0.18, y: y + 0.12, w: 2.45, h: 0.32, fontSize: 14, bold: true, color: C.text2 });
    text(s, [{ text: 'Now  ', options: { bold: true, color: C.text2 } }, { text: now, options: { color: C.text1 } }], { x: x + 0.18, y: y + 0.48, w: 2.45, h: 0.78, fontSize: 12, valign: 'top' });
    if (next !== '—') text(s, [{ text: 'Next  ', options: { bold: true, color: 'B8862B' } }, { text: next, options: { color: C.text1 } }], { x: x + 0.18, y: y + 1.26, w: 2.45, h: 0.42, fontSize: 11, valign: 'top' });
  });
  card(s, 9.55, 1.42, 3.15, 5.51, C.text2);
  s.addImage({ data: ic.search, x: 9.78, y: 1.62, w: 0.36, h: 0.36, altText: '' });
  text(s, 'What we still need to validate', { x: 9.78, y: 2.05, w: 2.75, h: 0.7, fontSize: 18, bold: true, color: C.accent2 });
  ['Real farmer adoption', 'Accuracy for regional dialects', 'Provider reliability', 'Willingness to pay', 'Real-world fulfilment', 'Operating cost at scale'].forEach((t, i) =>
    text(s, [{ text: '•  ', options: { color: C.accent2, bold: true } }, { text: t, options: { color: C.background1 } }], { x: 9.78, y: 2.88 + i * 0.5, w: 2.8, h: 0.42, fontSize: 14, valign: 'middle' }));
  text(s, 'Now = built and tested · Next = proposed', { x: 9.78, y: 6.35, w: 2.8, h: 0.45, fontSize: 11, color: C.accent3 });
  s.addNotes(`Risks are a quarter of the score, so here is what happens when things go wrong. "Now" means built and tested. "Next" means proposed.
If speech is wrong, every request is read back, and nothing is booked without a yes. If Wispr Flow is down, the browser mic or typing goes to the same engine. If AI is expensive or down, the core rescue doesn't need it.
If a regional voice is missing, we use bundled clips, then the device voice, then the optional Sarvam voice, otherwise a note in the farmer's own language. Never Hindi in place of Bengali.
If a provider cancels, the next on-time provider is offered and the farmer confirms again. Double booking is blocked by re-checking at yes. We tested simultaneous confirmations.
Privacy: we only need a name and village. There is delete my data. API keys stay on the server. Next: a consent screen and encrypted storage.
Weak internet: the app is light. Next: offline mode and phone calls through IVR.
Money and health: we give guidance, not decisions, with official links and helplines 108, 112 and 1930.
And honestly, we still need to validate real adoption, dialect accuracy, provider reliability, willingness to pay, real fulfilment and cost at scale.`);

  // ------------------------------------------------------------ 6 · roadmap + close
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Pitch' });
  s.addText('A realistic path from prototype to impact', { placeholder: 'title' });
  const PH = [['1', 'Validate', 'Pilot in 5 villages in Jharkhand. Interview farmers, onboard providers, test real fulfilment.'],
              ['2', 'Build trust', 'Partner with FPOs, KVKs, CSCs and local providers. Grow through Kisan Mitras and dialect improvements.'],
              ['3', 'Scale', 'More districts and states. Phone-call (IVR) and offline access, digital payments, provider networks.']];
  PH.forEach(([n, t, d], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.55, 3.85, 1.85, HEX.deep);
    s.addShape(pres.shapes.OVAL, { x: x + 0.22, y: 1.75, w: 0.5, h: 0.5, fill: { color: HEX.gold }, line: { color: HEX.gold, width: 0 } });
    text(s, n, { x: x + 0.22, y: 1.75, w: 0.5, h: 0.5, fontSize: 18, bold: true, color: C.text2, align: 'center', valign: 'middle' });
    text(s, t, { x: x + 0.86, y: 1.75, w: 2.8, h: 0.5, fontSize: 20, bold: true, color: C.background1, valign: 'middle' });
    text(s, d, { x: x + 0.22, y: 2.4, w: 3.45, h: 0.9, fontSize: 13, color: C.background2 });
    if (i < 2) text(s, '→', { x: x + 3.85, y: 2.2, w: 0.25, h: 0.5, fontSize: 18, color: C.accent2, align: 'center', valign: 'middle' });
  });
  text(s, 'Business model (proposed)', { x: 0.6, y: 3.7, w: 3.9, h: 0.35, fontSize: 15, bold: true, color: C.accent2 });
  ['Essential services stay free for farmers', 'Small fee on successful provider bookings', 'Institutional partnerships'].forEach((t, i) => text(s, [{ text: '•  ', options: { color: C.accent2 } }, { text: t, options: { color: C.background1 } }], { x: 0.6, y: 4.1 + i * 0.38, w: 3.9, h: 0.34, fontSize: 13, valign: 'middle' }));
  text(s, 'Pilot targets (not achieved results)', { x: 4.7, y: 3.7, w: 4.6, h: 0.35, fontSize: 15, bold: true, color: C.accent2 });
  [['50%', 'faster resource coordination'], ['80%', 'urgent requests met before the deadline'], ['90%', 'core requests done without typing']].forEach(([n, l], i) => {
    text(s, n, { x: 4.7, y: 4.08 + i * 0.4, w: 0.85, h: 0.36, fontSize: 18, bold: true, color: C.accent2, valign: 'middle' });
    text(s, l, { x: 5.55, y: 4.08 + i * 0.4, w: 3.7, h: 0.36, fontSize: 13, color: C.background1, valign: 'middle' });
  });
  s.addImage({ path: A + 'qr_github.png', x: 10.75, y: 3.7, w: 1.4, h: 1.4, altText: 'QR code to github.com/Shivangi-06/fasal-rescue' });
  text(s, 'Shivangi Kumari', { x: 9.6, y: 5.15, w: 3.7, h: 0.3, fontSize: 14, bold: true, color: C.background1, align: 'center' });
  text(s, 'github.com/Shivangi-06/fasal-rescue · runs locally, no public URL', { x: 9.3, y: 5.45, w: 3.4, h: 0.45, fontSize: 10, color: C.accent3, align: 'center' });
  text(s, '“India doesn’t need to learn how to use technology. Technology needs to learn how to listen to India.”', { x: 0.6, y: 5.95, w: 12.1, h: 0.5, fontSize: 20, italic: true, bold: true, color: C.background1 });
  text(s, [{ text: 'Bolo Kisan · One voice. A stronger village.   ', options: { bold: true, color: C.accent2 } }, { text: 'अपनी भाषा। अपनी आवाज़। अपना समाधान।', options: { color: C.background2, fontFace: HI } }], { x: 0.6, y: 6.5, w: 11.5, h: 0.45, fontSize: 16, valign: 'middle' });
  s.addNotes(`Here is our realistic path. Phase one, validate: a pilot in five villages in Jharkhand. We interview farmers, onboard providers and test real fulfilment.
Phase two, build trust: partner with FPOs, KVKs, CSCs and local providers, grow through Kisan Mitras, and improve dialects.
Phase three, scale: more districts and states, phone-call access through IVR, offline use, digital payments and provider networks.
The business model is proposed: essential services stay free for farmers, a small fee on successful provider bookings, and institutional partnerships.
Our pilot targets, not results: 50 percent faster coordination, 80 percent of urgent requests met before the deadline, and 90 percent of core requests done without typing.
We started by trying to save one farmer's harvest. Today we are building a way for a whole village to work together through voice.
India doesn't need to learn how to use technology. Technology needs to learn how to listen to India.
Bolo Kisan. One voice. A stronger village. Thank you.`);

  // ------------------------------------------------------------ 7 · backup: architecture
  pres.addSection({ title: 'Backup' });
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Backup' });
  s.addText('Backup · Under the hood', { placeholder: 'title' });
  const box = (x, y, w, h, title, lines, fill, fg) => { card(s, x, y, w, h, fill, { shadow: soft() }); text(s, title, { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: 0.34, fontSize: 15, bold: true, color: fg === 'light' ? C.accent2 : C.text2 });
    text(s, lines.map((l, i) => ({ text: l, options: { breakLine: i < lines.length - 1 } })), { x: x + 0.2, y: y + 0.5, w: w - 0.4, h: h - 0.6, fontSize: 12, color: fg === 'light' ? C.background1 : C.text1, valign: 'top', paraSpaceAfter: 3 }); };
  box(0.6, 1.4, 3.6, 2.45, 'Phone or laptop (React app)', ['Voice UI, speaking states, 10 languages', 'Web Speech API mic · Wispr Flow text box', 'Reads photos on the device (tesseract.js)', 'Speech: bundled clips → device voice'], C.background1);
  box(4.55, 1.4, 3.6, 2.45, 'Server (Node.js + Express)', ['Language engine and dialog states', 'Deadline-aware matcher', 'Booking lifecycle, one lock for conflicts', 'Sessions in a JSON file; delete on request'], C.text2, 'light');
  box(0.6, 4.15, 7.55, 1.5, 'Optional services (off without keys)', ['Open-Meteo weather · Sarvam voice for all 10 languages · Gemini or Claude translation (86 more languages, help answers) · Wispr Flow API mic'], HEX.mist);
  text(s, '⇄', { x: 4.2, y: 2.35, w: 0.35, h: 0.5, fontSize: 20, color: C.text2, align: 'center' });
  text(s, 'Testing: 145 node:test server tests · 54 simulated voice-routing checks · browser journeys (farmer, Seva Saathi, Kisan Mitra, cancellation). Not yet: real-device audio by ear, real farmers.', { x: 0.6, y: 5.85, w: 7.55, h: 0.75, fontSize: 12, color: C.text1 });
  const TB = [['Dependency', 'Needed?', 'Cost', 'Fallback'],
              ['Wispr Flow app', 'Optional', 'User’s Wispr plan', 'Browser mic or typing'],
              ['Open-Meteo', 'Weather only', 'Free non-commercial tier', 'Weather hidden; rescue works'],
              ['Sarvam voice', 'Optional', '₹30 per 10,000 characters', 'Device voice or note'],
              ['Gemini / Claude', 'Optional', 'Pay per use', '10 languages work without it']];
  s.addTable(TB.map((r, i) => r.map((c) => ({ text: c, options: { bold: i === 0, color: i === 0 ? HEX.white : HEX.earth, fill: { color: i === 0 ? HEX.green : (i % 2 ? HEX.white : 'F1EDDE') } } }))),
    { x: 8.45, y: 1.4, w: 4.25, colW: [1.15, 0.9, 1.15, 1.05], fontSize: 11, border: { type: 'solid', color: 'E3DCC6', pt: 0.75 }, rowH: 0.62, valign: 'middle', margin: 0.06 });
  text(s, 'Implemented: everything on slides 2–5 marked “Now”. Planned: consent screen, encrypted storage, shared database, IVR, offline mode, payments.', { x: 8.45, y: 4.75, w: 4.25, h: 0.95, fontSize: 12, color: C.text1 });
  text(s, 'Sarvam price: sarvam.ai/api-pricing (Bulbul v3, Dec 2026).', { x: 8.45, y: 5.85, w: 4.25, h: 0.3, fontSize: 10, color: C.text1, transparency: 30 });
  s.addNotes(`Backup. The React app handles voice, languages and reading photos on the device. The Express server holds the language engine, matcher and booking lifecycle, with one lock so two confirmations can't take the same machine. Sessions are kept in a JSON file and can be deleted on request.
Everything external is optional. Without keys: no Sarvam voice, no AI translation, and weather only if the internet is up. The rescue still works.
Costs: Sarvam is 30 rupees per 10,000 characters. Gemini or Claude are pay per use. Open-Meteo has a free non-commercial tier.
Tests: 145 server tests and 54 simulated voice-routing checks, plus browser journeys for all three roles and cancellation. Not yet: real-device audio by ear and real farmers.`);

  // ------------------------------------------------------------ 8 · backup: market + economics
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Backup' });
  s.addText('Backup · Market, competition and pilot economics', { placeholder: 'title' });
  const MK = [['168.11 M', 'All farm holdings in India', 'Total market, not our target', 5.6, HEX.mist, C.text2],
              ['≈148.7 M', 'Small and marginal holdings (88.44%)', 'Who the product is for', 5.1, HEX.sage, C.text2],
              ['100 farmers', '5 villages in Jharkhand · first pilot', 'Initial obtainable market', 4.6, HEX.green, C.background1]];
  MK.forEach(([n, l, k, w, fill, fg], i) => {
    const y = 1.45 + i * 1.05;
    card(s, 0.6, y, w, 0.9, fill);
    text(s, n, { x: 0.8, y: y + 0.05, w: 2.0, h: 0.8, fontSize: 22, bold: true, color: fg, valign: 'middle' });
    text(s, [{ text: l, options: { breakLine: true, bold: true } }, { text: k }], { x: 2.75, y: y + 0.08, w: w - 2.3, h: 0.74, fontSize: 12, color: fg, valign: 'middle' });
  });
  text(s, 'Source: Agriculture Census 2021-22 (released Dec 2026). Jharkhand state sizing will use the census state tables; our pilot does not depend on it.', { x: 0.6, y: 4.6, w: 5.6, h: 0.5, fontSize: 10, color: C.text1, transparency: 25 });
  box(0.6, 5.2, 5.6, 1.7, 'Adoption assumptions (to test)', ['1 Kisan Mitra helps about 20 farmers (5 Mitras → 100)', 'Providers join because jobs arrive by voice, no typing', 'No user interviews yet: field validation is the first pilot task'], C.background1);
  box(6.55, 1.45, 3.0, 2.6, 'Revenue (proposed)', ['Free for farmers', 'Small fee per successful provider booking (amount set in pilot)', 'Paid desk for FPOs and Mitras', 'State and institution partners'], C.background1);
  box(9.75, 1.45, 2.95, 2.6, 'Pilot success metrics', ['% urgent jobs done before the deadline', 'Time from request to booking', 'Requests done without typing', 'Provider acceptance and cancellation rates'], C.background1);
  box(6.55, 4.3, 6.15, 2.6, 'Open questions', ['Will providers keep the app open and respond fast?', 'How accurate is understanding in local dialects (Sadri, Santali, Khortha)?', 'What fee will providers accept?', 'What does running this cost per village?', 'How do competitors’ networks (DeHaat centres, CHCs) partner with us?'], C.text2, 'light');
  s.addNotes(`Backup. We don't treat all of Indian agriculture as our market. There are 168 million holdings; about 148.7 million are small or marginal, that's who it's for. What we can reach first is a 100-farmer pilot in five villages in Jharkhand.
Our assumption: one Kisan Mitra helps about 20 farmers. Providers join because jobs arrive by voice. We have no user interviews yet; that is the first pilot task.
Revenue is proposed: free for farmers, a small fee per successful booking that we will set in the pilot, a paid desk for FPOs and Mitras, and partnerships.
We'll measure: urgent jobs done before the deadline, time to booking, requests done without typing, and provider acceptance and cancellation.
Open questions: provider responsiveness, dialect accuracy, fee level, cost per village, and how to partner with existing networks like DeHaat centres and custom hiring centres.`);

  const MAIN = 6, X0 = 0.35, X1 = 11.15;
  SL.forEach(([sl, m], i) => {
    const dark = m !== 'LIGHT';
    const road = dark ? HEX.gold : HEX.sage;
    sl.addShape(pres.shapes.LINE, { objectName: 'static-road', x: 0, y: 7.4, w: 13.333, h: 0, line: { color: road, width: 1.5, dashType: 'dash' } });
    const x = X0 + Math.min(i, MAIN - 1) * (X1 - X0) / (MAIN - 1);
    sl.addImage({ objectName: '!!harvester', path: `/home/claude/deck/anim/${dark ? 'harvester_light_t' : 'harvester_t'}.png`, x, y: 6.97, w: 0.74, h: 0.44, altText: 'A small harvester that drives along the bottom as the pitch moves forward' });
  });
  await pres.writeFile({ fileName: '/home/claude/deck/anim/raw.pptx' });
  await applyTheme('/home/claude/deck/anim/raw.pptx', THEME);
  console.log('written');
})().catch((e) => { console.error(e); process.exit(1); });
