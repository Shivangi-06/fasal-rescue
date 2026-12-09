# Finale demo: 3 minutes

Before you start: open the live link on the laptop (screen 1) and on your phone. Open `/qr` in a second tab. If the link is on Render's free plan, open it 2 minutes early so it wakes up.

## 0:00 – 0:20 · The problem (say it, no slides)

"Rain at dawn. A farmer's wheat must be cut tonight. He can't read forms, he doesn't know who has a harvester, and if the crop gets wet he has 72 hours to report it for insurance. Today he depends on a middleman. Fasal Rescue lets him just speak."

## 0:20 – 1:20 · Moment 1: one sentence books the rescue

1. Open the app → tap **मैं किसान हूं**.
2. Speak through Wispr Flow (Wispr Flow mode on): *"कल बारिश है, दो एकड़ गेहूं काटना है, हार्वेस्टर और चार मज़दूर चाहिए, गांव कांके, कल तक"*.
3. Tap **हां, सही है** → **हां, कन्फर्म कर दो**.
4. Hand a judge the phone with the provider QR from `/qr` (Ramesh Mahto, harvester). The job reaches the judge's phone; they say "haan". The farmer screen shows स्वीकार.

Line to say: "One sentence, in his language, and the harvester is coming. The judge just played the harvester owner."

## 1:20 – 2:10 · Moment 2: nobody can fool him

Tap **← होम**, then the one-tap chips (or speak them):

- **🔒 यह मैसेज सही है?** → red "धोखा!" card with 1930.
- **⚖️ सही भाव मिल रहा?** → "₹585 कम" against MSP.
- **🛡️ ओले से फसल खराब** → answer "हां" → 72-hour countdown and a ready claim letter.

Line: "Scam check, fair price, insurance claim. Things a farmer usually needs someone else for."

## 2:10 – 2:40 · Moment 3: why Wispr Flow

Open the **Wispr kit** on the home screen. Show the farm dictionary (village and scheme names) and Whisper Mode on the fraud card ("the trader standing next to him can't hear"). Say honestly which parts used Wispr Flow during the 24-hour build (fill in `docs/BUILT_WITH_WISPR.md` as you go).

## 2:40 – 3:00 · Why it lasts

Open `/impact`: "Every number here is counted, with no names or phone numbers. A farmer can say 'मेरा डेटा मिटाओ' and it's gone. Next: one district pilot in the March 2027 wheat harvest, connected to AgriStack and Bhashini."

## If something breaks

- No internet: run locally (`npm start` in the repo) and use `cloudflared tunnel --url http://localhost:3000` for a phone link.
- Mic blocked: use the one-tap chips under "माइक नहीं?".
- Live provider phone fails: the farmer screen still shows the full plan and tracker on its own.
