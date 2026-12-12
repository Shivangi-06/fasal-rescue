# Manual voice test checklist

**Status: not yet run.** These checks need a real microphone, the Wispr Flow app and two physical devices. The build environment had none of these. Every automated test feeds text into the same path the mic uses, so the *understanding* is tested; the *hearing* is not. Tick each box on the demo laptop and write what actually happened.

Set-up: fresh server (`npm start`), Chrome or Edge, laptop volume at about 60%, phone on the same Wi-Fi.

## A. Wispr Flow dictation (desktop app)

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | Profile → बोलने का तरीका → **Wispr Flow** | Speaking bar turns lilac; chip shows "Ctrl + Win दबाकर रखिए" (Mac: fn) | |
| ☐ | Hold the key, say the flagship sentence (`DEMO_SCRIPT.md` §1), release | Sentence appears at once and is sent by itself after about 1.4 s | |
| ☐ | Check the badge on your message | **"बोलकर लिखा या चिपकाया"**, not "Wispr Flow" (a browser can't tell dictation from a paste) | |
| ☐ | Say "दो नहीं, तीन एकड़ है" | 3 acres in the review | |
| ☐ | Hindi–English mix: "kal subah barish hai, harvester chahiye Kanke mein" | Understood, reply in Hindi | |
| ☐ | Nothing typed after dictation | Windows **Alt + Shift + Z** (Mac Ctrl + Cmd + V) pastes the last dictation | |
| ☐ | Only with `WISPR_API_KEY` in `server/.env`: tap the mic | "Wispr Flow लिख रहा है…", then the message shows **🟣 Wispr Flow** | |

## B. Device microphone

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | Profile → **माइक**, tap the big mic, allow permission | Status "सुन रहा हूं… बोलिए", words appear as you speak | |
| ☐ | Stay silent for 8 s | One more listen, then "कुछ सुनाई नहीं दिया… फिर कोशिश करें" with **फिर से बोलें** | |
| ☐ | Block mic permission in the address bar, tap the mic | "माइक की अनुमति नहीं मिली…" with what to do instead | |
| ☐ | While the app is reading a reply aloud, tap **■ रोकें** | Speech stops at once | |
| ☐ | While it is reading, tap the mic | Speech stops and listening starts; the app's voice is **not** written as your words | |
| ☐ | Hands-free: after a question is read out | Mic reopens by itself only after speech ends | |
| ☐ | Bengali or Tamil (header language menu): speak the language's sample | Reply in that language; if the device has no voice for it, text only (never read in a wrong voice) | |

## B2. Voice output in each language (do this in Chrome **and** Edge, and on an Android phone)

Open Profile → **Voice** for each language, or the first screen in a private window. The badge tells you what this device can do; your ears tell you whether it is true. Fill in `LANGUAGE_VOICE_MATRIX.md` §4 as you go.

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | Private window, open the app | One greeting rotating through the languages; **nothing is spoken** until you tap a speaker | |
| ☐ | Tap 🔊 beside বাংলা | Bengali sentence heard **or** the button shows 🔇 and nothing Hindi is heard | |
| ☐ | Repeat for every language (hi en bn mr ta te kn gu pa or) | Write per browser: heard / silent with 🔇 / wrong voice (should never happen) | |
| ☐ | Pick বাংলা, go through onboarding | Every screen in Bengali; read aloud if a Bengali voice exists, otherwise a Bengali note says there is no voice | |
| ☐ | Ask for a harvester in Bengali, confirm with "হ্যাঁ" | Plan, "why chosen" and confirmation are in Bengali and spoken in Bengali (or text only) | |
| ☐ | Profile → Voice: Test, Replay, Stop, speed Slow/Fast, Voice off | Each works; Voice off silences replies; setting survives reload | |
| ☐ | Change language while a reply is being read | The old reading stops at once | |
| ☐ | Only with `SARVAM_API_KEY` in `server/.env`: Chrome on Windows, Bengali | Badge says the voice comes from the server; Bengali is heard | |

## C. Noisy room (the finale hall will be loud)

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | Play crowd noise from a phone 1 m away; dictate the flagship sentence with Wispr Flow, close to the laptop mic | Words mostly right; any slip fixable by voice correction | |
| ☐ | Same with the device mic | Note accuracy. If poor, use Wispr Flow or a headset mic on stage | |
| ☐ | Someone talks while the app is reading aloud | Reading continues; nothing is "heard" until you tap the mic | |
| ☐ | Laptop speaker at full volume during hands-free | Check the app's own reply is not picked up as your words. If it is, lower the volume or turn hands-free off (🔁) | |

## D. Two devices (farmer ↔ Seva Saathi)

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | Phone opens `http://<laptop-ip>:3000/?role=provider&id=P01` | "ऑनलाइन", "काम का इंतज़ार" | |
| ☐ | Farmer books on the laptop | Within about 2 s the phone buzzes, beeps and reads the job aloud | |
| ☐ | On the phone say "हां, आ रहा हूं" (on plain http the phone mic may be blocked: use the button or Wispr Flow bubble) | Laptop says "Ramesh Mahto ने आपका काम स्वीकार कर लिया है" aloud | |
| ☐ | Phone: **✕ नहीं आ पाऊंगा** | Laptop offers a backup by voice; "हां" books it | |
| ☐ | Turn the phone's Wi-Fi off for 10 s | Phone shows "ऑफ़लाइन / सर्वर से जुड़ नहीं पाए…", then recovers when back | |
| ☐ | Refresh the laptop mid-booking | Same booking and tracker come back | |

## Sign-off

Tested by: ________  Date/time: ________  Devices / browsers: ________

Anything that failed, and what you will do on stage instead: ________
