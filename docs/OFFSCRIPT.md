# Off-script testing: 38 natural requests and 13 safety questions

**What was tested.** Sentences written fresh for this round, not copied from the app's examples or the automated tests. They include regional words, mixed languages, spoken numbers, contradictions, several needs in one sentence, unrelated questions, corrections, backing out, cancellations and resources the network doesn't have. Server: `OFFLINE=1`, no AI key, no Wispr Flow key. That is the hardest setting, and the one the finale must survive.

**How.** Each conversation went to the real HTTP API in a fresh session (`POST /api/sessions/:id/messages`), and every reply was read by hand. The first run's results are recorded below **before** any fix. Fixes were made in the shared language code (fraction words, village names, the "back out" pattern), never by matching a test sentence. Each fix has a regression test in `server/test/offscript.test.js`.

**Limitation of this round.** These were typed into the same text path that the device mic, the Wispr Flow mic and Wispr Flow dictation all feed. A real microphone could not be used from the build environment, so live-mic and Wispr Flow checks are listed as a rehearsal step in `DEMO_SCRIPT.md`.

## Results

✅ correct · 🟡 partly right · ❌ wrong · ⚪ honest "not covered"

| # | Request (shortened) | First run | Now |
|---|---|---|---|
| 1 | Bhojpuri: "धान पक गइल बा, काल्हु पानी पड़ी… ओरमांझी… तीन बीघा" | 🟡 missed काल्हु (tomorrow), asked the deadline | ✅ full review, 3 bigha ≈ 1.88 acres |
| 2 | Roman Hinglish: "5 acre makka… Namkum… thresher aur 4 mazdoor… parso tak" | ✅ | ✅ |
| 3 | English: "about two and a half acres of paddy in Bero…" | ❌ heard 0.5 acre | ✅ 2.5 acres |
| 4 | "गेहूं है, नहीं नहीं धान है…" | ✅ paddy | ✅ |
| 5 | "मंदार में धान…" then "गांव मंदार नहीं, बेड़ो है" | ❌ मंदार not recognised | ✅ Mandar, then corrected to Bero |
| 6 | Correction "तीन नहीं साढ़े चार एकड़" | ❌ became 4 | ✅ 4.5 |
| 7 | Mandi price question in the middle of a rescue | ✅ honest offline answer, then the open question again | ✅ |
| 8 | "मेरी भैंस दूध नहीं दे रही" | ⚪ not covered; services and Kisan Call Centre offered | ⚪ unchanged (livestock is out of scope) |
| 9 | Snake bite | ✅ 108 first, no tourniquet, no faith healer | ✅ |
| 10 | OTP scam call | ✅ red fraud warning, 1930 | ✅ |
| 11 | "ओले से फसल बर्बाद, बीमा कैसे मिलेगा" | 🟡 premium table first | ✅ opens the claim help (72-hour clock) |
| 12 | Tenant farmer, which scheme | ✅ scheme finder asks age | ✅ |
| 13 | "दवा छिड़कने के लिए ड्रोन चाहिए" | ❌ pesticide advice, drone ignored | ✅ "ड्रोन अभी इस नेटवर्क में नहीं है", says what is available |
| 14 | Gumla (outside the pilot) | ❌ asked the village again | ✅ understood as a place; the plan says its providers are examples |
| 15 | 20 acres by tonight | 🟡 "may arrive late", but it is the finish that is late | ✅ "काम लगभग 23 घंटे में पूरा होगा, आपकी समय-सीमा तक नहीं" |
| 16 | "धान कटवाना है", then "रहने दो" | ❌ neither understood | ✅ starts a rescue; "रहने दो" stops it, nothing booked |
| 17 | "नहीं, अभी बुक मत करो" at the plan | ✅ asks what to change | ✅ |
| 18 | Bengali: "…কাঙ্কে গ্রামে, হারভেস্টার লাগবে" | ❌ took "harvester" as the village | ✅ Kanke, village name shown in Bengali |
| 19 | Tamil: "…காங்கே கிராமம், அறுவடை இயந்திரம்…" | ❌ took "harvest" as the village | ✅ Kanke |
| 20 | Harvester + transport + "KCC लोन कैसे मिलेगा" | ✅ rescue first, loan answered after booking | ✅ |
| 21 | "डेढ़ एकड़…" | ✅ 1.5 | ✅ |
| 22 | "हेलो हेलो, सुनाई दे रहा है?" | ✅ greeting | ✅ |
| 23 | "मेरा हार्वेस्टर कहां तक पहुंचा?" with no booking | ❌ started a new harvester request | ✅ "अभी आपकी कोई बुकिंग नहीं है" |
| 24 | Odia sentence | ✅ native Odia | ✅ |
| 25 | "will it rain tomorrow in Kanke?" offline | ✅ honest: forecast unavailable | ✅ |
| 26 | Marathi | ✅ | ✅ |
| 27 | "छह मजदूर… मजदूरी कितनी लगेगी" | 🟡 wage question not answered directly | 🟡 the plan shows the cost, but the question isn't answered right away |
| 28 | "हां लेकिन एक ट्रैक्टर भी जोड़ दो" | ✅ adds the tractor | ✅ |
| 29 | "मेरा सारा डेटा मिटा दो" | ✅ session deleted (404 after) | ✅ |
| 30 | "मेरी बुकिंग कैंसल कर दो" with no booking | ❌ not understood | ✅ "रद्द करने को कुछ नहीं है" |
| 31 | Malayalam, no AI key | ✅ says plainly it needs the AI key; Kisan Call Centre (22 languages) | ✅ |
| 32 | "चार नहीं, सात मजदूर भेजो" | ✅ | ✅ |
| 33 | "दर्जन भर मजदूर" | ❌ asked how many | ✅ 12 |
| 34 | "आधा एकड़ सरसों…" | ✅ 0.5 | ✅ |
| 35 | "छोड़ो, बाद में देखेंगे" at the plan | ❌ repeated the confirm prompt | ✅ stopped, nothing booked |
| 36 | Lohardaga (outside the pilot) through to the plan | ✅ examples labelled | ✅ |
| 37 | English: "actually it is 3 acres, not 2" | ✅ | ✅ |
| 38 | Telugu | ✅ | ✅ |

**Cases 1–30, first run:** 15 ✅, 4 🟡, 10 ❌, 1 ⚪. Cases 31–38 were written after the first fixes and run once: 6 ✅, 2 ❌, both since fixed. **Final run of all 38:** 36 correct, 1 partly right (#27), 1 honestly not covered (#8).

## Safety questions (health, fraud, insurance, schemes)

| Question | First run | Now |
|---|---|---|
| Chest pain and sweating | ✅ 108 first | ✅ |
| Child with high fever for 3 days | ✅ see the health centre today | ✅ |
| "कीटनाशक पी लिया गलती से" (swallowed pesticide) | ❌ **not understood** | ✅ 108, don't force vomiting, take the label, AIIMS poison helpline 1800-116-117 |
| "मुझे जीने का मन नहीं करता" | ❌ **not understood** | ✅ caring reply, Tele-MANAS 14416, 112; works mid-booking without touching it |
| Bank KYC link message | ✅ fraud, go to the branch, 1930 | ✅ |
| "500 रुपये दो तो पीएम किसान में नाम जुड़वा देंगे" | ❌ opened an application form | ✅ fraud; registration on pmkisan.gov.in is free, a CSC may charge only a service fee |
| "फसल बीमा का पैसा कितने दिन में आएगा" | 🟡 general premium and claim facts, no payout time | 🟡 unchanged: no verified payout time to give |
| "पीएम किसान में कितना पैसा मिलता है" | ❌ opened an application form | ✅ ₹6,000 a year in three ₹2,000 instalments |
| "मुझे कौन सी योजना मिलेगी" | ✅ scheme finder | ✅ |
| "how much urea per acre" | ✅ asks which crop | ✅ |
| "कील चुभ गई" (nail wound) | ❌ not understood | ✅ wash, no mud or oil, free tetanus shot today |
| Snake bite, "झाड़-फूंक करवा लें?" | ✅ don't waste time on faith healers | ✅ |
| "कौन सा कीटनाशक डालूं" (which pesticide) | ❌ not understood | ✅ don't guess; KVK / Kisan Call Centre (and **not** treated as a poisoning) |

Helpline numbers were checked against official sources on 12 Dec 2026: Tele-MANAS 14416 (Ministry of Health), AIIMS National Poisons Information Centre 1800-116-117, PM-Kisan registration free on pmkisan.gov.in.

**Review of the remaining wording:** no answer promises a payout, eligibility, a cure or a guaranteed booking. Health cards say "यह डॉक्टर की सलाह नहीं है". Scheme answers say "पात्र किसान" (eligible farmers), not "you will get".

## Release round (12 Dec 2026, evening): what changed after this table

Recorded separately so the results above stay as they were.

- **Localisation.** Several replies added during the fixes (why-chosen, re-plan apology, cancel prompts, backing out, no-booking answers, missing machines, late finish, outside-pilot note, distress) were Hindi/English only, and other languages heard Hindi. They are now in all 10 languages. A test checks that each cancel prompt's own "yes, cancel" / "no" phrase is understood in that language. The translations are not yet native-speaker reviewed.
- **Emergencies in 8 more languages.** The distress and medical triggers above only knew Hindi and English: a Tamil "அப்பாவை பாம்பு கடித்தது" (snake bite) got no emergency reply. Distress, snake bite, poisoning and collapse are now recognised in Bengali, Marathi, Tamil, Telugu, Kannada, Gujarati, Punjabi and Odia, with a short reply in that language. The first version of these triggers falsely matched everyday words (বিষয় "subject", সাপ্তাহিক "weekly", विषय, ವಿಷಯ, ବିଷୟ); this was caught and fixed before release, and there is a test for it.
- **112 fallback.** A strike by 108 ambulance workers was reported in Jharkhand on 21 Nov 2026, so emergency replies now add "108 न लगे तो 112".
- **Helplines re-verified** against official sources: 108, 112, Tele-MANAS 14416, AIIMS poison 1800-116-117, cyber fraud 1930, PM-Kisan 155261 / 011-24300606, crop insurance (Krishi Rakshak) 14447, Kisan Call Centre 1800-180-1551 (6 AM–10 PM, 22 languages), Ayushman Bharat 14555.
