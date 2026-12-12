# Bolo Kisan: technical evidence

For mentors and judges: what the code actually does, how it was tested, where it falls back, and what it does not do. Every claim points to a file or a test.

## 1. What makes it more than an AI wrapper

The whole farmer-to-provider rescue runs with **no AI key and no paid service**. The model APIs (Gemini or Claude) are optional, and are used only for open-ended crop questions and the languages beyond the app's ten.

| Capability | Where | How |
|---|---|---|
| Understanding 10 Indian languages + Hinglish | `server/src/nlu.js`, `server/src/lang/*.js` | Keyword packs merged across languages, so one sentence can mix scripts. Numbers in words (दो, ఐదుగురు, "two and a half", साढ़े चार, सवा, पौने, दर्जन). Local units (bigha, decimal, guntha, kanal, cent → acres). Negation-aware corrections ("पांच नहीं सात", "tractor nahi chahiye"). |
| A conversation, not a form | `server/src/dialog.js` | State machine `start → collecting → review → plan → booked ⇄ backup_pending`. It asks only for the missing field, reads back before acting, accepts corrections at any step, lets the farmer back out ("रहने दो"), and cancels by voice only after a confirmation. |
| Routing one voice box to everything | `server/src/assistant.js` | Decides between rescue, help topic, section (claim, application, accounts, health, fraud, schemes, lessons) and small talk. A second need in the rescue sentence is answered after booking. Distress and medical emergencies come first, at any step. |
| Provider ranking | `server/src/matcher.js` | Road distance (straight line × 1.3) → ETA = time until free + travel. Finish = ETA + acres ÷ the machine's rate. Ranked by *finishes before the deadline* → *app open now* → *ETA* → *price*. Labour groups are pooled to the head-count. Every pick carries `why` (in time, nearest, cheapest of N, online, rating, how many were busy). |
| Booking conflicts | `busyProviders()` in `dialog.js`, `db.busyFor` in `app.js` | A provider on another farmer's active job is excluded until that job's travel + work time is over. Availability is **checked again at the moment of "हां"**; if someone was taken meanwhile, the farmer is told and re-planned. |
| Two-sided live jobs | `server/src/live.js`, `client/src/screens/ProviderApp.jsx` | An open Seva Saathi app makes that provider "online". The job is read aloud on their phone; they answer by voice or button. Accept → the farmer hears it. Decline, or withdraw after accepting → the farmer is offered the next best backup and approves it by voice. |
| Honest voice labels | `inputMethod()` in `app.js` | "Wispr Flow" is shown only when the text matches what the Wispr Flow API transcribed in the last 2 minutes. Otherwise "device mic" or "dictated or pasted". |
| Safety triage | `server/src/sections.js` (TRIAGE, SCAM), `assistant.js` (DISTRESS) | Rule-based and offline. 108 and the poison helpline for emergencies, Tele-MANAS 14416 for distress, 1930 for fraud. Price checks against MSP. |

## 2. Architecture

```mermaid
flowchart LR
  subgraph Phones["Three apps, one codebase (React 19 + Vite + Tailwind)"]
    F["Kisan app<br/>voice home, plan, tracker"]
    S["Seva Saathi app<br/>jobs read aloud, voice answer"]
    M["Kisan Mitra desk<br/>many farmers in one dictation"]
  end
  subgraph Voice["Voice in / out"]
    W["Wispr Flow<br/>desktop/phone dictation, or<br/>built-in mic via Wispr Flow API"]
    D["Device speech recognition"]
    T["Text-to-speech<br/>(never while the mic is open)"]
  end
  subgraph Server["Node + Express (no key needed)"]
    A["assistant.js<br/>router + safety first"]
    N["nlu.js + lang packs<br/>10 languages, numbers, corrections"]
    G["dialog.js<br/>state machine, confirm, cancel"]
    R["matcher.js<br/>rank, why, finish time"]
    B["busyProviders + re-check<br/>no double booking"]
    L["live.js<br/>offer, accept, decline, withdraw"]
    H["helpdesk / sections<br/>claim, fraud, health, schemes"]
    ST["store.js<br/>sessions as JSON"]
  end
  X["Optional: Gemini/Claude key<br/>Open-Meteo weather"]

  W --> F
  D --> F
  F -->|text + how it arrived| A
  M --> A
  A --> N --> G --> R --> B
  G --> L
  L <-->|poll every 1.5 s| S
  A --> H
  G --> ST
  A -.optional.-> X
  F --> T
```

Session state lives on the server (`store.js`), so a refresh, a second device or the Kisan Mitra desk all see the same booking. Full photos are never stored: only a small preview of the last few (up to 40 KB each) is kept in the conversation, and it is deleted with it ("मेरा डेटा मिटा दो").

## 3. Tests

**140 automated tests, all passing** (`cd server && npm test`, node:test, under a minute). Selected:

| File | Covers |
|---|---|
| `localisation.test.js` | the newest spoken lines in all 10 languages; each cancel prompt's own yes/no phrase works; distress, snake bite and poisoning in 8 more languages; look-alike words don't trigger |
| `engine.test.js` | simultaneous confirmations never share a provider; why-chosen fields and sentence; two farmers never get the same harvester; re-plan when a provider is taken between plan and confirm; voice cancel with yes / no; two needs in one sentence; a provider who accepted then withdraws → backup → accepted by voice |
| `offscript.test.js` | every gap found in the off-script run: fractions, Bengali/Tamil villages, harvest verbs, backing out, no-booking status and cancel, missing machines, outside-pilot labelling, finish-time honesty, crop loss → claim, distress, poisoning, wounds, middleman fraud |
| `wispr-mitra.test.js` | Wispr Flow API call shape and dictionary; no key → 503 and device-mic fallback; **"Wispr Flow" label only for real Wispr Flow transcripts**; Kisan Mitra multi-farmer booking |
| `welcome.test.js`, `trust.test.js`, others | walk-in, help topics, sections, the impact page without personal data, delete-my-data, rate limits, bad input |

**Browser checks** (Playwright, phone 412 px and laptop 1366 px; scripts kept outside the repo):

- Flagship journey in three browsers: Sunil → Ramesh → Meena → withdraw → backup (screenshots `docs/screens/03…14`).
- Reliability: network drop (status line plus "फिर भेजें", message delivered after reconnecting), refresh mid-booking, mic permission blocked, delete data (session returns 404).
- Full-app sweep on phone and laptop with no broken controls or console errors; a lesson course to completion; the Tamil course.

**Off-script:** 38 fresh requests plus 13 safety questions, with first-run failures recorded honestly. See `docs/OFFSCRIPT.md`.

## 4. Fallbacks

| Situation | What happens |
|---|---|
| No AI key | Everything above works. Open crop questions get vetted offline facts; languages beyond the 10 say plainly that they need the key. |
| No Wispr Flow API key | Device speech recognition. Wispr Flow desktop/phone dictation still types into the speaking bar and is sent by itself. |
| Mic blocked, or no speech recognition | Plain message with what to do instead (Wispr Flow or typing). |
| Device has no voice for the language | A note in the farmer's own language with a **Listen again** button; never read with another language's voice. With `SARVAM_API_KEY`, the server voice reads it instead. See `LANGUAGE_VOICE_MATRIX.md`. |
| App talking while the farmer speaks | Speech is not started while the mic is open. A **■ रोकें** button stops speech; tapping the mic interrupts. |
| Network drop | Status line says so; a failed message keeps the words with **फिर भेजें**. |
| Refresh or second device | State restored from the server. |
| Provider declines, withdraws or is taken | Next best backup offered by voice; re-plan with an apology if taken. |
| Outside the 5 pilot villages | A deterministic **example** network; the plan says so out loud. |
| Job too big for the deadline | The plan says how many hours it really needs. |

## 5. Simulated vs real

| Real (works as built) | Simulated (labelled in the app) |
|---|---|
| Language understanding, dialogue, ranking, conflict checks, backup logic | The 20 pilot providers, their phones, rates and ratings (`data/providers.json`) |
| Live two-sided jobs between open browser tabs/phones | Travel progress on the tracker (sped up: 1 demo second = 1 minute) |
| Wispr Flow API transcription (with key) and Wispr Flow dictation | "Booking" means a job offered in this app: no payment, no SMS |
| Open-Meteo weather (when online) | The provider "cancelled" demo button on the tracker |
| Distress, health, fraud and scheme answers (rules and verified numbers) | Example providers outside the pilot villages |

## 6. Known limitations

1. **Live microphone and Wispr Flow were not tested from the build environment.** All testing used the same text path the mic feeds. Rehearse on a real laptop (checklist in `DEMO_SCRIPT.md`).
2. A browser cannot tell Wispr Flow desktop dictation from a paste, so that input is labelled "dictated or pasted". Only the built-in Wispr Flow mic (API key) gets the verified Wispr Flow label.
3. A job too big for one harvester is reported honestly but **not split across two machines** automatically.
4. Since the release round, every spoken line is in all 10 languages, and distress and emergencies are recognised in all 10. The newest translations have **not yet been reviewed by native speakers**, and detailed health and fraud cards are still Hindi/English, with a short spoken reply in the other 8 languages.
5. Livestock and veterinary questions are not covered; the app offers the Kisan Call Centre.
6. Keyword understanding can miss unusual phrasing (see #27 in the off-script run). The app then asks again rather than guessing.
7. Sessions are a JSON file on one server. Conflict checks are atomic within that one process (tested with 8 + 1 simultaneous confirmations); running several server copies would need a shared database and lock.

## 7. Run it without keys

```bash
# Docker (recommended)
docker compose up --build
# then: http://localhost:3000/api/health  →  "keysRequired": false
#       http://localhost:3000/start       →  the farmer walk-in

# Without Docker
cd client && npm install && npm run build
cd ../server && npm install && npm start
cd server && npm test        # 140 tests
```

The Docker image could not be pulled in the build environment (Docker Hub blocked), so the Dockerfile's steps were run by hand on a clean copy instead. A production start with an empty environment returned `keysRequired: false`, and `/`, `/start` and `/story` returned 200. Run `docker compose up --build` once on the demo laptop to be sure.
