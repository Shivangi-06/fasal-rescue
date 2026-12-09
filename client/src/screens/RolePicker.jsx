// "Who are you?" — the one door into Fasal Rescue. Big pictures, spoken labels,
// nothing to read.
import Mark from '../components/Mark.jsx';

const CHOICES = [
  { id: 'farmer', icon: '🧑‍🌾', hi: ['मैं किसान हूं', 'फसल बचानी है, सवाल पूछना है, कोई भी काम'], en: ["I'm a farmer", 'Save my harvest, ask anything, get things done'], bg: 'bg-hara-100', big: true },
  { id: 'provider', icon: '🚜', hi: ['मशीन या मज़दूर वाला', 'काम लेना है, कमाई करनी है'], en: ['Machine or labour provider', 'Get jobs, earn money'], bg: 'bg-genda-100' },
  { id: 'mitra', icon: '🗣️', hi: ['किसान मित्र', 'कई किसानों की मदद करता हूं'], en: ['Kisan Mitra', 'I help many farmers'], bg: 'bg-lilac-100' },
];

function speak(text) {
  try {
    window.speechSynthesis?.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'hi-IN';
    window.speechSynthesis?.speak(u);
  } catch { /* no speech */ }
}

export default function RolePicker({ onPick }) {
  return (
    <div className="min-h-screen bg-paper-100 px-5 py-8 text-mitti-700">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center gap-3">
          <Mark size={44} />
          <p className="text-2xl font-bold">Fasal Rescue</p>
        </div>
        <h1 className="mt-10 font-display text-5xl font-bold leading-tight tracking-tight sm:text-6xl">आप कौन हैं?</h1>
        <p className="mt-1 text-xl text-mitti-500">Who are you? · तस्वीर दबाइए</p>
        <div className="mt-8 grid gap-4">
          {CHOICES.map((c) => (
            <button key={c.id} type="button" onClick={() => { speak(c.hi[0]); onPick(c.id); }}
              className={`flex items-center gap-5 rounded-[32px] p-5 text-left shadow-sm ring-1 ring-paper-200 transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[.99] sm:p-6 ${c.bg} ${c.big ? 'min-h-[9.5rem]' : 'min-h-[7.5rem]'}`}>
              <span className={`shrink-0 leading-none ${c.big ? 'text-7xl' : 'text-6xl'}`} aria-hidden>{c.icon}</span>
              <span className="min-w-0">
                <span className={`block font-bold leading-tight ${c.big ? 'text-3xl' : 'text-2xl'}`}>{c.hi[0]}</span>
                <span className="mt-1 block text-[17px] text-mitti-600">{c.hi[1]}</span>
                <span className="mt-1 block text-[14px] text-mitti-500">{c.en[0]} · {c.en[1]}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
