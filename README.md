# 🌾 Fasal Rescue — One Voice Can Save a Harvest

**Fasal Rescue is a voice-first emergency helper for small and marginal farmers in rural India.** The pilot covers 5 villages near Ranchi, Jharkhand.

A farmer speaks one sentence in Hindi, Hinglish or English, for example:

> *"Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye."*

Fasal Rescue then:
1. pulls out the details: crop, threat, machinery, number of labourers and deadline
2. **asks out loud** for anything missing, such as the village or farm size
3. reads the request back and accepts **spoken corrections** (*"paanch nahi, saat mazdoor"*) without starting over
4. matches nearby machinery and labour groups and builds a **rescue plan** with costs and arrival times
5. books it when the farmer says *"haan, confirm kar do"*, then shows a **live tracker**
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

### Tests
```bash
cd server && npm install && npm test
```
16 automated tests cover emergency extraction (Hinglish, Devanagari, English), voice corrections, local units (acre, bigha, decimal), resource matching, the full booking journey, cancellation with backup, and the HTTP API.

---

## 🎙️ Voice capabilities

| Capability | How it works | Needs a key? |
|---|---|---|
| Voice input | Browser Speech Recognition (`hi-IN` / `en-IN`), best in Chrome or Edge | No |
| Wispr Flow | Wispr Flow dictates into any focused text box, so the composer box at the bottom is the Wispr Flow entry point | No |
| Spoken replies | Browser Text-to-Speech, using a Hindi voice when one is installed | No |
| Understanding | Local rule-based NLU (`server/src/nlu.js`) for Devanagari, Roman Hindi and English | No |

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
 ├─ voice.js     mic + TTS hooks           ├─ nlu.js      Hindi/Hinglish/English extraction + corrections
 ├─ screens/     Voice Home                ├─ dialog.js   conversation state machine + bookings
 │               Emergency Assessment      ├─ matcher.js  distance/ETA/cost ranking, labour group pooling
 │               Resource Matching         ├─ i18n.js     spoken replies (Devanagari + English)
 │               Rescue Plan               ├─ store.js    JSON session persistence (text only)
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
| POST | `/api/sessions/:id/simulate-cancel` | demo: a provider cancels, and a backup is proposed |

**Matching logic:** providers that are busy (`availableInHours: null`) are skipped. For each remaining provider, road distance is estimated (straight-line distance × 1.3), and ETA = time until free + travel time. Candidates are ranked by *meets deadline* → *ETA* → *price*. Labour groups are pooled until the requested head-count is reached. Labour days are estimated from farm size: about 3 person-days per acre with a harvester, about 20 for manual harvesting.

---

## 🚧 Limitations (honest)
- Bookings, providers, prices and weather are simulated. No payments and no real notifications.
- Browser speech recognition depends on the browser (Chrome/Edge are best), usually needs internet, and its accuracy on regional accents (Sadri, Santhali-influenced Hindi) still needs field testing.
- The rule-based NLU covers the core harvest-emergency vocabulary, not open-ended conversation.
- The pilot area is fixed at 5 villages (Ormanjhi, Kanke, Namkum, Bero, Mandar).

## 🗺️ Roadmap (finale)
Predictive weather alerts · community resource sharing (split a harvester across neighbouring farms) · UPI payments · an IVR phone line for feature phones · provider app · FPO and cooperative partnerships.
