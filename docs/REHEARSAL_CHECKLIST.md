# Final real-device rehearsal (finale laptop, 12–13 Dec 2026)

This needs real ears. The build environment could not play audio, so **nothing here has been ticked by it**. Allow about 30 minutes.

## 0. Set-up (once)

```powershell
cd C:\Users\KIIT\fasal-rescue
git pull
cd client; npm.cmd install; npm.cmd run build
cd ..\server; npm.cmd install; npm.cmd test     # expect: pass 145, fail 0
```

Optional, for regional voices everywhere (about ₹21 once, covered by Sarvam's free credits):
1. Put `SARVAM_API_KEY=...` in `server\.env`. Never commit it.
2. `cd ..; node scripts\pregen-audio.mjs --dry`: shows 119 sentences and the cost.
3. `node scripts\pregen-audio.mjs`: writes `client\public\audio\*.mp3` and `manifest.json`.
4. `cd client; npm.cmd run build`, then commit `client/public/audio/` (audio only, never `.env`).
5. `cd ..\server; npm.cmd start`. The console should say `Optional keys read from .env: SARVAM_API_KEY (values not shown)`.

## 1. First screen (private window, volume ~60%)

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | Open `http://localhost:3000` | One greeting changes language every ~2 s; **silence** | |
| ☐ | Tap 🔊 on हिन्दी, then বাংলা, then தமிழ் quickly | Each stops the last; each says its own name then a welcome | |
| ☐ | Tap 🔊 on every language | Write per language: heard / note shown / wrong voice (must never happen) | |
| ☐ | Choose বাংলা | Every screen in Bengali and read aloud in Bengali (or a Bengali "no voice" note); **no Hindi** | |
| ☐ | Reload | Still Bengali; the language screen is not shown again | |

## 2. Bengali farmer, start to finish

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | Say or type: কাল ভারী বৃষ্টি হবে, আমার ধান পেকে গেছে। একটা হারভেস্টার দরকার, 2 একর, কাঙ্কে | Read-back in Bengali | |
| ☐ | "হ্যাঁ" | Plan; "why this one" in Bengali | |
| ☐ | "হ্যাঁ" again | Booked; confirmation in Bengali | |
| ☐ | Tracker → simulate cancellation | Backup offered in Bengali; "হ্যাঁ" books it | |

## 3. Switching and interruptions

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | While a reply is being read: header language Hindi → Bengali → Tamil → English → Hindi | Old audio stops at once each time; greeting in the new language | |
| ☐ | While a reply is being read, tap the mic | Speech stops; the app's voice is not written as your words | |
| ☐ | Profile → Voice: Test, Replay, Stop, Slow/Fast, Voice off | All work; voice off stays off after reload | |
| ☐ | Block the mic in the address bar, tap the mic | Mic notice in the current language | |
| ☐ | Turn Wi-Fi off, ask something | "No internet" notice; on Wi-Fi again, resend works | |

## 4. Layout on the projector

| ✓ | Step | Expected | What happened |
|---|---|---|---|
| ☐ | 1920×1080 (or the hall's projector), home | Left rail; voice left, rescue and four services right; nothing covered | |
| ☐ | `/story` from the back of the room | Chapter text and ranking readable | |
| ☐ | Phone at `http://<laptop-ip>:3000/?role=provider&id=P01` | Seva Saathi job arrives and is read aloud | |

## 5. Decide before going on stage

- Browser: **Edge**, or Chrome with clips/Sarvam. Use whichever you actually heard working.
- Languages to show aloud: only those ticked "heard" above.
- If a voice fails on stage: the note in the farmer's language is the honest fallback. Say so; don't pretend.

Tested by: ________  Date/time: ________  Browser/OS: ________
