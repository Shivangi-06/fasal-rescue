import { Mic, Zap, Languages, Smartphone, Users, ChevronRight } from 'lucide-react';
// "Life made easier with Wispr Flow": how dictation with Wispr Flow helps a farmer use
// Fasal Rescue, plus a button that readies the speaking bar for a dictation.
// Wispr Flow types into whichever text box has focus; the composer spots a dictated
// burst and sends it by itself, so no integration or key is needed.
import { useState } from 'react';

const W = {
  en: {
    title: 'Life made easier with Wispr Flow',
    sub: 'Speak once. Wispr Flow writes it, and Bolo Kisan sends it by itself.',
    items: [
      ['🗣️', 'Speak, don’t type', 'Hold the Wispr Flow key and talk. Your words appear in the speaking bar.'],
      ['⚡', 'Sends by itself', 'Pause for a moment and the request goes. No Send button to find.'],
      ['🌐', 'Your language', 'Hindi, Hinglish, English and many more languages.'],
      ['📱', 'Everywhere you write', 'The same habit works on your phone and laptop, in this app and others.'],
    ],
    keys: 'Windows: hold Ctrl + Win · Mac: hold fn · Phone: the Wispr Flow app',
    tryIt: 'Try it now',
    ready: 'Ready: hold the Wispr Flow key and speak',
  },
  hi: {
    title: 'Wispr Flow से ज़िंदगी आसान',
    sub: 'एक बार बोलिए। Wispr Flow लिख देगा, और बोलो किसान अपने-आप भेज देगा।',
    items: [
      ['🗣️', 'बोलिए, टाइप नहीं', 'Wispr Flow की कुंजी दबाकर बोलिए। आपके शब्द बोलने वाली पट्टी में आ जाएंगे।'],
      ['⚡', 'अपने-आप भेजे', 'ज़रा रुकिए, अनुरोध चला जाएगा। भेजें बटन ढूंढने की ज़रूरत नहीं।'],
      ['🌐', 'आपकी भाषा', 'हिंदी, हिंग्लिश, अंग्रेज़ी और कई भाषाएं।'],
      ['📱', 'हर जगह', 'फोन हो या लैपटॉप, यह ऐप हो या कोई और, एक ही आदत।'],
    ],
    keys: 'Windows: Ctrl + Win दबाकर रखें · Mac: fn दबाकर रखें · फोन: Wispr Flow ऐप',
    tryIt: 'अभी आज़माएं',
    ready: 'तैयार: Wispr Flow की कुंजी दबाकर बोलिए',
  },
  mr: {
    title: 'Wispr Flow मुळे आयुष्य सोपे',
    sub: 'एकदा बोला. Wispr Flow लिहील, आणि बोलो किसान आपोआप पाठवेल.',
    items: [
      ['🗣️', 'बोला, टाइप नको', 'Wispr Flow ची की दाबून बोला. तुमचे शब्द बोलण्याच्या पट्टीत येतील.'],
      ['⚡', 'आपोआप पाठवते', 'क्षणभर थांबा, विनंती जाईल. पाठवा बटण शोधायची गरज नाही.'],
      ['🌐', 'तुमची भाषा', 'मराठी, हिंदी, इंग्रजी आणि अनेक भाषा.'],
      ['📱', 'सगळीकडे', 'फोन असो वा लॅपटॉप, हे ॲप असो वा दुसरे, एकच सवय.'],
    ],
    keys: 'Windows: Ctrl + Win दाबून ठेवा · Mac: fn दाबून ठेवा · फोन: Wispr Flow ॲप',
    tryIt: 'आता करून पाहा',
    ready: 'तयार: Wispr Flow ची की दाबून बोला',
  },
  bn: {
    title: 'Wispr Flow-এ জীবন সহজ',
    sub: 'একবার বলুন। Wispr Flow লিখে দেবে, আর বোলো কিসান নিজেই পাঠাবে।',
    items: [
      ['🗣️', 'বলুন, টাইপ নয়', 'Wispr Flow-এর কী চেপে বলুন। আপনার কথা বলার বারে চলে আসবে।'],
      ['⚡', 'নিজেই পাঠায়', 'একটু থামুন, অনুরোধ চলে যাবে। পাঠান বোতাম খুঁজতে হবে না।'],
      ['🌐', 'আপনার ভাষা', 'বাংলা, হিন্দি, ইংরেজি আর আরও অনেক ভাষা।'],
      ['📱', 'সব জায়গায়', 'ফোন হোক বা ল্যাপটপ, এই অ্যাপ হোক বা অন্য, একই অভ্যাস।'],
    ],
    keys: 'Windows: Ctrl + Win চেপে রাখুন · Mac: fn চেপে রাখুন · ফোন: Wispr Flow অ্যাপ',
    tryIt: 'এখনই চেষ্টা করুন',
    ready: 'তৈরি: Wispr Flow-এর কী চেপে বলুন',
  },
  ta: {
    title: 'Wispr Flow உடன் வாழ்க்கை எளிது',
    sub: 'ஒரு முறை பேசுங்கள். Wispr Flow எழுதும், போலோ கிசான் தானாக அனுப்பும்.',
    items: [
      ['🗣️', 'பேசுங்கள், தட்டச்சு வேண்டாம்', 'Wispr Flow விசையை அழுத்திப் பேசுங்கள். உங்கள் சொற்கள் பேச்சுப் பட்டையில் வரும்.'],
      ['⚡', 'தானாக அனுப்பும்', 'சற்று நிறுத்தினால் கோரிக்கை போகும். அனுப்பு பொத்தான் தேவையில்லை.'],
      ['🌐', 'உங்கள் மொழி', 'தமிழ், இந்தி, ஆங்கிலம் மற்றும் பல மொழிகள்.'],
      ['📱', 'எல்லா இடத்திலும்', 'போனிலும் லேப்டாப்பிலும், இந்த ஆப்பிலும் மற்றவற்றிலும் ஒரே பழக்கம்.'],
    ],
    keys: 'Windows: Ctrl + Win அழுத்திப் பிடிக்கவும் · Mac: fn · போன்: Wispr Flow ஆப்',
    tryIt: 'இப்போதே முயலுங்கள்',
    ready: 'தயார்: Wispr Flow விசையை அழுத்திப் பேசுங்கள்',
  },
  te: {
    title: 'Wispr Flow తో జీవితం సులభం',
    sub: 'ఒక్కసారి మాట్లాడండి. Wispr Flow రాస్తుంది, బోలో కిసాన్ తనే పంపుతుంది.',
    items: [
      ['🗣️', 'మాట్లాడండి, టైప్ వద్దు', 'Wispr Flow కీ నొక్కి మాట్లాడండి. మీ మాటలు మాట్లాడే బార్‌లో వస్తాయి.'],
      ['⚡', 'తనే పంపుతుంది', 'కాస్త ఆగితే అభ్యర్థన వెళ్తుంది. పంపు బటన్ అవసరం లేదు.'],
      ['🌐', 'మీ భాష', 'తెలుగు, హిందీ, ఇంగ్లీష్ ఇంకా చాలా భాషలు.'],
      ['📱', 'ప్రతిచోటా', 'ఫోన్ అయినా ల్యాప్‌టాప్ అయినా, ఈ యాప్ అయినా వేరేది అయినా ఒకే అలవాటు.'],
    ],
    keys: 'Windows: Ctrl + Win నొక్కి పట్టుకోండి · Mac: fn · ఫోన్: Wispr Flow యాప్',
    tryIt: 'ఇప్పుడే ప్రయత్నించండి',
    ready: 'సిద్ధం: Wispr Flow కీ నొక్కి మాట్లాడండి',
  },
  kn: {
    title: 'Wispr Flow ಇಂದ ಜೀವನ ಸುಲಭ',
    sub: 'ಒಮ್ಮೆ ಮಾತನಾಡಿ. Wispr Flow ಬರೆಯುತ್ತದೆ, ಬೋಲೋ ಕಿಸಾನ್ ತಾನೇ ಕಳುಹಿಸುತ್ತದೆ.',
    items: [
      ['🗣️', 'ಮಾತನಾಡಿ, ಟೈಪ್ ಬೇಡ', 'Wispr Flow ಕೀ ಒತ್ತಿ ಮಾತನಾಡಿ. ನಿಮ್ಮ ಮಾತುಗಳು ಮಾತಿನ ಪಟ್ಟಿಯಲ್ಲಿ ಬರುತ್ತವೆ.'],
      ['⚡', 'ತಾನೇ ಕಳುಹಿಸುತ್ತದೆ', 'ಸ್ವಲ್ಪ ನಿಲ್ಲಿಸಿದರೆ ವಿನಂತಿ ಹೋಗುತ್ತದೆ. ಕಳುಹಿಸು ಬಟನ್ ಬೇಕಿಲ್ಲ.'],
      ['🌐', 'ನಿಮ್ಮ ಭಾಷೆ', 'ಕನ್ನಡ, ಹಿಂದಿ, ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಹಲವು ಭಾಷೆಗಳು.'],
      ['📱', 'ಎಲ್ಲೆಡೆ', 'ಫೋನ್ ಇರಲಿ ಲ್ಯಾಪ್‌ಟಾಪ್ ಇರಲಿ, ಈ ಆ್ಯಪ್ ಇರಲಿ ಬೇರೆ ಇರಲಿ, ಒಂದೇ ಅಭ್ಯಾಸ.'],
    ],
    keys: 'Windows: Ctrl + Win ಒತ್ತಿ ಹಿಡಿಯಿರಿ · Mac: fn · ಫೋನ್: Wispr Flow ಆ್ಯಪ್',
    tryIt: 'ಈಗಲೇ ಪ್ರಯತ್ನಿಸಿ',
    ready: 'ಸಿದ್ಧ: Wispr Flow ಕೀ ಒತ್ತಿ ಮಾತನಾಡಿ',
  },
  gu: {
    title: 'Wispr Flow થી જીવન સરળ',
    sub: 'એક વાર બોલો. Wispr Flow લખશે, અને બોલો કિસાન જાતે મોકલશે.',
    items: [
      ['🗣️', 'બોલો, ટાઇપ નહીં', 'Wispr Flow ની કી દબાવીને બોલો. તમારા શબ્દો બોલવાની પટ્ટીમાં આવશે.'],
      ['⚡', 'જાતે મોકલે', 'જરા અટકો, વિનંતી જશે. મોકલો બટન શોધવાની જરૂર નથી.'],
      ['🌐', 'તમારી ભાષા', 'ગુજરાતી, હિન્દી, અંગ્રેજી અને ઘણી ભાષાઓ.'],
      ['📱', 'દરેક જગ્યાએ', 'ફોન હોય કે લેપટોપ, આ એપ હોય કે બીજી, એક જ આદત.'],
    ],
    keys: 'Windows: Ctrl + Win દબાવી રાખો · Mac: fn · ફોન: Wispr Flow એપ',
    tryIt: 'હમણાં અજમાવો',
    ready: 'તૈયાર: Wispr Flow ની કી દબાવીને બોલો',
  },
  pa: {
    title: 'Wispr Flow ਨਾਲ ਜ਼ਿੰਦਗੀ ਸੌਖੀ',
    sub: 'ਇੱਕ ਵਾਰ ਬੋਲੋ। Wispr Flow ਲਿਖ ਦੇਵੇਗਾ, ਅਤੇ ਬੋਲੋ ਕਿਸਾਨ ਆਪੇ ਭੇਜ ਦੇਵੇਗਾ।',
    items: [
      ['🗣️', 'ਬੋਲੋ, ਟਾਈਪ ਨਹੀਂ', 'Wispr Flow ਦੀ ਕੁੰਜੀ ਦਬਾ ਕੇ ਬੋਲੋ। ਤੁਹਾਡੇ ਸ਼ਬਦ ਬੋਲਣ ਵਾਲੀ ਪੱਟੀ ਵਿੱਚ ਆ ਜਾਣਗੇ।'],
      ['⚡', 'ਆਪੇ ਭੇਜੇ', 'ਜ਼ਰਾ ਰੁਕੋ, ਬੇਨਤੀ ਚਲੀ ਜਾਵੇਗੀ। ਭੇਜੋ ਬਟਨ ਲੱਭਣ ਦੀ ਲੋੜ ਨਹੀਂ।'],
      ['🌐', 'ਤੁਹਾਡੀ ਭਾਸ਼ਾ', 'ਪੰਜਾਬੀ, ਹਿੰਦੀ, ਅੰਗਰੇਜ਼ੀ ਅਤੇ ਕਈ ਭਾਸ਼ਾਵਾਂ।'],
      ['📱', 'ਹਰ ਥਾਂ', 'ਫ਼ੋਨ ਹੋਵੇ ਜਾਂ ਲੈਪਟਾਪ, ਇਹ ਐਪ ਹੋਵੇ ਜਾਂ ਕੋਈ ਹੋਰ, ਇੱਕੋ ਆਦਤ।'],
    ],
    keys: 'Windows: Ctrl + Win ਦਬਾ ਕੇ ਰੱਖੋ · Mac: fn · ਫ਼ੋਨ: Wispr Flow ਐਪ',
    tryIt: 'ਹੁਣੇ ਅਜ਼ਮਾਓ',
    ready: 'ਤਿਆਰ: Wispr Flow ਦੀ ਕੁੰਜੀ ਦਬਾ ਕੇ ਬੋਲੋ',
  },
  or: {
    title: 'Wispr Flow ରେ ଜୀବନ ସହଜ',
    sub: 'ଥରେ କୁହନ୍ତୁ। Wispr Flow ଲେଖିଦେବ, ଆଉ ବୋଲୋ କିସାନ ନିଜେ ପଠାଇଦେବ।',
    items: [
      ['🗣️', 'କୁହନ୍ତୁ, ଟାଇପ୍ ନୁହେଁ', 'Wispr Flow କି ଦବାଇ କୁହନ୍ତୁ। ଆପଣଙ୍କ କଥା କହିବା ପଟିରେ ଆସିଯିବ।'],
      ['⚡', 'ନିଜେ ପଠାଏ', 'ଟିକେ ରୁହନ୍ତୁ, ଅନୁରୋଧ ଚାଲିଯିବ। ପଠାନ୍ତୁ ବଟନ୍ ଖୋଜିବା ଦରକାର ନାହିଁ।'],
      ['🌐', 'ଆପଣଙ୍କ ଭାଷା', 'ଓଡ଼ିଆ, ହିନ୍ଦୀ, ଇଂରାଜୀ ଓ ଆହୁରି ଅନେକ ଭାଷା।'],
      ['📱', 'ସବୁଠି', 'ଫୋନ୍ ହେଉ କି ଲାପଟପ୍, ଏହି ଆପ୍ ହେଉ କି ଅନ୍ୟ, ଗୋଟିଏ ଅଭ୍ୟାସ।'],
    ],
    keys: 'Windows: Ctrl + Win ଦବାଇ ରଖନ୍ତୁ · Mac: fn · ଫୋନ୍: Wispr Flow ଆପ୍',
    tryIt: 'ଏବେ ଚେଷ୍ଟା କରନ୍ତୁ',
    ready: 'ପ୍ରସ୍ତୁତ: Wispr Flow କି ଦବାଇ କୁହନ୍ତୁ',
  },
};

const MITRA = {
  en: ['Kisan Mitra desk', "Helping many farmers? Say all their needs in one go, and get one booking per farmer."],
  hi: ['किसान मित्र डेस्क', 'कई किसानों की मदद करते हैं? सबकी ज़रूरत एक साथ बोलिए, हर किसान की अलग बुकिंग पाइए।'],
};

export default function WisprFlow({ lang }) {
  const w = W[lang] || W.en;
  const [ready, setReady] = useState(false);

  const tryIt = () => {
    const box = document.getElementById('say');
    if (box) {
      box.focus();
      setReady(true);
      setTimeout(() => setReady(false), 6000);
    }
  };

  return (
    <section className="mx-auto mt-10 max-w-4xl rounded-[32px] bg-mitti-700 p-6 text-white sm:p-8" aria-labelledby="wispr-title">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <h2 id="wispr-title" className="font-display text-2xl text-white sm:text-3xl">{w.title}</h2>
          <p className="mt-1 text-[16px] text-paper-200">{w.sub}</p>
        </div>
        <button
          type="button"
          onClick={tryIt}
          className="shrink-0 rounded-full bg-genda-500 px-5 py-3 text-[16px] font-semibold text-mitti-700 transition hover:brightness-105 active:scale-95"
        >
          {w.tryIt}
        </button>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {w.items.map(([, title, desc], k) => {
          const Icon = [Mic, Zap, Languages, Smartphone][k] || Mic;
          return (
          <div key={title} className="rounded-[22px] bg-white/10 p-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-genda-400" aria-hidden><Icon size={18} strokeWidth={1.75} /></span>
            <p className="mt-2 text-[16px] font-semibold leading-snug">{title}</p>
            <p className="mt-1 text-[14px] leading-snug text-paper-200">{desc}</p>
          </div>
          );
        })}
      </div>
      <p className="mt-5 text-[14px] text-paper-200" aria-live="polite">
        {ready ? <span className="font-semibold text-genda-500">✓ {w.ready}</span> : w.keys}
      </p>
      <a href="/?role=mitra" className="mt-4 flex items-center gap-3 rounded-[22px] bg-white/10 p-4 transition hover:bg-white/15">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-genda-400" aria-hidden><Users size={20} strokeWidth={1.75} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold">{MITRA[lang]?.[0] || MITRA.en[0]}</span>
          <span className="block text-[14px] text-paper-200">{MITRA[lang]?.[1] || MITRA.en[1]}</span>
        </span>
        <ChevronRight size={18} aria-hidden />
      </a>
    </section>
  );
}
