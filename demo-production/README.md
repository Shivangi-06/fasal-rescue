# Bolo Kisan: demo video production

Two videos, recorded from the **real running app** (no generated screenshots), with AI narration:

| File | Length | What it covers |
|---|---|---|
| `out/Bolo-Kisan-Finale-Demo.mp4` | 2:59 | **v2, motion-designed:** illustrated storm opening, animated character cards, spoken words → structured fields, ranking motion graphic, animated phone-to-phone messages, cancellation → backup timeline, evidence counters, village ecosystem ending, sound effects (synthesised). Same real recordings and voices as v1. Previous version kept as `Bolo-Kisan-Finale-Demo-v1.mp4` (2:58): story → first screen → Sunil speaks → correction → deadline-aware matching → booking with Ramesh (split screen) → Meena (no double booking) → cancellation and backup → evidence → close |
| `out/Bolo-Kisan-Complete-Walkthrough.mp4` | ~8 min | Everything above, plus onboarding, desktop layout, Wispr Flow cleanup (illustrated), multi-need rescue, voice cancellation, Kisan Mitra multi-farmer, schemes, fraud, MSP, camera, insurance, application writer, account book, health, crop guide, KCC, learning, languages and layered speech, profile and data deletion, impact/QR/story pages |

Subtitles: the `.srt` next to each MP4 (English narration; Hindi lines with an English translation). They are also burnt into the video.

## What is real, simulated or AI-generated (also stated in the videos)

- **Real:** every screen, every reply and every engine decision (understanding, read-back, ranking, booking, cancellation, backup, splitting Meena's farmers). The app was run fresh on `localhost:3000`.
- **Simulated:** providers, prices, villages and bookings (the app's own pilot dataset). Sunil, Ramesh and Meena are fictional.
- **Simulated dictation:** text was inserted into the speaking bar by automation, in one burst, the way the Wispr Flow desktop app inserts a dictation. The Wispr Flow "cleanup" panel in the walkthrough is an illustration. No scene claims real Wispr Flow output.
- **AI voices:** narration and character voices are generated locally with **Kokoro** (open model, Apache-2.0): `hf_alpha` narrator, `hm_omega` Sunil, `hm_psi` Ramesh, `hf_beta` Meena. ElevenLabs, Edge TTS and Sarvam were not reachable from the build environment. In the real app, replies use the device's voice, bundled clips or the optional Sarvam voice.
- **App speech during recording:** the recording browser has no audio, so a silent stand-in for the browser voice (`record/harness.py`) let the app show its normal speaking states instead of "no voice" banners. That only affects recording; the app code is unchanged.
- **Music:** an original soft pad synthesised by `edit/build.py` (no third-party music, no rights issues).

## Scenes that could not be recorded as asked

- **Real Wispr Flow dictation:** not possible in a headless browser. Shown as simulated dictation, labelled on screen.
- **Kisan Mitra application tab:** the recorder could not open that tab. The application writer is shown on the farmer side instead.
- **Weather:** the build environment had no internet, so the weather chip shows "not available". It was not faked.
- **Hindi text in photos:** offline text reading has English data only (Hindi downloads at run time), so the camera demo reads an English sample SMS.
- **Audible verification:** no audio device. Sound quality was not checked by ear; listen before using.

## Regenerate

Requirements: Node 20, Python 3.11+, `pip install playwright kokoro-onnx soundfile qrcode`, `playwright install chromium`, ffmpeg with libass/libx264, and the Kokoro model files (`kokoro-v1.0.int8.onnx`, `voices-v1.0.bin` from github.com/thewh1teagle/kokoro-onnx releases) in `$KOKORO_DIR`. Fonts: `npm i @fontsource-variable/anek-latin @fontsource-variable/anek-devanagari @fontsource-variable/anek-bangla` in a folder set as `$BK_FONTS/..`.

```bash
# 1. a fresh app server (clean demo world)
cd server && rm -f /tmp/demo_store.json && PORT=3000 SESSION_STORE_FILE=/tmp/demo_store.json node src/index.js &
# 2. record (writes JPEG screencast frames + events.json)
python3 demo-production/record/finale.py http://localhost:3000 /home/claude/vid/raw/finale
python3 demo-production/record/walkthrough.py http://localhost:3000 /home/claude/vid/raw/walk   # restart the server first
# 3. voices (one WAV per line; 3rd arg swaps the narrator, e.g. bf_emma)
cd demo-production/narration && python3 synth.py finale.json /home/claude/vid/audio/finale
python3 synth.py walkthrough.json /home/claude/vid/audio/walk
# 4. edit and export (cards, scenes, subtitles, music, final MP4 + SRT)
cd ../edit && python3 story_finale.py && python3 story_walkthrough.py
```

Paths under `/home/claude/vid` are the working folders used to make these files; change them at the top of each script.

## Files

- `record/harness.py`: screencast capture, fonts, silent voice stand-in. `record/finale.py`, `record/walkthrough.py`: the journeys.
- `narration/*.json`: every line (who, text). `narration/synth.py`: Kokoro synthesis. `audio/`: the generated lines (mp3).
- `edit/motion.py`, `edit/story_finale2.py`: the v2 motion renderer (HTML stage per scene, real frames swapped in by time, filmed at 30 fps) and its storyboard; `edit/sfx/`: synthesised sound effects. `python3 story_finale2.py preview` renders three stills per scene for review.
- `edit/cards.py`: backgrounds and cards (HTML → PNG). `edit/frames.py`: frames → constant-fps clips. `edit/build.py`: scenes, audio placement (no two voices overlap), subtitles, music, export. `edit/story_*.py`: the two storyboards.
- `recordings/`: the original screen recordings as MP4, one per camera.
- `out/`: final MP4s, SRTs, thumbnail.

## All-features tour (5:41)

`out/Bolo-Kisan-All-Features-Tour.mp4` (+ `.srt`): every option under the four home sections,
opened by tapping on the real app: Fasal (rescue in Nashik, weather, crop guide, crop disease,
crop photo, insurance claim, crop insurance), Paisa (mandi price vs MSP, fraud check, account book),
Sahayata (Yojana Mitra, PM-Kisan, KCC loan, application writer, health, helplines) and Seekho
(a full game round, the language course, Padho-Likho).

Honest labels in the video: the weather is a sample forecast (the recording machine was offline;
the app uses live Open-Meteo), the leaf photo and the notice are sample images made for the demo,
typed words are inserted by automation the way Wispr Flow inserts them, providers are simulated,
and every service shown ran without an AI key.

Rebuild: `node record/sample_weather_server.mjs` (PORT=3401), then `python3 record/features.py`,
`python3 record/features_padho.py`, `python3 narration/synth.py narration/features.json /home/claude/vid/audio/features`,
`python3 edit/story_features.py`. Sample images are in `assets/` (copy to /home/claude/vid/assets).

**3-minute cut (2:58):** `out/Bolo-Kisan-All-Features-3min.mp4` (+ `.srt`), same recording and labels, every option trimmed to its answer, shorter narration (`narration/features3.json`, `edit/story_features3.py`).
