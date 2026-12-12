# Language and voice support matrix

*Updated 12 Dec 2026. This is an honest account. Read §1 before quoting any line of it.*

## 1. What was and was not tested

- **No language has been audibly tested by the build environment.** It has no speakers and no real browser voices. None of the results below come from listening.
- **Simulated-browser checks (32, all passing):** `qa/voice_sim.py` replaces the browser's speech engine with a fake. The fake lists a chosen set of voices and records every utterance: its text, its language tag and the voice picked. That shows *which voice the app asks for and what it says*. It does not show how the voice sounds, or whether a real browser has that voice.
- **Server tests (140, all passing):** they include 4 tests of the optional server voice against a simulated Sarvam API. **It has not been called with a real key.**
- **Still to do by a person:** the B2 section of `VOICE_TEST_CHECKLIST.md`, on Chrome, Edge and an Android phone, filled into §4 below.

A language is **not** counted as voice-supported because its text is shown, or because an automated check passed.

## 2. Why Bengali and other languages were silent (root cause)

1. **Browsers have few Indian voices.** Desktop Chrome usually has Hindi and English among the Indian languages, and no Bengali, Tamil, Telugu, Kannada, Gujarati, Punjabi or Odia. Edge can offer Microsoft's online "Natural" voices for several Indian languages, but it needs the internet and sometimes lists broken voices named "undefined". Android Chrome uses the phone's speech engine, so what you get depends on which language packs are installed.
2. **The walk-in screen only set a language tag.** It never chose a voice, so a browser without that voice stayed silent or read the text with the wrong voice.
3. **No retry, and an English-only warning.** When no voice existed, the app showed one English message and then stayed silent for good.
4. **Hindi fallback.** Without an AI key, answers for claims, applications, accounts, health, lessons and schemes exist only in Hindi and English. A Bengali user could have heard them read in Hindi.
5. **Role picker** always spoke Hindi.
6. **Voices load late.** Chrome and Edge fill their voice list a moment after the page opens, and nothing waited for it.

## 3. What changed

- **One speech service** (`client/src/speech.js`) used by every screen that speaks a farmer's language:
  - It waits for voices to load and always picks an explicit voice: the exact locale first, then the same language.
  - It ignores broken "undefined" voices.
  - It stops the previous speech whenever new speech starts or the language changes.
  - It has an 800 ms watchdog for a voice that never starts.
  - If the device voice fails, it falls back to the server voice, and then to a visible note.
- **It never reads one language with another language's voice.** The one exception is Marathi on a Hindi-only device: it uses the Hindi voice (same script) and the badge says it is approximate.
- **When there is no voice:** a note in the farmer's language, with **Listen again**. If speech is blocked, a separate note asks for a tap.
- **Optional server voice:** `SARVAM_API_KEY` in `server/.env` turns on Sarvam Bulbul text-to-speech through `POST /api/tts`. The key stays on the server. Without it, nothing changes and no AI key is required for anything.
- **Neutral first screen:**
  - A greeting in 10 scripts and "choose your language" in 10 languages, with nothing spoken until the farmer taps.
  - Every language has a 🔊 preview, or a 🔇 if this device cannot speak it.
  - After choosing, onboarding is in that language, and the choice is remembered.
  - The tour pictures and the plan's "why this one" line are now in all 10 languages. They were Hindi/English before.
- **Profile → Voice:** whether this device speaks the language and how, Test my voice, Replay last, Stop, speed (slow/normal/fast), and Voice on/off. All are remembered.
- **Hindi-only sections:** without an AI key, a Bengali user is told, in Bengali, that this answer is available in Hindi/English only. It is never read to him in Hindi.

**Static or dynamic speech.** Every spoken line is generated at run time: replies contain names, places, prices and times. Pre-recorded audio was not added for two reasons. No Indian-language voice was available in the build environment to record it with. And recordings would cover only the fixed sentences (welcome, tour), not the replies that matter.

## 4. Per-language matrix

Key:
- **Device:** what a browser *usually* offers. This is an expectation from vendor voice lists, not something tested here.
- **Server:** spoken by Sarvam when `SARVAM_API_KEY` is set (simulated only).
- **Text:** shown in that language.

| Language | UI text | Voice input (device mic) | Greeting, onboarding, rescue replies, confirmations | Help sections without AI key | Chrome on Windows | Edge on Windows | Android Chrome | Server voice | Audibly tested |
|---|---|---|---|---|---|---|---|---|---|
| Hindi (hi-IN) | ✅ | ✅ where the browser supports it | ✅ | ✅ | usually has a voice | usually has a voice | usually has a voice | ✅ | ☐ not yet |
| English (en-IN) | ✅ | ✅ | ✅ | ✅ | usually has a voice | usually has a voice | usually has a voice | ✅ | ☐ |
| Bengali (bn-IN) | ✅ | depends on browser | ✅ | text note (Hindi/English only) | usually **no voice** → 🔇 + note | online Natural voice, if listed | depends on phone language pack | ✅ | ☐ |
| Marathi (mr-IN) | ✅ | depends on browser | ✅ | note | Hindi voice, marked approximate | Marathi online voice, if listed | depends | ✅ | ☐ |
| Tamil (ta-IN) | ✅ | depends | ✅ | note | usually no voice | online voice, if listed | depends | ✅ | ☐ |
| Telugu (te-IN) | ✅ | depends | ✅ | note | usually no voice | online voice, if listed | depends | ✅ | ☐ |
| Kannada (kn-IN) | ✅ | depends | ✅ | note | usually no voice | online voice, if listed | depends | ✅ | ☐ |
| Gujarati (gu-IN) | ✅ | depends | ✅ | note | usually no voice | online voice, if listed | depends | ✅ | ☐ |
| Punjabi (pa-IN) | ✅ | depends | ✅ | note | usually no voice | online voice, if listed | depends | ✅ | ☐ |
| Odia (or-IN; sent to Sarvam as od-IN) | ✅ | depends | ✅ | note | usually no voice | online voice, if listed | depends | ✅ | ☐ |
| 86 more via Wispr Flow | translated (AI key) | Wispr Flow | translated (AI key) | translated (AI key) | rarely | some | some | no | ☐ |

**Not multilingual (known limits):**
- The Seva Saathi provider app is Hindi only.
- The Kisan Mitra desk is Hindi/English.
- The story page narration is English.
- The language course speaks Hindi/English target words, by design.

### Per-situation checks (simulated, `qa/voice_sim.py`)

| Situation | What the app does | Check |
|---|---|---|
| Bengali chosen, device has only Hindi/English voices | 🔇 on the Bengali speaker; a Bengali note in onboarding; never a Hindi voice | A3, A5–A8 ✅ |
| Bengali voice present (Edge-like) | Preview, onboarding, replies and confirmation all use the bn-IN voice | B1, B2, G2, G3 ✅ |
| Broken "undefined" voices | Ignored, so Bengali still counts as no voice | C1, C2 ✅ |
| No device voice, server voice on | The request goes to `/api/tts` with lang `bn`; Hindi still uses the device voice | D1–D4 ✅ |
| Marathi on a Hindi-only device | Hindi voice, logged as approximate | E1 ✅ |
| Switching language mid-speech | The old speech is cancelled | F1 ✅ |
| Bengali farmer: choose → onboard → harvester → plan → confirm | Every reply spoken in Bengali, none in Hindi | G1–G3 ✅ |
| Voice settings | Status in Bengali; speed and on/off remembered | H1–H4 ✅ |
| First visit | Nothing spoken before a choice; the choice is remembered after reload | A2, A9, A10 ✅ |
| Mic denied | Existing localized notice (reliability check `rel.py`) | ✅ |
| No AI key | Hindi-only answers → note in the farmer's language, not Hindi speech | code path; not separately simulated |
| Server voice error / playback blocked | Note in the farmer's language with Listen again | server test ✅ (502); client path not separately simulated |

## 5. Acceptance

A Bengali farmer can select Bengali, hear the welcome, complete onboarding, request a harvester, understand the plan and confirm it:

- **On a device that has a Bengali voice:** shown in simulation. This should be confirmed by ear on Edge and on an Android phone with Bengali installed.
- **On a device without one (typical Chrome on Windows):** every screen and reply is in Bengali text, with a clear Bengali note that there is no voice. It becomes spoken once `SARVAM_API_KEY` is set (simulated, not tried with a real key).

## 6. For the finale laptop

- Use **Edge** for regional-language demos, or set `SARVAM_API_KEY`.
- Run checklist B2 once on that exact laptop and browser, and write the results into §4.
- Don't promise a judge a spoken language you haven't heard on that machine.

Sources: browser behaviour from Chrome's and Edge's published voice lists and Microsoft's Azure language-support list. Sarvam request format from Sarvam's text-to-speech API reference (docs.sarvam.ai).
