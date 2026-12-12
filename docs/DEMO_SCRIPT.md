# Finale demo: Sunil, Ramesh and Meena (about 4 minutes)

> **On stage, use the 3-minute version: [`FINALE_SCRIPT.md`](FINALE_SCRIPT.md).** Jury questions: [`JURY_QA.md`](JURY_QA.md).

Every outcome below comes from the real engine. Nothing is scripted or hard-coded: who gets picked depends on who is online, who is busy and who can finish before the deadline. Rehearsed end to end on 12 Dec 2026 with three browsers (`/tmp` check `flag/run.py`; screenshots in `docs/screens/`).

## Set-up (before you walk up)

| Screen | Open | Who |
|---|---|---|
| Laptop (projected) | `http://localhost:3000/start`, then **मैं किसान हूं** | Sunil, the farmer |
| Your phone, or a judge's | `http://<laptop-ip>:3000/?role=provider&id=P01` | Ramesh Mahto, harvester owner in Kanke |
| Second laptop tab | `http://localhost:3000/?role=mitra` | Meena, the Kisan Mitra |

- Open Ramesh's screen **first** and leave it open. While it is open he is "online", and the matcher prefers online providers who can finish in time.
- Start from a clean server (`npm start` fresh). A rehearsal leaves Ramesh busy on that job for about 5 minutes of demo time: that is the no-double-booking rule working.
- Wispr Flow: in Sunil's **Profile → बोलने का तरीका**, choose **Wispr Flow**. The cursor sits in the speaking bar; hold **Ctrl + Win** (Windows) or **fn** (Mac), speak, let go. The sentence is sent by itself.
- Honest label: text typed by the Wispr Flow desktop app shows **"बोलकर लिखा या चिपकाया"** (dictated or pasted), because a browser cannot tell dictation from a paste. With `WISPR_API_KEY` set, the built-in Wispr Flow mic is used instead and the message shows **🟣 Wispr Flow**, which the server confirms against the real Wispr Flow transcript.

## 1 · Sunil speaks (0:00–0:40)

Say the problem in one line: *"Rain at dawn. Sunil's wheat must be cut tonight, and he can't fill forms."*

Dictate with Wispr Flow, naturally, with one slip:

> **"कल सुबह भारी बारिश है, मेरा दो एकड़ गेहूं कांके में खड़ा है, हार्वेस्टर चाहिए कल तक"**

The status line says **समझ रहा हूं…**, then the review card shows wheat · 2 acres · Kanke · harvester · by tomorrow, and the line **सही है तो "हां" बोलिए, या बदलाव बताइए**.

## 2 · Voice correction (0:40–1:00)

> **"दो नहीं, तीन एकड़ है"**

Reply: *ठीक है, बदल दिया… 3 एकड़…* Point out that nothing was retyped and no field was tapped.

## 3 · Intelligent matching (1:00–1:40)

> **"हां, सही है"**

Status: **सही प्रदाता खोज रहा हूं…**, then the plan. Point at:

- **"Ramesh Mahto को चुना: समय पर पहुंचेंगे, सबसे नज़दीक (3 km), अभी ऐप पर उपलब्ध"**: the ranking explains itself.
- The strip: **समय-सीमा कल (24 घंटे) · जांचे गए N · पूरा होगा ~X घंटे, समय पर**.
- **क्यों चुना** on the card, and **पूरा होगा** (arrival plus work time).

## 4 · Confirmation and two-sided acceptance (1:40–2:20)

> **"हां, कन्फर्म कर दो"**

Ramesh's phone buzzes and reads the job aloud: *"नया काम! कांके में 3 एकड़ गेहूं, हार्वेस्टर चाहिए, कल तक…"*. Hand the phone to a judge to answer by voice: **"हां, आ रहा हूं"**. Sunil's screen says **"Ramesh Mahto ने आपका काम स्वीकार कर लिया है"**, out loud.

## 5 · Meena books another farmer: no double booking (2:20–2:50)

In Meena's tab, dictate: **"रामू जी, कांके, धान तीन एकड़, कल तक हार्वेस्टर चाहिए।"** → **बुकिंग बनाएं** → **सबकी बुकिंग पक्की करें**.

Ramu gets a **different harvester** (in rehearsal, Birsa Agro Services). Ramesh is on Sunil's job, so he is not offered twice. If two farmers confirm at the same moment, the second is told *"माफ़ कीजिए, … बुक हो गए। मैंने नई योजना बनाई है"* and re-planned, never double booked.

## 6 · Cancellation and backup (2:50–3:40)

On Ramesh's phone: **✕ नहीं आ पाऊंगा (मशीन खराब / कोई मजबूरी)**, or say *"माफ़ कीजिए, मशीन खराब हो गई, नहीं आ पाऊंगा"*.

Sunil hears: *"सूचना: Ramesh Mahto ने बुकिंग रद्द कर दी। बैकअप मिला — Anil Munda का हार्वेस्टर… क्या मैं इसे बुक करूं?"* Status: **बैकअप भेजूं? "हां" या "नहीं" बोलिए**.

> **"हां, बैकअप भेज दो"**

Booked. The tracker shows Ramesh crossed out and Anil Munda marked as the backup.

Optional close: Sunil can also cancel by voice, **"बुकिंग रद्द करो"** → asked once → **"हां, रद्द करो"** → every provider is released.

## 7 · Why it lasts (3:40–4:00)

"No AI key is needed for any of this. The understanding, matching, conflict checks and backup logic are our own code, tested with 145 automated tests and 38 off-script requests. Next: one district pilot in the 2027 wheat harvest."

## If something breaks

| Problem | What to do |
|---|---|
| Mic blocked or no speech recognition | The app says so and suggests Wispr Flow or typing. Type the same sentences; the flow is identical. |
| Wispr Flow types nothing | Windows: **Alt + Shift + Z** pastes the last dictation. Or use the 🎙️ device mic. |
| Ramesh not picked | Another provider ranked higher because Ramesh's tab was closed or he was busy. Re-open his tab, start a fresh server, and run again. Don't force it. |
| Phone can't reach the laptop | Use a second browser window as Ramesh. Phones allow the mic only on `https://` or `localhost`, so on a LAN address use the buttons. |
| Wi-Fi drops | The status line says **इंटरनेट नहीं है**; a failed message keeps the words with **फिर भेजें**. |

## Rehearse once on your laptop (real voice)

These checks need a real microphone and Wispr Flow. They could not be run from the build environment:

1. Device mic in Chrome or Edge: speak sentence 1, then the correction.
2. Wispr Flow desktop app into the speaking bar: the sentence arrives in one go and is sent by itself.
3. While the app is reading a reply aloud, tap **■ रोकें**: speech stops. Tap the mic while it is speaking: it stops and listens.
4. Ramesh's phone on the same Wi-Fi: the job is read aloud, and "हां, आ रहा हूं" accepts it.
