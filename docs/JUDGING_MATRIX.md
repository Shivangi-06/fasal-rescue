# Judging evidence matrix

Mapped to the criteria named in the team's brief: technical depth, best use of voice, best UX, live reliability, trust and safety, plus multilingual reach and commercial credibility. **Check the headings against the official Scaler × Wispr Flow rubric on the day.** Every row points to working code and a test, or says plainly that it is unverified.

Legend: ✅ automated test · 🌐 browser check (Playwright, phone + laptop) · 👤 manual check still to do · ⚠ known limitation

## 1. Technical depth (more than an AI wrapper)

| Claim | Where in the code | Evidence | Limitation |
|---|---|---|---|
| Rescue works with **no AI key** | `nlu.js`, `dialog.js`, `matcher.js` | ✅ whole suite runs with AI off; release start shows `keysRequired: false` | AI is used only for open crop questions and languages beyond the 10 |
| Rule-based understanding in 10 languages + Hinglish: numbers in words, fractions, local units, negation, corrections | `nlu.js`, `lang/*.js` | ✅ `languages.test.js` (one full request per language), `offscript.test.js` (fractions, regional village names) | ⚠ keyword-based: unusual phrasing can miss; the app then asks again |
| Dialogue state machine with read-back, corrections at any step, backing out, voice cancel with confirmation | `dialog.js` | ✅ `engine.test.js`, `offscript.test.js`, `localisation.test.js` (cancel prompts in all 10 languages) | |
| Ranking by finish-before-deadline → online → ETA → price, with the reasons attached | `matcher.js` (`rankProviders`, `whyChosen`) | ✅ why fields and spoken sentence; 🌐 plan screen strip | ⚠ a job too big for one machine is not split across two |
| Two-sided live jobs: offer, voice accept/decline, withdraw after accepting, automatic backup | `live.js`, `ProviderApp.jsx` | ✅ withdraw → backup → "हां"; 🌐 three-browser flagship | Phones poll every 1.5 s (no push) |

## 2. Best use of voice and Wispr Flow

| Claim | Where | Evidence | Limitation |
|---|---|---|---|
| One voice box routes everything: rescue, help topics, claim, fraud, health, schemes, lessons | `assistant.js` | ✅ helpdesk, sections and welcome tests | |
| Wispr Flow as the voice layer: desktop/phone dictation into the speaking bar (auto-send), built-in Wispr Flow mic via API with a farm dictionary | `wisprMode.js`, `wispr.js`, `server/src/wispr.js` | ✅ API request shape, dictionary, no-key fallback (simulated API) | 👤 **real Wispr Flow dictation not yet tested** (`VOICE_TEST_CHECKLIST.md` A) |
| "Wispr Flow" badge only when verified against a real Wispr Flow transcript | `app.js` `inputMethod` | ✅ `wispr-mitra.test.js` (claimed → "burst"; real → "wispr"; mic → "mic") | Desktop dictation shows "dictated or pasted" (a browser can't tell dictation from a paste) |
| Spoken follow-ups, confirmations, corrections, status, cancellation | `dialog.js` | ✅ engine and localisation tests | |
| States for every moment: listening, writing, understanding, finding, speaking (Stop), waiting, confirm, booked, backup, offline | `shell/voiceStatus.js` | 🌐 screenshots `docs/screens/04, 05, 13` | 👤 live mic states not yet seen with a real mic |
| Never speaks over an open mic; mic stops speech; Stop button | `voice.js`, `App.jsx` | Code review | 👤 checklist B |

## 3. Best UX

| Claim | Evidence | Limitation |
|---|---|---|
| Voice-first home: one big mic, urgent rescue card, four pillars, bottom navigation | 🌐 `docs/screens/02, 18`; full-app sweep shows no broken controls on phone and laptop | 👤 real Android phone not yet checked |
| The plan shows its reasoning: deadline, providers checked, busy, finish time, "क्यों चुना" | 🌐 `docs/screens/05` | |
| Large touch targets, high-contrast palette, aria labels on pillars and status | 🌐 sweep; screen-reader names checked | Not audited with a real screen reader |
| Walk-in, tour, animated story page for all three roles | 🌐 `docs/screens/01, 19` | |

## 4. Live reliability

| Claim | Evidence | Limitation |
|---|---|---|
| No double booking, including **simultaneous** confirmations (8 farmers + Kisan Mitra) | ✅ `engine.test.js` | ⚠ guaranteed within **one** server process (the demo setup); several copies would need a shared lock |
| Re-check at "हां", honest re-plan if taken | ✅ | |
| Refresh / second device restores state | 🌐 `rel.py` | Sessions stored in a JSON file (pilot scale) |
| Network drop: status line, failed message kept with "फिर भेजें" | 🌐 `rel.py` | |
| Mic blocked / no speech recognition / no voice for a language: plain message and alternative | 🌐 blocked mic; code review for the rest | |
| Missing keys: device mic and offline answers | ✅ no-key tests; release start | |
| Docker | Dockerfile steps run by hand on a clean copy | ⚠ **`docker compose up` not verified** (Docker Hub blocked here) 👤 |

## 5. Trust and safety

| Claim | Evidence | Limitation |
|---|---|---|
| Distress (suicide, self-harm) at any step, in all 10 languages: caring reply, Tele-MANAS 14416, 112 | ✅ `offscript.test.js`, `localisation.test.js` | Keyword detection can miss indirect phrasing |
| Medical emergencies: 108 first (112 if 108 fails), first aid that avoids harmful myths, poison helpline 1800-116-117 | ✅ | Hindi/English get detailed cards; other languages get a short spoken reply |
| Fraud: OTP, KYC links, remote-access apps, middleman fees, below-MSP prices, short bills | ✅ sections tests, middleman test | |
| Helpline numbers verified against official sources on 12 Dec 2026 | `OFFSCRIPT.md` | |
| Simulated providers, prices and bookings labelled on every screen and spoken in every language | Code review + 🌐 screenshots | |
| Delete my data by voice; impact page without names or numbers | ✅ trust tests; 🌐 delete → 404 | Small photo previews are kept until deleted |
| No overpromising (no guaranteed eligibility, payout or cure) | Wording review, `OFFSCRIPT.md` | |

## 6. Multilingual reach

| Claim | Evidence | Limitation |
|---|---|---|
| 10 languages work end to end with no key, including the newest spoken lines | ✅ `languages.test.js`, `localisation.test.js` | ⚠ the newest lines (why-chosen, cancel, distress, emergency) are **not yet native-speaker reviewed** |
| 87 more Wispr Flow languages through translation | Code + no-key message test | Needs the AI key; plainly said in the walk-in and replies |

## 7. Commercial credibility

| Claim | Evidence | Limitation |
|---|---|---|
| Three-sided product (farmer, Seva Saathi, Kisan Mitra) on one engine | 🌐 flagship run | Pilot data is hand-made (20 providers, 5 villages) |
| Runs on cheap hardware with no paid API in the core flow | Release start with an empty environment | |
| Impact page counts usage without personal data | ✅ trust tests | Counts include demo and test conversations (said on the page) |

## What has not been verified (say this if asked)

- Real microphone and Wispr Flow dictation on the stage laptop.
- `docker compose up` on a machine with Docker Hub access.
- A production deployment.
- Native-speaker review of the newest translations.
