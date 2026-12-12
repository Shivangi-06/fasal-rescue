// First run: a calm, spoken walk-in. 1) your language 2) who you are 3) your name and
// village (no password, no phone number) 4) a four-card tour that shows how to use the
// app and lets you pick the mic or Wispr Flow. Every step reads itself aloud, every
// target is big, and nothing needs reading to get through.
import { useEffect, useRef, useState } from 'react';
import Mark from '../components/Mark.jsx';
import { Glyph, ROLE_ICON, SECTION_ICON } from '../ui/icons.jsx';
import { getUI } from '../i18n.js';
import { storeProfile, skipProfile } from '../profile.js';
import { Mic, AudioLines, Volume2, VolumeX, ChevronLeft, ArrowRight, ShieldCheck, Check, Hand, Tractor } from 'lucide-react';
import { FarmerFigure } from '../components/Farmer.jsx';
import { speak as speakOut, stopSpeaking, voiceSupport } from '../speech.js';
import { voiceWords } from '../shell/voiceWords.js';

export const ONBOARDED = 'fr:onboarded';
export const UI_LANG = 'fr:ui-lang';
export const isOnboarded = () => { try { return localStorage.getItem(ONBOARDED) === '1'; } catch { return true; } };
export const readUiLang = () => { try { return localStorage.getItem(UI_LANG); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

const LANGS = [
  ['hi', 'हिन्दी', 'Hindi'], ['en', 'English', 'English'], ['bn', 'বাংলা', 'Bengali'], ['mr', 'मराठी', 'Marathi'], ['te', 'తెలుగు', 'Telugu'],
  ['ta', 'தமிழ்', 'Tamil'], ['gu', 'ગુજરાતી', 'Gujarati'], ['kn', 'ಕನ್ನಡ', 'Kannada'], ['pa', 'ਪੰਜਾਬੀ', 'Punjabi'], ['or', 'ଓଡ଼ିଆ', 'Odia'],
];
const SPEECH = { hi: 'hi-IN', en: 'en-IN', bn: 'bn-IN', mr: 'mr-IN', te: 'te-IN', ta: 'ta-IN', gu: 'gu-IN', kn: 'kn-IN', pa: 'pa-IN', or: 'or-IN' };

// keys: welcome, pick, who, roles[[name, sub]×3], me, meSub, speakIt, next, later, back, skip, start,
// t1, t1b, t1x, t2, t2b, t3, t3b, t4, t4b, mic, micSub, wisprSub, step, safe
const W = {
  hi: { welcome: 'नमस्ते! बोलो किसान में आपका स्वागत है', pick: 'अपनी भाषा चुनिए', who: 'आप कौन हैं?',
    roles: [['मैं किसान हूं', 'फसल बचानी है, सवाल पूछना है'], ['सेवा साथी', 'मशीन या मज़दूर वाला'], ['किसान मित्र', 'कई किसानों की मदद करता हूं']],
    me: 'अपना परिचय दीजिए', meSub: 'कोई पासवर्ड नहीं, कोई फ़ोन नंबर नहीं। ताकि हम आपको नाम से बुलाएं और गांव दोबारा न पूछें।', speakIt: 'बोलकर भरिए',
    next: 'आगे', later: 'बाद में', back: 'पीछे', skip: 'छोड़ें', start: 'शुरू करें',
    t1: 'बस बोलिए', t1b: 'बड़ा माइक दबाइए और अपनी भाषा में वैसे ही बोलिए जैसे बात करते हैं।', t1x: '“कल बारिश है, दो एकड़ गेहूं है, हार्वेस्टर चाहिए”',
    t2: 'या तस्वीर दबाइए', t2b: 'पढ़ना ज़रूरी नहीं। हर सेवा की अपनी तस्वीर है, दबाते ही वह अपना नाम बोलती है।',
    t3: 'पहले पक्का, फिर काम', t3b: 'जवाब बोलकर सुनाया जाता है। कुछ भी बुक करने से पहले हम दोहराकर पूछते हैं: सही है?',
    t4: 'आप कैसे बोलेंगे?', t4b: 'फ़ोन या लैपटॉप में Wispr Flow है तो उसे चुनिए, नहीं तो माइक। बाद में बदल सकते हैं।',
    mic: 'माइक', micSub: 'इसी फ़ोन या लैपटॉप का', wisprSub: 'अगर आपके पास है', step: (i, n) => `${i} / ${n}`, safe: 'हम आपकी आवाज़ सेव नहीं करते। लिखी बात और फ़ोटो का छोटा प्रीव्यू रहता है, जब चाहें मिटा सकते हैं।' },
  en: { welcome: 'Namaste! Welcome to Bolo Kisan', pick: 'Choose your language', who: 'Who are you?',
    roles: [["I'm a farmer", 'Save my harvest, ask anything'], ['Seva Saathi', 'Machine or labour provider'], ['Kisan Mitra', 'I help many farmers']],
    me: 'Tell us who you are', meSub: 'No password, no phone number. Just so we greet you by name and never ask your village twice.', speakIt: 'Say it',
    next: 'Next', later: 'Later', back: 'Back', skip: 'Skip', start: 'Start',
    t1: 'Just speak', t1b: 'Tap the big mic and talk in your own language, the way you talk to people.', t1x: '“Rain tomorrow, two acres of wheat, I need a harvester”',
    t2: 'Or tap a picture', t2b: 'No reading needed. Every service has a picture and says its name when you tap it.',
    t3: 'We check, then act', t3b: 'Answers are read aloud. Before booking anything, we repeat it back and ask: is this right?',
    t4: 'How will you speak?', t4b: 'Have Wispr Flow on this phone or laptop? Pick it. Otherwise the mic. You can change this later.',
    mic: 'Mic', micSub: "This phone or laptop's", wisprSub: 'If you have it', step: (i, n) => `${i} of ${n}`, safe: 'We never save your voice. The text and small photo previews are kept until you delete them.' },
  bn: { welcome: 'নমস্কার! বোলো কিসানে স্বাগতম', pick: 'আপনার ভাষা বেছে নিন', who: 'আপনি কে?',
    roles: [['আমি কৃষক', 'ফসল বাঁচাতে, প্রশ্ন করতে'], ['সেবা সাথী', 'যন্ত্র বা মজুরের মালিক'], ['কিসান মিত্র', 'অনেক কৃষককে সাহায্য করি']],
    me: 'আপনার পরিচয় দিন', meSub: 'কোনো পাসওয়ার্ড নেই, কোনো ফোন নম্বর নেই। যাতে নাম ধরে ডাকি আর গ্রাম আবার জিজ্ঞেস না করি।', speakIt: 'বলে লিখুন',
    next: 'এগিয়ে', later: 'পরে', back: 'পিছনে', skip: 'বাদ দিন', start: 'শুরু করুন',
    t1: 'শুধু বলুন', t1b: 'বড় মাইক চাপুন আর নিজের ভাষায় কথা বলার মতো করে বলুন।', t1x: '“কাল বৃষ্টি, দুই একর ধান, হারভেস্টার চাই”',
    t2: 'বা ছবি চাপুন', t2b: 'পড়ার দরকার নেই। প্রতিটি সেবার নিজের ছবি আছে, চাপলেই নিজের নাম বলে।',
    t3: 'আগে নিশ্চিত, তারপর কাজ', t3b: 'উত্তর পড়ে শোনানো হয়। কিছু বুক করার আগে আমরা আবার বলে জিজ্ঞেস করি: ঠিক আছে?',
    t4: 'আপনি কীভাবে বলবেন?', t4b: 'ফোন বা ল্যাপটপে Wispr Flow থাকলে সেটা বেছে নিন, নাহলে মাইক। পরে বদলাতে পারবেন।',
    mic: 'মাইক', micSub: 'এই ফোন বা ল্যাপটপের', wisprSub: 'যদি আপনার থাকে', step: (i, n) => `${i} / ${n}`, safe: 'আমরা আপনার কণ্ঠ সংরক্ষণ করি না। লেখা আর ছবির ছোট প্রিভিউ থাকে, যখন খুশি মুছতে পারেন।' },
  mr: { welcome: 'नमस्कार! बोलो किसानमध्ये स्वागत आहे', pick: 'तुमची भाषा निवडा', who: 'तुम्ही कोण आहात?',
    roles: [['मी शेतकरी आहे', 'पीक वाचवायचे, प्रश्न विचारायचे'], ['सेवा साथी', 'यंत्र किंवा मजूर पुरवणारा'], ['किसान मित्र', 'अनेक शेतकऱ्यांना मदत करतो']],
    me: 'तुमची ओळख द्या', meSub: 'पासवर्ड नाही, फोन नंबर नाही. फक्त तुम्हाला नावाने हाक मारण्यासाठी आणि गाव पुन्हा न विचारण्यासाठी.', speakIt: 'बोलून भरा',
    next: 'पुढे', later: 'नंतर', back: 'मागे', skip: 'वगळा', start: 'सुरू करा',
    t1: 'फक्त बोला', t1b: 'मोठा माइक दाबा आणि आपल्या भाषेत नेहमीसारखे बोला.', t1x: '“उद्या पाऊस आहे, दोन एकर गहू आहे, हार्वेस्टर हवा”',
    t2: 'किंवा चित्र दाबा', t2b: 'वाचायची गरज नाही. प्रत्येक सेवेचे चित्र आहे, दाबताच ते आपले नाव सांगते.',
    t3: 'आधी खात्री, मग काम', t3b: 'उत्तर बोलून ऐकवले जाते. काहीही बुक करण्यापूर्वी आम्ही पुन्हा सांगून विचारतो: बरोबर आहे?',
    t4: 'तुम्ही कसे बोलाल?', t4b: 'फोन किंवा लॅपटॉपवर Wispr Flow असेल तर ते निवडा, नाहीतर माइक. नंतर बदलू शकता.',
    mic: 'माइक', micSub: 'याच फोन किंवा लॅपटॉपचा', wisprSub: 'तुमच्याकडे असेल तर', step: (i, n) => `${i} / ${n}`, safe: 'आम्ही तुमचा आवाज जतन करत नाही. लिहिलेला मजकूर आणि फोटोचे छोटे प्रिव्ह्यू राहतात, हवे तेव्हा पुसू शकता.' },
  te: { welcome: 'నమస్కారం! బోలో కిసాన్‌కు స్వాగతం', pick: 'మీ భాషను ఎంచుకోండి', who: 'మీరు ఎవరు?',
    roles: [['నేను రైతును', 'పంట కాపాడాలి, ప్రశ్నలు అడగాలి'], ['సేవా సాథీ', 'యంత్రం లేదా కూలీల యజమాని'], ['కిసాన్ మిత్ర', 'చాలా మంది రైతులకు సహాయం చేస్తాను']],
    me: 'మీ పరిచయం ఇవ్వండి', meSub: 'పాస్‌వర్డ్ లేదు, ఫోన్ నంబర్ లేదు. మిమ్మల్ని పేరుతో పిలవడానికి, ఊరు మళ్లీ అడగకుండా ఉండటానికి మాత్రమే.', speakIt: 'చెప్పి నింపండి',
    next: 'ముందుకు', later: 'తర్వాత', back: 'వెనుకకు', skip: 'దాటవేయి', start: 'ప్రారంభించండి',
    t1: 'చెప్పండి చాలు', t1b: 'పెద్ద మైక్ నొక్కి, మాట్లాడినట్టే మీ భాషలో చెప్పండి.', t1x: '“రేపు వర్షం, రెండు ఎకరాల గోధుమ, హార్వెస్టర్ కావాలి”',
    t2: 'లేదా బొమ్మ నొక్కండి', t2b: 'చదవాల్సిన పని లేదు. ప్రతి సేవకు ఒక బొమ్మ ఉంది, నొక్కగానే తన పేరు చెబుతుంది.',
    t3: 'ముందు నిర్ధారణ, తర్వాత పని', t3b: 'సమాధానం చదివి వినిపిస్తాం. ఏదైనా బుక్ చేసే ముందు మళ్లీ చెప్పి అడుగుతాం: సరేనా?',
    t4: 'మీరు ఎలా మాట్లాడతారు?', t4b: 'ఫోన్ లేదా ల్యాప్‌టాప్‌లో Wispr Flow ఉంటే దాన్ని ఎంచుకోండి, లేకపోతే మైక్. తర్వాత మార్చవచ్చు.',
    mic: 'మైక్', micSub: 'ఈ ఫోన్ లేదా ల్యాప్‌టాప్‌ది', wisprSub: 'మీ దగ్గర ఉంటే', step: (i, n) => `${i} / ${n}`, safe: 'మేము మీ గొంతును సేవ్ చేయము. రాసిన మాటలు, ఫోటో చిన్న ప్రివ్యూ ఉంటాయి, కావాలంటే తొలగించవచ్చు.' },
  ta: { welcome: 'வணக்கம்! போலோ கிசானுக்கு வரவேற்கிறோம்', pick: 'உங்கள் மொழியைத் தேர்ந்தெடுங்கள்', who: 'நீங்கள் யார்?',
    roles: [['நான் விவசாயி', 'அறுவடையைக் காக்க, கேள்வி கேட்க'], ['சேவா சாத்தி', 'இயந்திரம் அல்லது கூலியாட்கள் வழங்குநர்'], ['கிசான் மித்ரா', 'பல விவசாயிகளுக்கு உதவுகிறேன்']],
    me: 'உங்களைப் பற்றிச் சொல்லுங்கள்', meSub: 'கடவுச்சொல் இல்லை, தொலைபேசி எண் இல்லை. உங்களைப் பெயர் சொல்லி அழைக்கவும், ஊரை மீண்டும் கேட்காமல் இருக்கவும் மட்டும்.', speakIt: 'சொல்லி நிரப்புங்கள்',
    next: 'அடுத்து', later: 'பிறகு', back: 'பின்', skip: 'தவிர்', start: 'தொடங்கு',
    t1: 'சொன்னால் போதும்', t1b: 'பெரிய மைக்கை அழுத்தி, பேசுவது போலவே உங்கள் மொழியில் சொல்லுங்கள்.', t1x: '“நாளை மழை, இரண்டு ஏக்கர் நெல், அறுவடை இயந்திரம் வேண்டும்”',
    t2: 'அல்லது படத்தை அழுத்துங்கள்', t2b: 'படிக்கத் தேவையில்லை. ஒவ்வொரு சேவைக்கும் ஒரு படம் உண்டு, அழுத்தியதும் தன் பெயரைச் சொல்லும்.',
    t3: 'முதலில் உறுதி, பிறகு வேலை', t3b: 'பதில் வாசித்துக் காட்டப்படும். எதையும் பதிவு செய்யும் முன் மீண்டும் சொல்லிக் கேட்போம்: சரியா?',
    t4: 'நீங்கள் எப்படிப் பேசுவீர்கள்?', t4b: 'தொலைபேசி அல்லது லேப்டாப்பில் Wispr Flow இருந்தால் அதைத் தேர்ந்தெடுங்கள், இல்லையெனில் மைக். பிறகு மாற்றலாம்.',
    mic: 'மைக்', micSub: 'இந்தத் தொலைபேசி அல்லது லேப்டாப்பின்', wisprSub: 'உங்களிடம் இருந்தால்', step: (i, n) => `${i} / ${n}`, safe: 'உங்கள் குரலை நாங்கள் சேமிப்பதில்லை. எழுத்தும் படத்தின் சிறிய முன்னோட்டமும் இருக்கும், விரும்பும்போது அழிக்கலாம்.' },
  gu: { welcome: 'નમસ્તે! બોલો કિસાનમાં આપનું સ્વાગત છે', pick: 'તમારી ભાષા પસંદ કરો', who: 'તમે કોણ છો?',
    roles: [['હું ખેડૂત છું', 'પાક બચાવવો, સવાલ પૂછવા'], ['સેવા સાથી', 'મશીન કે મજૂર આપનાર'], ['કિસાન મિત્ર', 'ઘણા ખેડૂતોને મદદ કરું છું']],
    me: 'તમારો પરિચય આપો', meSub: 'કોઈ પાસવર્ડ નહીં, કોઈ ફોન નંબર નહીં. ફક્ત તમને નામથી બોલાવવા અને ગામ ફરી ન પૂછવા માટે.', speakIt: 'બોલીને ભરો',
    next: 'આગળ', later: 'પછી', back: 'પાછળ', skip: 'છોડો', start: 'શરૂ કરો',
    t1: 'બસ બોલો', t1b: 'મોટું માઇક દબાવો અને વાત કરતા હો તેમ તમારી ભાષામાં બોલો.', t1x: '“કાલે વરસાદ છે, બે એકર ઘઉં છે, હાર્વેસ્ટર જોઈએ”',
    t2: 'અથવા ચિત્ર દબાવો', t2b: 'વાંચવાની જરૂર નથી. દરેક સેવાનું પોતાનું ચિત્ર છે, દબાવતાં જ તે પોતાનું નામ બોલે છે.',
    t3: 'પહેલાં ખાતરી, પછી કામ', t3b: 'જવાબ બોલીને સંભળાવાય છે. કંઈ પણ બુક કરતાં પહેલાં અમે ફરી કહીને પૂછીએ છીએ: બરાબર છે?',
    t4: 'તમે કેવી રીતે બોલશો?', t4b: 'ફોન કે લેપટોપમાં Wispr Flow હોય તો તે પસંદ કરો, નહીં તો માઇક. પછી બદલી શકો છો.',
    mic: 'માઇક', micSub: 'આ જ ફોન કે લેપટોપનું', wisprSub: 'જો તમારી પાસે હોય', step: (i, n) => `${i} / ${n}`, safe: 'અમે તમારો અવાજ સાચવતા નથી. લખાણ અને ફોટાનું નાનું પ્રિવ્યૂ રહે છે, ઈચ્છો ત્યારે ભૂંસી શકો.' },
  kn: { welcome: 'ನಮಸ್ಕಾರ! ಬೋಲೋ ಕಿಸಾನ್‌ಗೆ ಸ್ವಾಗತ', pick: 'ನಿಮ್ಮ ಭಾಷೆ ಆರಿಸಿ', who: 'ನೀವು ಯಾರು?',
    roles: [['ನಾನು ರೈತ', 'ಬೆಳೆ ಉಳಿಸಬೇಕು, ಪ್ರಶ್ನೆ ಕೇಳಬೇಕು'], ['ಸೇವಾ ಸಾಥಿ', 'ಯಂತ್ರ ಅಥವಾ ಕೂಲಿಯಾಳು ಒದಗಿಸುವವರು'], ['ಕಿಸಾನ್ ಮಿತ್ರ', 'ಹಲವು ರೈತರಿಗೆ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ']],
    me: 'ನಿಮ್ಮ ಪರಿಚಯ ಕೊಡಿ', meSub: 'ಪಾಸ್‌ವರ್ಡ್ ಇಲ್ಲ, ಫೋನ್ ನಂಬರ್ ಇಲ್ಲ. ನಿಮ್ಮನ್ನು ಹೆಸರಿನಿಂದ ಕರೆಯಲು ಮತ್ತು ಊರನ್ನು ಮತ್ತೆ ಕೇಳದಿರಲು ಮಾತ್ರ.', speakIt: 'ಹೇಳಿ ತುಂಬಿ',
    next: 'ಮುಂದೆ', later: 'ನಂತರ', back: 'ಹಿಂದೆ', skip: 'ಬಿಡಿ', start: 'ಪ್ರಾರಂಭಿಸಿ',
    t1: 'ಹೇಳಿದರೆ ಸಾಕು', t1b: 'ದೊಡ್ಡ ಮೈಕ್ ಒತ್ತಿ, ಮಾತನಾಡುವಂತೆಯೇ ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಹೇಳಿ.', t1x: '“ನಾಳೆ ಮಳೆ, ಎರಡು ಎಕರೆ ಗೋಧಿ, ಹಾರ್ವೆಸ್ಟರ್ ಬೇಕು”',
    t2: 'ಅಥವಾ ಚಿತ್ರ ಒತ್ತಿ', t2b: 'ಓದುವ ಅಗತ್ಯವಿಲ್ಲ. ಪ್ರತಿ ಸೇವೆಗೂ ಒಂದು ಚಿತ್ರವಿದೆ, ಒತ್ತಿದ ಕೂಡಲೇ ತನ್ನ ಹೆಸರು ಹೇಳುತ್ತದೆ.',
    t3: 'ಮೊದಲು ಖಚಿತ, ನಂತರ ಕೆಲಸ', t3b: 'ಉತ್ತರವನ್ನು ಓದಿ ಕೇಳಿಸುತ್ತೇವೆ. ಏನನ್ನೂ ಬುಕ್ ಮಾಡುವ ಮೊದಲು ಮತ್ತೆ ಹೇಳಿ ಕೇಳುತ್ತೇವೆ: ಸರಿಯೇ?',
    t4: 'ನೀವು ಹೇಗೆ ಮಾತನಾಡುತ್ತೀರಿ?', t4b: 'ಫೋನ್ ಅಥವಾ ಲ್ಯಾಪ್‌ಟಾಪ್‌ನಲ್ಲಿ Wispr Flow ಇದ್ದರೆ ಅದನ್ನು ಆರಿಸಿ, ಇಲ್ಲದಿದ್ದರೆ ಮೈಕ್. ನಂತರ ಬದಲಿಸಬಹುದು.',
    mic: 'ಮೈಕ್', micSub: 'ಇದೇ ಫೋನ್ ಅಥವಾ ಲ್ಯಾಪ್‌ಟಾಪ್‌ನ', wisprSub: 'ನಿಮ್ಮ ಬಳಿ ಇದ್ದರೆ', step: (i, n) => `${i} / ${n}`, safe: 'ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ನಾವು ಉಳಿಸುವುದಿಲ್ಲ. ಬರಹ ಮತ್ತು ಫೋಟೋದ ಸಣ್ಣ ಪೂರ್ವನೋಟ ಉಳಿಯುತ್ತದೆ, ಬೇಕಾದಾಗ ಅಳಿಸಬಹುದು.' },
  pa: { welcome: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਬੋਲੋ ਕਿਸਾਨ ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ', pick: 'ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ', who: 'ਤੁਸੀਂ ਕੌਣ ਹੋ?',
    roles: [['ਮੈਂ ਕਿਸਾਨ ਹਾਂ', 'ਫ਼ਸਲ ਬਚਾਉਣੀ ਹੈ, ਸਵਾਲ ਪੁੱਛਣੇ ਹਨ'], ['ਸੇਵਾ ਸਾਥੀ', 'ਮਸ਼ੀਨ ਜਾਂ ਮਜ਼ਦੂਰ ਵਾਲਾ'], ['ਕਿਸਾਨ ਮਿੱਤਰ', 'ਕਈ ਕਿਸਾਨਾਂ ਦੀ ਮਦਦ ਕਰਦਾ ਹਾਂ']],
    me: 'ਆਪਣੀ ਜਾਣ-ਪਛਾਣ ਦਿਓ', meSub: 'ਕੋਈ ਪਾਸਵਰਡ ਨਹੀਂ, ਕੋਈ ਫ਼ੋਨ ਨੰਬਰ ਨਹੀਂ। ਸਿਰਫ਼ ਤਾਂ ਜੋ ਤੁਹਾਨੂੰ ਨਾਮ ਨਾਲ ਬੁਲਾਈਏ ਅਤੇ ਪਿੰਡ ਦੁਬਾਰਾ ਨਾ ਪੁੱਛੀਏ।', speakIt: 'ਬੋਲ ਕੇ ਭਰੋ',
    next: 'ਅੱਗੇ', later: 'ਬਾਅਦ ਵਿੱਚ', back: 'ਪਿੱਛੇ', skip: 'ਛੱਡੋ', start: 'ਸ਼ੁਰੂ ਕਰੋ',
    t1: 'ਬੱਸ ਬੋਲੋ', t1b: 'ਵੱਡਾ ਮਾਈਕ ਦਬਾਓ ਅਤੇ ਗੱਲ ਕਰਨ ਵਾਂਗ ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਬੋਲੋ।', t1x: '“ਕੱਲ੍ਹ ਮੀਂਹ ਹੈ, ਦੋ ਏਕੜ ਕਣਕ ਹੈ, ਹਾਰਵੈਸਟਰ ਚਾਹੀਦਾ ਹੈ”',
    t2: 'ਜਾਂ ਤਸਵੀਰ ਦਬਾਓ', t2b: 'ਪੜ੍ਹਨ ਦੀ ਲੋੜ ਨਹੀਂ। ਹਰ ਸੇਵਾ ਦੀ ਆਪਣੀ ਤਸਵੀਰ ਹੈ, ਦਬਾਉਂਦੇ ਹੀ ਉਹ ਆਪਣਾ ਨਾਮ ਬੋਲਦੀ ਹੈ।',
    t3: 'ਪਹਿਲਾਂ ਪੱਕਾ, ਫਿਰ ਕੰਮ', t3b: 'ਜਵਾਬ ਬੋਲ ਕੇ ਸੁਣਾਇਆ ਜਾਂਦਾ ਹੈ। ਕੁਝ ਵੀ ਬੁੱਕ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਅਸੀਂ ਦੁਹਰਾ ਕੇ ਪੁੱਛਦੇ ਹਾਂ: ਠੀਕ ਹੈ?',
    t4: 'ਤੁਸੀਂ ਕਿਵੇਂ ਬੋਲੋਗੇ?', t4b: 'ਫ਼ੋਨ ਜਾਂ ਲੈਪਟਾਪ ਵਿੱਚ Wispr Flow ਹੈ ਤਾਂ ਉਹ ਚੁਣੋ, ਨਹੀਂ ਤਾਂ ਮਾਈਕ। ਬਾਅਦ ਵਿੱਚ ਬਦਲ ਸਕਦੇ ਹੋ।',
    mic: 'ਮਾਈਕ', micSub: 'ਇਸੇ ਫ਼ੋਨ ਜਾਂ ਲੈਪਟਾਪ ਦਾ', wisprSub: 'ਜੇ ਤੁਹਾਡੇ ਕੋਲ ਹੈ', step: (i, n) => `${i} / ${n}`, safe: 'ਅਸੀਂ ਤੁਹਾਡੀ ਆਵਾਜ਼ ਸੇਵ ਨਹੀਂ ਕਰਦੇ। ਲਿਖੀ ਗੱਲ ਅਤੇ ਫ਼ੋਟੋ ਦਾ ਛੋਟਾ ਪ੍ਰੀਵਿਊ ਰਹਿੰਦਾ ਹੈ, ਜਦੋਂ ਚਾਹੋ ਮਿਟਾ ਸਕਦੇ ਹੋ।' },
  or: { welcome: 'ନମସ୍କାର! ବୋଲୋ କିସାନକୁ ସ୍ୱାଗତ', pick: 'ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ', who: 'ଆପଣ କିଏ?',
    roles: [['ମୁଁ ଚାଷୀ', 'ଫସଲ ବଞ୍ଚାଇବା, ପ୍ରଶ୍ନ ପଚାରିବା'], ['ସେବା ସାଥୀ', 'ଯନ୍ତ୍ର ବା ମଜୁରିଆ ଯୋଗାଣକାରୀ'], ['କିସାନ ମିତ୍ର', 'ଅନେକ ଚାଷୀଙ୍କୁ ସାହାଯ୍ୟ କରେ']],
    me: 'ଆପଣଙ୍କ ପରିଚୟ ଦିଅନ୍ତୁ', meSub: 'କୌଣସି ପାସୱାର୍ଡ ନାହିଁ, ଫୋନ ନମ୍ବର ନାହିଁ। କେବଳ ଆପଣଙ୍କୁ ନାମରେ ଡାକିବା ଓ ଗାଁ ପୁଣି ନ ପଚାରିବା ପାଇଁ।', speakIt: 'କହି ଭରନ୍ତୁ',
    next: 'ଆଗକୁ', later: 'ପରେ', back: 'ପଛକୁ', skip: 'ଛାଡ଼ନ୍ତୁ', start: 'ଆରମ୍ଭ କରନ୍ତୁ',
    t1: 'କେବଳ କୁହନ୍ତୁ', t1b: 'ବଡ଼ ମାଇକ ଦବାନ୍ତୁ ଓ କଥା ହେଲା ପରି ନିଜ ଭାଷାରେ କୁହନ୍ତୁ।', t1x: '“କାଲି ବର୍ଷା, ଦୁଇ ଏକର ଧାନ, ହାର୍ଭେଷ୍ଟର ଦରକାର”',
    t2: 'କିମ୍ବା ଛବି ଦବାନ୍ତୁ', t2b: 'ପଢ଼ିବା ଦରକାର ନାହିଁ। ପ୍ରତ୍ୟେକ ସେବାର ନିଜ ଛବି ଅଛି, ଦବାଇଲେ ନିଜ ନାମ କହେ।',
    t3: 'ପ୍ରଥମେ ନିଶ୍ଚିତ, ତା’ପରେ କାମ', t3b: 'ଉତ୍ତର ପଢ଼ି ଶୁଣାଯାଏ। କିଛି ବୁକ କରିବା ପୂର୍ବରୁ ଆମେ ପୁଣି କହି ପଚାରୁ: ଠିକ ଅଛି?',
    t4: 'ଆପଣ କିପରି କହିବେ?', t4b: 'ଫୋନ ବା ଲାପଟପରେ Wispr Flow ଥିଲେ ତାହା ବାଛନ୍ତୁ, ନହେଲେ ମାଇକ। ପରେ ବଦଳାଇପାରିବେ।',
    mic: 'ମାଇକ', micSub: 'ଏହି ଫୋନ ବା ଲାପଟପର', wisprSub: 'ଯଦି ଆପଣଙ୍କ ପାଖରେ ଅଛି', step: (i, n) => `${i} / ${n}`, safe: 'ଆମେ ଆପଣଙ୍କ ସ୍ୱର ସେଭ୍ କରୁନାହୁଁ। ଲେଖା ଓ ଫଟୋର ଛୋଟ ପ୍ରିଭ୍ୟୁ ରହେ, ଚାହିଁଲେ ଲିଭାଇ ପାରିବେ।' },
};
const ROLE_IDS = ['farmer', 'provider', 'mitra'];
const ROLE_TONE = { farmer: 'hara', provider: 'genda', mitra: 'lilac' };

function useSpeaker(lang, on) {
  return (text, opts) => { if (on && lang) speakOut(text, lang, null, opts); };
}

// fill a field by speaking into the browser's own recogniser (Wispr Flow types into it by itself)
function useDictate(lang) {
  const [busy, setBusy] = useState(false);
  const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const listen = (onText) => {
    if (!SR || busy) return;
    const r = new SR();
    r.lang = SPEECH[lang] || 'hi-IN';
    r.interimResults = false;
    r.onresult = (e) => onText(String(e.results?.[0]?.[0]?.transcript || '').replace(/[।.]+$/, '').trim());
    r.onend = () => setBusy(false);
    r.onerror = () => setBusy(false);
    setBusy(true);
    try { r.start(); } catch { setBusy(false); }
  };
  return { can: !!SR, busy, listen };
}

// the words inside the tour pictures, in every language
const TOUR_TEXT = {
  hi: ['योजना मित्र', '“कल बारिश है, हार्वेस्टर चाहिए”', 'गेहूं, 2 एकड़, कल तक… सही है?', 'हां', 'हार्वेस्टर आ रहा है'],
  en: ['Scheme finder', '“Rain tomorrow, I need a harvester”', 'Wheat, 2 acres, by tomorrow… right?', 'Yes', 'Harvester on the way'],
  bn: ['যোজনা মিত্র', '“কাল বৃষ্টি, হারভেস্টার লাগবে”', 'গম, 2 একর, কাল পর্যন্ত… ঠিক আছে?', 'হ্যাঁ', 'হারভেস্টার আসছে'],
  mr: ['योजना मित्र', '“उद्या पाऊस आहे, हार्वेस्टर हवा”', 'गहू, 2 एकर, उद्यापर्यंत… बरोबर?', 'हो', 'हार्वेस्टर येत आहे'],
  ta: ['திட்ட உதவி', '“நாளை மழை, அறுவடை இயந்திரம் வேண்டும்”', 'கோதுமை, 2 ஏக்கர், நாளைக்குள்… சரியா?', 'ஆம்', 'அறுவடை இயந்திரம் வருகிறது'],
  te: ['పథకాల మిత్ర', '“రేపు వర్షం, హార్వెస్టర్ కావాలి”', 'గోధుమ, 2 ఎకరాలు, రేపటిలోగా… సరేనా?', 'అవును', 'హార్వెస్టర్ వస్తోంది'],
  kn: ['ಯೋಜನಾ ಮಿತ್ರ', '“ನಾಳೆ ಮಳೆ, ಹಾರ್ವೆಸ್ಟರ್ ಬೇಕು”', 'ಗೋಧಿ, 2 ಎಕರೆ, ನಾಳೆಯೊಳಗೆ… ಸರಿಯೇ?', 'ಹೌದು', 'ಹಾರ್ವೆಸ್ಟರ್ ಬರುತ್ತಿದೆ'],
  gu: ['યોજના મિત્ર', '“કાલે વરસાદ છે, હાર્વેસ્ટર જોઈએ”', 'ઘઉં, 2 એકર, કાલ સુધી… બરાબર?', 'હા', 'હાર્વેસ્ટર આવી રહ્યું છે'],
  pa: ['ਯੋਜਨਾ ਮਿੱਤਰ', '“ਕੱਲ੍ਹ ਮੀਂਹ ਹੈ, ਹਾਰਵੈਸਟਰ ਚਾਹੀਦਾ”', 'ਕਣਕ, 2 ਏਕੜ, ਕੱਲ੍ਹ ਤੱਕ… ਠੀਕ ਹੈ?', 'ਹਾਂ', 'ਹਾਰਵੈਸਟਰ ਆ ਰਿਹਾ ਹੈ'],
  or: ['ଯୋଜନା ମିତ୍ର', '“କାଲି ବର୍ଷା, ହାରଭେଷ୍ଟର ଦରକାର”', 'ଗହମ, 2 ଏକର, କାଲି ସୁଦ୍ଧା… ଠିକ୍ ତ?', 'ହଁ', 'ହାରଭେଷ୍ଟର ଆସୁଛି'],
};
// the neutral first screen: nobody is assumed to read Hindi
const HELLO = ['नमस्ते', 'নমস্কার', 'வணக்கம்', 'నమస్కారం', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'નમસ્તે', 'ನಮಸ್ಕಾರ', 'ନମସ୍କାର', 'नमस्कार', 'Hello'];
const PICK = ['अपनी भाषा चुनिए', 'Choose your language', 'আপনার ভাষা বেছে নিন', 'உங்கள் மொழியைத் தேர்ந்தெடுங்கள்', 'మీ భాషను ఎంచుకోండి', 'ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ', 'તમારી ભાષા પસંદ કરો', 'ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ', 'ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ', 'तुमची भाषा निवडा'];

/** Animated scenes for the tour: what the farmer will do on the next screen. */
function Words({ text, from = 0.3 }) {
  return text.split(' ').map((w, i) => (
    <span key={i} className="ob-word inline-block" style={{ animationDelay: `${from + i * 0.22}s` }}>{w}&nbsp;</span>
  ));
}
function TourArt({ k, lang, w }) {
  const X = TOUR_TEXT[lang] || TOUR_TEXT.en;
  if (k === 't1') {
    // Sunil speaks; his words appear one by one; the mic breathes
    return (
      <div className="mx-auto flex w-full max-w-sm items-end gap-3">
        <div className="shrink-0"><FarmerFigure size={92} /></div>
        <div className="mb-10 flex-1">
          <p className="relative rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[16px] leading-snug text-mitti-700 shadow-sm ring-1 ring-paper-200">
            <Words text={w.t1x.replace(/[“”]/g, '')} />
          </p>
          <div className="mt-2 flex items-center gap-2 pl-1">
            <span className="ob-pulse grid h-9 w-9 place-items-center rounded-full bg-hara-600 text-white"><Mic size={18} /></span>
            <span className="wave text-hara-600" aria-hidden><span /><span /><span /><span /><span /></span>
          </div>
        </div>
      </div>
    );
  }
  if (k === 't2') {
    // a phone: a hand taps a picture, it lights up and says its name
    return (
      <div className="mx-auto w-56 rounded-[28px] bg-mitti-700 p-2 shadow-xl">
        <div className="rounded-[22px] bg-paper-100 p-3">
          <div className="mb-2 h-2 w-16 rounded-full bg-paper-200" aria-hidden />
          <div className="relative grid grid-cols-2 gap-2">
            {[['rescue', 'hara'], ['yojana', 'genda'], ['dhokha', 'kumkum'], ['seekho', 'lilac']].map(([id, tone], i) => (
              <span key={id} className={`flex flex-col items-center gap-1 rounded-2xl bg-white p-2 ring-1 ring-paper-200 ${i === 1 ? 'ob-glow' : ''}`}>
                <Glyph icon={SECTION_ICON[id]} tone={tone} size="sm" />
                <span className="h-1.5 w-10 rounded-full bg-paper-200" aria-hidden />
              </span>
            ))}
            <Hand size={30} className="ob-tap2 absolute right-2 top-7 text-mitti-700 drop-shadow" aria-hidden />
          </div>
          <p className="ob-pop mt-2 flex items-center justify-center gap-1 rounded-full bg-genda-100 py-1 text-[13px] font-semibold text-mitti-700" style={{ animationDelay: '1.2s' }}>
            <Volume2 size={13} aria-hidden />{X[0]}
          </p>
        </div>
      </div>
    );
  }
  if (k === 't3') {
    // he asks, the app checks back, he says yes, the harvester drives in
    return (
      <div className="mx-auto w-full max-w-xs space-y-2 text-left">
        <p className="ob-pop ml-auto w-fit rounded-2xl rounded-br-md bg-hara-600 px-3 py-2 text-[14px] text-white" style={{ animationDelay: '.2s' }}>{X[1]}</p>
        <p className="ob-pop w-fit rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[14px] ring-1 ring-paper-200" style={{ animationDelay: '1s' }}><Volume2 size={14} className="mr-1 inline text-hara-700" aria-hidden />{X[2]}</p>
        <p className="ob-pop ml-auto flex w-fit items-center gap-1 rounded-2xl rounded-br-md bg-hara-600 px-3 py-2 text-[14px] text-white" style={{ animationDelay: '1.8s' }}><Check size={14} aria-hidden /> {X[3]}</p>
        <div className="relative h-12 overflow-hidden">
          <span className="ob-drive absolute left-0 top-1 flex items-center gap-2 rounded-full bg-genda-100 px-3 py-2 text-[14px] font-semibold text-mitti-700" style={{ animationDelay: '2.5s' }}>
            <Tractor size={18} aria-hidden /> {X[4]}
          </span>
        </div>
      </div>
    );
  }
  return null;
}

export default function Welcome({ onDone, tourOnly = false }) {
  const [lang, setLang] = useState(() => readUiLang() || null); // nothing assumed until he picks
  const L = lang || 'en';
  const [support, setSupport] = useState({}); // language -> how this device can speak it
  const [sound, setSound] = useState(true);
  const [step, setStep] = useState(tourOnly ? 3 : 0); // 0 lang, 1 who, 2 me, 3..6 tour
  const [role, setRole] = useState('farmer');
  const [name, setName] = useState('');
  const [village, setVillage] = useState('');
  const [wispr, setWispr] = useState(() => { try { return localStorage.getItem('fr:wispr-mode') === '1'; } catch { return false; } });
  const w = W[L] || W.en;
  const ui = getUI(L);
  const say = useSpeaker(lang, sound);
  const dict = useDictate(L);
  const heading = useRef(null);
  useEffect(() => { document.documentElement.lang = lang || 'mul'; }, [lang]);
  // which languages this device can speak (device voice, server voice, or none)
  useEffect(() => {
    let off = false;
    Promise.all(LANGS.map(([c]) => voiceSupport(c).then((v) => [c, v]))).then((all) => { if (!off) setSupport(Object.fromEntries(all)); });
    return () => { off = true; };
  }, []);
  const preview = (code) => {
    stopSpeaking();
    speakOut(voiceWords(code).preview, code, null, { onFail: () => setSupport((m) => ({ ...m, [code]: { via: 'none' } })) });
  };

  const TOUR = ['t1', 't2', 't3', 't4'];
  const total = tourOnly ? 4 : 7;
  const shown = tourOnly ? step - 2 : step + 1;
  const titleOf = (s) => (s === 0 ? w.welcome : s === 1 ? w.who : s === 2 ? w.me : w[TOUR[s - 3]]);
  const bodyOf = (s) => (s === 0 ? w.pick : s === 2 ? w.meSub : s >= 3 ? w[`${TOUR[s - 3]}b`] : '');

  // read each step aloud, and move focus to its heading for screen readers
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (!lang) return undefined; // the first screen speaks only when he taps a language's speaker
    const t = setTimeout(() => say([titleOf(step), bodyOf(step)].filter(Boolean).map((x) => (/[.?!।॥]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`)).join(' ')), 250);
    return () => clearTimeout(t);
  }, [step, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeaking(), []);

  const finish = (r = role) => {
    put(ONBOARDED, '1');
    put(UI_LANG, L);
    put('fr:wispr-mode', wispr ? '1' : '0');
    stopSpeaking();
    onDone(r, L);
  };
  const pickRole = (r) => {
    setRole(r);
    if (r !== 'farmer') return finish(r); // providers and Kisan Mitras have their own simple screens
    setStep(2);
  };
  const saveMe = (skip) => {
    if (!skip && (name.trim() || village.trim())) storeProfile({ name: name.trim(), village: village.trim() });
    else skipProfile();
    setStep(3);
  };
  const next = () => (step >= 6 ? finish() : setStep(step + 1));
  const back = () => setStep(Math.max(tourOnly ? 3 : 0, step === 3 && !tourOnly ? 2 : step - 1));

  const Field = ({ value, set, ph, auto }) => (
    <label className="flex items-center gap-2 rounded-2xl bg-white p-1.5 pl-4 ring-1 ring-paper-200 focus-within:ring-2 focus-within:ring-hara-500">
      <input value={value} onChange={(e) => set(e.target.value)} placeholder={ph} aria-label={ph} autoComplete={auto} maxLength={50}
        className="min-w-0 flex-1 bg-transparent py-3 text-[18px] outline-none placeholder:text-mitti-500" />
      {dict.can && (
        <button type="button" onClick={() => dict.listen(set)} aria-label={`${w.speakIt}: ${ph}`}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white transition ${dict.busy ? 'bg-genda-500' : 'bg-hara-600 hover:bg-hara-700'}`}>
          <Mic size={20} strokeWidth={2} />
        </button>
      )}
    </label>
  );

  return (
    <div className="min-h-[calc(100vh-2rem)] bg-paper-100 text-mitti-700 sm:grid sm:place-items-center sm:px-6 sm:py-10">
     <div className="flex min-h-[calc(100vh-2rem)] w-full flex-col sm:min-h-[680px] sm:max-w-xl sm:rounded-[32px] sm:bg-white/70 sm:shadow-sm sm:ring-1 sm:ring-paper-200">
      {/* top bar: brand, progress, sound */}
      <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-5 pt-5 sm:px-8 sm:pt-7">
        {step > (tourOnly ? 3 : 0)
          ? <button type="button" onClick={back} aria-label={w.back} className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-paper-200 hover:ring-hara-500"><ChevronLeft size={22} /></button>
          : <Mark size={40} />}
        <div className="flex flex-1 items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={shown} aria-label={w.step(shown, total)}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < shown ? 'bg-hara-600' : 'bg-paper-200'}`} />
          ))}
        </div>
        <button type="button" onClick={() => { setSound((s) => !s); stopSpeaking(); }} aria-pressed={sound} aria-label={sound ? 'Mute' : 'Sound on'}
          className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-paper-200 hover:ring-hara-500">
          {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </div>

      <main key={step} className="ob-in mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-6 pt-8 sm:px-8 sm:pb-8">
        {step >= 3 && step <= 5 && <div className="mb-8"><TourArt k={TOUR[step - 3]} lang={lang} w={w} /></div>}
        {step === 0 && (
          <div className="mb-4 flex items-end gap-3">
            <FarmerFigure size={84} />
            <p className="ob-pop mb-8 rounded-2xl rounded-bl-md bg-white px-4 py-2 text-[18px] font-semibold text-hara-800 shadow-sm ring-1 ring-paper-200" style={{ animationDelay: '.3s' }}>🙏</p>
          </div>
        )}
        {step === 2 && (
          <div className="mb-4 flex items-end gap-3">
            <FarmerFigure size={72} />
            <p key={name ? 'n' : 'e'} className="ob-pop mb-6 rounded-2xl rounded-bl-md bg-white px-4 py-2 text-[17px] font-semibold text-hara-800 shadow-sm ring-1 ring-paper-200">
              {name.trim() ? `${w.welcome.split(/[!,।]/)[0]}, ${name.trim()}${lang === 'hi' ? ' जी' : ''}!` : (lang === 'en' ? 'What should I call you?' : '…?')}
            </p>
          </div>
        )}
        {step === 0 ? (
          <>
            {/* neutral: a greeting and "choose your language" in many scripts, no language assumed */}
            <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className="flex flex-wrap gap-x-3 gap-y-1 font-display text-[1.35rem] font-semibold leading-snug outline-none sm:text-[1.7rem]">
              {HELLO.map((h, i) => <span key={h} className="whitespace-nowrap" lang={['hi', 'bn', 'ta', 'te', 'pa', 'gu', 'kn', 'or', 'mr', 'en'][i]}>{h}</span>)}
            </h1>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-0.5 text-[14px] leading-relaxed text-mitti-600">{PICK.map((t) => <span key={t} className="whitespace-nowrap">{t}</span>)}</p>
          </>
        ) : (
          <>
            <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className="font-display text-[1.9rem] font-semibold leading-tight outline-none sm:text-[2.3rem]">{titleOf(step)}</h1>
            {bodyOf(step) && <p className="mt-2 text-[17px] leading-relaxed text-mitti-600">{bodyOf(step)}</p>}
          </>
        )}
        {/* the chosen language has no voice on this device: say so plainly, in that language */}
        {step > 0 && lang && support[lang]?.via === 'none' && sound && (
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-genda-100 px-3 py-2 text-[14px] text-mitti-700" role="status"><VolumeX size={16} className="mt-0.5 shrink-0" aria-hidden />{voiceWords(lang).none} {voiceWords(lang).help}</p>
        )}

        {/* 1. language */}
        {step === 0 && (
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            {LANGS.map(([code, native, en]) => {
              const sup = support[code];
              const silent = sup?.via === 'none';
              return (
                <div key={code} className={`flex items-stretch overflow-hidden rounded-2xl ring-1 transition ${lang === code ? 'bg-hara-600 text-white ring-hara-600' : 'bg-white ring-paper-200 hover:ring-hara-500'}`}>
                  <button type="button" onClick={() => { stopSpeaking(); setLang(code); put(UI_LANG, code); setTimeout(() => setStep(1), 180); }} aria-pressed={lang === code} lang={code}
                    className="min-w-0 flex-1 px-4 py-4 text-left active:scale-[.98]">
                    <span className="block text-[20px] font-semibold leading-tight">{native}</span>
                    <span className={`block text-[13px] ${lang === code ? 'text-white/80' : 'text-mitti-500'}`}>{en}</span>
                  </button>
                  <button type="button" onClick={() => preview(code)} lang={code}
                    aria-label={`${voiceWords(code).test} · ${native}${silent ? ` · ${voiceWords(code).none}` : ''}`}
                    title={silent ? voiceWords(code).none : voiceWords(code).test}
                    className={`grid w-12 shrink-0 place-items-center border-l ${lang === code ? 'border-white/20' : 'border-paper-200'} ${silent ? 'opacity-45' : 'hover:bg-hara-100/60'}`}>
                    {silent ? <VolumeX size={19} aria-hidden /> : <Volume2 size={19} aria-hidden />}
                  </button>
                </div>
              );
            })}
            <p className="col-span-2 mt-1 text-center text-[13px] text-mitti-500"><Volume2 size={13} className="mr-1 inline" aria-hidden />= listen · सुनें · শুনুন · கேளுங்கள் &nbsp; <VolumeX size={13} className="mx-1 inline" aria-hidden />= no voice on this device · इस डिवाइस पर आवाज़ नहीं</p>
            <p className="col-span-2 text-center text-[13px] text-mitti-500">+86 more languages through Wispr Flow, by optional translation (AI key) · +86 और भाषाएं, अनुवाद से</p>
          </div>
        )}

        {/* 2. who are you */}
        {step === 1 && (
          <div className="mt-6 grid gap-3">
            {ROLE_IDS.map((r, i) => (
              <button key={r} type="button" onClick={() => { say(w.roles[i][0]); pickRole(r); }}
                className={`flex items-center gap-4 rounded-3xl bg-white p-4 text-left ring-1 transition hover:-translate-y-0.5 hover:shadow-md active:scale-[.99] ${r === 'farmer' ? 'ring-2 ring-hara-500' : 'ring-paper-200'}`}>
                <Glyph icon={ROLE_ICON[r]} tone={ROLE_TONE[r]} size="lg" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[19px] font-semibold leading-tight">{w.roles[i][0]}</span>
                  <span className="mt-0.5 block text-[15px] text-mitti-500">{w.roles[i][1]}</span>
                </span>
                <ArrowRight size={20} className="shrink-0 text-mitti-500" aria-hidden />
              </button>
            ))}
          </div>
        )}

        {/* 3. sign in: name and village */}
        {step === 2 && (
          <form className="mt-6 grid gap-3" onSubmit={(e) => { e.preventDefault(); saveMe(false); }}>
            {Field({ value: name, set: setName, ph: ui.profileName, auto: 'name' })}
            {Field({ value: village, set: setVillage, ph: ui.profileVillage, auto: 'address-level2' })}
            <p className="flex items-center gap-2 text-[14px] text-mitti-500"><ShieldCheck size={16} className="text-hara-700" aria-hidden />{w.safe}</p>
            <div className="mt-auto" />
            <div className="sticky bottom-0 -mx-5 grid gap-1 bg-paper-100/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:-mx-8 sm:px-8">
            <button type="submit" className="rounded-full bg-hara-600 py-4 text-[18px] font-semibold text-white shadow-lg shadow-hara-900/10 hover:bg-hara-700">{w.next}</button>
            <button type="button" onClick={() => saveMe(true)} className="rounded-full py-3 text-[16px] font-medium text-mitti-500 hover:bg-white">{w.later}</button>
            </div>
          </form>
        )}

        {/* 4–7. the tour; the last card picks the voice */}
        {step === 6 && (
          <div role="radiogroup" aria-label={w.t4} className="mt-6 grid gap-3">
            {[[false, w.mic, w.micSub, Mic, 'hara'], [true, 'Wispr Flow', w.wisprSub, AudioLines, 'lilac']].map(([on, title, sub, Icon, tone]) => (
              <button key={String(on)} type="button" role="radio" aria-checked={wispr === on} onClick={() => { setWispr(on); say(title); }}
                className={`flex items-center gap-4 rounded-3xl p-4 text-left ring-1 transition ${wispr === on ? (on ? 'bg-lilac-600 text-white ring-lilac-600' : 'bg-hara-600 text-white ring-hara-600') : 'bg-white ring-paper-200 hover:ring-hara-500'}`}>
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${wispr === on ? 'bg-white/20' : tone === 'lilac' ? 'bg-lilac-100 text-lilac-600' : 'bg-hara-100 text-hara-700'}`}><Icon size={26} strokeWidth={1.75} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[19px] font-semibold leading-tight">{title}</span>
                  <span className={`block text-[15px] ${wispr === on ? 'text-white/85' : 'text-mitti-500'}`}>{sub}</span>
                </span>
                {wispr === on && <Check size={22} aria-hidden />}
              </button>
            ))}
          </div>
        )}

        {step >= 3 && (
          <div className="sticky bottom-0 -mx-5 mt-auto bg-paper-100/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur sm:-mx-8 sm:px-8">
            <button type="button" onClick={next} className="w-full rounded-full bg-hara-600 py-4 text-[18px] font-semibold text-white shadow-lg shadow-hara-900/10 hover:bg-hara-700">
              {step >= 6 ? w.start : w.next}
            </button>
            {step < 6 && <button type="button" onClick={() => finish()} className="mt-2 w-full rounded-full py-3 text-[16px] font-medium text-mitti-500 hover:bg-white">{w.skip}</button>}
          </div>
        )}
      </main>
     </div>
    </div>
  );
}
