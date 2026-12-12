// Yojana Mitra: the farmer asks anything about government help, in his own words
// ("pump ke liye paisa milega?", "सरकार से क्या मिलेगा?", "दो एकड़, एक भैंस, उम्र 45, बिहार"),
// and hears which schemes fit him, what he gets, which papers, and where to go.
//
// Every amount and rule below was checked against official sources (December 2026):
//   PM-Kisan            pmkisan.gov.in (₹6,000 a year in three instalments)
//   PMFBY               pmfby.gov.in (premium caps 2% / 1.5% / 5%, report loss in 72 hours)
//   KCC + MISS          PIB 2246855, PIB Mar 2026 factsheet (7%, 4% on time; collateral-free ₹2 lakh; MISS limit ₹5 lakh)
//   PM-KUSUM (B)        pmkusum.mnre.gov.in FAQ, PIB (30% centre + 30% state, farmer 40% with up to 30% bank loan; NE/hill 50% centre)
//   SMAM                PIB Jul 2026 (50% for small/marginal, SC/ST, women; 40% others)
//   PMKSY Per Drop      PIB 2279431, myScheme (55% small/marginal, 45% others, up to 5 ha)
//   PM-KMY              PIB / pmkisan.gov.in (age 18–40, up to 2 ha, ₹3,000 a month at 60, ₹55–200 a month, government matches)
//   AB PM-JAY           NHA / pmindia.gov.in (₹5 lakh a family a year; everyone 70+ regardless of income)
//   Soil Health Card    myScheme (free soil test; ask the district nodal officer)
// Amounts change: SCHEMES_CHECKED says when they were last verified.
import { parseNumber } from './nlu.js';

export const SCHEMES_CHECKED = '2026-12-10';
const L = (lang, o) => (o[lang] ?? o.hi);
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFC').replace(/़/g, '').replace(/ँ/g, 'ं');
const has = (t, words) => words.some((w) => t.includes(norm(w)));
const SMALL_ACRES = 4.94; // 2 hectares

const S = {
  pmkisan: {
    icon: '💰', name: { hi: 'पीएम-किसान सम्मान निधि', en: 'PM-Kisan Samman Nidhi' },
    gets: { hi: 'हर साल ₹6,000, ₹2,000 की तीन किस्तों में, सीधे बैंक खाते में', en: '₹6,000 a year in three instalments of ₹2,000, straight to your bank account' },
    papers: { hi: ['आधार', 'खतौनी / ज़मीन के कागज़', 'बैंक पासबुक (आधार से जुड़ा)'], en: ['Aadhaar', 'Land record', 'Bank passbook linked to Aadhaar'] },
    where: { hi: 'pmkisan.gov.in या नज़दीकी CSC केंद्र; eKYC ज़रूरी', en: 'pmkisan.gov.in or your nearest CSC centre; eKYC is required' },
    call: '155261', url: 'https://pmkisan.gov.in',
  },
  pmfby: {
    icon: '🛡️', name: { hi: 'प्रधानमंत्री फसल बीमा योजना', en: 'PM Fasal Bima Yojana (crop insurance)' },
    gets: { hi: 'फसल खराब होने पर मुआवज़ा; प्रीमियम खरीफ़ में ज़्यादा से ज़्यादा 2%, रबी में 1.5%, बागवानी में 5%', en: 'Compensation when the crop is damaged; premium at most 2% for kharif, 1.5% for rabi, 5% for commercial crops' },
    papers: { hi: ['आधार', 'ज़मीन के कागज़ या बटाई का करार', 'बैंक पासबुक', 'बुवाई का प्रमाण'], en: ['Aadhaar', 'Land record or tenancy agreement', 'Bank passbook', 'Proof of sowing'] },
    where: { hi: 'बैंक, CSC केंद्र या pmfby.gov.in; नुकसान होने पर 72 घंटे में बताना ज़रूरी', en: 'Your bank, a CSC centre or pmfby.gov.in; report any loss within 72 hours' },
    call: '14447', url: 'https://pmfby.gov.in',
  },
  kcc: {
    icon: '💳', name: { hi: 'किसान क्रेडिट कार्ड (KCC) लोन', en: 'Kisan Credit Card (KCC) loan' },
    gets: { hi: 'खेती का सस्ता लोन: 7% ब्याज, समय पर चुकाने पर सिर्फ़ 4%; ₹2 लाख तक बिना गिरवी', en: 'Cheap farm credit: 7% interest, only 4% if repaid on time; up to ₹2 lakh without collateral' },
    papers: { hi: ['आधार', 'ज़मीन के कागज़', 'फ़ोटो', 'बैंक का फ़ॉर्म'], en: ['Aadhaar', 'Land record', 'Photo', 'Bank form'] },
    where: { hi: 'अपना बैंक या सहकारी समिति', en: 'Your bank or cooperative society' },
    call: null, url: null,
  },
  kcc_animal: {
    icon: '🐃', name: { hi: 'पशुपालन / मछली पालन के लिए KCC', en: 'KCC for dairy, animals and fish' },
    gets: { hi: 'भैंस, गाय, बकरी, मुर्गी या मछली पालन के खर्च के लिए उसी सस्ती ब्याज दर पर लोन', en: 'Credit at the same low interest for buffalo, cow, goat, poultry or fish farming costs' },
    papers: { hi: ['आधार', 'पशुओं / तालाब की जानकारी', 'बैंक पासबुक'], en: ['Aadhaar', 'Details of animals or pond', 'Bank passbook'] },
    where: { hi: 'अपना बैंक, या पशुपालन / मत्स्य विभाग के कैंप', en: 'Your bank, or animal husbandry / fisheries department camps' },
    call: null, url: null,
  },
  kusum: {
    icon: '☀️', name: { hi: 'पीएम-कुसुम (सोलर पंप)', en: 'PM-KUSUM (solar pump)' },
    gets: { hi: 'सोलर पंप पर 30% केंद्र + 30% राज्य की सब्सिडी; बाकी 40% में से 30% तक बैंक लोन, यानी शुरू में करीब 10% ही देना', en: 'Solar pump with 30% central + 30% state subsidy; of your 40%, up to 30% can be a bank loan, so about 10% upfront' },
    papers: { hi: ['आधार', 'ज़मीन के कागज़', 'बैंक पासबुक', 'फ़ोटो'], en: ['Aadhaar', 'Land record', 'Bank passbook', 'Photo'] },
    where: { hi: 'राज्य की नोडल एजेंसी (ऊर्जा विभाग) या pmkusum.mnre.gov.in; राज्य के हिसाब से हिस्सा बदल सकता है', en: "Your state's nodal agency (energy department) or pmkusum.mnre.gov.in; the state share can vary" },
    call: null, url: 'https://pmkusum.mnre.gov.in',
  },
  smam: {
    icon: '🚜', name: { hi: 'कृषि मशीनीकरण (SMAM) सब्सिडी', en: 'Farm machinery subsidy (SMAM)' },
    gets: { hi: 'मशीन खरीदने पर 50% तक सब्सिडी (छोटे किसान, महिला, SC/ST); बाकी किसानों को 40%', en: 'Up to 50% subsidy on machines for small farmers, women and SC/ST; 40% for others' },
    papers: { hi: ['आधार', 'ज़मीन के कागज़', 'बैंक पासबुक', 'जाति प्रमाण (अगर SC/ST)'], en: ['Aadhaar', 'Land record', 'Bank passbook', 'Caste certificate if SC/ST'] },
    where: { hi: 'ज़िला कृषि अधिकारी या agrimachinery.nic.in', en: 'District agriculture officer or agrimachinery.nic.in' },
    call: null, url: 'https://agrimachinery.nic.in',
  },
  pdmc: {
    icon: '💧', name: { hi: 'ड्रिप / स्प्रिंकलर सब्सिडी (PMKSY)', en: 'Drip / sprinkler subsidy (PMKSY Per Drop More Crop)' },
    gets: { hi: 'ड्रिप या फव्वारा सिंचाई पर छोटे किसानों को 55%, बाकी को 45% मदद, 5 हेक्टेयर तक', en: '55% help for small farmers, 45% for others, on drip or sprinkler irrigation, up to 5 hectares' },
    papers: { hi: ['आधार', 'ज़मीन के कागज़', 'बैंक पासबुक', 'पानी के स्रोत की जानकारी'], en: ['Aadhaar', 'Land record', 'Bank passbook', 'Water source details'] },
    where: { hi: 'ज़िला कृषि या उद्यान (बागवानी) अधिकारी', en: 'District agriculture or horticulture officer' },
    call: null, url: 'https://pmksy.gov.in',
  },
  pmkmy: {
    icon: '👴', name: { hi: 'पीएम किसान मानधन (पेंशन)', en: 'PM Kisan Maandhan (pension)' },
    gets: { hi: '60 साल के बाद हर महीने ₹3,000 पेंशन; अभी हर महीने ₹55 से ₹200 जमा, उतना ही सरकार जमा करती है', en: '₹3,000 a month after age 60; you pay ₹55 to ₹200 a month now and the government adds the same' },
    papers: { hi: ['आधार', 'बैंक पासबुक / खाता', 'ज़मीन के कागज़'], en: ['Aadhaar', 'Bank account', 'Land record'] },
    where: { hi: 'नज़दीकी CSC केंद्र; उम्र 18 से 40 साल, 2 हेक्टेयर (5 एकड़) तक ज़मीन', en: 'Nearest CSC centre; age 18 to 40, up to 2 hectares (5 acres) of land' },
    call: null, url: 'https://maandhan.in',
  },
  pmjay: {
    icon: '🏥', name: { hi: 'आयुष्मान भारत (PM-JAY)', en: 'Ayushman Bharat (PM-JAY)' },
    gets: { hi: 'अस्पताल में ₹5 लाख तक मुफ़्त इलाज, हर परिवार हर साल; 70 साल से ऊपर के हर बुज़ुर्ग को, आमदनी कुछ भी हो', en: 'Free hospital treatment up to ₹5 lakh per family per year; every person aged 70+ qualifies whatever their income' },
    papers: { hi: ['आधार', 'राशन कार्ड (अगर हो)'], en: ['Aadhaar', 'Ration card if you have one'] },
    where: { hi: 'CSC केंद्र, या सरकारी / सूचीबद्ध अस्पताल में आयुष्मान मित्र', en: 'A CSC centre, or the Ayushman Mitra desk at an empanelled hospital' },
    call: '14555', url: 'https://beneficiary.nha.gov.in',
  },
  soil: {
    icon: '🧪', name: { hi: 'मृदा स्वास्थ्य कार्ड (मिट्टी जांच)', en: 'Soil Health Card (soil test)' },
    gets: { hi: 'मुफ़्त मिट्टी जांच और कौन सी खाद कितनी डालें, इसकी सलाह; खाद का पैसा बचता है', en: 'Free soil test and advice on which fertiliser and how much; saves money on fertiliser' },
    papers: { hi: ['आधार', 'खेत की जानकारी'], en: ['Aadhaar', 'Field details'] },
    where: { hi: 'ज़िला कृषि अधिकारी या कृषि विज्ञान केंद्र', en: 'District agriculture officer or Krishi Vigyan Kendra' },
    call: null, url: 'https://soilhealth.dac.gov.in',
  },
};

// what the farmer asks for -> schemes, straight away
const NEEDS = [
  { ids: ['kusum'], w: ['कुसुम', 'kusum', 'सोलर', 'solar', 'पंप', 'pump', 'मोटर', 'motor', 'बोरिंग', 'boring', 'डीजल पंप', 'diesel'] },
  { ids: ['pdmc'], w: ['pmksy', 'per drop', 'ड्रिप', 'drip', 'स्प्रिंकलर', 'sprinkler', 'फव्वारा', 'favvara', 'सिंचाई', 'sinchai', 'irrigation', 'पानी की कमी', 'paani ki kami'] },
  { ids: ['smam'], w: ['smam', 'मशीनीकरण', 'मशीन', 'machine', 'ट्रैक्टर', 'tractor', 'थ्रेशर', 'thresher', 'स्प्रेयर', 'sprayer', 'रोटावेटर', 'rotavator', 'औज़ार', 'औजार', 'auzar', 'उपकरण', 'upkaran', 'equipment', 'ड्रोन', 'drone'] },
  { ids: ['pmkmy'], w: ['मानधन', 'maandhan', 'mandhan', 'पेंशन', 'pension', 'बुढ़ापा', 'बुढापा', 'budhapa', 'old age'] },
  { ids: ['kcc'], w: ['किसान क्रेडिट', 'kisan credit', 'लोन', 'loan', 'कर्ज', 'karz', 'karza', 'karja', 'ऋण', 'rin ', 'kcc', 'केसीसी', 'क्रेडिट', 'credit', 'उधार चाहिए'] },
  { ids: ['kcc_animal'], w: ['भैंस', 'bhains', 'bhens', 'गाय', 'gaay', 'gai ', 'cow', 'buffalo', 'बकरी', 'bakri', 'goat', 'मुर्गी', 'murgi', 'poultry', 'मछली', 'machli', 'machhli', 'fish', 'पशु', 'pashu', 'डेयरी', 'dairy', 'दूध', 'doodh'] },
  { ids: ['pmjay'], w: ['pm-jay', 'pmjay', 'आयुष्मान', 'ayushman', 'इलाज', 'ilaaj', 'ilaj', 'अस्पताल', 'aspatal', 'hospital', 'ऑपरेशन', 'operation', 'health card', 'स्वास्थ्य बीमा'] },
  { ids: ['soil'], w: ['मृदा', 'soil health', 'मिट्टी', 'mitti', 'soil', 'खाद कितनी', 'khaad kitni', 'उर्वरक', 'fertiliser', 'fertilizer'] },
  { ids: ['pmfby'], w: ['फसल बीमा', 'fasal bima', 'fasal beema', 'crop insurance', 'pmfby', 'बीमा कैसे', 'bima kaise'] },
  { ids: ['pmkisan'], w: ['पीएम किसान', 'pm kisan', 'pmkisan', 'सम्मान निधि', 'samman nidhi', '6000', '६०००'] },
];

// "is there help from the government?" words: open the scheme finder
const ASK = ['योजना', 'yojana', 'yojna', 'scheme', 'सरकारी मदद', 'sarkari madad', 'सरकार से', 'sarkar se', 'सब्सिडी', 'subsidy', 'अनुदान', 'anudan', 'छूट मिल', 'chhoot mil', 'chhut mil', 'क्या मिलेगा', 'kya milega', 'मिलेगा क्या', 'milega kya', 'मिल सकता', 'mil sakta', 'मिलती है क्या', 'milti hai kya', 'पात्र', 'eligible', 'लाभ', 'labh', 'government help', 'paisa milega', 'पैसा मिलेगा', 'मदद मिल', 'madad mil',
  'প্রকল্প', 'সরকারি সাহায্য', 'திட்டம்', 'திட்டங்கள்', 'அரசு உதவி', 'పథకం', 'పథకాలు', 'ప్రభుత్వ సహాయం', 'सरकारी योजना', 'ਯੋਜਨਾ', 'ਸਕੀਮ', 'યોજના', 'સરકારી સહાય', 'ಯೋಜನೆ', 'ಸರ್ಕಾರಿ ಸಹಾಯ', 'ଯୋଜନା', 'ସରକାରୀ ସାହାଯ୍ୟ'];
// complaints go to the application writer, not here
const COMPLAINT = ['नहीं आई', 'नहीं आया', 'nahi aayi', 'nahi aaya', 'nahin aaya', 'रुक गई', 'ruk gayi', 'बंद हो गई', 'band ho gayi', 'शिकायत', 'shikayat', 'complaint', 'अर्जी', 'arzi', 'अटक', 'atak'];

/** Plain words for government help: "योजना", "subsidy", "सरकार से क्या मिलेगा" (beats a harvester word). */
export const asksScheme = (text) => { const t = ` ${norm(text)} `; return !has(t, COMPLAINT) && has(t, ASK); };

/** Does this message ask about government schemes, subsidies, loans or pensions? */
export function isYojanaRequest(text) {
  const t = ` ${norm(text)} `;
  if (has(t, COMPLAINT)) return false;
  if (has(t, ASK)) return true;
  // a need plus a question: "pump ke liye paisa?", "pension milegi?", "loan kaise milega"
  const question = /\?|क्या|kya|कैसे|kaise|कहां|kahan|कब|kab|मिलेगा|मिलेगी|milega|milegi|how|can i/.test(t);
  // insurance, PM-Kisan and soil questions already get a full answer from the help desk
  const SCHEMEY = ['kusum', 'pdmc', 'pmkmy', 'kcc', 'pmjay'];
  return question && NEEDS.some((n) => SCHEMEY.includes(n.ids[0]) && has(t, n.w));
}

const STATES = [
  ['बिहार', 'bihar'], ['उत्तर प्रदेश', 'uttar pradesh', 'यूपी', 'up '], ['झारखंड', 'jharkhand'], ['मध्य प्रदेश', 'madhya pradesh', 'एमपी'], ['राजस्थान', 'rajasthan'],
  ['महाराष्ट्र', 'maharashtra'], ['पंजाब', 'punjab'], ['हरियाणा', 'haryana'], ['गुजरात', 'gujarat'], ['ओडिशा', 'odisha', 'उड़ीसा', 'orissa'], ['पश्चिम बंगाल', 'west bengal', 'बंगाल', 'bengal'],
  ['छत्तीसगढ़', 'chhattisgarh'], ['तमिलनाडु', 'tamil nadu'], ['कर्नाटक', 'karnataka'], ['आंध्र प्रदेश', 'andhra'], ['तेलंगाना', 'telangana'], ['केरल', 'kerala'],
  ['असम', 'assam'], ['उत्तराखंड', 'uttarakhand'], ['हिमाचल', 'himachal'], ['जम्मू', 'jammu', 'कश्मीर', 'kashmir'],
];
const HILL = ['असम', 'उत्तराखंड', 'हिमाचल', 'जम्मू'];

/** Pull what we can about the farmer out of anything he said. */
export function profileFrom(text, prev = {}, asked = null) {
  const p = { ...prev };
  const t = norm(text).replace(/(\d),(\d)/g, '$1$2');
  const toks = t.split(/[\s,।.?!]+/).filter(Boolean);
  const numBefore = (i) => (i > 0 ? parseNumber(toks[i - 1]) : null);
  toks.forEach((tok, i) => {
    if (/^(एकड़|एकड|acre|acres|ekad|ekar|ekr)$/.test(tok) && numBefore(i) != null) p.acres = numBefore(i);
    if (/^(हेक्टेयर|hectare|hectares|ha)$/.test(tok) && numBefore(i) != null) p.acres = Math.round(numBefore(i) * 2.47 * 10) / 10;
    if (/^(बीघा|bigha)$/.test(tok) && numBefore(i) != null) p.bigha = numBefore(i);
    if (/^(साल|saal|sal|years|year|वर्ष|baras|बरस)$/.test(tok) && numBefore(i) != null && numBefore(i) >= 14 && numBefore(i) <= 110) p.age = numBefore(i);
    if (/^(उम्र|umar|umr|age|उमर)$/.test(tok) && toks[i + 1] && parseNumber(toks[i + 1]) != null) p.age = parseNumber(toks[i + 1]);
  });
  // a bare answer to the question we just asked: "दो" / "45"
  if (asked && toks.length <= 3) {
    const n = toks.map(parseNumber).find((x) => x != null);
    if (asked === 'land' && p.acres == null && p.bigha == null) {
      if (/(नहीं|nahi|no |कोई ज़मीन नहीं|bhoomihin|भूमिहीन|landless)/.test(` ${t} `)) p.acres = 0;
      else if (n != null) p.acres = n;
    }
    if (asked === 'age' && p.age == null && n != null && n >= 14 && n <= 110) p.age = n;
  }
  if (/(नहीं है ज़मीन|ज़मीन नहीं|जमीन नहीं|zameen nahi|jameen nahi|भूमिहीन|landless|बटाई|batai|किराए की ज़मीन)/.test(t)) p.landless = true;
  for (const s of STATES) if (s.some((w) => t.includes(norm(w)))) p.state = s[0];
  if (/(महिला|औरत|aurat|mahila|woman|female|बहन|मैं एक किसान महिला)/.test(t)) p.woman = true;
  if (/(\bsc\b|\bst\b|अनुसूचित|dalit|दलित|adivasi|आदिवासी)/.test(t)) p.scst = true;
  const animals = NEEDS.find((n) => n.ids[0] === 'kcc_animal');
  if (has(` ${t} `, animals.w)) p.animals = true;
  return p;
}

const small = (p) => p.acres != null && p.acres <= SMALL_ACRES;

function schemeView(id, p, lang) {
  const s = S[id];
  let why = null;
  if (id === 'pmkmy') why = p.age != null && (p.age < 18 || p.age > 40) ? L(lang, { hi: `आपकी उम्र ${p.age} है; इसमें 18 से 40 साल वाले ही जुड़ सकते हैं।`, en: `You are ${p.age}; only ages 18 to 40 can join.` }) : p.age != null ? L(lang, { hi: `आपकी उम्र ${p.age} है, आप जुड़ सकते हैं।`, en: `At ${p.age} you can join.` }) : null;
  if (id === 'smam' || id === 'pdmc') why = small(p) || p.woman || p.scst ? L(lang, { hi: 'आपको ज़्यादा वाली दर मिलेगी (छोटे किसान / महिला / SC-ST)।', en: 'You get the higher rate (small farmer / woman / SC-ST).' }) : null;
  if (id === 'kusum' && p.state && HILL.includes(p.state)) why = L(lang, { hi: `${p.state} में केंद्र की मदद 50% है।`, en: `In ${p.state} the central share is 50%.` });
  if (id === 'pmjay' && p.age >= 70) why = L(lang, { hi: '70 साल से ऊपर हैं, इसलिए आपको अलग से ₹5 लाख का कवर मिलता है।', en: 'At 70+ you get your own ₹5 lakh cover.' });
  if (id === 'pmkisan' && p.landless) why = L(lang, { hi: 'इसके लिए ज़मीन आपके नाम पर होनी चाहिए।', en: 'The land must be in your name for this one.' });
  return { id, icon: s.icon, name: L(lang, s.name), gets: L(lang, s.gets), papers: L(lang, s.papers), where: L(lang, s.where), call: s.call, url: s.url, why };
}

/** Schemes that fit this profile, best first. */
export function schemesFor(p) {
  const out = [];
  const add = (id) => !out.includes(id) && out.push(id);
  if (!p.landless && p.acres !== 0) add('pmkisan');
  add('pmfby');
  add('kcc');
  if (p.animals) add('kcc_animal');
  if (p.age != null && p.age >= 18 && p.age <= 40 && (p.acres == null || small(p))) add('pmkmy');
  if (p.age >= 70) add('pmjay');
  add('soil');
  add('pdmc');
  add('smam');
  add('kusum');
  return out;
}

const ASKS = {
  land: { hi: 'आपके पास कितनी ज़मीन है? जैसे "दो एकड़", या "ज़मीन नहीं है"।', en: 'How much land do you have? For example "two acres", or "no land".' },
  age: { hi: 'आपकी उम्र कितनी है?', en: 'How old are you?' },
};
const SAFE = { hi: 'इन योजनाओं में आवेदन के लिए किसी बिचौलिए को पैसे न दें, और OTP किसी को न बताएं।', en: 'Never pay a middleman to apply for these, and never share an OTP.' };

function result(ids, p, lang, direct) {
  const schemes = ids.map((id) => schemeView(id, p, lang));
  const top = schemes.slice(0, direct ? 3 : 5);
  // a full list: just the names (the card has the details); one named need: the full answer
  const spoken = direct
    ? top.map((s) => `${s.name}: ${s.gets}${s.why ? `। ${s.why.replace(/[।.]\s*$/, '')}` : ''}`).join('। ')
    : top.map((s) => s.name).join(', ');
  const head = direct
    ? ''
    : L(lang, { hi: `आपके लिए ${schemes.length} योजनाएं मिलीं। `, en: `I found ${schemes.length} schemes for you. ` });
  const tail = direct
    ? L(lang, { hi: ' कौन से कागज़ लगेंगे और कहां जाना है, नीचे लिखा है।', en: ' Papers and where to go are below.' })
    : L(lang, { hi: ' किसी भी योजना को दबाइए या उसका नाम बोलिए: क्या मिलेगा, कौन से कागज़, कहां जाना है, सब बताऊंगा।', en: ' Tap or say any scheme to hear what you get, which papers, and where to go.' });
  const reply = `${head}${spoken}।${tail} ${L(lang, SAFE)}`.replace(/।\./g, '।').replace(/\.\s*।/g, '.');
  return { reply, done: true, card: { type: 'yojana', profile: { acres: p.acres ?? null, age: p.age ?? null, state: p.state ?? null, animals: !!p.animals }, schemes, checked: SCHEMES_CHECKED, safe: L(lang, SAFE) } };
}

export const YOJANA_INTRO = {
  hi: 'योजना मित्र। अपने शब्दों में पूछिए, जैसे "सोलर पंप के लिए पैसा मिलेगा?" या "सरकार से मुझे क्या मिल सकता है?" अपने बारे में बताएंगे तो और सही बताऊंगा, जैसे "दो एकड़ ज़मीन, एक भैंस, उम्र 45, बिहार"।',
  en: 'Scheme finder. Ask in your own words, like "Can I get money for a solar pump?" or "What can I get from the government?" Tell me about yourself for a better answer, like "two acres, one buffalo, age 45, Bihar".',
};

/** One message in the scheme finder: answer directly, or ask at most two short questions. */
export function yojanaStep(st, text, lang) {
  if (!text) return { reply: L(lang, YOJANA_INTRO) };
  if (st.done) { st.asked = null; st.n = 0; st.done = false; }
  st.p = profileFrom(text, st.p || {}, st.asked);
  st.n = st.n || 0;
  const t = ` ${norm(text)} `;
  const needs = [...new Set(NEEDS.filter((n) => has(t, n.w)).flatMap((n) => n.ids))];
  // "एक भैंस है" alone is a detail about him, not a request for a dairy loan
  const wantsHelp = has(t, ['लोन', 'loan', 'kcc', 'केसीसी', 'कर्ज', 'karz', 'मदद', 'madad', 'पैसा', 'paisa', 'सब्सिडी', 'subsidy']);
  const direct = needs.filter((id) => id !== 'kcc_animal' || wantsHelp);
  if (direct.length) {
    if (direct.includes('kcc') && st.p.animals) direct.push('kcc_animal');
    if (direct.includes('pmkmy') && st.p.age >= 60) direct.push('pmjay');
    st.done = true;
    return result([...new Set(direct)], st.p, lang, true);
  }
  // open question: at most two short questions, only what we don't know yet
  if (st.p.acres == null && st.p.bigha == null && !st.p.landless && st.n < 2 && st.asked !== 'land') { st.asked = 'land'; st.n += 1; return { reply: L(lang, ASKS.land) }; }
  if (st.p.age == null && st.n < 2 && st.asked !== 'age') { st.asked = 'age'; st.n += 1; return { reply: L(lang, ASKS.age) }; }
  st.done = true;
  st.asked = null;
  return result(schemesFor(st.p), st.p, lang, false);
}
