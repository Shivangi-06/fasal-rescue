# Release checklist: v1.0-finale (frozen 12 Dec 2026)

Features are frozen. After this list, only fixes for something broken on stage.

Legend: ✅ verified in the build environment · ☐ to do on the demo laptop · ⚠ not possible here

## 1. Clean start, no keys

| | Check | How | Result |
|---|---|---|---|
| ✅ | Builds from a clean copy of the repo | `git ls-files` copy → `npm install` → `npm run build` | built |
| ✅ | Starts with an empty environment | `env -i … NODE_ENV=production node src/index.js` | `/api/health` → `"keysRequired": false`, ai off, wispr off |
| ✅ | Entry pages load | `/`, `/start`, `/story`, `/?role=provider`, `/?role=mitra` | all 200 |
| ☐ | Same on the demo laptop | `git pull` → `cd client; npm.cmd install; npm.cmd run build` → `cd ..\server; npm.cmd start` → http://localhost:3000/start | |
| ☐ | `.env` is not committed | `git status` shows no `.env`; keys only in `server\.env` | |

## 2. Docker

| | Check | Result |
|---|---|---|
| ⚠ | `docker compose up --build` | **Not verified.** Docker Hub was blocked in the build environment. The Dockerfile's steps were run by hand instead (row 1). |
| ☐ | On the demo laptop: `docker compose up --build`, then http://localhost:3000/api/health | |
| ☐ | Container health check turns healthy (`docker ps`) | |

## 3. Tests

| | Check | Result |
|---|---|---|
| ✅ | `cd server && npm test` | **135 pass, 0 fail** (12 Dec 2026, final run) |
| ✅ | Browser checks (Playwright, outside the repo): flagship three-person journey, farmer↔provider journey, full-app sweep phone + laptop, lesson course, Tamil course, reliability (network drop, refresh, blocked mic, delete data) | all pass, no console errors |
| ✅ | Off-script set (38 requests, 13 safety questions) | `docs/OFFSCRIPT.md` |
| ☐ | Manual voice checks | `docs/VOICE_TEST_CHECKLIST.md`, **not yet run** |

## 4. Mobile and desktop

| | Check | Result |
|---|---|---|
| ✅ | 412 px phone and 1366 px laptop: no broken controls, no overflow found by the sweep | pass |
| ✅ | First-visit form no longer wraps on laptops | fixed today |
| ☐ | Real Android phone in Chrome: home, plan, Seva Saathi job card | |
| ☐ | Bottom navigation reachable with a thumb; text readable at arm's length | |

## 5. Network

| | Check | Result |
|---|---|---|
| ✅ | Offline in the browser → status "इंटरनेट नहीं है", failed message kept with **फिर भेजें** | pass |
| ✅ | No internet at all on the server (`OFFLINE=1`) → everything works; weather says it is unavailable | pass |
| ☐ | Phone reaches the laptop over Wi-Fi (`ipconfig` → IPv4; Windows firewall may ask to allow Node) | |
| ☐ | Backup plan if venue Wi-Fi blocks devices: phone hotspot, or a second browser window as Ramesh | |

## 6. Just before going on stage

- [ ] Restart the server fresh. A rehearsal leaves Ramesh "busy" on that job for about 5 minutes of demo time; that is the double-booking rule working, not a bug.
- [ ] Open Ramesh's screen first, then Sunil, then Meena (`DEMO_SCRIPT.md`).
- [ ] Profile → Wispr Flow on Sunil's screen; Wispr Flow app running.
- [ ] Laptop volume about 60%; hands-free off if the hall is loud.
- [ ] `docs/MENTOR_GUIDE.md` printed or on a second screen.

## 7. Freeze

- [x] Code frozen at the commit tagged `v1.0-finale`.
- [x] Release notes: below.

### Release notes v1.0-finale

- Rescue engine: ranking with spoken reasons, no double booking (also under simultaneous confirms), re-check on "हां", voice cancel, provider withdraw → backup.
- Voice: one status line for every state; no speaking over an open mic; verified "Wispr Flow" labels.
- 10 languages: all spoken lines, including the newest ones (**translations not yet reviewed by native speakers**).
- Safety: distress, poisoning, snake bite, collapse in all 10 languages; 112 as fallback to 108; helplines verified 12 Dec 2026.
- Known limits: `docs/EVIDENCE.md` §6.
