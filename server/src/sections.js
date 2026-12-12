// The farmer's one-stop voice desk, beyond harvest rescue. Every section works by
// speaking: the farmer never needs to read or fill a form.
//
//   claim  - Beema claim: crop damaged? report within 72 hours (PMFBY), with a
//            countdown, the exact steps and a ready-to-send intimation letter
//   arzi   - Awaaz se Arzi: speak a problem (PM-Kisan money not received, no power,
//            land record, ration...) and get a formal application for the right office
//   khata  - Hisaab: say what you sold or spent, the app keeps the account book
//   sehat  - Health: describe symptoms, hear how urgent it is and what to do now
//   seekho - Learn: short spoken lessons with voice quizzes
//
// Hindi and English are written out; other languages fall back to Hindi.
import { extract, tokenize, parseNumber } from './nlu.js';
import { label } from './lang/index.js';
import { isYojanaRequest, yojanaStep, YOJANA_INTRO } from './yojana.js';

export const SECTION_IDS = ['claim', 'arzi', 'khata', 'sehat', 'seekho', 'dhokha', 'yojana'];
const L = (lang, o) => (o[lang] ?? o.hi);
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFC').replace(/़/g, '').replace(/ँ/g, 'ं');
const any = (text, words) => words.some((w) => text.includes(norm(w)));
const WORD_SPLIT = /[\s,।.?!'"]+/;
const anyWord = (text, words) => { const ws = new Set(norm(text).split(WORD_SPLIT)); return words.some((w) => ws.has(norm(w))); };
const cropLabel = (lang, id) => label(lang === 'en' ? 'en' : 'hi', 'crops', id);
const inr = (n) => `${n < 0 ? '-' : ''}₹${Math.abs(Math.round(n)).toLocaleString('en-IN')}`;
// "बचत ₹-500" reads oddly: a loss is said as a loss
const netHi = (n) => (n < 0 ? `घाटा ${inr(-n)}` : `बचत ${inr(n)}`);
const netEn = (n) => (n < 0 ? `loss ${inr(-n)}` : `balance ${inr(n)}`);
const today = (lang) => new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : 'hi-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' });

export const SECTION_INFO = {
  claim: { icon: '🛡️', name: { hi: 'बीमा क्लेम', en: 'Insurance claim' } },
  arzi: { icon: '📝', name: { hi: 'अर्ज़ी लिखवाओ', en: 'Write my application' } },
  khata: { icon: '📒', name: { hi: 'हिसाब किताब', en: 'Account book' } },
  sehat: { icon: '❤️', name: { hi: 'सेहत', en: 'Health' } },
  seekho: { icon: '🎓', name: { hi: 'खेलो और सीखो', en: 'Play & learn' } },
  dhokha: { icon: '🔒', name: { hi: 'धोखा जांच', en: 'Fraud check' } },
  yojana: { icon: '🏛️', name: { hi: 'योजना मित्र', en: 'Scheme finder' } },
};

// ------------------------------------------------------------------ detection
const KEYS = {
  claim: ['बीमा', 'beema', 'bima', 'insurance', 'क्लेम', 'claim', 'मुआवजा', 'muavza', 'muaavza', 'compensation', 'फसल बर्बाद', 'fasal barbad', 'बर्बाद हो', 'barbad ho', 'नुकसान हो गया', 'नुकसान हुआ', 'nuksan ho gaya', 'nuksan hua', 'damaged', 'destroyed', 'गिर गई', 'बह गई', 'डूब गई', 'सड़ गई'],
  arzi: ['अर्जी', 'arzi', 'arji', 'application', 'शिकायत', 'shikayat', 'complaint', 'चिट्ठी', 'chitthi', 'letter', 'लिखवाना', 'likhwana', 'किस्त', 'kist', 'qist', 'installment', 'सम्मान निधि', 'samman nidhi', 'pm kisan', 'पीएम किसान', 'पैसा नहीं आया', 'paisa nahi aaya', 'बिजली नहीं', 'bijli nahi', 'ट्रांसफार्मर', 'transformer', 'राशन', 'ration', 'खतौनी', 'khatauni', 'पटवारी', 'patwari', 'पेंशन', 'pension'],
  khata: ['हिसाब', 'hisaab', 'hisab', 'खाता', 'khata', 'बेचा', 'बेची', 'becha', 'bechi', 'sold', 'खरीदा', 'खरीदी', 'kharida', 'kharidi', 'bought', 'खर्च', 'kharch', 'spent', 'मुनाफा', 'munafa', 'profit', 'उधार', 'udhaar', 'udhar'],
  sehat: ['कीटनाशक पी', 'कीटनाशक पि', 'कीटनाशक खा', 'keetnashak pi', 'pesticide pi', 'drank pesticide', 'swallowed', 'निगल लिया', 'दवा पी ली', 'दवाई पी ली', 'ज़हर खा', 'जहर खा', 'कील', 'चुभ', 'chubh', 'कट गया', 'कट गई', 'घाव', 'ghaav', 'wound', 'जल गया', 'जल गई', 'jal gaya', 'burn', 'सेहत', 'sehat', 'health', 'बुखार', 'bukhar', 'fever', 'दर्द', 'dard', 'pain', 'खांसी', 'khansi', 'cough', 'उल्टी', 'ulti', 'vomit', 'चक्कर', 'chakkar', 'dizzy', 'सांप', 'saanp', 'sanp', 'snake', 'बेहोश', 'behosh', 'unconscious', 'सांस', 'saans', 'breath', 'दस्त', 'dast', 'diarrh', 'बीमार', 'bimar', 'sick', 'डॉक्टर', 'doctor', 'खून', 'bleeding', 'ज़हर', 'जहर', 'zehar', 'poison', 'लू लग', 'loo lag', 'heatstroke', 'कुत्ते ने काट', 'kutte ne kaat', 'dog bit'],
  dhokha: ['रुपये दो तो', 'रुपए दो तो', 'पैसे दो तो', 'पैसा दो तो', 'rupaye do to', 'paise do to', 'जुड़वा देंगे', 'दिलवा देंगे', 'पास करवा देंगे', 'dilwa denge', 'judwa denge', 'धोखा', 'dhokha', 'fraud', 'scam', 'ठगी', 'thagi', 'फर्जी', 'farzi', 'fake', 'otp', 'ओटीपी', 'लॉटरी', 'lottery', 'इनाम', 'inaam', 'व्यापारी', 'vyapari', 'trader', 'आढ़ती', 'aadhti', 'msp', 'एमएसपी', 'समर्थन मूल्य', 'सही दाम', 'sahi daam', 'sahi bhav', 'कम दाम', 'kam daam', 'anydesk', 'link bheja', 'लिंक भेजा', 'kyc'],
  seekho: ['सीखना', 'सीखो', 'seekhna', 'seekho', 'sikhao', 'सिखाओ', 'learn', 'quiz', 'क्विज', 'पढ़ाई', 'padhai', 'सवाल पूछो', 'sawal pucho', 'teach me'],
};
const DAMAGE = KEYS.claim.filter((w) => !['बीमा', 'beema', 'bima', 'insurance', 'क्लेम', 'claim'].includes(w));
const EXIT = ['वापस', 'wapas', 'home', 'होम', 'मेन्यू', 'menu', 'बंद करो', 'band karo', 'exit', 'stop'];

// "teach me English / Hindi", in any of the app's languages: opens the language course
const EN_WORDS = ['english', 'इंग्लिश', 'अंग्रेजी', 'angrezi', 'angreji', 'ইংরেজি', 'इंग्रजी', 'ஆங்கிலம்', 'ఇంగ్లీష్', 'ఆంగ్లం', 'ಇಂಗ್ಲಿಷ್', 'ಆಂಗ್ಲ', 'અંગ્રેજી', 'ਅੰਗਰੇਜ਼ੀ', 'ਅੰਗਰੇਜੀ', 'ଇଂରାଜୀ'];
const HI_WORDS = ['hindi', 'हिंदी', 'हिन्दी', 'হিন্দি', 'ஹிந்தி', 'இந்தி', 'హిందీ', 'ಹಿಂದಿ', 'હિન્દી', 'ਹਿੰਦੀ', 'ହିନ୍ଦୀ'];
const LEARN_WORDS = ['सीख', 'सिख', 'seekh', 'sikh', 'learn', 'teach', 'शिक', 'শিখ', 'கற்', 'கத்து', 'నేర్చు', 'ಕಲಿ', 'શીખ', 'ਸਿੱਖ', 'ਸਿਖ', 'ଶିଖ', 'padhna', 'पढना'];
/** 'en' or 'hi' when the farmer asks to learn that language, else null. */
export function courseRequest(text) {
  const t = norm(text);
  if (!any(t, LEARN_WORDS)) return null;
  if (any(t, EN_WORDS)) return 'en';
  if (any(t, HI_WORDS)) return 'hi';
  return null;
}

/** Which section does this message ask for? (null when none) */
export function detectSection(text) {
  const t = norm(text);
  // order matters: a symptom wins over "dawa" etc., a damaged crop over "fasal"
  for (const id of ['sehat', 'dhokha']) if (any(t, KEYS[id])) return id;
  if (courseRequest(text)) return 'seekho';
  // "is there a scheme / subsidy / pension for me?" (a complaint like "kist nahi aayi" stays an application)
  if (isYojanaRequest(text) && !any(t, DAMAGE)) return 'yojana';
  for (const id of ['claim', 'arzi', 'khata', 'seekho']) if (any(t, KEYS[id])) return id;
  return null;
}
export const isExit = (text) => { const t = norm(text); return t.split(/\s+/).length <= 4 && any(t, EXIT); };

// ------------------------------------------------------------------ numbers and money
const MULT = { hazaar: 1000, hajar: 1000, hazar: 1000, हजार: 1000, thousand: 1000, sau: 100, सौ: 100, hundred: 100, lakh: 100000, लाख: 100000 };
/** All amounts in a clause, e.g. "chaar hazaar do sau" -> 4200, "4,200" -> 4200. */
export function amounts(text) {
  const toks = norm(text).replace(/(\d),(\d)/g, '$1$2').replace(/₹\s*/g, ' ').split(/[\s,।.?!]+/).filter(Boolean);
  const out = [];
  let cur = null; // running composite number
  let part = null;
  const flush = () => { if (cur != null || part != null) out.push((cur ?? 0) + (part ?? 0)); cur = null; part = null; };
  for (const tok of toks) {
    const m = MULT[tok];
    const n = /^\d+(\.\d+)?$/.test(tok) ? Number(tok) : parseNumber(tok);
    if (m && (part != null || cur != null)) {
      if (m === 100) part = (part ?? 1) * 100;
      else { cur = ((cur ?? 0) + (part ?? 1)) * m; part = null; }
    } else if (n != null && !Number.isNaN(n)) {
      if (part != null && part % 100 === 0 && n < 100) part += n;
      else if (cur != null && part == null) part = n;
      else { flush(); part = n; }
    } else flush();
  }
  flush();
  return out.filter((n) => n > 0);
}

// ------------------------------------------------------------------ 1. Beema claim (PMFBY)
const CAUSES = [
  { id: 'hail', w: ['ओले', 'ola', 'ole', 'hail'], hi: 'ओलावृष्टि', en: 'hailstorm' },
  { id: 'flood', w: ['बाढ़', 'बाढ', 'baadh', 'badh', 'flood', 'पानी भर', 'pani bhar', 'डूब', 'doob', 'jalbharav', 'जलभराव'], hi: 'जलभराव/बाढ़', en: 'flooding' },
  { id: 'storm', w: ['आंधी', 'aandhi', 'andhi', 'तूफान', 'toofan', 'storm', 'cyclone', 'चक्रवात'], hi: 'आंधी-तूफ़ान', en: 'storm' },
  { id: 'animal', w: ['जानवर', 'janwar', 'नीलगाय', 'neelgai', 'nilgai', 'सूअर', 'suar', 'हाथी', 'hathi', 'animal', 'elephant', 'boar'], hi: 'जंगली जानवरों का हमला', en: 'wild animal attack' },
  { id: 'fire', w: ['आग', 'aag', 'fire'], hi: 'आग', en: 'fire' },
  { id: 'rain', w: ['बारिश', 'baarish', 'barish', 'वर्षा', 'rain'], hi: 'बेमौसम बारिश', en: 'unseasonal rain' },
];
const WHEN = [
  { w: ['अभी', 'abhi', 'just now', 'थोड़ी देर'], h: 2 },
  { w: ['परसों', 'parson', 'parso'], h: 48 },
  { w: ['कल रात', 'kal raat', 'last night'], h: 18 },
  { w: ['कल', 'kal', 'yesterday'], h: 24 },
  { w: ['आज', 'aaj', 'today', 'सुबह', 'subah', 'this morning'], h: 6 },
];
function hoursAgo(text) {
  const t = norm(text);
  const days = /(\d+|एक|दो|तीन|चार|पांच|ek|do|teen|char|chaar|paanch|one|two|three|four|five)\s*(दिन|din|days?)/.exec(t);
  if (days) return (Number(days[1]) || parseNumber(days[1]) || 1) * 24;
  const hrs = /(\d+)\s*(घंटे|ghante|hours?)/.exec(t);
  if (hrs) return Number(hrs[1]);
  for (const x of WHEN) if (any(t, x.w)) return x.h;
  return null;
}
function yesNoUnsure(text) {
  const t = norm(text);
  if (any(t, ['पता नहीं', 'pata nahi', "don't know", 'dont know', 'not sure', 'मालूम नहीं', 'maloom nahi'])) return 'unsure';
  if (anyWord(t, ['नहीं', 'नही', 'nahi', 'nahin', 'no', 'ना', 'na'])) return 'no';
  if (anyWord(t, ['हां', 'हाँ', 'हा', 'haan', 'han', 'ha', 'yes', 'जी', 'ji', 'है', 'hai'])) return 'yes';
  return null;
}

function claimStep(st, text, lang, db) {
  const t = norm(text);
  const ext = extract(text, { villages: db.villages, lang });
  st.crop ??= ext.crop || null;
  if (ext.farmSize) st.acres ??= ext.farmSize.acres;
  if (ext.village) st.village ??= db.villages.find((v) => v.id === ext.village)?.[lang === 'en' ? 'en' : 'hi'] || ext.village;
  if (!st.cause) st.cause = CAUSES.find((c) => any(t, c.w))?.id || null;
  if (st.hours == null) st.hours = hoursAgo(text);
  if (st.asked === 'insured' && !st.insured) st.insured = yesNoUnsure(text);
  if (st.asked === 'acres' && !st.acres) { const n = amounts(text)[0]; if (n && n < 500) st.acres = n; }
  if (st.asked === 'crop' && !st.crop) st.cropWord = text.trim().slice(0, 30);

  const ask = (field, q) => { st.asked = field; return { reply: L(lang, q) }; };
  if (!st.crop && !st.cropWord) return ask('crop', { hi: 'कौन सी फसल खराब हुई? जैसे धान, गेहूं, मक्का।', en: 'Which crop was damaged? For example paddy, wheat or maize.' });
  if (!st.cause) { st.cause = st.asked === 'cause' ? 'other' : null; if (!st.cause) return ask('cause', { hi: 'नुकसान किससे हुआ? बारिश, ओले, बाढ़, आंधी, आग या जंगली जानवर?', en: 'What caused the damage? Rain, hail, flood, storm, fire or wild animals?' }); }
  if (st.hours == null) { if (st.asked === 'when') st.hours = 6; else return ask('when', { hi: 'नुकसान कब हुआ? आज, कल या परसों?', en: 'When did it happen? Today, yesterday or the day before?' }); }
  if (!st.acres) return ask('acres', { hi: 'कितने एकड़ या बीघा में नुकसान हुआ?', en: 'How many acres or bighas were damaged?' });
  if (!st.insured) return ask('insured', { hi: 'क्या आपकी फसल का प्रधानमंत्री फसल बीमा है? हां, नहीं, या पता नहीं बोलिए।', en: 'Is your crop insured under the PM Fasal Bima Yojana? Say yes, no, or not sure.' });
  st.asked = null;
  return { done: true, ...claimResult(st, lang) };
}

function claimResult(st, lang) {
  const left = Math.max(0, 72 - st.hours);
  const cause = CAUSES.find((c) => c.id === st.cause) || { id: 'other', hi: 'प्राकृतिक आपदा', en: 'a natural calamity' };
  const cropName = st.crop ? cropLabel(lang, st.crop) : st.cropWord;
  const deadlineAt = Date.now() + left * 3600 * 1000;
  const steps = L(lang, {
    hi: [
      'अभी 14447 पर फ़ोन करें (टोल-फ्री, 24 घंटे) और नुकसान दर्ज कराएं। शिकायत नंबर लिख लें।',
      'Crop Insurance ऐप में खेत की फ़ोटो (लोकेशन के साथ) डालें।',
      'यह अर्ज़ी बैंक शाखा या कृषि अधिकारी को भी दें और रसीद लें।',
      'खराब फसल को सर्वे होने तक मत हटाइए।',
    ],
    en: [
      'Call 14447 now (toll-free, 24 hours) and report the loss. Write down the complaint number.',
      'Upload geotagged photos of the field in the Crop Insurance app.',
      'Give this letter to your bank branch or agriculture officer too, and take a receipt.',
      "Don't clear the damaged crop until the survey is done.",
    ],
  });
  const letter = L(lang, {
    hi: `सेवा में,\nशाखा प्रबंधक (बैंक) / कृषि अधिकारी / बीमा कंपनी,\n\nविषय: प्रधानमंत्री फसल बीमा योजना के अंतर्गत फसल नुकसान की सूचना\n\nमहोदय,\nमैं ${st.village ? `ग्राम ${st.village} का ` : ''}किसान हूँ। ${st.hours <= 24 ? 'हाल ही में' : `लगभग ${Math.round(st.hours / 24)} दिन पहले`} ${cause.hi} से मेरी ${cropName || 'फसल'} की लगभग ${st.acres} एकड़ फसल को नुकसान हुआ है।\nकृपया इसे 72 घंटे के भीतर की सूचना मानकर सर्वे करवाएं और नियम के अनुसार क्लेम दें।\n\nदिनांक: ${today('hi')}\nनाम: ____________   मोबाइल: ____________\nखसरा/सर्वे नंबर: ____________   बैंक खाता: ____________\nहस्ताक्षर/अंगूठा: ____________`,
    en: `To,\nThe Branch Manager (Bank) / Agriculture Officer / Insurance Company,\n\nSubject: Intimation of crop loss under the Pradhan Mantri Fasal Bima Yojana\n\nSir/Madam,\nI am a farmer${st.village ? ` of village ${st.village}` : ''}. ${st.hours <= 24 ? 'Recently' : `About ${Math.round(st.hours / 24)} days ago`}, ${cause.en} damaged about ${st.acres} acres of my ${cropName || 'crop'}.\nPlease treat this as intimation within 72 hours, arrange the survey, and settle the claim as per the scheme.\n\nDate: ${today('en')}\nName: ____________   Mobile: ____________\nSurvey/Khasra no.: ____________   Bank account: ____________\nSignature/Thumb: ____________`,
  });
  const insuredNote = st.insured === 'yes' ? '' : L(lang, {
    hi: ' अगर बीमा पक्का नहीं है, तो बैंक से पूछिए, खासकर अगर किसान क्रेडिट कार्ड का लोन है। बीमा न भी हो, तो कृषि अधिकारी को लिखित सूचना ज़रूर दीजिए।',
    en: " If you're not sure about insurance, ask your bank, especially if you have a Kisan Credit Card loan. Even without insurance, give written notice to the agriculture officer.",
  });
  const reply = left > 0
    ? L(lang, { hi: `ध्यान दीजिए: बीमा क्लेम के लिए नुकसान की सूचना 72 घंटे के अंदर देनी होती है। आपके पास लगभग ${left} घंटे बचे हैं। अभी 14447 पर फ़ोन कीजिए। आपकी अर्ज़ी तैयार है, उसे बैंक या कृषि अधिकारी को दीजिए।`, en: `Important: crop loss must be reported within 72 hours for an insurance claim. You have about ${left} hours left. Call 14447 now. Your letter is ready; give it to the bank or agriculture officer.` }) + insuredNote
    : L(lang, { hi: '72 घंटे शायद बीत चुके हैं, फिर भी आज ही 14447 पर फ़ोन करके नुकसान दर्ज कराइए और अर्ज़ी बैंक में दीजिए।', en: 'The 72 hours may have passed. Still call 14447 today, report the loss, and give the letter to your bank.' }) + insuredNote;
  return { reply, card: { type: 'claim', crop: st.crop, cropName, cause: st.cause, causeLabel: L(lang, cause), acres: st.acres, village: st.village, hoursLeft: left, deadlineAt, steps, letter, call: '14447' } };
}

// ------------------------------------------------------------------ 2. Awaaz se Arzi
const ARZI = [
  { id: 'pmkisan', w: ['किस्त', 'kist', 'qist', 'installment', 'सम्मान निधि', 'samman nidhi', 'pm kisan', 'पीएम किसान', '2000', 'दो हजार', 'do hazaar', '6000'],
    office: { hi: 'ज़िला कृषि अधिकारी / पीएम-किसान नोडल अधिकारी', en: 'District Agriculture Officer / PM-Kisan Nodal Officer' },
    subject: { hi: 'पीएम-किसान सम्मान निधि की किस्त न मिलने के संबंध में', en: 'PM-Kisan Samman Nidhi installment not received' },
    ask: { hi: 'मेरी रुकी हुई किस्त की जांच करके भुगतान करवाने', en: 'look into and release my pending installment' },
    help: { hi: 'पीएम-किसान हेल्पलाइन 155261 या 011-24300606 पर भी फ़ोन करें। eKYC पूरा होना ज़रूरी है, नज़दीकी CSC केंद्र पर करवा सकते हैं।', en: 'Also call the PM-Kisan helpline 155261 or 011-24300606. eKYC is mandatory; a nearby CSC centre can do it.' }, call: '155261' },
  { id: 'power', w: ['बिजली', 'bijli', 'light nahi', 'ट्रांसफार्मर', 'transformer', 'electricity', 'power cut', 'मोटर', 'motor'],
    office: { hi: 'सहायक अभियंता, विद्युत वितरण उपखंड', en: 'Assistant Engineer, Electricity Distribution Sub-division' },
    subject: { hi: 'गांव/खेत में बिजली आपूर्ति की समस्या के संबंध में', en: 'Electricity supply problem in the village/fields' },
    ask: { hi: 'जल्द से जल्द बिजली आपूर्ति ठीक करवाने', en: 'restore the electricity supply at the earliest' } },
  { id: 'ration', w: ['राशन', 'ration', 'rashan', 'अनाज', 'anaj', 'कोटा', 'kota'],
    office: { hi: 'ज़िला आपूर्ति अधिकारी', en: 'District Supply Officer' },
    subject: { hi: 'राशन न मिलने के संबंध में', en: 'Ration not received' },
    ask: { hi: 'मेरा राशन नियमित रूप से दिलवाने', en: 'ensure I receive my ration regularly' } },
  { id: 'land', w: ['खतौनी', 'khatauni', 'जमीन', 'zameen', 'jameen', 'पटवारी', 'patwari', 'दाखिल खारिज', 'mutation', 'नक्शा', 'naksha', 'land record', 'खसरा', 'khasra'],
    office: { hi: 'तहसीलदार', en: 'Tehsildar' },
    subject: { hi: 'भूमि अभिलेख में सुधार के संबंध में', en: 'Correction of land records' },
    ask: { hi: 'मेरे भूमि अभिलेख की जांच कर सुधार करवाने', en: 'verify and correct my land records' } },
  { id: 'water', w: ['नहर', 'nahar', 'canal', 'सिंचाई', 'sinchai', 'irrigation', 'नलकूप', 'tubewell', 'हैंडपंप', 'handpump', 'पानी नहीं', 'pani nahi'],
    office: { hi: 'खंड विकास अधिकारी / सिंचाई विभाग', en: 'Block Development Officer / Irrigation Department' },
    subject: { hi: 'सिंचाई/पानी की समस्या के संबंध में', en: 'Irrigation/water problem' },
    ask: { hi: 'पानी की समस्या का जल्द समाधान करवाने', en: 'resolve the water problem quickly' } },
  { id: 'other', w: [],
    office: { hi: 'खंड विकास अधिकारी', en: 'Block Development Officer' },
    subject: { hi: 'मेरी समस्या के समाधान हेतु प्रार्थना पत्र', en: 'Application to resolve my problem' },
    ask: { hi: 'मेरी समस्या का समाधान करवाने', en: 'resolve my problem' } },
];
const NAME_RE = /(?:मेरा नाम|मेरा नाम है|mera naam|mera nam|my name is|naam)\s+([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?)/iu;
function nameFrom(text) {
  const m = NAME_RE.exec(text);
  if (!m) return null;
  const words = m[1].split(/\s+/).filter((w) => !/^(है|hai|hu|hun|हूं|हूँ|from|से|se|ka|का|aur|और|and|गांव|gaon)$/iu.test(w));
  const name = words.join(' ').trim();
  return name && !/^(किसान|kisan|farmer)$/iu.test(name) ? name : null;
}
const NOT_PLACE = new Set(['मेरा', 'mera', 'my', 'का', 'ka', 'की', 'ki', 'के', 'ke', 'से', 'se', 'में', 'mein', 'me', 'main', 'हमारा', 'hamara', 'हमारे', 'hamare', 'is', 'इस', 'the', 'of', 'in', 'पूरे', 'poore', 'पूरा', 'नहीं', 'nahi', 'है', 'hai', 'हमारी', 'उस', 'us'].map(norm));
function villageFrom(text, db, lang) {
  const ext = extract(text, { villages: db.villages, lang });
  if (ext.village) return db.villages.find((v) => v.id === ext.village)?.[lang === 'en' ? 'en' : 'hi'] || ext.village;
  const before = /([\p{L}\p{M}]+)\s+(?:गांव|गाँव|gaon|gaanv|village)/iu.exec(text)?.[1];
  const after = /(?:गांव|गाँव|ग्राम|gaon|gaanv|village)\s+([\p{L}\p{M}]+)/iu.exec(text)?.[1];
  for (const v of [before, after]) if (v && !NOT_PLACE.has(norm(v))) return v;
  return null;
}

const arziKind = (t) => (ARZI.find((a) => a.w.length && any(t, a.w)) || ARZI.at(-1)).id;
// the letter states name and village separately, so drop "mera naam X hai" from the problem
const cleanProblem = (text) => text
  .replace(NAME_RE, '')
  .replace(/(?:^|[,।.]\s*)[\p{L}\p{M}]+\s+(?:गांव|गाँव|gaon|gaanv|village)\s*(?:से|का|के|se|ka|ke)?\s*(?=[,।.]|$)/giu, '')
  .replace(/(?:^|[,।.]\s*)(?:गांव|गाँव|ग्राम|gaon|village)\s+[\p{L}\p{M}]+\s*(?=[,।.]|$)/giu, '')
  .replace(/^[\s,।.]*(है|hai)?[\s,।.]*/iu, '')
  .trim() || text.trim();
function arziStep(st, text, lang, db) {
  const t = norm(text);
  if (!st.problem) {
    const generic = any(t, ['अर्जी', 'arzi', 'arji', 'application', 'लिखवाना', 'लिखवानी', 'likhwana', 'likhwani']) && t.split(/\s+/).length <= 5;
    if (!generic && (st.asked === 'problem' || t.split(/\s+/).length > 3)) {
      st.problem = cleanProblem(text);
      st.kind = arziKind(t);
    }
  }
  st.name ??= nameFrom(text) || (st.asked === 'name' ? text.trim().replace(/^(मेरा नाम|mera naam|my name is)\s*/i, '').split(/\s+/).slice(0, 3).join(' ') : null);
  st.village ??= villageFrom(text, db, lang) || (st.asked === 'village' ? text.trim().split(/\s+/)[0] : null);
  const ask = (field, q) => { st.asked = field; return { reply: L(lang, q) }; };
  if (!st.problem) return ask('problem', { hi: 'अपनी समस्या बोलिए, जैसे: पीएम किसान की किस्त नहीं आई, या गांव में बिजली नहीं है। मैं अर्ज़ी लिख दूंगा।', en: "Say your problem, for example: my PM-Kisan installment didn't come, or there's no electricity in the village. I'll write the application." });
  if (!st.name) {
    const a = ARZI.find((x) => x.id === st.kind);
    const out = ask('name', { hi: 'अर्ज़ी में आपका नाम क्या लिखूं?', en: 'What name should I write on the application?' });
    if (a?.help && !st.toldHelp) { st.toldHelp = true; out.reply = `${L(lang, a.help)} ${L(lang, { hi: 'मैं आपकी अर्ज़ी भी लिख देता हूं।', en: "I'll also write your application." })} ${out.reply}`; }
    return out;
  }
  if (!st.village) return ask('village', { hi: 'आपका गांव कौन सा है?', en: 'Which village are you from?' });
  st.asked = null;
  return { done: true, ...arziResult(st, lang) };
}

export function arziResult(st, lang) {
  const a = ARZI.find((x) => x.id === st.kind) || ARZI.at(-1);
  const problem = st.problem.replace(/\s+/g, ' ').trim().replace(/[।.]?$/, lang === 'en' ? '.' : '।');
  const letter = L(lang, {
    hi: `सेवा में,\n${a.office.hi}\n\nविषय: ${a.subject.hi}\n\nमहोदय,\nमैं ${st.name}, ग्राम ${st.village} का निवासी किसान हूँ। मेरी समस्या इस प्रकार है: ${problem}\nअतः आपसे निवेदन है कि ${a.ask.hi} की कृपा करें।\n\nदिनांक: ${today('hi')}\nप्रार्थी: ${st.name}, ग्राम ${st.village}\nमोबाइल: ____________\nहस्ताक्षर/अंगूठा: ____________`,
    en: `To,\nThe ${a.office.en}\n\nSubject: ${a.subject.en}\n\nSir/Madam,\nI am ${st.name}, a farmer of village ${st.village}. My problem is as follows: ${problem}\nI request you kindly to ${a.ask.en}.\n\nDate: ${today('en')}\nApplicant: ${st.name}, village ${st.village}\nMobile: ____________\nSignature/Thumb: ____________`,
  });
  const where = L(lang, { hi: `यह अर्ज़ी ${a.office.hi} को दीजिए और रसीद लीजिए। ऑनलाइन शिकायत pgportal.gov.in पर भी दर्ज हो सकती है, नज़दीकी CSC केंद्र मदद करेगा।`, en: `Give this to the ${a.office.en} and take a receipt. You can also file it online at pgportal.gov.in; a nearby CSC centre can help.` });
  const reply = L(lang, { hi: `आपकी अर्ज़ी तैयार है, ${a.office.hi} के नाम। `, en: `Your application is ready, addressed to the ${a.office.en}. ` }) + (a.help && !st.toldHelp ? L(lang, a.help) + ' ' : '') + where;
  return { reply, card: { type: 'arzi', kind: a.id, office: L(lang, a.office), subject: L(lang, a.subject), letter, call: a.call || null, name: st.name, village: st.village } };
}

// ------------------------------------------------------------------ 3. Hisaab khata
const KHATA_CATS = [
  { id: 'fertilizer', w: ['खाद', 'khaad', 'khad', 'urea', 'यूरिया', 'dap', 'डीएपी', 'fertili'], hi: 'खाद', en: 'Fertilizer' },
  { id: 'seed', w: ['बीज', 'beej', 'seed'], hi: 'बीज', en: 'Seed' },
  { id: 'pesticide', w: ['दवा', 'dawa', 'dawai', 'कीटनाशक', 'spray', 'pesticide'], hi: 'दवा', en: 'Pesticide' },
  { id: 'labour', w: ['मजदूरी', 'mazdoori', 'majduri', 'मजदूर', 'mazdoor', 'labour', 'wages'], hi: 'मज़दूरी', en: 'Labour' },
  { id: 'diesel', w: ['डीजल', 'diesel', 'पेट्रोल', 'petrol'], hi: 'डीज़ल', en: 'Diesel' },
  { id: 'rent', w: ['किराया', 'kiraya', 'rent', 'harvester', 'हार्वेस्टर', 'tractor', 'ट्रैक्टर'], hi: 'किराया', en: 'Machine rent' },
  { id: 'power', w: ['बिजली', 'bijli', 'electricity'], hi: 'बिजली', en: 'Electricity' },
];
const SALE_W = ['बेचा', 'बेची', 'बेचे', 'becha', 'bechi', 'beche', 'sold', 'बिका', 'bika', 'बिकी', 'mila', 'मिला', 'मिले', 'kamaya', 'कमाया', 'earned', 'got', 'कमाई', 'kamai', 'kamaai', 'आमदनी', 'aamdani', 'income'];
const SPEND_W = ['खरीदा', 'खरीदी', 'खरीदे', 'kharida', 'kharidi', 'kharide', 'bought', 'खर्च', 'kharch', 'spent', 'दिया', 'दी', 'diya', 'di ', 'diye', 'दिए', 'paid', 'लगा', 'laga', 'लगाया', 'lagaya', 'भरा', 'bhara'];
const UDHAAR_W = ['उधार', 'udhaar', 'udhar', 'loan', 'कर्ज', 'karz', 'karj'];
const QUERY_W = ['कितना', 'kitna', 'kitne', 'how much', 'हिसाब बताओ', 'hisaab batao', 'hisab batao', 'total', 'टोटल', 'मुनाफा', 'munafa', 'profit', 'बचत', 'bachat', 'summary'];
const UNDO_W = ['गलत', 'galat', 'wrong', 'हटाओ', 'hatao', 'मिटाओ', 'mitao', 'undo', 'delete'];
const QTY_RE = /(\d+(?:\.\d+)?|[\p{L}\p{M}]+)\s*(क्विंटल|quintal|kwintal|किलो|kilo|kg|बोरी|bori|bags?|टन|ton|मन)(?=[\s,।.]|$)/iu;

function khataEntries(text, lang, db) {
  const clauses = text.replace(/(\d),(\d)/g, '$1$2').split(/\s+(?:और|aur|and|फिर|phir)\s+|[,;।]/i).map((c) => c.trim()).filter(Boolean);
  const entries = [];
  const whole = norm(text); // "धान बेचा, 15000 मिले": the amount's clause inherits the sentence's "sold"
  const saleSentence = any(whole, SALE_W) && !any(whole, SPEND_W);
  for (const c of clauses) {
    const t = norm(c);
    const nums = amounts(c);
    if (!nums.length) continue;
    const q = QTY_RE.exec(c);
    let qty = null;
    let unit = null;
    if (q) {
      qty = /^\d/.test(q[1]) ? Number(q[1]) : parseNumber(norm(q[1]));
      unit = q[2];
    }
    const money = nums.filter((n) => n !== qty);
    const amount = money.length ? Math.max(...money) : null;
    if (!amount) continue;
    const ext = extract(c, { villages: db.villages, lang });
    const cat = KHATA_CATS.find((k) => any(t, k.w));
    let type = any(t, UDHAAR_W) ? 'loan' : any(t, SALE_W) && !cat ? 'sale' : any(t, SPEND_W) || cat ? 'expense' : ext.crop || saleSentence ? 'sale' : 'expense';
    if (type === 'loan' && any(t, ['दिया', 'diya', 'gave', 'lent'])) type = 'lent';
    const item = type === 'sale' ? (ext.crop || c.split(/\s+/).find((w) => /\p{L}/u.test(w)) || '') : cat ? cat.id : '';
    entries.push({ type, amount, qty, unit, item, crop: ext.crop || null, label: cat ? L(lang, cat) : null, text: c.slice(0, 80), at: Date.now() });
  }
  return entries;
}

export function khataSummary(book) {
  const sum = (ty) => book.filter((e) => e.type === ty).reduce((s, e) => s + e.amount, 0);
  const sales = sum('sale');
  const spent = sum('expense');
  return { sales, spent, net: sales - spent, loan: sum('loan'), lent: sum('lent') };
}

function khataStep(st, text, lang, db) {
  st.book ??= [];
  const t = norm(text);
  if (any(t, UNDO_W) && st.book.length) {
    const gone = st.book.pop();
    const s = khataSummary(st.book);
    return { reply: L(lang, { hi: `आख़िरी एंट्री हटा दी: ${inr(gone.amount)}। अब ${netHi(s.net)}।`, en: `Removed the last entry: ${inr(gone.amount)}. Now ${netEn(s.net)}.` }), card: khataCard(st.book, lang) };
  }
  const entries = khataEntries(text, lang, db);
  if (!entries.length) {
    if (st.book.length && (any(t, QUERY_W) || t.split(/\s+/).length <= 3)) {
      const s = khataSummary(st.book);
      return { reply: L(lang, { hi: `आपका हिसाब: कमाई ${inr(s.sales)}, खर्च ${inr(s.spent)}, ${netHi(s.net)}।${s.loan ? ` उधार लिया ${inr(s.loan)}।` : ''}`, en: `Your account: earned ${inr(s.sales)}, spent ${inr(s.spent)}, ${netEn(s.net)}.${s.loan ? ` Borrowed ${inr(s.loan)}.` : ''}` }), card: khataCard(st.book, lang) };
    }
    return { reply: L(lang, { hi: 'बोलिए क्या बेचा या किस पर खर्च किया, जैसे: "दो क्विंटल धान चार हज़ार दो सौ में बेचा" या "खाद बारह सौ का खरीदा"। गलत हो तो बोलिए "गलत है"।', en: 'Say what you sold or spent, for example: "sold 2 quintal paddy for 4,200" or "bought fertilizer for 1,200". If something is wrong, say "wrong".' }), card: st.book.length ? khataCard(st.book, lang) : null };
  }
  st.book.push(...entries);
  st.book = st.book.slice(-200);
  const s = khataSummary(st.book);
  const said = entries.map((e) => {
    if (e.type === 'sale') return L(lang, { hi: `बिक्री ${inr(e.amount)}`, en: `sale ${inr(e.amount)}` });
    if (e.type === 'loan') return L(lang, { hi: `उधार लिया ${inr(e.amount)}`, en: `borrowed ${inr(e.amount)}` });
    if (e.type === 'lent') return L(lang, { hi: `उधार दिया ${inr(e.amount)}`, en: `lent ${inr(e.amount)}` });
    return L(lang, { hi: `${e.label || 'खर्च'} ${inr(e.amount)}`, en: `${e.label || 'expense'} ${inr(e.amount)}` });
  }).join(lang === 'en' ? ', ' : ', ');
  return { reply: L(lang, { hi: `लिख लिया: ${said}। कुल कमाई ${inr(s.sales)}, खर्च ${inr(s.spent)}, ${netHi(s.net)}।`, en: `Noted: ${said}. Total earned ${inr(s.sales)}, spent ${inr(s.spent)}, ${netEn(s.net)}.` }), card: khataCard(st.book, lang) };
}
const khataCard = (book, lang) => ({ type: 'khata', entries: book.slice(-12).reverse(), summary: khataSummary(book), lang });

// ------------------------------------------------------------------ 4. Sehat (symptom triage, not a diagnosis)
const TRIAGE = [
  { id: 'snake', level: 'red', w: ['सांप', 'साँप', 'saanp', 'sanp', 'snake'],
    title: { hi: 'सांप का काटना: अभी 108 पर फ़ोन करें', en: 'Snake bite: call 108 now' },
    steps: { hi: ['मरीज़ को शांत रखें और हिलने-डुलने न दें। काटे हुए अंग को दिल से नीचे रखें।', 'अंगूठी, घड़ी, कसे कपड़े उतार दें।', 'घाव को न काटें, न चूसें, कसकर पट्टी या रस्सी न बांधें, झाड़-फूंक में समय न गंवाएं।', 'तुरंत सरकारी अस्पताल ले जाएं, वहां एंटी-वेनम मुफ़्त मिलता है।'], en: ['Keep the person calm and still. Keep the bitten limb below heart level.', 'Remove rings, watches and tight clothing.', "Don't cut or suck the wound, don't tie a tight band, don't waste time on local healers.", 'Go to a government hospital at once; anti-venom is given there.'] } },
  { id: 'poison', level: 'red', w: ['ज़हर', 'जहर', 'zehar', 'zahar', 'poison', 'कीटनाशक', 'keetnashak', 'pesticide', 'दवा पी', 'dawa pi', 'छिड़काव', 'छिड़क', 'chhidkav', 'chhidak', 'spray'],
    title: { hi: 'कीटनाशक/ज़हर का असर: अभी 108 पर फ़ोन करें', en: 'Pesticide or poison exposure: call 108 now' },
    steps: { hi: ['मरीज़ को खुली हवा में ले जाएं, दवा लगे कपड़े उतार दें।', 'त्वचा और आंखों को साफ़ पानी से अच्छी तरह धोएं।', 'ज़बरदस्ती उल्टी न कराएं, बेहोश को कुछ न पिलाएं।', 'दवा की बोतल या लेबल साथ अस्पताल ले जाएं।', 'ज़हर पर मुफ़्त सलाह: AIIMS ज़हर सूचना केंद्र 1800-116-117 (24 घंटे)।'], en: ['Move the person to fresh air and remove contaminated clothes.', 'Wash skin and eyes well with clean water.', "Don't force vomiting; give nothing by mouth if drowsy or unconscious.", 'Take the pesticide container or label to the hospital.', 'Free poison advice: AIIMS National Poisons Information Centre, 1800-116-117 (24 hours).'] } },
  { id: 'chest', level: 'red', w: ['सीने में दर्द', 'छाती में दर्द', 'seene mein dard', 'chhati mein dard', 'chest pain', 'सांस नहीं', 'saans nahi', 'सांस फूल', 'saans phool', 'breathless', "can't breathe", 'बेहोश', 'behosh', 'unconscious', 'दौरा', 'daura', 'mirgi', 'मिर्गी', 'seizure', 'लकवा', 'lakwa', 'बहुत खून', 'bahut khoon', 'heavy bleeding'],
    title: { hi: 'यह आपातकाल हो सकता है: अभी 108 पर फ़ोन करें', en: 'This may be an emergency: call 108 now' },
    steps: { hi: ['मरीज़ को अकेला न छोड़ें, सीधा या करवट से लिटाएं।', 'खून बह रहा हो तो साफ़ कपड़े से कसकर दबाकर रखें।', 'बेहोश व्यक्ति को कुछ खिलाएं-पिलाएं नहीं।', 'नज़दीकी सरकारी अस्पताल तुरंत ले जाएं।'], en: ["Don't leave the person alone; lay them flat or on their side.", 'If bleeding, press firmly with a clean cloth.', 'Give nothing by mouth to an unconscious person.', 'Get to the nearest government hospital at once.'] } },
  { id: 'dog', level: 'amber', w: ['कुत्ते ने काट', 'kutte ne kaat', 'kutta kaat', 'dog bit', 'dog bite', 'बंदर ने काट', 'bandar ne kaat'],
    title: { hi: 'जानवर का काटना: आज ही अस्पताल जाएं', en: 'Animal bite: go to a hospital today' },
    steps: { hi: ['घाव को साबुन और बहते पानी से 15 मिनट धोएं।', 'घाव पर मिर्च, तेल या मिट्टी न लगाएं।', 'आज ही सरकारी अस्पताल में रेबीज़ का टीका लगवाएं, यह मुफ़्त है।'], en: ['Wash the wound with soap and running water for 15 minutes.', "Don't put chilli, oil or mud on it.", 'Get the rabies vaccine at a government hospital today; it is free.'] } },
  { id: 'heat', level: 'amber', w: ['लू', 'loo lag', 'heatstroke', 'heat stroke', 'धूप में चक्कर', 'dhoop'],
    title: { hi: 'लू लगना: अभी ठंडक दें', en: 'Heat stroke: cool down now' },
    steps: { hi: ['छाया या ठंडी जगह में लिटाएं।', 'गीले कपड़े से शरीर पोंछें, पंखा करें।', 'होश में हो तो ORS या नमक-चीनी का पानी घूंट-घूंट पिलाएं।', 'बेहोशी, उलझन या बहुत तेज़ बुखार हो तो 108 पर फ़ोन करें।'], en: ['Move to shade or a cool place.', 'Wipe the body with a wet cloth and fan it.', 'If awake, give ORS or salt-sugar water in sips.', 'Call 108 for fainting, confusion or very high fever.'] } },
  { id: 'stomach', level: 'amber', w: ['उल्टी', 'ulti', 'vomit', 'दस्त', 'dast', 'diarrh', 'पेट दर्द', 'pet dard', 'stomach'],
    title: { hi: 'उल्टी/दस्त: पानी की कमी से बचाएं', en: 'Vomiting or diarrhoea: prevent dehydration' },
    steps: { hi: ['ORS या नमक-चीनी का घोल थोड़ा-थोड़ा पिलाते रहें।', 'हल्का खाना दें: खिचड़ी, दही, केला।', 'खून आए, पेशाब कम हो, बहुत कमज़ोरी हो, या बच्चा/बुज़ुर्ग हो तो आज ही स्वास्थ्य केंद्र जाएं।'], en: ['Keep giving ORS or salt-sugar water in small sips.', 'Give light food: khichdi, curd, banana.', 'Go to the health centre today if there is blood, little urine, severe weakness, or the patient is a child or elderly.'] } },
  { id: 'fever', level: 'amber', w: ['बुखार', 'bukhar', 'fever', 'तेज बुखार'],
    title: { hi: 'बुखार: आराम, पानी, और नज़र रखें', en: 'Fever: rest, fluids, and watch closely' },
    steps: { hi: ['आराम करें, पानी और तरल ज़्यादा लें।', 'माथे पर गीली पट्टी रखें।', 'बुखार 2 दिन से ज़्यादा रहे, बहुत तेज़ हो, या बच्चे को झटके आएं तो तुरंत स्वास्थ्य केंद्र जाएं।', 'मलेरिया/डेंगू की जांच सरकारी केंद्र पर मुफ़्त होती है।'], en: ['Rest and drink plenty of fluids.', 'Put a wet cloth on the forehead.', 'Go to the health centre if fever lasts over 2 days, is very high, or a child has fits.', 'Malaria and dengue tests are free at government centres.'] } },
  { id: 'wound', level: 'amber', w: ['कील', 'चुभ', 'chubh', 'कट गया', 'कट गई', 'घाव', 'ghaav', 'wound', 'nail', 'जंग', 'rusty'],
    title: { hi: 'चोट या चुभन: टिटनेस का टीका लगवाएं', en: 'Cut or puncture: get a tetanus shot' },
    steps: { hi: ['घाव को साबुन और साफ़ पानी से धोएं।', 'खून बह रहा हो तो साफ़ कपड़े से दबाकर रखें।', 'घाव पर मिट्टी, गोबर या तेल न लगाएं।', 'कील, लोहे या मिट्टी से चोट लगी हो तो आज ही स्वास्थ्य केंद्र पर टिटनेस का टीका लगवाएं, यह मुफ़्त है।', 'घाव गहरा हो, लाल होकर सूज जाए, या बुखार आए तो डॉक्टर को दिखाएं।'], en: ['Wash the wound with soap and clean water.', 'If bleeding, press with a clean cloth.', "Don't put mud, dung or oil on it.", 'For a nail, iron or soil injury, get a tetanus shot at the health centre today; it is free.', 'See a doctor if the wound is deep, turns red and swollen, or you get a fever.'] } },
  { id: 'burn', level: 'amber', w: ['जल गया', 'जल गई', 'jal gaya', 'jal gayi', 'burn'],
    title: { hi: 'जलना: तुरंत ठंडा पानी', en: 'Burn: cool water at once' },
    steps: { hi: ['जली जगह को 20 मिनट तक बहते साधारण पानी में रखें।', 'बर्फ़, टूथपेस्ट, तेल या घी न लगाएं।', 'फफोले न फोड़ें, साफ़ कपड़े से ढकें।', 'जलन बड़ी हो, चेहरे या हाथ पर हो, या बच्चा हो तो तुरंत अस्पताल जाएं।'], en: ['Hold the burn under plain running water for 20 minutes.', "Don't put ice, toothpaste, oil or ghee on it.", "Don't burst blisters; cover with a clean cloth.", 'Go to hospital for large burns, burns on the face or hands, or a child.'] } },
  { id: 'mild', level: 'green', w: ['खांसी', 'khansi', 'cough', 'जुकाम', 'zukam', 'cold', 'सर्दी', 'sardi', 'दर्द', 'dard', 'pain', 'चोट', 'chot', 'injury', 'कमजोरी', 'kamzori', 'weak', 'चक्कर', 'chakkar', 'dizzy'],
    title: { hi: 'घर पर देखभाल, और नज़र रखें', en: 'Care at home, and keep watch' },
    steps: { hi: ['आराम करें, गुनगुना पानी पिएं।', 'छोटी चोट को साफ़ पानी से धोकर साफ़ कपड़ा बांधें।', '3 दिन में आराम न मिले या तकलीफ़ बढ़े तो नज़दीकी स्वास्थ्य केंद्र या आशा दीदी से मिलें।'], en: ['Rest and drink warm water.', 'Wash small wounds with clean water and cover with a clean cloth.', "If it doesn't improve in 3 days or gets worse, see the nearest health centre or ASHA worker."] } },
];
const CHILD = ['बच्चा', 'बच्चे', 'बच्ची', 'bachcha', 'bachche', 'bachchi', 'baby', 'child', 'बेटा', 'बेटी'];

function sehatStep(st, text, lang) {
  const t = norm(text);
  const hit = TRIAGE.find((x) => any(t, x.w));
  if (!hit) {
    return { reply: L(lang, { hi: 'किसको तकलीफ़ है और क्या हो रहा है? जैसे: बुखार, उल्टी, सांस की तकलीफ़, सांप ने काटा, या दवा छिड़कते समय चक्कर। कब से है, यह भी बताइए।', en: "Who is unwell and what's happening? For example: fever, vomiting, trouble breathing, snake bite, or dizziness while spraying. Say since when, too." }) };
  }
  let level = hit.level;
  const days = /(\d+|दो|तीन|चार|पांच|हफ्ते|do|teen|char|paanch|hafte|two|three|four|week)\s*(दिन|din|days?|से|se)?/.exec(t);
  const long = hit.id === 'fever' && days && /(दिन|din|day|हफ्त|haft|week)/.test(t);
  if (hit.id === 'fever' && any(t, CHILD) && any(t, ['झटके', 'jhatke', 'fits', 'बेहोश', 'behosh'])) level = 'red';
  const title = L(lang, hit.title);
  const steps = L(lang, hit.steps);
  const lead = level === 'red'
    ? (/108/.test(title) ? L(lang, { hi: 'यह गंभीर हो सकता है। एंबुलेंस मुफ़्त है, 108 न लगे तो 112 पर फ़ोन करें।', en: 'This may be serious. The ambulance is free; if 108 does not connect, call 112.' }) : L(lang, { hi: 'यह गंभीर हो सकता है। अभी 108 पर फ़ोन कीजिए, एंबुलेंस मुफ़्त है। 108 न लगे तो 112।', en: 'This may be serious. Call 108 now; the ambulance is free. If 108 does not connect, call 112.' }))
    : long ? L(lang, { hi: 'बुखार कई दिन से है, आज ही नज़दीकी स्वास्थ्य केंद्र में दिखाइए।', en: 'The fever has lasted days. Visit the nearest health centre today.' })
    : level === 'amber' ? L(lang, { hi: 'घबराइए नहीं, पर ध्यान दीजिए।', en: "Don't panic, but take care." }) : '';
  return {
    reply: `${lead} ${title}। ${steps.join(' ')}`.replace(/।।/g, '।').trim(),
    card: { type: 'sehat', level, kind: hit.id, title, steps, call: level === 'red' ? '108' : null, note: L(lang, { hi: 'यह डॉक्टर की सलाह नहीं है। शक हो तो 108 या नज़दीकी स्वास्थ्य केंद्र से संपर्क करें।', en: "This is not a doctor's advice. When in doubt, call 108 or visit the nearest health centre." }) },
  };
}


// ------------------------------------------------------------------ 6. Dhokha jaanch: nobody can fool the farmer
// Minimum Support Prices (₹/quintal), from Government of India (CCEA) announcements:
// Kharif 2026-27 (13 May 2026), Rabi marketing season 2026-27 (1 Oct 2025, valid to March 2027).
// Wheat for RMS 2027-28 (from April 2027) is ₹2,610 (30 Sep 2026): update this table in April.
const MSP = {
  paddy: { v: 2441, season: { hi: 'खरीफ 2026-27', en: 'Kharif 2026-27' } },
  wheat: { v: 2585, season: { hi: 'रबी 2026-27', en: 'Rabi 2026-27' } },
  mustard: { v: 6200, season: { hi: 'रबी 2026-27', en: 'Rabi 2026-27' } },
  groundnut: { v: 7517, season: { hi: 'खरीफ 2026-27', en: 'Kharif 2026-27' } },
  soybean: { v: 5708, season: { hi: 'खरीफ 2026-27', en: 'Kharif 2026-27' } },
  cotton: { v: 8267, season: { hi: 'खरीफ 2026-27 (मीडियम रेशा)', en: 'Kharif 2026-27 (medium staple)' } },
};
const SCAM = [
  { id: 'middleman', score: 3, w: ['दो तो', 'do to', 'जुड़वा देंगे', 'दिलवा देंगे', 'पास करवा देंगे', 'करवा देंगे', 'dilwa denge', 'judwa denge', 'karwa denge', 'get it approved'], hi: 'योजना में नाम जुड़वाने या पैसा दिलवाने के बदले पैसे मांगना धोखा है। पीएम-किसान में नाम pmkisan.gov.in पर खुद मुफ़्त जुड़ता है; CSC केंद्र सिर्फ़ छोटी सेवा फीस ले सकता है।', en: 'Asking money to add your name to a scheme or release a payment is a fraud. PM-Kisan registration on pmkisan.gov.in is free; a CSC centre may only charge a small service fee.' },
  { id: 'otp', score: 3, w: ['otp', 'ओटीपी', 'पिन', ' pin', 'cvv', 'password', 'पासवर्ड'], hi: 'OTP, पिन या पासवर्ड मांगा जा रहा है। बैंक और सरकार यह कभी नहीं मांगते।', en: 'They ask for an OTP, PIN or password. Banks and the government never ask for these.' },
  { id: 'remote', score: 3, w: ['anydesk', 'teamviewer', 'quicksupport', 'screen share', 'स्क्रीन शेयर', 'ऐप डाउनलोड', 'app download'], hi: 'फ़ोन पर कोई ऐप डलवाकर आपका फ़ोन चलाना चाहते हैं।', en: 'They want you to install an app to control your phone.' },
  { id: 'fee', score: 3, w: ['फीस', 'fees', 'fee', 'शुल्क', 'processing', 'पहले पैसे', 'pehle paise', 'advance', 'एडवांस', 'जमा करो', 'jama karo', 'रजिस्ट्रेशन चार्ज', 'registration charge'], hi: 'लोन, सब्सिडी, नौकरी या किस्त के लिए पहले पैसे मांगना धोखा है।', en: 'Asking money first for a loan, subsidy, job or installment is a fraud.' },
  { id: 'prize', score: 3, w: ['लॉटरी', 'lottery', 'इनाम', 'inaam', 'prize', 'जीता', 'jeeta', 'jeete', 'you have won', 'kbc', 'gift', 'गिफ्ट'], hi: 'बिना टिकट लॉटरी या इनाम जीतने का संदेश हमेशा झूठा होता है।', en: 'A prize or lottery you never entered is always fake.' },
  { id: 'link', score: 2, w: ['link', 'लिंक', 'click', 'क्लिक', 'http', 'www.', '.apk', 'apk'], hi: 'अनजान लिंक पर क्लिक करवाना या फ़ाइल डलवाना धोखे का तरीका है।', en: 'Pushing you to click an unknown link or install a file is a fraud trick.' },
  { id: 'threat', score: 2, w: ['बंद हो जाएगा', 'band ho jayega', 'block ho', 'ब्लॉक', 'बिजली काट', 'bijli kaat', 'bijli kat', 'arrest', 'गिरफ्तार', 'पुलिस', 'police', 'cbi', 'court', 'कोर्ट'], hi: 'डराकर जल्दी कुछ करवाना (खाता बंद, बिजली कटेगी, गिरफ्तारी) धोखेबाज़ों का तरीका है।', en: 'Scaring you to act fast (account blocked, power cut, arrest) is how fraudsters work.' },
  { id: 'kyc', score: 1, w: ['kyc', 'केवाईसी', 'आधार अपडेट', 'aadhaar update', 'खाता अपडेट', 'account update'], hi: 'KYC या खाता अपडेट के नाम पर फ़ोन/मैसेज अक्सर धोखा होता है। सीधे बैंक शाखा जाइए।', en: 'Calls or messages about KYC or account updates are often fraud. Go to the bank branch yourself.' },
  { id: 'urgent', score: 1, w: ['तुरंत', 'turant', 'आज ही', 'aaj hi', '24 घंटे', '24 ghante', 'urgent', 'immediately', 'जल्दी करो', 'jaldi karo'], hi: 'बहुत जल्दी करने का दबाव डाला जा रहा है।', en: 'They are rushing you.' },
];
const RATE_RE = /(\d+(?:\.\d+)?)\s*(?:रुपये|रुपए|rupaye|rupees|rs|₹)?\s*(?:के|ke|ka|का|की|ki)?\s*(?:रेट|rate|भाव|bhav|दाम|daam|हिसाब|hisaab)|(?:रेट|rate|भाव|bhav|दाम|daam)\s*(?:से|se|of|=|:)?\s*(\d+(?:\.\d+)?)/i;
const PER_KG_RE = /(किलो|kilo|kg)/i;

function quintals(text) {
  const q = QTY_RE.exec(text.replace(/(\d),(\d)/g, '$1$2'));
  if (!q) return null;
  const n = /^\d/.test(q[1]) ? Number(q[1]) : parseNumber(norm(q[1]));
  if (!n) return null;
  return /किलो|kilo|kg/i.test(q[2]) ? n / 100 : /टन|ton/i.test(q[2]) ? n * 10 : n;
}

export function priceCheck(text, lang, db) {
  const ext = extract(text, { villages: db.villages, lang });
  const crop = ext.crop && MSP[ext.crop] ? ext.crop : null;
  const nums = amounts(text.replace(/(\d),(\d)/g, '$1$2'));
  const qty = quintals(text);
  const rateM = RATE_RE.exec(text.replace(/(\d),(\d)/g, '$1$2'));
  let rate = rateM ? Number(rateM[1] || rateM[2]) : null;
  const others = nums.filter((n) => n !== rate && n !== (qty && !/किलो|kilo|kg/i.test(text) ? qty : -1));
  // a bill: quantity, rate and what was paid
  if (qty && rate && others.length) {
    const paid = Math.max(...others);
    const expected = Math.round(qty * rate);
    const short = expected - paid;
    const reply = short > 0
      ? L(lang, { hi: `हिसाब गलत है। ${qty} क्विंटल × ${inr(rate)} = ${inr(expected)} बनते हैं, पर आपको ${inr(paid)} मिले। ${inr(short)} कम हैं। व्यापारी से पक्की रसीद और बाकी पैसे मांगिए।`, en: `The bill is wrong. ${qty} quintal × ${inr(rate)} = ${inr(expected)}, but you got ${inr(paid)}. You are short by ${inr(short)}. Ask the trader for a proper receipt and the rest of the money.` })
      : L(lang, { hi: `हिसाब सही है: ${qty} क्विंटल × ${inr(rate)} = ${inr(expected)}।`, en: `The bill is right: ${qty} quintal × ${inr(rate)} = ${inr(expected)}.` });
    return { reply, card: { type: 'bill', qty, rate, expected, paid, short: Math.max(0, short) } };
  }
  if (!rate && crop && others.length) rate = Math.max(...others);
  if (rate && PER_KG_RE.test(text) && rate < 500) rate *= 100; // "20 rupaye kilo" -> ₹2,000 per quintal
  if (crop && rate) {
    const m = MSP[crop];
    const diff = m.v - rate;
    const cropName = cropLabel(lang, crop);
    const steps = L(lang, {
      hi: ['सरकारी खरीद केंद्र पर MSP पर बेच सकते हैं, पहले राज्य के खरीद पोर्टल या केंद्र पर नाम दर्ज कराएं।', 'कई व्यापारियों से भाव पूछिए, और e-NAM मंडी भाव भी देखिए।', 'तौल अपने सामने करवाइए और हर बिक्री की पक्की रसीद लीजिए।'],
      en: ['You can sell at MSP at a government procurement centre; register first on the state procurement portal or at the centre.', 'Ask several traders, and check e-NAM mandi prices too.', 'Watch the weighing yourself and take a proper receipt for every sale.'],
    });
    const reply = diff > 0
      ? L(lang, { hi: `सावधान: ${cropName} का सरकारी समर्थन मूल्य (MSP, ${m.season.hi}) ${inr(m.v)} प्रति क्विंटल है। व्यापारी ${inr(rate)} दे रहा है, यानी ${inr(diff)} प्रति क्विंटल कम।${qty ? ` ${qty} क्विंटल पर ${inr(diff * qty)} का नुकसान।` : ''}`, en: `Careful: the government support price (MSP, ${m.season.en}) for ${cropName} is ${inr(m.v)} per quintal. The trader offers ${inr(rate)}, which is ${inr(diff)} less per quintal.${qty ? ` On ${qty} quintal you lose ${inr(diff * qty)}.` : ''}` })
      : L(lang, { hi: `ठीक भाव है: व्यापारी ${inr(rate)} दे रहा है, जो MSP ${inr(m.v)} (${m.season.hi}) से कम नहीं है।`, en: `A fair price: the trader offers ${inr(rate)}, not below the MSP of ${inr(m.v)} (${m.season.en}).` });
    return { reply, card: { type: 'daam', crop, cropName, offered: rate, msp: m.v, season: L(lang, m.season), diff, qty, loss: diff > 0 && qty ? diff * qty : 0, steps: diff > 0 ? steps : steps.slice(2) } };
  }
  return null;
}

export function scamCheck(text, lang) {
  const t = ` ${norm(text)} `;
  const hits = SCAM.filter((x) => any(t, x.w));
  const score = hits.reduce((s, x) => s + x.score, 0);
  const level = score >= 3 ? 'red' : score >= 2 ? 'amber' : 'green';
  const title = L(lang, {
    red: { hi: 'यह धोखा है। कुछ भी न बताएं, न पैसे भेजें।', en: 'This is a fraud. Share nothing and send no money.' },
    amber: { hi: 'सावधान, यह धोखा हो सकता है।', en: 'Careful, this may be a fraud.' },
    green: { hi: 'इसमें धोखे के साफ़ निशान नहीं मिले।', en: 'No clear signs of fraud found.' },
  }[level]);
  const reasons = hits.map((h) => L(lang, h));
  const steps = L(lang, level === 'green'
    ? { hi: ['फिर भी OTP, पिन या पासवर्ड कभी किसी को न बताएं।', 'शक हो तो सीधे बैंक शाखा या सरकारी दफ़्तर जाकर पूछें।'], en: ['Still, never share an OTP, PIN or password.', 'If in doubt, ask at the bank branch or government office yourself.'] }
    : { hi: ['फ़ोन काट दें, मैसेज का जवाब न दें, लिंक न खोलें।', 'नंबर ब्लॉक करें।', 'पैसे कट गए हों तो तुरंत 1930 पर फ़ोन करें या cybercrime.gov.in पर शिकायत करें।', 'सरकारी योजना की बात हो तो सीधे बैंक या कृषि दफ़्तर से पूछें।'], en: ['Hang up, do not reply, do not open links.', 'Block the number.', 'If money was taken, call 1930 at once or report at cybercrime.gov.in.', 'For anything about a scheme, ask your bank or agriculture office directly.'] });
  const reply = `${title} ${reasons.join(' ')} ${level !== 'green' ? L(lang, { hi: 'धोखा हो जाए तो 1930 पर फ़ोन करें।', en: 'If cheated, call 1930.' }) : ''}`.trim();
  return { reply, card: { type: 'dhokha', level, title, reasons, steps, call: level === 'green' ? null : '1930' } };
}

function dhokhaStep(st, text, lang, db) {
  const t = norm(text);
  const words = t.split(/\s+/).filter(Boolean);
  const price = priceCheck(text, lang, db);
  if (price) return price;
  if (words.length >= 4 && !(words.length <= 6 && any(t, ['धोखा जांच', 'dhokha jaanch', 'fraud check']))) return scamCheck(text, lang);
  return { reply: L(lang, {
    hi: 'धोखा जांच। तीन चीज़ें जांच सकता हूं। एक: कोई फ़ोन या मैसेज आया हो तो बोलकर बताइए या उसकी फ़ोटो दिखाइए। दो: व्यापारी का भाव बोलिए, जैसे "व्यापारी धान का 1900 दे रहा है"। तीन: बिल बोलिए, जैसे "5 क्विंटल 2400 के रेट से, 11000 दिए"।',
    en: 'Fraud check. I can check three things. One: a call or message you got; say it or show a photo. Two: a trader\'s price, like "the trader offers 1900 for paddy". Three: a bill, like "5 quintal at 2400 rate, paid 11000".',
  }) };
}

// ------------------------------------------------------------------ 5. Seekho (spoken lessons + quizzes)
const LESSONS = [
  { id: 'bima', icon: '🛡️', title: { hi: 'फसल बीमा का 72 घंटे का नियम', en: "Crop insurance's 72-hour rule" },
    teach: { hi: 'फसल बीमा में, ओले, जलभराव या कटी फसल पर बारिश जैसे नुकसान की सूचना 72 घंटे के अंदर देनी होती है। इसके लिए 14447 पर फ़ोन करें, या Crop Insurance ऐप, या बैंक शाखा में बताएं।', en: 'Under crop insurance, losses like hail, waterlogging or rain on a harvested crop must be reported within 72 hours. Call 14447, or use the Crop Insurance app, or tell your bank branch.' },
    qs: [
      { q: { hi: 'नुकसान की सूचना कितने घंटे में देनी होती है?', en: 'Within how many hours must the loss be reported?' }, opts: { hi: ['24 घंटे', '72 घंटे', '7 दिन'], en: ['24 hours', '72 hours', '7 days'] }, a: 1 },
      { q: { hi: 'फसल बीमा की हेल्पलाइन कौन सी है?', en: 'Which is the crop insurance helpline?' }, opts: { hi: ['108', '14447', '100'], en: ['108', '14447', '100'] }, a: 1 },
    ] },
  { id: 'spray', icon: '🧴', title: { hi: 'दवा छिड़काव सुरक्षित कैसे करें', en: 'Spraying pesticide safely' },
    teach: { hi: 'दवा छिड़कते समय मुंह-नाक ढकें, दस्ताने पहनें, और हवा के साथ की दिशा में छिड़कें, उल्टी दिशा में नहीं। छिड़काव के दौरान खाना, पीना या बीड़ी नहीं। खाली डिब्बे में कभी पानी या अनाज न रखें।', en: 'While spraying, cover your mouth and nose, wear gloves, and spray with the wind, never against it. No eating, drinking or smoking while spraying. Never store water or grain in an empty pesticide container.' },
    qs: [
      { q: { hi: 'दवा किस दिशा में छिड़कनी चाहिए?', en: 'Which way should you spray?' }, opts: { hi: ['हवा के साथ', 'हवा के उल्टी तरफ़'], en: ['With the wind', 'Against the wind'] }, a: 0 },
      { q: { hi: 'क्या खाली दवा के डिब्बे में पानी रख सकते हैं?', en: 'Can you store water in an empty pesticide container?' }, opts: { hi: ['हां', 'नहीं'], en: ['Yes', 'No'] }, a: 1 },
    ] },
  { id: 'fraud', icon: '🔒', title: { hi: 'फ़ोन पर धोखाधड़ी से बचाव', en: 'Staying safe from phone fraud' },
    teach: { hi: 'बैंक या सरकार कभी फ़ोन पर OTP या पिन नहीं मांगती। "किस्त पाने के लिए" आए अनजान लिंक पर क्लिक न करें, और पैसे भेजने को कहें तो तुरंत फ़ोन काट दें। धोखा हो तो 1930 पर फ़ोन करें।', en: 'Banks and the government never ask for your OTP or PIN on the phone. Don\'t click unknown links "to get your installment", and hang up if asked to send money. If cheated, call 1930.' },
    qs: [
      { q: { hi: 'कोई बैंक वाला बनकर OTP मांगे तो?', en: 'Someone posing as the bank asks for your OTP. What do you do?' }, opts: { hi: ['OTP बता दें', 'फ़ोन काट दें'], en: ['Tell the OTP', 'Hang up'] }, a: 1 },
      { q: { hi: 'ऑनलाइन धोखा हो तो किस नंबर पर फ़ोन करें?', en: 'Which number do you call after online fraud?' }, opts: { hi: ['1930', '14447', '155261'], en: ['1930', '14447', '155261'] }, a: 0 },
    ] },
  { id: 'pmkisan', icon: '💰', title: { hi: 'पीएम-किसान सम्मान निधि', en: 'PM-Kisan Samman Nidhi' },
    teach: { hi: 'पीएम-किसान में पात्र किसान परिवार को साल में 6,000 रुपये, 2,000 की तीन किस्तों में सीधे खाते में मिलते हैं। eKYC करवाना ज़रूरी है। किस्त रुके तो 155261 पर फ़ोन करें।', en: 'Under PM-Kisan, eligible farmer families get ₹6,000 a year in three installments of ₹2,000, straight to the bank account. eKYC is mandatory. If an installment stops, call 155261.' },
    qs: [
      { q: { hi: 'पीएम-किसान में साल में कितने रुपये मिलते हैं?', en: 'How much does PM-Kisan pay in a year?' }, opts: { hi: ['2,000', '6,000', '12,000'], en: ['₹2,000', '₹6,000', '₹12,000'] }, a: 1 },
      { q: { hi: 'क्या eKYC ज़रूरी है?', en: 'Is eKYC mandatory?' }, opts: { hi: ['हां', 'नहीं'], en: ['Yes', 'No'] }, a: 0 },
    ] },
];
LESSONS.unshift({ id: 'ginti', icon: '🔢', title: { hi: 'नंबर और पैसे पढ़ना', en: 'Reading numbers and money' },
  teach: { hi: 'पढ़ना सीखना नंबर से शुरू करते हैं। दाम, फ़ोन नंबर और तौल सब नंबर में लिखे होते हैं। स्क्रीन पर बड़ा लिखा नंबर देखिए और बोलिए कि क्या लिखा है।', en: "Let's start reading with numbers. Prices, phone numbers and weights are all written in numbers. Look at the big number on the screen and say what it says." },
  qs: [
    { show: '₹2,441', q: { hi: 'यह कितने रुपये हैं?', en: 'How much money is this?' }, opts: { hi: ['दो सौ चौवालीस', 'दो हज़ार चार सौ इकतालीस', 'चौबीस हज़ार'], en: ['Two hundred forty-four', 'Two thousand four hundred forty-one', 'Twenty-four thousand'] }, vals: [244, 2441, 24000], a: 1 },
    { show: '108', q: { hi: 'यह किस चीज़ का नंबर है?', en: 'What is this number for?' }, opts: { hi: ['एंबुलेंस', 'फसल बीमा', 'पीएम किसान'], en: ['Ambulance', 'Crop insurance', 'PM-Kisan'] }, a: 0 },
    { show: '5 क्विंटल', q: { hi: '5 क्विंटल में कितने किलो होते हैं?', en: 'How many kilos are in 5 quintal?' }, opts: { hi: ['50 किलो', '500 किलो', '5000 किलो'], en: ['50 kilo', '500 kilo', '5000 kilo'] }, vals: [50, 500, 5000], a: 1 },
  ] });

// a word to read, matched to its picture: the first step from numbers to letters
LESSONS.splice(1, 0, { id: 'akshar', icon: '🔤', title: { hi: 'शब्द पढ़ना', en: 'Reading words' },
  teach: { hi: 'अब शब्द पढ़ते हैं। बड़ा लिखा शब्द देखिए, और उसकी तस्वीर दबाइए या उसका नाम बोलिए।', en: 'Now we read words. Look at the big word, then tap its picture or say its name.' },
  read: false,
  qs: [
    { show: { hi: 'गेहूं', en: 'WHEAT' }, q: { hi: 'यह शब्द किसका है?', en: 'Which picture is this word?' }, pics: ['🌾', '🥔', '🐄'], opts: { hi: ['गेहूं', 'आलू', 'गाय'], en: ['Wheat', 'Potato', 'Cow'] }, a: 0 },
    { show: { hi: 'पानी', en: 'WATER' }, q: { hi: 'यह शब्द किसका है?', en: 'Which picture is this word?' }, pics: ['🔥', '💧', '🌳'], opts: { hi: ['आग', 'पानी', 'पेड़'], en: ['Fire', 'Water', 'Tree'] }, a: 1 },
    { show: { hi: 'ट्रैक्टर', en: 'TRACTOR' }, q: { hi: 'यह शब्द किसका है?', en: 'Which picture is this word?' }, pics: ['🏠', '🐂', '🚜'], opts: { hi: ['घर', 'बैल', 'ट्रैक्टर'], en: ['House', 'Ox', 'Tractor'] }, a: 2 },
  ] });
// amounts checked on official sites (see yojana.js)
LESSONS.push({ id: 'yojana', icon: '🏛️', title: { hi: 'अपने हक़ जानो', en: 'Know what is yours' },
  teach: { hi: 'सोलर पंप पर पीएम-कुसुम में केंद्र और राज्य मिलाकर 60% तक सब्सिडी मिलती है। 18 से 40 साल के छोटे किसान पीएम किसान मानधन से जुड़कर 60 साल के बाद हर महीने 3,000 रुपये पेंशन पा सकते हैं। और मिट्टी की जांच मुफ़्त होती है।', en: 'Under PM-KUSUM, the centre and state together give up to 60% subsidy on a solar pump. Small farmers aged 18 to 40 can join PM Kisan Maandhan and get ₹3,000 a month after 60. And the soil test is free.' },
  qs: [
    { q: { hi: 'सोलर पंप पर कितनी सब्सिडी मिल सकती है?', en: 'How much subsidy can you get on a solar pump?' }, opts: { hi: ['10 प्रतिशत', '60 प्रतिशत तक', 'पूरा मुफ़्त'], en: ['10 percent', 'Up to 60 percent', 'Fully free'] }, vals: [10, 60, 100], a: 1 },
    { q: { hi: 'मानधन में 60 के बाद हर महीने कितनी पेंशन?', en: 'How much pension a month after 60 under Maandhan?' }, opts: { hi: ['300 रुपये', '3,000 रुपये', '30,000 रुपये'], en: ['₹300', '₹3,000', '₹30,000'] }, vals: [300, 3000, 30000], a: 1 },
    { q: { hi: 'मिट्टी की जांच के कितने पैसे लगते हैं?', en: 'What does a soil test cost?' }, opts: { hi: ['मुफ़्त', '500 रुपये', '5,000 रुपये'], en: ['Free', '₹500', '₹5,000'] }, vals: [0, 500, 5000], a: 0 },
  ] });
// the path: spray safety before insurance, money matters last
const ORDER = ['ginti', 'akshar', 'spray', 'bima', 'fraud', 'pmkisan', 'yojana'];
LESSONS.sort((x, y) => ORDER.indexOf(x.id) - ORDER.indexOf(y.id));
const UNITS = [
  { title: { hi: 'पढ़ना सीखो', en: 'Learn to read' }, ids: ['ginti', 'akshar'] },
  { title: { hi: 'खेत में सुरक्षा', en: 'Safe on the farm' }, ids: ['spray', 'bima'] },
  { title: { hi: 'पैसा और हक़', en: 'Money and rights' }, ids: ['fraud', 'pmkisan', 'yojana'] },
];
const HEARTS = 3;
const XP_RIGHT = 10;
const showOf = (q, lang) => (q.show && typeof q.show === 'object' ? L(lang, q.show) : q.show || null);

const ORD = [
  ['पहला', 'पहली', 'pehla', 'pahla', 'pehli', 'first', 'एक', 'ek', 'one', '1'],
  ['दूसरा', 'दूसरी', 'doosra', 'dusra', 'doosri', 'second', 'दो', 'do', 'two', '2'],
  ['तीसरा', 'तीसरी', 'teesra', 'tisra', 'teesri', 'third', 'तीन', 'teen', 'three', '3'],
  ['चौथा', 'chautha', 'fourth', 'चार', 'char', 'four', '4'],
];
function pickOption(text, opts) {
  const t = norm(text).replace(/[₹,]/g, '');
  const words = t.split(WORD_SPLIT);
  // the answer itself ("72 ghante", "phone kaat do", "haan"): best share of the option's words heard
  let best = -1;
  let bestScore = 0;
  let tie = false;
  opts.forEach((o, i) => {
    const ow = norm(o).replace(/[₹,]/g, '').split(WORD_SPLIT).filter((w) => w.length > 1);
    if (!ow.length) return;
    const score = ow.filter((w) => words.includes(w) || t.includes(w)).length / ow.length;
    if (score > bestScore) { best = i; bestScore = score; tie = false; } else if (score === bestScore && score > 0) tie = true;
  });
  if (best >= 0 && bestScore >= 0.5 && !tie) return best;
  for (let i = 0; i < Math.min(opts.length, ORD.length); i++) if (ORD[i].some((w) => words.includes(norm(w)))) return i;
  const yn = yesNoUnsure(text);
  const yesIdx = opts.findIndex((o) => /^(हां|yes)/i.test(o));
  const noIdx = opts.findIndex((o) => /^(नहीं|no)/i.test(o));
  if (yn === 'yes' && yesIdx >= 0) return yesIdx;
  if (yn === 'no' && noIdx >= 0) return noIdx;
  return -1;
}
const quizCard = (st, lang, extra = {}) => {
  const les = LESSONS.find((x) => x.id === st.lesson);
  const q = les?.qs[st.q];
  const done = st.done || [];
  const next = LESSONS.find((x) => !done.includes(x.id))?.id || null;
  return {
    type: 'seekho',
    lessons: LESSONS.map((x) => ({ id: x.id, icon: x.icon, title: L(lang, x.title), done: done.includes(x.id), n: x.qs.length })),
    units: UNITS.map((u) => ({ title: L(lang, u.title), ids: u.ids })),
    next,
    lesson: les ? { id: les.id, icon: les.icon, title: L(lang, les.title) } : null,
    q: q ? { n: st.q + 1, of: les.qs.length, text: L(lang, q.q), opts: L(lang, q.opts), pics: q.pics || null, show: showOf(q, lang) } : null,
    score: st.score || 0,
    xp: st.xp || 0,
    hearts: st.hearts ?? HEARTS,
    combo: st.combo || 0,
    stamp: Date.now(),
    ...extra,
  };
};
function askQ(st, lang) {
  const les = LESSONS.find((x) => x.id === st.lesson);
  const q = les.qs[st.q];
  const opts = L(lang, q.opts);
  // a reading lesson does not read the answers aloud: the farmer reads the word himself
  if (les.read === false) return `${L(lang, q.q)} ${L(lang, { hi: 'तस्वीर दबाइए या नाम बोलिए।', en: 'Tap the picture or say its name.' })}`;
  return `${L(lang, q.q)} ${opts.map((o, i) => `${L(lang, { hi: ['पहला', 'दूसरा', 'तीसरा'][i], en: ['One', 'Two', 'Three'][i] })}: ${o}.`).join(' ')}`;
}
function seekhoStep(st, text, lang) {
  const t = norm(text);
  const course = courseRequest(text);
  if (course) {
    st.lesson = null;
    st.asked = 'lesson';
    const name = course === 'en' ? L(lang, { hi: 'अंग्रेज़ी', en: 'English' }) : L(lang, { hi: 'हिंदी', en: 'Hindi' });
    return { reply: L(lang, { hi: `चलिए, खेल-खेल में ${name} सीखते हैं! मंडी, बैंक, दफ़्तर और डॉक्टर के शब्द, आपकी अपनी भाषा से। तस्वीर देखिए, सुनिए, और बोलकर सीखिए।`, en: `Let's learn ${name} with games! Words for the mandi, bank, office and doctor, from your own language. Look, listen and learn by speaking.` }), card: quizCard(st, lang, { course }) };
  }
  // choosing a lesson
  if (!st.lesson) {
    let idx = any(t, ['शब्द', 'shabd', 'akshar', 'अक्षर', 'words']) ? LESSONS.findIndex((x) => x.id === 'akshar') : -1;
    if (idx < 0) idx = LESSONS.findIndex((x) => (x.id === 'bima' && any(t, ['बीमा', 'bima', 'insurance'])) || (x.id === 'spray' && any(t, ['दवा', 'dawa', 'spray', 'छिड़'])) || (x.id === 'fraud' && any(t, ['धोखा', 'dhokha', 'fraud', 'otp'])) || (x.id === 'pmkisan' && any(t, ['पीएम', 'pm kisan', 'किसान सम्मान'])) || (x.id === 'ginti' && any(t, ['नंबर', 'number', 'ginti', 'गिनती', 'पढ़ना', 'padhna', 'read'])));
    if (idx < 0 && any(t, ['हक', 'haq', 'hak ', 'what is yours'])) idx = LESSONS.findIndex((x) => x.id === 'yojana');
    if (idx < 0 && any(t, ['आगे', 'aage', 'next', 'अगला', 'agla', 'शुरू', 'shuru', 'start'])) idx = Math.max(0, LESSONS.findIndex((x) => !(st.done || []).includes(x.id)));
    if (idx < 0 && st.asked === 'lesson') idx = pickOption(text, LESSONS.map((x) => L(lang, x.title)));
    if (idx < 0) {
      st.asked = 'lesson';
      const list = LESSONS.map((x, i) => `${i + 1}. ${L(lang, x.title)}`).join(lang === 'en' ? '. ' : '। ');
      return { reply: L(lang, { hi: `क्या सीखना चाहेंगे? ${list}। नंबर या नाम बोलिए।`, en: `What would you like to learn? ${list}. Say the number or name.` }), card: quizCard(st, lang) };
    }
    st.lesson = LESSONS[idx].id;
    st.q = 0;
    st.score = st.score || 0;
    st.hearts = HEARTS;
    st.combo = 0;
    st.right = 0;
    st.asked = 'answer';
    const les = LESSONS[idx];
    return { reply: `${L(lang, les.teach)} ${L(lang, { hi: 'अब एक सवाल।', en: 'Now a question.' })} ${askQ(st, lang)}`, card: quizCard(st, lang, { teach: L(lang, les.teach) }) };
  }
  // answering a question
  const les = LESSONS.find((x) => x.id === st.lesson);
  const q = les.qs[st.q];
  const opts = L(lang, q.opts);
  const said = amounts(text);
  let pick = q.vals ? q.vals.findIndex((v) => said.includes(v)) : -1;
  if (pick < 0) pick = pickOption(text, opts);
  if (pick < 0) return { reply: L(lang, { hi: `पहला, दूसरा या तीसरा बोलिए। ${askQ(st, lang)}`, en: `Say one, two or three. ${askQ(st, lang)}` }), card: quizCard(st, lang) };
  const right = pick === q.a;
  let gained = 0;
  if (right) {
    st.score += 1;
    st.right = (st.right || 0) + 1;
    st.combo = (st.combo || 0) + 1;
    gained = XP_RIGHT;
  } else {
    st.combo = 0;
    st.hearts = Math.max(0, (st.hearts ?? HEARTS) - 1);
  }
  st.xp = (st.xp || 0) + gained;
  const cheer = st.combo >= 3 ? L(lang, { hi: ` लगातार ${st.combo} सही!`, en: ` ${st.combo} in a row!` }) : '';
  const verdict = right ? `${L(lang, { hi: 'बिल्कुल सही!', en: 'Exactly right!' })}${cheer}` : L(lang, { hi: `सही जवाब है: ${opts[q.a]}।`, en: `The right answer is: ${opts[q.a]}.` });
  const last = { right, answer: opts[q.a], pic: q.pics ? q.pics[q.a] : null };
  // out of hearts: no shame, start the lesson again
  if (st.hearts === 0) {
    const failed = quizCard(st, lang, { last, gained, failed: true });
    st.q = 0;
    st.hearts = HEARTS;
    st.combo = 0;
    st.right = 0;
    return { reply: `${verdict} ${L(lang, { hi: 'दिल ख़त्म हो गए। कोई बात नहीं, सीखना ऐसे ही होता है। फिर से शुरू करते हैं।', en: "Out of hearts. That's fine, this is how learning works. Let's start again." })} ${askQ(st, lang)}`, card: { ...failed, q: quizCard(st, lang).q, hearts: HEARTS } };
  }
  st.q += 1;
  if (st.q < les.qs.length) return { reply: `${verdict} ${askQ(st, lang)}`, card: quizCard(st, lang, { last, gained }) };
  // lesson complete: bonus XP, a perfect lesson earns more
  const perfect = st.right === les.qs.length;
  const bonus = perfect ? 20 : 10;
  st.xp += bonus;
  gained += bonus;
  st.done = [...new Set([...(st.done || []), les.id])];
  const finished = quizCard({ ...st, lesson: les.id, q: les.qs.length }, lang, { last, gained, finished: true, perfect, accuracy: Math.round((st.right / les.qs.length) * 100), badge: L(lang, les.title) });
  st.lesson = null;
  st.asked = 'lesson';
  const nxt = LESSONS.find((x) => x.id === finished.next);
  return { reply: `${verdict} ${L(lang, { hi: `पाठ पूरा! ${perfect ? 'एक भी गलती नहीं! ' : ''}आपको ${gained} XP मिले। आपने "${L('hi', les.title)}" का बैज जीता।${nxt ? ` अगला पाठ: ${L('hi', nxt.title)}। "आगे" बोलिए।` : ' आपने सारे पाठ पूरे कर लिए!'}`, en: `Lesson complete! ${perfect ? 'Not a single mistake! ' : ''}You earned ${gained} XP and the "${L('en', les.title)}" badge.${nxt ? ` Next: ${L('en', nxt.title)}. Say "next".` : ' You have finished every lesson!'}` })}`, card: finished };
}

// ------------------------------------------------------------------ entry points
const INTRO = {
  claim: { hi: 'बीमा क्लेम। बताइए, कौन सी फसल, किस वजह से और कब खराब हुई? जैसे: "कल ओले गिरे, मेरी तीन एकड़ गेहूं बर्बाद हो गई।"', en: 'Insurance claim. Tell me which crop was damaged, by what, and when. For example: "Hail yesterday destroyed three acres of my wheat."' },
  arzi: { hi: 'अर्ज़ी लिखवाइए। अपनी समस्या अपने शब्दों में बोलिए, मैं सही दफ़्तर के नाम अर्ज़ी लिख दूंगा। जैसे: "पीएम किसान की किस्त दो बार से नहीं आई।"', en: 'Write my application. Say your problem in your own words and I will write a formal application to the right office. For example: "My PM-Kisan installment hasn\'t come twice."' },
  khata: { hi: 'हिसाब किताब। बोलिए क्या बेचा या किस पर खर्च किया। जैसे: "दो क्विंटल धान चार हज़ार दो सौ में बेचा।" पूछिए "कितना बचा?" तो मैं हिसाब बता दूंगा।', en: 'Account book. Say what you sold or spent, for example: "Sold 2 quintal paddy for 4,200." Ask "how much is left?" and I will tell you the balance.' },
  sehat: { hi: 'सेहत। किसको तकलीफ़ है और क्या हो रहा है? अगर कोई बेहोश है, सांस नहीं ले पा रहा, या सांप ने काटा है, तो तुरंत 108 पर फ़ोन कीजिए।', en: "Health. Who is unwell and what's happening? If someone is unconscious, can't breathe, or was bitten by a snake, call 108 right away." },
  seekho: null,
  yojana: YOJANA_INTRO,
};

/** Start a section (tile tap or detected request). Returns { reply, card } */
export function startSection(session, id, lang, text, db) {
  session.mode = id;
  session.sec = { ...(session.sec || {}), [id]: id === 'khata' ? { book: session.sec?.khata?.book || [] } : id === 'seekho' ? { score: session.sec?.seekho?.score || 0, done: session.sec?.seekho?.done || [] } : {} };
  if (text) return sectionStep(session, text, lang, db);
  if (id === 'seekho') return seekhoStep(session.sec.seekho, '', lang);
  if (id === 'dhokha') return dhokhaStep(session.sec.dhokha, '', lang, db);
  if (id === 'khata' && session.sec.khata.book.length) return { reply: L(lang, INTRO.khata), card: khataCard(session.sec.khata.book, lang) };
  return { reply: L(lang, INTRO[id]) };
}

/** One message inside a section. Returns { reply, card?, done? } */
export function sectionStep(session, text, lang, db) {
  const id = session.mode;
  const st = (session.sec ||= {})[id] ||= {};
  if (id === 'claim') {
    if (st.result) Object.keys(st).forEach((k) => delete st[k]); // a new claim
    const out = claimStep(st, text, lang, db);
    if (out.done) st.result = true;
    return out;
  }
  if (id === 'arzi') {
    if (st.result) Object.keys(st).forEach((k) => delete st[k]);
    const out = arziStep(st, text, lang, db);
    if (out.done) st.result = true;
    return out;
  }
  if (id === 'khata') return khataStep(st, text, lang, db);
  if (id === 'sehat') return sehatStep(st, text, lang);
  if (id === 'seekho') return seekhoStep(st, text, lang);
  if (id === 'dhokha') return dhokhaStep(st, text, lang, db);
  if (id === 'yojana') return yojanaStep(st, text, lang);
  return { reply: '' };
}

/** In a lesson, a tapped choice ("OTP बता दें", a lesson title) is an answer, not a new request. */
export function seekhoOwns(session, text) {
  if (session.mode !== 'seekho') return false;
  const st = session.sec?.seekho || {};
  const t = norm(text).replace(/[?.!।]/g, '').trim();
  const lang = session.lang;
  const choices = LESSONS.map((x) => L(lang, x.title));
  const les = LESSONS.find((x) => x.id === st.lesson);
  if (les && les.qs[st.q]) choices.push(...L(lang, les.qs[st.q].opts));
  return choices.some((c) => norm(c).replace(/[?.!।]/g, '').trim() === t) || t.split(/\s+/).length <= 2;
}

/** Kisan Mitra: a whole application from one dictation (with Wispr Flow). */
export function arziFromDictation(text, lang, db) {
  const st = {};
  const t = norm(text);
  st.problem = cleanProblem(text);
  st.kind = arziKind(t);
  st.name = nameFrom(text) || null;
  st.village = villageFrom(text, db, lang) || null;
  const out = arziResult({ ...st, name: st.name || '____________', village: st.village || '____________' }, lang);
  return { ...out, missing: [!st.name && 'name', !st.village && 'village'].filter(Boolean) };
}

export const tokensOf = tokenize; // re-export for tests
