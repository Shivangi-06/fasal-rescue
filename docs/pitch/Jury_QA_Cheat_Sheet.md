# Jury Q&A cheat sheet: Bolo Kisan finale

Keep each answer under 30 seconds. **Bold** is the one line to say if time is short.

**Numbers you can quote (verified 13 Dec 2026):**
- 168.11 million farm holdings, 88.44% small and marginal: Agriculture Census 2021-22, released Dec 2026.
- ₹1.53 lakh crore post-harvest losses a year: NABCONS study for MoFPI, 2022, reference years 2020-22.
- 145 server tests pass. 54/54 simulated voice-routing checks (not audible verification).
- Sarvam voice: ₹30 per 10,000 characters. The welcome clips cost about ₹21, once.

**Never say:** that real farmers have used it; that bookings or prices are real; that every language has been heard on a device; that Wispr Flow speaks back.

## Innovation

**1. Isn't this just a chatbot with a booking form?**
**No language model decides anything.** Our own rule engine turns the sentence into fields: crop, acres, village, deadline, machines, workers. It reads them back and books only after a spoken "yes". Matching is deterministic and explains itself. A chatbot can't promise "no double booking"; we test it, including simultaneous confirmations.

**2. What exactly is new here?**
**Deadline-aware matching with a voice-confirmed contract and automatic recovery.** Every provider is scored on whether they can finish before the rain (time until free, plus travel, plus acres divided by machine speed), then whether they're online, then arrival, then price. If one cancels, the next one who still beats the deadline is offered at once.

**3. Why rules and not an LLM? Isn't that old-fashioned?**
**Because a farmer's harvest can't depend on a model's mood or an API bill.** Rules are predictable, explainable, work offline, cost nothing per request and are testable: 145 tests. AI is optional and only used to translate the 86 extra languages and the help answers.

## Wispr Flow integration

**4. What does Wispr Flow do, and what does Bolo Kisan do?**
**Wispr Flow turns speech into clean text; Bolo Kisan turns that text into action.** Wispr Flow handles dictation, filler and self-correction cleanup, Hinglish, and its personal dictionary (our kit gives one-tap words like Ormanjhi, khatauni, PMFBY). Bolo Kisan does understanding, read-back, matching, booking and recovery.

**5. How does the app get Wispr Flow's text?**
The farmer dictates with the Wispr Flow desktop app straight into the speaking bar. When text arrives in one burst, it sends itself after 1.4 seconds, and any key press cancels that. **We're honest: a browser can't tell dictation from a paste, so we label it "dictated or pasted".** With an optional `WISPR_API_KEY` the built-in Wispr mic is used server-side.

**6. Does Wispr Flow speak back too?**
**No. Wispr Flow is speech-to-text only.** Spoken replies come from the device's own voices, from clips we bundle, or from the optional Sarvam voice.

## Languages and voice

**7. You say ten languages. Fully?**
**Understanding and answering: yes, all ten, tested.** That covers the rescue, corrections, confirmations, cancellation and emergencies, plus village names in each script. Hearing it spoken depends on the device: Chrome on Windows usually has only Hindi and English voices, Edge and Android have more, and the optional Sarvam voice covers all ten. The help sections are Hindi/English without the AI key. It's all in our language matrix.

**8. What about the 86 other languages?**
**Wispr Flow hears them; the optional AI key translates them.** That's translation-dependent support, and we call it that.

## Scalability and architecture

**9. What happens with a thousand farmers at harvest?**
**Today it's one Node process with a JSON store and an in-process lock, which is right for a pilot.** For scale: move sessions and bookings to Postgres with row locks (or Redis), run many stateless servers, and partition by district. The engine is pure functions, so it moves unchanged.

**10. How do you prevent double booking?**
**Every confirmation re-checks the provider's availability at the moment of "yes", inside one lock.** A second farmer confirming the same provider at the same time is told, and offered the next one. Tested with 8 farmers plus a Kisan Mitra confirming together. It's guaranteed within one process; multiple servers need the shared lock above.

**11. Where does provider data come from?**
**In this prototype it's simulated: 20 hand-made providers in 5 villages near Ranchi.** For a pilot: onboard owners through custom hiring centres, FPOs and Kisan Mitras. Owners keep availability current simply by having the Seva Saathi app open and answering by voice.

## Privacy and safety

**12. What data do you keep?**
**Only what the booking needs: name, village, the request and its state.** It's stored on our server and the farmer can delete it ("forget me" removes the session). API keys stay on the server and are never sent to the browser. No phone number, Aadhaar or bank detail is needed to book.

**13. Could someone abuse it, for example with fake bookings or scams?**
**Every booking is read back and needs a spoken "yes"**, and requests are rate-limited. The app also warns farmers: an "OTP for PM-Kisan" message is flagged as fraud. Emergencies get 112/108 in the farmer's language.

## Competition and business

**14. DeHaat, AgroStar, the government CHC app: why you?**
**They are strong at advice, inputs and listings. We go from one spoken sentence to a booked, deadline-safe job.**
- DeHaat: crop advice, inputs, mandi rates and regional-language calls through a big centre network.
- AgroStar: agri-doctor advice by app or missed call.
- The CHC Farm Machinery app: rent machines from custom hiring centres, with SMS on booking and cancellation.

We add many needs in one sentence, ranking by who beats the deadline, live farmer–provider connection, no double booking, an automatic backup on cancellation, and Kisan Mitra assisted access. We'd rather plug into CHCs and FPO networks than replace them.

**15. How do you make money?** *(Future plan, not built.)*
**A small booking fee paid by the machine owner, who gains utilisation.** Plus a paid desk for FPOs and Kisan Mitras managing many farmers, and partnerships with state agriculture departments. The farmer never pays to ask.

**16. What does running it cost?**
**Near zero per request without keys**: the engine runs on one small server. The optional Sarvam voice is about ₹30 per 10,000 characters, roughly ₹0.75 per spoken reply. The welcome clips are a one-time ₹21.

## Limitations and rural adoption

**17. What doesn't work yet?**
**No real farmers or real providers have used it yet. Bookings, prices and cancellations are simulated.** Voices depend on the device, the Seva Saathi app is Hindi-only, help answers are Hindi/English without a key, and it's single-server. Every gap is written down in our evidence documents.

**18. Many farmers don't have smartphones or data. Then what?**
**That's why the Kisan Mitra role exists: one helper speaks for forty families.** A shared phone works too. Next: a phone-call (IVR) front end on the same engine, because the engine only needs text.

**19. Will a 55-year-old farmer actually trust this?**
**It talks like a person and never acts without his "yes".** It reads back what it understood, says why it chose someone, and tells him plainly when it can't do something, never pretending. Adoption comes through the Kisan Mitra he already trusts.

**20. What would you do in the next 90 days?**
**One district pilot in the next wheat harvest:** onboard real machine owners through one FPO, measure bookings that finish before the deadline, test voices on the phones farmers actually own, and move to a shared database.

**21. Does it only work in Kanke?**
**No. Booking works for any place in India.** A farmer can say "Nashik mein", "गोंडा जिले में" or "रामपुर गांव में", or share their location. In our five pilot villages near Ranchi we use a sample network of 20 providers. Everywhere else the app simulates a local network so the whole flow can be shown. Real providers come with the pilot. The read-back shows the place, so a wrong one is corrected by voice.
