// The farmer shell's own words: navigation in all 10 languages, screen text in Hindi and English.
export const NAV = {
  hi: ['होम', 'मेरे काम', 'कैमरा', 'प्रोफ़ाइल'], en: ['Home', 'My Tasks', 'Camera', 'Profile'],
  bn: ['হোম', 'আমার কাজ', 'ক্যামেরা', 'প্রোফাইল'], mr: ['होम', 'माझी कामे', 'कॅमेरा', 'प्रोफाइल'],
  te: ['హోమ్', 'నా పనులు', 'కెమెరా', 'ప్రొఫైల్'], ta: ['முகப்பு', 'என் வேலைகள்', 'கேமரா', 'சுயவிவரம்'],
  gu: ['હોમ', 'મારાં કામ', 'કૅમેરા', 'પ્રોફાઇલ'], kn: ['ಮುಖಪುಟ', 'ನನ್ನ ಕೆಲಸ', 'ಕ್ಯಾಮೆರಾ', 'ಪ್ರೊಫೈಲ್'],
  pa: ['ਹੋਮ', 'ਮੇਰੇ ਕੰਮ', 'ਕੈਮਰਾ', 'ਪ੍ਰੋਫਾਈਲ'], or: ['ହୋମ', 'ମୋ କାମ', 'କ୍ୟାମେରା', 'ପ୍ରୋଫାଇଲ'],
};
export const nav = (lang) => NAV[lang] || NAV.hi;

const W = {
  hi: {
    tasksTitle: 'मेरे काम', active: 'चालू अनुरोध', none: 'अभी कोई बचाव अनुरोध चालू नहीं है।', ask: 'बोलकर मदद मांगें', open: 'खोलें',
    stage: { collecting: 'जानकारी दे रहे हैं', review: 'पक्का करना बाकी है', plan: 'योजना तैयार, पुष्टि बाकी', booked: 'बुक हो गया' },
    recent: 'हाल की बातचीत', noRecent: 'अभी तक कोई सवाल नहीं पूछा।', you: 'आपने पूछा', replay: 'फिर सुनें', fresh: 'नया अनुरोध शुरू करें',
    demo: 'डेमो: प्रदाता, दाम और बुकिंग सिम्युलेटेड हैं। कोई असली बुकिंग नहीं होती।',
    profileTitle: 'प्रोफ़ाइल', name: 'नाम', village: 'गांव या शहर', save: 'सहेजें', saved: 'सहेज लिया', lang: 'भाषा', voice: 'आप कैसे बोलेंगे?',
    mic: 'माइक', wispr: 'Wispr Flow', kit: 'Wispr Flow किट', tour: 'ऐप कैसे चलाएं? गाइड देखें', story: 'कहानी: एक दिन कांके में',
    role: 'भूमिका बदलें', forget: 'मेरा डेटा मिटाओ', forgetSure: 'आपकी बातचीत सर्वर से मिट जाएगी। पक्का?', yes: 'हां, मिटाओ', no: 'रहने दें', forgotten: 'आपका डेटा मिटा दिया गया।',
    logout: 'लॉग आउट', guest: 'मेहमान किसान', privacy: 'हम आपकी आवाज़ सेव नहीं करते (बोली को लिखने का काम ब्राउज़र या Wispr Flow करता है)। लिखी बात और फ़ोटो का छोटा प्रीव्यू रहता है, "मेरा डेटा मिटाओ" से सब मिट जाता है।',
  },
  en: {
    tasksTitle: 'My Tasks', active: 'Running request', none: 'No rescue request is running.', ask: 'Ask for help by voice', open: 'Open',
    stage: { collecting: 'Giving details', review: 'Waiting for your confirmation', plan: 'Plan ready, confirm to book', booked: 'Booked' },
    recent: 'Recent conversations', noRecent: 'No questions asked yet.', you: 'You asked', replay: 'Listen again', fresh: 'Start a new request',
    demo: 'Demo: providers, prices and bookings are simulated. No real booking is made.',
    profileTitle: 'Profile', name: 'Name', village: 'Village or town', save: 'Save', saved: 'Saved', lang: 'Language', voice: 'How will you speak?',
    mic: 'Mic', wispr: 'Wispr Flow', kit: 'Wispr Flow kit', tour: 'How to use the app', story: 'Story: a day in Kanke',
    role: 'Switch role', forget: 'Delete my data', forgetSure: 'Your conversation will be deleted from the server. Sure?', yes: 'Yes, delete', no: 'Cancel', forgotten: 'Your data was deleted.',
    logout: 'Log out', guest: 'Guest farmer', privacy: 'We never save your voice (your browser or Wispr Flow turns speech into text). The text and small photo previews are kept until you say "delete my data".',
  },
};
export const words = (lang) => W[lang === 'en' ? 'en' : 'hi'];
