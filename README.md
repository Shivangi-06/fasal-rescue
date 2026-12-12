# Bolo Kisan · बोलो किसान

**Just speak, it gets done.** A voice-first helper for farmers in 10 Indian languages (more through Wispr Flow, with optional AI translation). It began as **Fasal Rescue** (book a harvester, workers and a trolley before the rain with one sentence), which is still its first button, and grew from the same farmer's next problems: insurance claims, fraud, schemes, reading, learning. The story page (`/story`) shows how.

Built with Wispr Flow for **India Runs on Voice** (Scaler × Wispr Flow) · #BuildForBharat

**खेती की हर ज़रूरत, बस एक आवाज़ पर.** One app, one voice: book harvesters, tractors, labour and transport; check weather, mandi prices and government schemes; and get expert help, all by speaking in your own language.

> *Imagine losing four months of hard work in just one night because nobody was available to help you harvest your crops. That's the problem Fasal Rescue solves.*

**Fasal Rescue, the first button, is a voice-first emergency helper for small and marginal farmers.** It understands and answers in **10 languages** (Hindi, English, Bengali, Marathi, Tamil, Telugu, Kannada, Gujarati, Punjabi and Odia, plus Hinglish) and switches automatically to whichever one the farmer uses. Spoken replies use the device's voice for that language, bundled clips, or the optional Sarvam voice; see [`docs/LANGUAGE_VOICE_MATRIX.md`](docs/LANGUAGE_VOICE_MATRIX.md). The pilot dataset covers 5 villages near Ranchi, Jharkhand. Any other village, or a GPS location, gets a simulated local provider network.

A farmer speaks one sentence in their own language, for example:

> *"Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye."*

Fasal Rescue then:
1. pulls out the details: crop, threat, machinery, number of labourers and deadline
2. **asks out loud** for anything missing, such as the village or farm size
3. reads the request back and accepts **spoken corrections** (*"paanch nahi, saat mazdoor"*) without starting over
4. matches nearby machinery and labour groups and builds a **rescue plan** with costs and arrival times
5. books it when the farmer says *"haan, confirm kar do"*, then shows a **live tracker** with a delivery-app style map: each harvester, tractor and labour group moves along its road to the farm with an "arriving in X min" countdown (drawn in SVG, so it needs no map key and works offline)
6. handles a **provider cancellation**: it finds a backup provider and asks the farmer to approve it by voice

> ⚠️ All providers, prices, weather and bookings are **simulated** for this prototype, and the app labels them clearly. No real booking is made.

---

## ▶️ Run it (one command, no keys)

```bash
docker compose up --build
```

Open **http://localhost:3000**. No `.env` file and no API keys are needed.

### Without Docker
```bash
cd client && npm install && npm run build
cd ../server && npm install && npm start     # http://localhost:3000
```

### Voice output in every language
Browsers speak only the languages their device has voices for (Chrome on Windows: usually Hindi and English). Bolo Kisan speaks each sentence through layers:
1. **Bundled clips:** the language previews and the walk-in, recorded once with Sarvam and committed.
2. **The device's own voice** for that exact language.
3. **The optional server voice.**
4. **Otherwise a note in the farmer's language.** It never reads one language with another's voice.

`npm start` reads optional keys from `server/.env`. Keys stay on the server, and their values are never printed.
```
SARVAM_API_KEY=your-key            # optional: Sarvam Bulbul voice for all 10 languages
node scripts/pregen-audio.mjs --dry   # 119 fixed sentences, about Rs 21, nothing sent
node scripts/pregen-audio.mjs         # writes client/public/audio/*.mp3 (commit them)
```
More detail:
- What works per language, provider costs and what was not verified: [`docs/LANGUAGE_VOICE_MATRIX.md`](docs/LANGUAGE_VOICE_MATRIX.md)
- Real-device rehearsal: [`docs/REHEARSAL_CHECKLIST.md`](docs/REHEARSAL_CHECKLIST.md)
- Simulated-browser voice checks: `python3 qa/voice_sim.py` (Playwright; starts its own server on :8790)

### Demo videos
A 3-minute finale video and a 9-minute walkthrough, both recorded from the real app with AI narration, are in [`demo-production/`](demo-production/README.md), with the scripts to regenerate them.

### Tests
```bash
cd server && npm install && npm test
```
145 automated tests cover:
- the newest spoken lines in all 10 languages, and distress/emergency recognition in all 10
- booking conflicts: two farmers never get the same provider; availability re-checked on "हां" with an honest re-plan
- why each provider was chosen; voice cancel with a confirmation; a provider who accepted and then cannot come, with a backup
- every gap found in the off-script run (fractions, regional village names, backing out, no-booking answers, missing machines, outside-pilot labelling)
- safety: distress helplines at any step, swallowed pesticide, wounds and burns, middleman fraud
- the "Wispr Flow" label shown only for text the Wispr Flow API really transcribed
- a full emergency request in each of the 10 languages
- automatic language detection, including Hindi vs Marathi
- spoken corrections and negations in regional languages
- local land units (acre, bigha, decimal, guntha, killa, kanal, cent) and regional digits
- resource matching
- any-village and GPS locations
- the full booking journey, with cancellation and backup
- help-desk topics in every language, with weather and AI tested against a simulated network (including AI failure)
- the crop guide, symptom guidance and photo check (offline, and with Gemini and Claude against a simulated network)
- the built-in Wispr Flow mic against a simulated Wispr Flow API (key, audio format, Hinglish, errors)
- the Kisan Mitra desk: splitting one dictation into farmers, shared details, follow-up answers and booking
- fraud and price checks (scam signs, MSP, short bills), the reading lesson, Wispr Flow language detection
- the farmer's sections: insurance claim (72-hour clock), applications, account book with spoken amounts, health triage with 108 first, voice quizzes, and that rescue requests and quick questions still work
- the optional server voice (no key → off; request shape; Odia sent as `od-IN`; key never returned; provider errors)
- `.env` loading (never overrides the environment, never prints values) and one bundled clip per fixed sentence, per language, in its own script
- every pilot village recognised from its name in each language's own script
- the HTTP API

---


## Live two-sided mode (partner app)

Providers are no longer only simulated. Open **`/provider`** on a second phone (for example `http://<your-laptop-ip>:3000/provider?id=P01`, or your live link) and pick who you are: a harvester owner, tractor owner or labour-group leader from the pilot villages. While the partner app is open, that provider is **online**:

1. A farmer books by voice. Matching prefers providers who are online, among those who can finish before the deadline.
2. The job arrives on the provider's phone with a buzz and is **read aloud in Hindi** ("नया काम! कांके में 2 एकड़ धान, हार्वेस्टर चाहिए…").
3. The provider answers **by voice** ("हां, आ रहा हूं" / "नहीं") or with a big button.
4. Accept: the farmer's phone says "Ramesh Mahto ने आपका काम स्वीकार कर लिया है" and the live map starts moving. Decline: the farmer is offered a backup and approves it by voice.

Providers who are not online keep the simulated timeline, so the app still demos on one screen. Phone browsers only allow the microphone on `https://` pages or `localhost`; on a plain `http://` LAN address the partner uses the buttons instead.

API: `GET /api/provider/roster`, `GET /api/provider/:id/jobs` (polled; marks the provider online), `POST /api/provider/:id/jobs/:jobId` with `{ "text": "haan, aa raha hoon" }` or `{ "action": "accept" | "decline" }`.

### How the rescue engine decides (and stays honest)

- **Why this provider.** Every pick carries its reasons, read aloud and shown on the card: "क्यों चुना: समय पर पहुंचेंगे · सबसे नज़दीक (3 km) · 5 में सबसे सस्ता", plus how many were skipped because they are busy.
- **No double booking.** A provider on another farmer's active job is left out until that work is done. Two farmers in Kanke asking for a harvester at once get two different harvesters.
- **Re-checked on confirm.** If a provider is taken between the plan and the farmer's "हां", the app does not book anyway. It says "माफ़ कीजिए, … बुक हो गए", builds a new plan and asks again.
- **Cancel by voice.** "बुकिंग रद्द करो" (or "cancel booking", in any of the 10 languages) asks once, then cancels every item. The provider's job closes and that provider is free for the next farmer.
- **Two needs in one sentence.** "…हार्वेस्टर चाहिए, और मेरी पीएम किसान की किस्त भी नहीं आई": the rescue comes first, the app says it will answer the other question after booking, and then it does.

These are covered by `server/test/engine.test.js`.

## 🎨 Design

**Calm and minimal, made for the farmer:** one sentence, one big mic in the middle, then a Pinterest-style board of pastel tiles. Every service is one tap or one sentence away.

- **Hero:** a soft blob breathes slowly behind the mic, with wheat and paddy swaying on either side. While the mic listens it turns butter-yellow, pulses, and shows a live waveform.
- **Kisan Kaka:** a friendly farmer in a pagdi (drawn in SVG) who waves, blinks and shares a farming saying in the farmer's language every few seconds, such as *"जैसा बोओगे, वैसा काटोगे"* or *"बारिश से पहले कटाई, फसल की भलाई"*.
- **Board:** a masonry grid of rounded pastel tiles (*Book help*: harvester, tractor, labour, transport; *Find out*: weather, mandi prices, PM-KISAN, insurance, KCC loan; *Ask an expert*: crop disease, helpline). The tiles float in once on load and lift on hover. Tapping a tile "says" the words, so tapping and speaking take the same path.
- **Speaking bar:** a white floating pill with a sage mic and auto-send for Wispr Flow dictation.

| Name | Hex | Used for |
|---|---|---|
| Sage | `#5E7F63` | main actions, the mic |
| Butter | `#D9A441` | listening state, highlights |
| Ink | `#2B2B2B` | text |
| Page | `#FAF7F2` | background |
| Tiles | `#E4EDE2` `#FBF1D6` `#F6DDD3` `#DCE8EF` `#E7E1F2` | sage, butter, blush, sky, lilac |
| Alert | `#C8553D` | urgency only |

- **Type:** [Anek](https://fonts.google.com/?query=Anek), an Indian type family with versions for all 10 scripts. `prefers-reduced-motion` stops all animation.

## First visit: a spoken walk-in, then hello

The first time the app opens, a calm full-screen walk-in reads each step aloud in the chosen language (with a mute button), with big targets and a progress bar:

1. **Your language**: 10 Indian languages by their own names (86 more through Wispr Flow, by optional translation that needs the AI key).
2. **Who are you**: farmer, machine or labour provider, or Kisan Mitra. Providers and Mitras go straight to their own screens.
3. **Sign in**: name and village, both optional, typed, dictated with Wispr Flow or filled with the mic button beside each field. No password, no phone number; kept on the device. "बाद में" skips it.
4. **A four-card tour**: just speak (big mic), or tap a picture (no reading needed), we check before we act, and how you'll speak: **Mic** or **Wispr Flow**.

Then the home greets him by name ("नमस्ते, रमेश जी · आज क्या मदद चाहिए?"), with the mic and the services right under it. "ऐप कैसे चलाएं?" at the bottom replays the tour any time.

- **Small talk works offline, in all 10 languages.** "hi", "नमस्ते", "राम राम भाई", "வணக்கம்", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ" get a warm greeting; "क्या क्या कर सकते हो", "तुम कौन हो", "मदद चाहिए" get the list of services; "धन्यवाद" gets a reply; a bare "हां" or "रुको" asks what he needs. Each comes with the services as taps.
- **Never a technical message.** Something the app cannot place (with no AI key) gets "यह बात मैं ठीक से समझ नहीं पाया", what it can do, and the free Kisan Call Centre number, not "AI key not set".
- A greeting with a real need ("नमस्ते, कल बारिश है, हार्वेस्टर चाहिए") goes straight to the need.

## How the app is organised

**Bolo Kisan** · *Your language. Your voice. Your solution.* · आपकी भाषा। आपकी आवाज़। आपका समाधान।

One companion, three roles, four pillars. The farmer never has to pick a category: whatever he says is routed by the server. The pillars are only for someone who would rather tap.

| Role | Where | What it is |
|---|---|---|
| **Kisan** (farmer) | `/` | Bottom nav: **Home · My Tasks · Camera · Profile** |
| **Seva Saathi** (machine or labour provider) | `/provider` | Jobs arrive on their phone; accept or decline by voice or a tap |
| **Kisan Mitra** (village helper) | `/mitra` | Bookings for many farmers in one sentence; applications |

**Farmer home:** greeting by name with the tagline · today's weather for his village (read-only, from the same Open-Meteo forecast as the help desk; it says plainly when it can't be fetched) · the big voice button · **Device mic | Wispr Flow** · urgent harvest help ("बारिश, ओले या आंधी आने वाली है?") · the four pillars:

| Pillar | Services (all existing) |
|---|---|
| **Fasal** · crops | Harvest rescue (harvester, machines, labour) · weather · crop guide · crop disease · crop photo · insurance claim · insurance information |
| **Paisa** · money | Mandi prices and MSP · fraud check · account book |
| **Sahayata** · support | Yojana Mitra · PM-Kisan · KCC loan · applications · health · Kisan helpline |
| **Seekho** · learn | Play and learn · learn English or Hindi from your language · read and write |

**My Tasks:** the running rescue (stage, booking, open it) and recent questions with replay. **Profile:** name and village, language (and the 86 more through Wispr Flow, by optional translation), voice mode, Wispr Flow kit, tour, story, switch role, delete my data, log out.

Visual system: forest green `#204B35`, warm cream `#FAF8EF`, harvest gold `#D5A54A`, sage `#A9C39A`, earthy brown `#493D30`; Anek type for every Indian script; lilac only for the Wispr Flow mark, red only for urgency and fraud.

## Log out, and a demo link that starts at login

- The person icon in the header opens a small profile menu: name and village, **भूमिका बदलें** (switch role) and **लॉग आउट** (with a one-tap confirm). Log out forgets this device's sign-in and returns to the first screen. The conversation on the server still expires on its own, or with "मेरा डेटा मिटाओ".
- **`/start`** (for example `http://localhost:3000/start`) always opens the app at the login screen, even on a device that is signed in. Use it to show the first run to an audience.

## Designed for a first-time farmer

- **Always a way home.** Every rescue screen has a big "← होम पर जाएं" button and a green होम button in the header. Going home mid-rescue shows "आपका बचाव अनुरोध चल रहा है → देखें" to step back in.
- **One clear set of choices.** The home has one services grid ("आपको क्या चाहिए?") and a row of quick-information chips; the duplicate board was removed.
- **A first run that shows, not tells.** The farmer character waves hello, greets him by name as he types it, speaks the example sentence word by word, a hand taps a tile on a phone, and the harvester drives in after "हां".
- **Games that feel like games.** A hop when right, a shake when wrong, XP that pops, a flickering combo flame, stars that land one by one, vegetable confetti, and a cheering farmer at the end.
- **A mic that holds up.** If the first try hears silence it listens again; words heard before the browser stops are still sent; a quick second tap never breaks it.

## ❓ Ask anything: farmer help desk

Besides the rescue flow, a farmer can ask everyday questions by voice in any of the 10 languages. A question asked in the middle of a booking is answered, and then the app repeats its pending question.

| Topic | How it's answered | Needs a key? |
|---|---|---|
| 🌦️ Weather ("kal barish hogi kya?", "Pune ka mausam") | **Live 3-day forecast** from [Open-Meteo](https://open-meteo.com) (free, no key). For any village, town or GPS location it reports rain in mm, rain chance and max temperature. If heavy rain is coming, it offers to arrange a harvester. | No |
| 💰 PM-KISAN | ₹6,000/year in 3 instalments, eKYC, helpline 155261 / 011-24300606 | No |
| 🛡️ Crop insurance (PMFBY) | Premium caps 2% / 1.5% / 5%, report losses within 72 h, helpline 14447 | No |
| 🏦 Kisan Credit Card | 7% (≈4% with prompt repayment), collateral-free up to ₹2 lakh, limit up to ₹5 lakh | No |
| 📈 Mandi prices | Points to eNAM / Agmarknet / Kisan Call Centre (no live prices offline) and offers transport | No |
| 🐛 Crop disease / pests | Recognises what the farmer sees (**yellow leaves, spots, holes, wilting**) and gives first-aid steps and likely causes. No guessed doses; points to the KVK or Kisan Call Centre for medicine | No |
| 🌱 Crop guide ("gehun ki kheti kaise kare", "dhaan mein khaad") | For 12 crops: season, sowing months, days to harvest and water need, plus the free soil test for the right fertiliser amount | No |
| 📷 **Photo check** (crop, pest, soil or a **notice / letter**) | Tap the camera, click or upload a photo, and optionally ask about it by voice. The AI reads it: for a crop it names the crop, the likely problem, what to do today and what the crop needs; for a document it explains what it says, any amount or deadline, what to do next, and warns never to share an OTP or pay before checking with the office. Photos are shrunk in the browser to ~1280 px before upload | **Yes** for reading the photo. Without a key the farmer is told so honestly, gets safe next steps for crops and notices, and can describe the symptom by voice instead |
| 📞 Expert helpline | Kisan Call Centre 1800-180-1551, 6 AM–10 PM, 22 languages | No |
| 💬 **Anything else** | **Optional AI** (Gemini or Claude) answers in the farmer's language, in ≤5 spoken sentences, with safety rules (no pesticide doses, no invented numbers). | **Optional.** Without a key the app says "AI key not set" and gives the Kisan Call Centre number. |

Scheme facts were checked against official sources in Nov 2026; amounts and limits can change, so the app always points to the official helpline.

**To turn on the AI** (optional): copy `.env.example` to `.env`, set `GEMINI_API_KEY=...` (or `ANTHROPIC_API_KEY=...`), and run `docker compose up --build` again. `GET /api/health` shows whether AI is enabled.

## 🌐 Languages

| Language | Speech code | Example request the app understands |
|---|---|---|
| Hindi / Hinglish | hi-IN | Kal baarish hone wali hai, mujhe machine aur paanch mazdoor chahiye |
| English | en-IN | Storm in 2 days, I need a harvester and 6 workers |
| Bengali | bn-IN | কাল ভারী বৃষ্টি হবে… হারভেস্টার আর পাঁচ জন মজুর দরকার |
| Marathi | mr-IN | उद्या मुसळधार पाऊस… हार्वेस्टर आणि पाच मजूर हवेत |
| Tamil | ta-IN | நாளை கனமழை… அறுவடை இயந்திரம் மற்றும் ஐந்து கூலியாட்கள் வேண்டும் |
| Telugu | te-IN | రేపు భారీ వర్షం… హార్వెస్టర్ మరియు ఐదుగురు కూలీలు కావాలి |
| Kannada | kn-IN | ನಾಳೆ ಭಾರಿ ಮಳೆ… ಹಾರ್ವೆಸ್ಟರ್ ಮತ್ತು ಐದು ಕೂಲಿಯಾಳುಗಳು ಬೇಕು |
| Gujarati | gu-IN | કાલે ભારે વરસાદ… હાર્વેસ્ટર અને પાંચ મજૂર જોઈએ |
| Punjabi | pa-IN | ਕੱਲ੍ਹ ਭਾਰੀ ਮੀਂਹ… ਕੰਬਾਈਨ ਅਤੇ ਪੰਜ ਮਜ਼ਦੂਰ ਚਾਹੀਦੇ ਹਨ |
| Odia | or-IN | କାଲି ପ୍ରବଳ ବର୍ଷା… ହାରଭେଷ୍ଟର ଆଉ ପାଞ୍ଚ ଜଣ ମୂଲିଆ ଦରକାର |

- **Automatic switching:** every message is checked for its script (and for Hindi vs Marathi, its marker words). The app then replies in that language. This works especially well with Wispr Flow, which detects the spoken language by itself.
- **Mixed speech works:** keywords from all languages are merged, so "harvester", "tractor" and numbers are understood in any script.
- Each language is one file in `server/src/lang/`. Adding a language means adding one file.

## One voice for the farmer's whole season

Most farmers we build for cannot read forms. So the home screen is one big mic plus ten picture tiles (each says its name), and everything below works by speaking.

**Any language in, the same language back.** Wispr Flow is given every app language and detects which one the farmer spoke (including Hinglish). Harvest rescue answers natively in all 10 languages. The other sections are written in Hindi and English, and in Chrome on a computer the reply is translated on the device (free, no key) and spoken in Bengali, Marathi, Tamil, Telugu or Kannada; every letter has a language switch. Elsewhere they answer in Hindi.

| Tile | Hackathon track | What the farmer says | What they get |
| --- | --- | --- | --- |
| 🌾 फसल बचाओ | Small business / livelihoods | "Kal baarish hai, 3 acre dhaan taiyaar hai, harvester chahiye" | Harvester, labour and transport booked before the rain, tracked on a live map |
| 🛡️ बीमा क्लेम | Civic services | "Kal ole gire, meri 3 acre gehun barbad ho gayi" | A live **72-hour countdown** (PMFBY loss intimation rule), a one-tap call to **14447**, the exact steps, and a ready **intimation letter** |
| 📝 अर्ज़ी लिखवाओ | Civic services | "PM Kisan ki kist do baar se nahi aayi" | **Awaaz se Arzi**: a formal application to the right office (PM-Kisan, electricity, ration, land records, irrigation), the helpline, and WhatsApp / print / copy |
| 📒 हिसाब किताब | Small business | "Do quintal dhaan chaar hazaar do sau mein becha" | A spoken account book: sales, costs, balance, loans, "galat hai" to undo |
| ❤️ सेहत | Healthcare | "Dawa chhidakte samay chakkar aa raha hai" | Urgency in colour, **108** first for emergencies (snake bite, pesticide poisoning, chest pain), safe first aid; never a diagnosis |
| 🎓 सीखो | Education | "Pehla" / "2441" / "Haan" | From zero: **reading numbers and money** with big prompts, then crop insurance, safe spraying, phone fraud (1930), PM-Kisan; voice quizzes and badges |
| 🔒 धोखा जांच | Civic / small business | "Vyapari dhaan ka 1900 de raha hai" · "Bank wala OTP maang raha hai" · "5 quintal 2400 ke rate se, 11000 diye" | **Nobody can fool them**: price vs the government MSP (paddy ₹2,441, wheat ₹2,585 per quintal) with the loss in rupees; scam signs in a call/SMS (OTP, links, fees, lottery, threats) with 1930; the trader's bill checked for short payment |
| 📖 पढ़ो-लिखो | Education / civic | a photo of any paper · speak a message | **Read it to me**: any notice, bill or SMS read aloud (offline Hindi/English reader in the app; more languages download), translated to the farmer's language, one tap to check it for fraud. **Write it for me**: speak in your language, get it written in another (Hindi, English, Bengali, Marathi, Tamil, Telugu, Kannada) for WhatsApp |
| 📷 फोटो | | a photo of a crop or a notice | What it shows and what to do (with an AI key) |
| 💬 कुछ भी पूछो | | any question | Weather, mandi prices, schemes, crop advice |

**Wispr Flow** shows up twice here: every letter is an editable box the Kisan Mitra can correct by speaking with Wispr Flow, and the Kisan Mitra desk has an **अर्ज़ी** tab where one dictation becomes a complete application.

API: `POST /api/sessions/:id/section { section }` opens a tile (`claim`, `arzi`, `khata`, `sehat`, `seekho`, `rescue`, `home`); after that the farmer just talks to `POST /api/sessions/:id/messages`. `POST /api/mitra/arzi { text, lang }` writes an application from one dictation.

## Story page (`/story`)

A three-minute short film for judges, in seven chapters: *One village. One day. Three people. One voice.*

1. **Meet the people:** Sunil (farmer), Ramesh (Seva Saathi) and Meena (Kisan Mitra), marked as story characters.
2. **The race against rain:** one consistent timeline (forecast at 6 PM: heavy rain from 10 AM tomorrow).
3. **One sentence:** messy speech, then Wispr Flow's clean text (labelled *illustrative*, not a recorded transcript), then Bolo Kisan's own field-by-field extraction, a one-field voice correction and the read-back. **Run it live** sends the same sentences to the real engine in a throwaway session that stops before booking and is deleted at once.
4. **The intelligence:** a snapshot of the real ranking (finish before the deadline, online, earliest, cheapest), busy-provider exclusion, the spoken reason and the re-check at "हां".
5. **When things go wrong:** Ramesh accepts, then can't come; the backup is offered and confirmed by voice (the tested flow, illustrated), ending in a harvest scene labelled fictional.
6. **Beyond the harvest:** an 11 AM / 2 PM / 5 PM / 8 PM timeline using the app's real replies (fraud, MSP, accounts, learning).
7. **One village to many:** the three-sided network, a proposed adoption path, verified prototype numbers, expandable technical evidence, the closing lines and role buttons.

Sticky chapter bar, progress line, optional narration (play / pause / stop / mute), no new dependencies. It respects "reduce motion" (everything shown at once). Screenshots: `docs/screens/20–23`.

## One app for everyone

Fasal Rescue is **one app at one address**. The first screen asks **"आप कौन हैं?"** with three big pictures: 🧑‍🌾 farmer, 🚜 machine or labour provider, 🗣️ Kisan Mitra. The choice is remembered on the device and can be changed any time with 👤 in the header. Older links (`/provider`, `/mitra`) and QR codes (`/?role=provider&id=P01`) open the same app in the right role. `/story` and `/qr` are presentation pages for the stage, not part of the app.

## Learn English or Hindi, from your own language

Inside सीखो, two big doors: **🇬🇧 English** and **🇮🇳 हिंदी**. A farmer learns from whichever of the 10 app languages he speaks: a Tamil farmer can learn Hindi or English, a Hindi farmer learns English, and an English speaker learns Hindi. He can also just say "मुझे इंग्लिश सिखाओ" or "ஆங்கிலம் கற்றுக்கொள்ள வேண்டும்".
- **54 words and sentences for real farm problems**, from easy to the hard ones he rarely hears: crops and vegetables (potato to okra, paddy), farm work (seed, pesticide, irrigation, yield, drought), the mandi (price, receipt, profit, procurement), the bank (account, loan, interest, signature), the government office (form, application, subsidy, land record, deadline), the doctor (fever, medicine, ambulance, snake bite), and must-know sentences ("Please help me", "How much is this?", "My money has not come").
- **Five short games**: meet the new word (picture, sound, slow sound), pick the word, listen and pick, match the pairs, and say it out loud (the phone's speech recognition checks it; "can't speak now" skips with no penalty).
- **Say it in your own script**: "potato" shows as पोटैटो, পোটৈটো or போடைடோ, and Hindi "आलू" as ஆலூ for a Tamil learner (`client/src/learn/translit.js`).
- Hearts, XP, streak and daily goal are shared with the farm lessons; each lesson earns up to 3 stars. Progress stays on the phone.

## Yojana Mitra (scheme finder)

The farmer asks in his own words, in any language: "सोलर पंप के लिए पैसा मिलेगा?", "pension milegi kya?", "सरकार से मुझे क्या मिल सकता है?".
- **A named need** (pump, drip, machine, pension, loan, buffalo, hospital, soil test) is answered at once.
- **An open question** gets at most two short follow-ups (land, then age), and only for what he hasn't already said. "दो एकड़, एक भैंस, उम्र 45, बिहार" gets the full list straight away.
- Each scheme card shows what he gets, why he qualifies, the papers to take, where to go, the helpline or website, a "listen" button and "write an application".
- 11 schemes: PM-Kisan, PMFBY, KCC, KCC for animals and fish, PM-KUSUM, SMAM, PMKSY Per Drop More Crop, PM Kisan Maandhan, Ayushman Bharat PM-JAY, Soil Health Card. Amounts were checked on official sites (PIB, ministry portals, RBI, myScheme) on 10 Dec 2026; the date is shown on every card (`server/src/yojana.js`).

## Seekho: play and learn

A lesson path in three units (learn to read, safe on the farm, money and rights) with XP, a daily goal of 30 XP, a day streak, 3 hearts per lesson, combo streaks, instant green/red feedback, and a celebration with accuracy at the end. Running out of hearts restarts the lesson kindly. The reading lesson shows a big word and picture answers (the answers are not read aloud, so the farmer actually reads). Every answer can be tapped or spoken.

## Every Wispr Flow language (97, not just 10)

Fasal Rescue takes every language on Wispr Flow's list (`server/src/lang/wispr-langs.js`): Malayalam, Urdu, Assamese, Sindhi and Sanskrit, and also Arabic, Swahili, French, Japanese and every other language Wispr Flow hears.
- **The 10 app languages** (Hindi, Hinglish, English, Bengali, Marathi, Tamil, Telugu, Kannada, Gujarati, Punjabi) are understood directly. Odia is also an app language, but it isn't on Wispr's list, so it uses the phone's speech recognition.
- **Every other language**: pick it under "🌐 86+ और भाषाएं" (or in the header), or just write in Malayalam, Urdu or Assamese script. Wispr Flow hears it, the AI translates it into the app's base language, the app does its full job (harvest rescue, schemes, fraud check, every section), and the reply is translated back and read aloud in that language. Screens stay in a base language (Hindi for Urdu, Sindhi and Sanskrit; Bengali for Assamese; English otherwise). This needs the AI key; without it the farmer is pointed to the Kisan Call Centre, which answers in 22 languages.
- **The English/Hindi course works from any of them**: the AI translates the 54 words and the course screens once per language, and the server caches them. Without a key it falls back to English meanings with pictures.
- As Wispr's docs advise, each dictation selects the farmer's language plus English.

## Camera: ask anything about a photo

- Tap **📷 फोटो जांच** (or the camera in the bar). A live camera opens on phones **and laptop webcams**; "गैलरी से चुनें" picks a file instead, and the file picker is the fallback if the camera is blocked.
- Then ask by voice or typing, in any language, or tap a ready question (shown in the farmer's language): "What is this?", "What disease does this crop have?", "What is written here?", "Is this a fraud?".
- **With an AI key** (`GEMINI_API_KEY` or `ANTHROPIC_API_KEY` in `.env`): the photo and question go to the model, which names the crop and problem or explains the document, and replies in the language of the question (Malayalam, Urdu, Assamese too).
- **Without a key**: the phone reads the words in the photo itself (on-device OCR), and the server reads them back and checks them for fraud, short bills and below-MSP prices. A spoken crop symptom gets offline advice. Recognising a plant disease from the picture alone needs the AI key.

## Phone-ready

- **Installs like an app**: web manifest, app icon and a small service worker. On Android Chrome a "📲 फोन पर लगाएं" button appears on the first screen; on iPhone use Share → Add to Home Screen. Pages load from the network first, so a new deploy shows at once; without network the last copy still opens.
- **Light on weak networks**: each screen loads only when opened (the first screen is about 73 KB gzipped).
- **No mic? One tap**: every service has a ready sentence under "माइक नहीं?" on the home screen, for noisy rooms and first-time users.
- Demo run sheet for the finale: [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

## Trust and impact (for government and funders)

- **`/impact`**: a live impact ledger (farmers helped, rescues and acres, claims inside the 72-hour window, rupees flagged from short bills and below-MSP sales, scams caught, applications, 108 routings, lessons, languages, Wispr Flow share). Built from `GET /api/impact`, which has **no names, phones, villages or message text**. Every number has a written definition (`server/src/impact.js`). Today it includes demo and test conversations.
- **Privacy, aligned with India's DPDP Act**: only the text of what is said is stored, never audio. Conversations are erased after 3 days. A farmer can say **"मेरा डेटा मिटाओ" / "delete my data"** to erase theirs at once (`DELETE /api/sessions/:id` does the same). The notice is on the first screen, in Hindi and English.
- **Hardening**: per-IP write limit (`RATE_LIMIT`, default 240/min, answers 429), security headers (`nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`), body-size caps on every route.

## Put it online (https link + QR codes)

**Render (free):** sign in at render.com with GitHub, choose **New > Blueprint**, pick this repo, and deploy. `render.yaml` builds the Dockerfile and gives an `https://….onrender.com` link (phones need https for the mic). The free plan sleeps after 15 minutes idle and takes about a minute to wake, so open the link a couple of minutes before a demo. Optional keys (`GEMINI_API_KEY`, `WISPR_API_KEY`) are set in the Render dashboard, never in the repo.

**Backup from your laptop:** with the app running on port 3000, `cloudflared tunnel --url http://localhost:3000` prints a temporary `https://….trycloudflare.com` link (no account needed; it lasts while the window is open).

**QR codes:** open `/qr` on the big screen. One code opens the farmer app; the other turns a judge's phone into harvester owner Ramesh Mahto's partner app (`/provider?id=P01`), so the judge hears the job and says "haan".

## Wispr Flow mode: built on top of Wispr Flow

Bolo Kisan treats **Wispr Flow as its voice layer**. Right under the big mic the farmer picks **how he will speak**: **Mic** (the phone or laptop's own mic) or **Wispr Flow** (if Wispr Flow is installed there). The choice is remembered on the device. With Wispr Flow:

- the cursor goes into the speaking bar (on a phone this opens the keyboard), because Wispr Flow types wherever the cursor is
- the steps for that device are shown, as Wispr Flow's own docs describe them: Windows: hold Ctrl + Win (hands-free: Ctrl + Win + Space; nothing typed: Alt + Shift + Z pastes the last dictation); Mac: hold fn (hands-free: fn + Space; Ctrl + Cmd + V pastes); iPhone: switch to the Flow keyboard with 🌐 and tap its mic; Android: tap or hold the Flow Bubble above the keyboard
- the user speaks; Wispr Flow types the clean phrase in one go; the app sends it by itself after a short pause
- the message is marked **🟣 Wispr Flow** (a typed message is not), and the home screen counts requests spoken through Wispr Flow on that device
- Wispr Flow is the input; Fasal Rescue reads back what it understood (crop, land, deadline, amounts) before it books, files or writes anything

No API key is needed. See [docs/BUILT_WITH_WISPR.md](docs/BUILT_WITH_WISPR.md) for an honest log of how each part was built.

## Every Wispr Flow feature, put to work

The **Wispr Flow kit** (from the Wispr Flow mode card, and 🟣 on the Kisan Mitra desk) sets Wispr Flow up for farm life and shows where each feature helps:

| Wispr Flow feature | Where Fasal Rescue uses it |
| --- | --- |
| Dictation in any app (desktop key, Android bubble, iPhone keyboard) | Wispr Flow mode: the farmer's mic; also the partner app's answer box ("हां, आ रहा हूं" sends itself) and every text box |
| 100+ languages, automatic detection, Hinglish | The farmer speaks naturally; the 10 core languages are understood directly, others through the optional AI translation |
| Cleanup of fillers and self-corrections | "no no, three and a half acres" reaches the app as the right land and amount |
| Personal dictionary (shareable with a team) | One-tap copy of village, provider, crop and scheme words (Ormanjhi, khatauni, PMFBY…); an FPO team can share one dictionary |
| Snippets | Ready snippets: "kisan parichay" fills name/village/khasra/bank blanks of every letter; "fasal madad" the whole rain-night request; helplines; Kisan Mitra signature |
| Styles | Formal for applications, casual for WhatsApp messages |
| Command Mode | "🪄 Command Mode" on every letter selects it: "make this more polite", "translate into Tamil", "make it shorter" |
| Whisper Mode | Check a trader's price while he stands there; health questions at night or in hospital |
| Hands-free lock | A Kisan Mitra dictating ten farmers' needs in one go |
| Notetaker | Paste an FPO or gram sabha meeting recap into the Kisan Mitra desk; each farmer gets a booking |
| Wispr Flow API | The app's own mic, once a key is approved (see below) |

## Built-in Wispr Flow mic

The app's mic can run on **Wispr Flow's speech-to-text**, not just the browser's. Tap the mic, speak, pause: the app records 16 kHz mono WAV (the format the [Wispr Flow API](https://api-docs.wisprflow.ai) asks for), stops by itself after a short silence, and sends it to our server, which calls Wispr Flow with the API key. The key **never reaches the phone**. Each call tells Wispr the speaker may mix Hindi and English (Hinglish), and passes the pilot village and provider names as a dictionary so names like *Ormanjhi* come out right.

- Turn it on: put `WISPR_API_KEY=...` in `.env` (see `.env.example`) and restart. The mic then shows a purple dot and **"आवाज़: Wispr Flow"**, and says "Wispr Flow लिख रहा है…" while the text comes back.
- Wispr Flow API access is given by the Wispr team on request (enterprise@wisprflow.ai). Without a key, or if a call fails, the app switches to the browser's own speech recognition and says so. Nothing breaks.
- The Wispr Flow **app** (Ctrl + Win on Windows, fn on Mac) still works too: it types into any text box here, and the speaking bar sends a dictated phrase by itself.
- Microphones need `https://` or `localhost`.

API: `POST /api/voice/transcribe` with `{ "audio": "<base64 16 kHz WAV>", "lang": "hi" }` returns `{ "text", "language", "engine": "wispr-flow" }`.

## Kisan Mitra desk (`/mitra`)

For the village helper (Kisan Mitra, FPO coordinator, volunteer) who takes calls from many farmers on a rain night. They press the Wispr Flow mic once and say everyone's needs:

> "Sab kisan Kanke ke hain, kal subah baarish hai. Ramesh ji, teen acre dhaan, harvester chahiye. Sunita devi, do acre gehun, chaar mazdoor. Mohan ji Ormanjhi se, makka, harvester aur do mazdoor."

Fasal Rescue splits it into **one rescue per farmer** (names with ji / devi / bhai, "agla kisan", numbered lists, or a new crop and field size), applies details said once for everyone (village, deadline, weather), and shows a card per farmer. A missing detail is asked on that farmer's card and answered by voice or typing. After reading each plan to the farmer, the helper confirms all bookings at once; the cards then show providers accepting and on the way, and each card opens the farmer's own screen. It is linked from the Wispr Flow section on the home screen.

API: `POST /api/mitra/bookings` `{ text, lang }`, `POST /api/mitra/cards` `{ ids }`, `POST /api/mitra/confirm` `{ ids }`.

## 🎙️ Voice capabilities

| Capability | How it works | Needs a key? |
|---|---|---|
| Voice input | Browser Speech Recognition (`hi-IN` / `en-IN`), best in Chrome or Edge | No |
| Built-in Wispr Flow mic | The mic records and transcribes with the Wispr Flow API (Hinglish-aware, village names as dictionary); falls back to the browser if unavailable | `WISPR_API_KEY` |
| Wispr Flow app | Wispr Flow dictates into any focused text box, so the composer box at the bottom is the Wispr Flow entry point. A dictated phrase is **sent automatically** after a short pause. | No |
| Hands-free mode | After the first mic tap, the mic re-opens by itself after each spoken reply | No |
| Spoken replies | Browser Text-to-Speech in the farmer's language. **Microsoft Edge** includes natural voices for all 10 languages; Chrome on Windows mainly has Hindi and English. If a language has no voice on the device, replies are shown as text (we never read Tamil with an English voice). | No |
| Tap-to-answer | Every follow-up question shows big answer chips in the farmer's language, plus "Use my location" | No |
| Understanding | Local rule-based NLU (`server/src/nlu.js`) for 10 languages | No |
| Open questions | Built-in help desk; optional Gemini / Claude | Optional |

**Fallbacks:** if speech recognition is unsupported, blocked or offline, the app shows a clear message and the farmer can type or dictate with Wispr Flow. Three labelled **demo requests** are also provided. Conversation state is saved on the server and in `localStorage`, so a reload does not lose progress. Only transcribed text is stored, **never raw audio**.

### Try these phrases
- `Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye`
- Village follow-up: `Kanke` (or `बेड़ो`; an unknown village such as `Pithoria` gets a request for the nearest pilot village)
- Farm size: `do acre`, `dhai bigha`, `50 dismil`
- Correction: `paanch nahi, saat mazdoor` · `tractor nahi harvester chahiye` · `sirf mazdoor chahiye`
- Confirm: `haan, confirm kar do`
- In the tracker, tap **Simulate provider cancel**, then say `haan` to accept the backup

---

## 🧱 Architecture

```
client/ (React + Tailwind, Vite)          server/ (Node.js + Express)
 ├─ voice.js     mic + TTS hooks           ├─ nlu.js      10-language extraction + corrections
 │                                          ├─ lang/       one pack per language + auto-detection
 │                                          ├─ network.js  pilot dataset or simulated local network
 │                                          ├─ assistant.js routes each message: rescue vs question
 │                                          ├─ helpdesk.js 7 help topics + live weather (Open-Meteo)
 │                                          ├─ ai.js       optional Gemini / Claude for anything else
 ├─ screens/     Voice Home                ├─ dialog.js   conversation state machine + bookings
 │               Emergency Assessment      ├─ matcher.js  distance/ETA/cost ranking, labour group pooling
 │               Resource Matching         ├─ i18n.js     composes spoken replies from the language packs
 │               Rescue Plan               ├─ store.js    JSON session persistence
 │               Rescue Tracker            ├─ app.js      REST API + static hosting
 └─ components/  mic, composer, transcript └─ data/       20 simulated providers · 5 Jharkhand villages
```

**Conversation stages:** `start → collecting → review → plan → booked ⇄ backup_pending`

**API**

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | health check (`keysRequired: false`) |
| GET | `/api/meta` | villages and display labels |
| GET | `/api/providers` | simulated provider database |
| POST | `/api/sessions` | start a conversation |
| GET/PATCH | `/api/sessions/:id` | restore state or switch language |
| POST | `/api/sessions/:id/messages` | `{ text }`, one farmer utterance |
| POST | `/api/sessions/:id/location` | `{ lat, lng }`, share GPS location |
| (same) | `/api/sessions/:id/messages` | also answers help-desk / AI questions; response `kind` = `rescue`, `weather`, `pmkisan`, …, `ai` or `general` |
| GET | `/api/sessions/:id/network` | providers serving this session's place |
| POST | `/api/sessions/:id/simulate-cancel` | demo: a provider cancels, and a backup is proposed |

**Anywhere in India:** any village name is accepted. The 5 Jharkhand pilot villages use the hand-made provider dataset. Every other place, or a GPS point (via `POST /api/sessions/:id/location`), gets a deterministic **simulated** local network of custom-hiring centres, FPO machinery banks and labour groups, clearly labelled as simulated.

**Matching logic:** providers already on another farmer's active job are skipped until that job's travel and work time is over, and availability is checked again at the moment the farmer says "हां". For each remaining provider, road distance is estimated (straight-line × 1.3); ETA = time until free + travel; finish = ETA + work hours for the farm size. Candidates are ranked by *finishes before the deadline* → *partner app open now* → *ETA* → *price*, and every pick carries the reasons it won. Labour groups are pooled until the requested head-count is reached. Full write-up: [`docs/EVIDENCE.md`](docs/EVIDENCE.md) · judging matrix: [`docs/JUDGING_MATRIX.md`](docs/JUDGING_MATRIX.md) · mentor guide: [`docs/MENTOR_GUIDE.md`](docs/MENTOR_GUIDE.md) · release checklist: [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md) · voice test checklist: [`docs/VOICE_TEST_CHECKLIST.md`](docs/VOICE_TEST_CHECKLIST.md) · off-script results: [`docs/OFFSCRIPT.md`](docs/OFFSCRIPT.md) · finale script: [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

---

## 🚧 Limitations (honest)
- Bookings, providers, prices and weather are simulated. No payments and no real notifications.
- Browser speech recognition depends on the browser (Chrome/Edge are best) and usually needs internet. Its accuracy on regional accents and dialects (Sadri, Bhojpuri, Santhali-influenced Hindi) still needs field testing.
- The rule-based NLU covers the core harvest-emergency vocabulary in 10 languages, not open-ended conversation. Regional phrasing still needs review by native speakers.
- Languages outside these 10 (e.g. Malayalam, Assamese, Urdu) are not understood yet.
- Outside the 5 Jharkhand pilot villages, providers are simulated.
- Truly open-ended questions and reading photos need the optional AI key, and a photo answer is a first opinion, not a lab test; live mandi prices are not available yet; the weather forecast needs internet.

## 🗺️ Roadmap (finale)
Predictive weather alerts · community resource sharing (split a harvester across neighbouring farms) · UPI payments · an IVR phone line for feature phones · an optional AI understanding layer for open-ended speech and more languages · provider app · FPO and cooperative partnerships.
