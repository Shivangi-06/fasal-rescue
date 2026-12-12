# Finale: 3-minute script and demo environment

*13 Dec 2026. The longer 4-minute version is `DEMO_SCRIPT.md`; this is the one for the stage.*

## What is what (say it this way if asked)

| Label | What it covers |
|---|---|
| **Tested, automated** | Understanding in 10 languages, correction, matching, no double booking (including simultaneous confirmations), cancellation and backup, Kisan Mitra splitting: 145 server tests plus browser runs. Voice routing in all 10 languages, checked with a simulated speech engine (54 checks). |
| **Tested by you tonight** | Fill in from the rehearsal: real mic, Wispr Flow, voices you actually heard, phone on Wi-Fi, Docker. |
| **Simulated** | Providers, prices, villages (20 hand-made providers, 5 villages near Ranchi), bookings, the cancellation trigger, weather fallback. Sunil, Ramesh and Meena are fictional. |
| **Optional, off by default** | Sarvam voice (`SARVAM_API_KEY`), AI translation for the 86 more languages and help answers (Gemini/Claude key), built-in Wispr Flow mic (`WISPR_API_KEY`). The app runs fully without any key. |
| **Future** | A district pilot with real providers, a shared database for many servers, phone-call (IVR) access, payments. |

## Demo environment (set up 10 minutes before)

**Reset to a clean world** (Ramesh online and free, no old bookings). The fixed numbers below hold only from a clean start:
- `npm start`: stop the server (Ctrl+C), delete `server\runtime\sessions.json`, run `npm.cmd start`.
- Docker: `docker compose down` then `docker compose up -d` (the session file lives inside the container).

**Open, in this order:**
1. **Phone** (Ramesh, Seva Saathi): `http://<laptop-ip>:3000/?role=provider&id=P01`. Leave it open, screen on, volume up.
2. **Laptop tab 2** (Meena, Kisan Mitra): `http://localhost:3000/?role=mitra`.
3. **Laptop tab 1** (Sunil, projected): `http://localhost:3000/start` → **मैं किसान हूं** → Profile → बोलने का तरीका → **Wispr Flow**. Go back to Home and click once in the speaking bar.

**Fixed facts** (identical on the story page, in the script and in the engine):

| Item | Value |
|---|---|
| Farmer | Sunil, Kanke (Jharkhand), wheat, says 2 acres then corrects to **3** |
| Rain | Tomorrow 10 AM (forecast at 6 PM: 16 hours) |
| Picked | **Ramesh Mahto**, Kanke, 3 km, arrives ~40 min, ₹6,600, open on the app |
| Backup after cancel | The next harvester that still beats the rain, picked live: **Anil Munda** (Ormanjhi, ~99 min, ₹7,200) or **Suresh Oraon** (Bero, ~188 min, ₹6,000) depending on timing. Read the name off the screen. |
| Meena's farmer | Ramu ji, Kanke, paddy 3 acres: gets a different harvester, never Ramesh |

**Sentences** (also usable as typed fallbacks; copy them into Notepad beforehand):
1. `कल सुबह भारी बारिश है, मेरा दो एकड़ गेहूं कांके में खड़ा है, हार्वेस्टर चाहिए कल तक`
2. `दो नहीं, तीन एकड़ है`
3. `हां, सही है`
4. `हां, कन्फर्म कर दो`
5. Meena: `रामू जी, कांके, धान तीन एकड़, कल तक हार्वेस्टर चाहिए।`
6. `हां, बैकअप भेज दो`

## The 3 minutes

| Time | Say (word for word) | Do / click | They see |
|---|---|---|---|
| **0:00–0:20** | "Sunil has two acres of wheat in Kanke. Heavy rain comes at ten tomorrow morning. Four months of work, one night to find a harvester, and every app he knows wants typing in English. Watch him just speak." | Stand by the laptop, speaking bar active. | Bolo Kisan home: mic, Fasal Rescue card, four services. |
| **0:20–0:45** | *(as Sunil, into Wispr Flow, naturally)* Sentence 1. Then: "Wispr Flow turns his speech into clean text. Bolo Kisan's own engine, no AI key, turns that text into a request." | Hold **Ctrl + Win** (Mac: **fn**), speak, let go. Don't touch the keyboard: it sends itself after about 1.4 s. | Status **समझ रहा हूं…**, then the review card: गेहूं · 2 एकड़ · कांके · हार्वेस्टर · कल तक. |
| **0:45–1:00** | *(as Sunil)* Sentence 2. "He changed his mind by voice. Nothing retyped, no form." | Wispr Flow again. | Acres change 2 → 3 on the card. |
| **1:00–1:30** | *(as Sunil)* Sentence 3. "It checked every harvester: can they finish before the rain, are they online now, who arrives first, and only then who's cheapest. And it says why." | Point at **क्यों चुना** and the deadline strip. | Plan: Ramesh Mahto, 3 km, on time, ₹6,600, with reasons. |
| **1:30–1:50** | *(as Sunil)* Sentence 4. "Ramesh is a real person on the other side, and he answers by voice too." | Hold up the phone; tap **हां, आ रहा हूं** (or say it). | Phone buzzes and reads the job aloud; Sunil's screen shows **बुक हो गया** and the tracker. |
| **1:50–2:15** | "Meena helps forty families. She dictates for another farmer, and the system will never give her Ramesh, because Ramesh is already booked." | Tab 2: Wispr Flow sentence 5 → **बुकिंग बनाएं** → **सबकी बुकिंग पक्की करें**. | Ramu ji booked with a **different** harvester. |
| **2:15–2:45** | "Now the worst case: Ramesh's machine breaks at night." *(on phone)* Then *(as Sunil)* sentence 6. "It didn't just say sorry. It found the next harvester that still beats the rain, and booked it when Sunil said yes." | Phone: **✕ नहीं आ पाऊंगा**. Back on tab 1, say sentence 6. | Sunil hears: *Ramesh Mahto ने बुकिंग रद्द कर दी। बैकअप मिला: …* (name read live); tracker shows Ramesh crossed out, the backup booked. |
| **2:45–3:00** | "Ten Indian languages understood directly, a farmer, a machine owner and a village helper on one engine, 145 automated tests, and no AI key required. Bolo Kisan: बस बोलिए, काम हो जाएगा." | *(Optional, only if Bengali was heard in rehearsal: tap the header language → বাংলা and let one line play.)* | Final screen. |

**If you're behind at 2:15:** skip Meena and go straight to the cancellation. It is the strongest moment.

## If something breaks (don't apologise, switch)

| Problem | Do this |
|---|---|
| Wispr Flow types nothing | Windows: **Alt + Shift + Z** pastes the last dictation. Otherwise paste the sentence from Notepad: it still sends itself. Say: "Same text, same engine." |
| Text arrives but doesn't send | Press **Enter**. |
| Wrong provider picked | The world wasn't clean, or Ramesh's phone was closed. Say "it picked by availability, as it should", and continue. |
| Phone can't reach the laptop | Open Ramesh in a laptop window: `localhost:3000/?role=provider&id=P01`. |
| No sound | Voices depend on the device. The text on screen is the same answer; mention the optional Sarvam voice. |
| Wi-Fi down | Everything except weather and voices from the cloud runs on the laptop. Keep going. |
