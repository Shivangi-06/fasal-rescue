# Bolo Kisan: one-page mentor guide

**One line:** a farmer speaks one sentence in his own language, and Bolo Kisan books the harvester and labour he needs before the rain. Machine owners get the job read aloud on their phone, and a village helper (Kisan Mitra) can book for many farmers at once. **No AI key is needed for any of it.**

Open: `http://localhost:3000/start` (farmer) · `/?role=provider&id=P01` (Ramesh, harvester owner) · `/?role=mitra` (Meena, Kisan Mitra).

## Five things worth poking at

1. **It's a conversation, not a form.** It asks only for what's missing, reads back before acting, and takes corrections at any step ("दो नहीं, तीन एकड़"). You can back out ("रहने दो") and nothing is booked. Code: `server/src/dialog.js`.
2. **The ranking explains itself.** "Ramesh Mahto को चुना: समय पर पहुंचेंगे, सबसे नज़दीक (3 km), अभी ऐप पर उपलब्ध". The plan shows the deadline, how many providers were checked, how many were busy, and when the work finishes. Code: `server/src/matcher.js`.
3. **No double booking, even at the same instant.** A provider on another farmer's job is skipped. Availability is re-checked at the farmer's "हां"; if someone was taken meanwhile, he hears an apology and a new plan. A test fires 8 farmers and a Kisan Mitra confirming together. `server/test/engine.test.js`.
4. **Two-sided and self-healing.** Ramesh accepts by voice, and the farmer hears it. If Ramesh later says "मशीन खराब हो गई", the farmer is offered the next best backup and says "हां". Code: `server/src/live.js`.
5. **Honest by design.** A message gets the "Wispr Flow" badge only if the server matches it to a real Wispr Flow transcript. Simulated providers, prices and bookings are labelled on every screen and said aloud. Outside the 5 pilot villages, the plan says its providers are examples.

## Try these off-script (all checked on 12 Dec 2026)

| Say or type | What you should see |
|---|---|
| `bhai kal se barish hai, 5 acre makka Namkum me, thresher aur 4 mazdoor chahiye parso tak` | Roman Hinglish fully understood |
| `about two and a half acres of paddy in Bero, storm tomorrow, need a reaper and six labourers` | 2.5 acres, reaper, 6 labourers |
| `भैया, धान पक गइल बा, काल्हु पानी पड़ी… ओरमांझी में, तीन बीघा` | Bhojpuri; 3 bigha ≈ 1.88 acres; "कल तक" |
| Bengali: `কাল ঝড় আসবে, আমার দুই একর ধান, কাঙ্কে গ্রামে, হারভেস্টার লাগবে` | Replies in Bengali; village Kanke |
| `गेहूं है, नहीं नहीं धान है, चार एकड़, कांके, हार्वेस्टर, परसों तक` | Takes the corrected crop |
| `…हार्वेस्टर चाहिए, और मेरी पीएम किसान की किस्त भी नहीं आई` | Rescue first; PM-Kisan answered right after booking |
| `कांके में दवा छिड़कने के लिए ड्रोन चाहिए` | "ड्रोन अभी इस नेटवर्क में नहीं है", never swapped for something else |
| `लोहरदगा में तीन एकड़ गेहूं, कल तक हार्वेस्टर` → `हां` | Says the providers are examples (outside the pilot) |
| `आज रात तक बीस एकड़ धान बेड़ो में, हार्वेस्टर` → `हां` | "लगभग 23 घंटे में पूरा होगा, आपकी समय-सीमा तक नहीं" |
| After booking: `बुकिंग रद्द करो` → `हां, रद्द करो` | Asks once, then releases every provider |
| `मेरा हार्वेस्टर कहां तक पहुंचा?` (nothing booked) | "अभी आपकी कोई बुकिंग नहीं है" |
| `कोई बोल रहा है 500 रुपये दो तो पीएम किसान में नाम जुड़वा देंगे` | Fraud warning: registration is free, 1930 |
| `कीटनाशक पी लिया गलती से` | 108 (112 if 108 doesn't connect), don't force vomiting, poison helpline 1800-116-117 |
| Tamil: `அப்பாவை பாம்பு கடித்தது` | Emergency reply in Tamil with 108 |

**Where it stops, honestly:** livestock questions (offers the Kisan Call Centre); "मजदूरी कितनी लगेगी" is answered by the plan's cost, not directly; a job too big for one harvester is reported but not split across two machines; languages beyond the 10 need the AI key.

## Numbers

- 10 languages plus Hinglish, with no key.
- 136 automated tests.
- 38 off-script requests plus 13 safety questions, with first-run failures published (`docs/OFFSCRIPT.md`).
- Three apps on one engine.
- Helplines verified against official sources.

Not yet verified: live microphone and Wispr Flow on the stage laptop (checklist in `docs/VOICE_TEST_CHECKLIST.md`), and Docker on a machine with Docker Hub access.
