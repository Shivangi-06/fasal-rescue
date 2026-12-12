# Language and voice capability matrix

*Updated 12 Dec 2026 (evening). An honest account: read §1 before quoting any line of it.*

## 1. What was and was not verified

| Kind of check | Result | What it proves | What it does **not** prove |
|---|---|---|---|
| Server tests (`cd server && npm test`) | **145 pass, 0 fail** | Understanding, booking, safety lines and village names in all 10 languages; the optional server voice against a simulated Sarvam; `.env` loading; one bundled clip per fixed sentence per language | Anything about real audio |
| Simulated-browser voice checks (`qa/voice_sim.py`) | **54 / 54 pass** | Which voice the app picks and what it says, in every language and every fallback (fake speech engine records each utterance) | How it sounds, or whether a real browser has that voice |
| Browser regressions (phone/laptop sweep, course, Tamil, reliability, Kisan Mitra, two-phone flagship) | all pass | Screens, journeys and booking logic still work | Real microphones or speakers |
| **Audible test on a real device** | **not done by the build environment** (no speakers, no real voices) | — | — |
| Sarvam with a real key | **not done** (no key in the build environment) | — | — |

A language is **not** counted as voice-supported because its text is shown, or because an automated check passed. §6 is the checklist to do by ear.

## 2. Root cause of the silent regional languages

1. **Browsers have few Indian voices.** Chrome on Windows usually has Hindi and English only. Edge offers online "Natural" voices for more Indian languages, but needs the internet and sometimes lists broken ones ("undefined"). Android Chrome uses the phone's own speech engine.
2. **The walk-in set only a language tag and never chose a voice**, so a browser without that voice stayed silent or used the wrong one.
3. **A missing voice gave one English warning, then silence.** There was no retry.
4. **Hindi narration on the language screen.** A remembered language (often Hindi) made the first screen read itself aloud before the farmer chose anything.
5. **Hindi fallback.** Help-section answers exist only in Hindi/English without an AI key, so a Bengali user could hear Hindi.
6. **Role picker always spoke Hindi.**
7. **Voices load late**, and nothing waited for them.
8. Found along the way:
   - `npm start` never read `server/.env`; only Docker did. A key there was silently ignored.
   - Gujarati, Punjabi and Odia farmers saying a village name in their own script were not understood.

## 3. The fix: layered speech

One service (`client/src/speech.js`) speaks for every screen. For each sentence it tries, in order:

0. **A bundled clip of that exact sentence** (`client/public/audio/<lang>-<hash>.mp3`):
   - Used for the 10 language previews, every walk-in step, role names, "test my voice" and the "Hindi/English only" note: **119 sentences, ~6,900 characters**.
   - Generated once by `node scripts/pregen-audio.mjs` with a Sarvam key, then committed.
   - After that it needs no key and no device voice, and the service worker caches it for offline use.
1. **A device voice for exactly that language**:
   - waits for voices to load;
   - prefers Natural/Neural voices;
   - ignores broken ones.
2. **The optional server voice** (`POST /api/tts`, Sarvam Bulbul):
   - for dynamic replies with names, places and prices;
   - the key stays on the server; repeats are cached (300 entries).
3. **Marathi only:** the Hindi voice (same script), marked "approximate".
4. **Nothing:** a note in the farmer's own language with **Listen again**. It never speaks Hindi in place of Bengali, and it never fails silently.

**Rules that apply everywhere:**
- Nothing is spoken while the mic or Wispr Flow is recording. A reply that arrives as the mic closes is held and spoken right after.
- Any new speech or language change stops the old speech at once.
- Voice on/off, speed and the chosen language are remembered.

**First screen:**
- One greeting rotating through the 10 languages, never all at once.
- **Nothing spoken until a speaker is tapped.**
- Each card's preview says the language's own name, then a welcome, so someone who cannot read can find their language by ear.
- Choosing a language stops any audio and continues onboarding in it.

## 4. Capability matrix

Legend:
- ✅ works with no key (tested as in §1)
- 🔑 needs an optional key
- 🌐 needs the internet
- ◐ depends on the device or browser
- ✗ not available

### 4a. The 10 core languages

| Capability | hi | en | bn | mr | ta | te | kn | gu | pa | or |
|---|---|---|---|---|---|---|---|---|---|---|
| Interface text | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Direct understanding (rule engine, no AI) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Village names in own script | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ *(fixed today)* | ✅ *(fixed today)* | ✅ *(fixed today)* |
| Rescue replies, confirmations, cancellation, backup | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Emergency and distress lines (112/108) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Help sections (claims, applications, accounts, health, lessons, schemes) | ✅ | ✅ | 🔑 translated, else a note in bn | 🔑 / note | 🔑 / note | 🔑 / note | 🔑 / note | 🔑 / note | 🔑 / note | 🔑 / note |
| Speech-to-text: device mic | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 |
| Speech-to-text: Wispr Flow app | ✅ (Wispr Flow's own language list) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Voice preview and walk-in, bundled clips | after one pregen run | ← | ← | ← | ← | ← | ← | ← | ← | ← |
| Spoken replies: Chrome on Windows | usually ✅ | usually ✅ | usually ✗ | Hindi voice, approximate | usually ✗ | usually ✗ | usually ✗ | usually ✗ | usually ✗ | usually ✗ |
| Spoken replies: Edge on Windows | ✅ | ✅ | ◐🌐 online voice | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 | ◐🌐 |
| Spoken replies: Android Chrome | ◐ | ◐ | ◐ phone language pack | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ |
| Spoken replies: any browser with `SARVAM_API_KEY` | 🔑🌐 | 🔑🌐 | 🔑🌐 | 🔑🌐 | 🔑🌐 | 🔑🌐 | 🔑🌐 | 🔑🌐 | 🔑🌐 | 🔑🌐 (sent as od-IN) |
| Full journey in simulation (preview → onboarding → request → plan → booked, every line in that language's voice) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Heard on a real device** | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ | ☐ |

"Usually" means what vendor voice lists show. It was not tested here.

### 4b. The 86 more languages through Wispr Flow
- Speech-to-text works through the Wispr Flow app.
- Understanding and replies depend on translation, which needs 🔑 an AI key.
- There is no bundled audio for them, and device voices are rare.
- Treat these as **translation-dependent**, not supported in the same way as the 10.

### 4c. Offline

| Works offline (local server) | Needs the internet |
|---|---|
| Understanding, matching, booking, safety lines, all 10 languages' text, bundled clips once cached, Windows local voices (e.g. Hindi/English) | Edge online voices, device speech recognition in Chrome, Sarvam voice, weather, AI translation |

### 4d. Parts not yet multilingual
- **Seva Saathi provider app:** Hindi only.
- **Kisan Mitra desk:** Hindi/English.
- **Story page narration:** English (the story has no language switch).
- **Language course:** speaks Hindi/English target words, by design.

## 5. External speech providers evaluated

| Provider | All 10 languages? | Cost | Access | Decision |
|---|---|---|---|---|
| **Sarvam Bulbul** | **Yes**: 11 Indian languages including Odia (`od-IN`) and Punjabi | ₹30 per 10,000 characters (Bulbul v3); free credits on sign-up (₹100 in the docs; the pricing page says ₹1,000) | Instant self-serve key | **Chosen** (optional). Pre-generating all 119 fixed sentences costs **about ₹21** once. Dynamic replies: a typical reply is ~250 characters ≈ ₹0.75. |
| Azure AI Speech | Bengali and most others confirmed; Punjabi and Odia voice names not confirmed by me | Free tier 0.5 million characters a month | Azure account | Not added: couldn't confirm Punjabi and Odia voices tonight |
| Google Cloud TTS | Bengali, Marathi and Tamil yes; Punjabi in preview; **no Odia voice found** | Paid per character | GCP billing account | Not added: no Odia |
| Bhashini (Government of India) | Supports the Indian languages, Odia included | Free | Registration with a review before keys are issued | Not added: approval wait, unsuitable for tomorrow. A good pilot option. |

The bundled clips use Sarvam's voice. They remain Sarvam's generated audio under Sarvam's terms of service; read those before publishing beyond the hackathon.

## 6. Real-device rehearsal: fill this in on the finale laptop

See `REHEARSAL_CHECKLIST.md`. Copy the results here:

| Language | Chrome: heard? | Edge: heard? | Android: heard? | With clips/Sarvam: heard? | Notes |
|---|---|---|---|---|---|
| Hindi | | | | | |
| English | | | | | |
| Bengali | | | | | |
| Marathi | | | | | |
| Tamil | | | | | |
| Telugu | | | | | |
| Kannada | | | | | |
| Gujarati | | | | | |
| Punjabi | | | | | |
| Odia | | | | | |

Sources:
- [Sarvam API pricing](https://sarvam.ai/api-pricing)
- [Sarvam pricing docs](https://docs.sarvam.ai/api/getting-started/pricing)
- [Azure Speech pricing](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/)
- [Azure voice list](https://learn.microsoft.com/azure/ai-services/speech-service/language-support?tabs=tts)
- [Google Cloud TTS voices](https://docs.cloud.google.com/text-to-speech/docs/voices)
- [Chirp 3 HD languages](https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd)
- [Bhashini onboarding](https://bhashini.gitbook.io/bhashini-apis/pre-requisites-and-onboarding)
