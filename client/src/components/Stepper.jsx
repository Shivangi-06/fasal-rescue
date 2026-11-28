const ORDER = ['home', 'assess', 'matching', 'plan', 'track'];

export default function Stepper({ screen, t }) {
  const current = ORDER.indexOf(screen);
  return (
    <nav aria-label="Progress" className="px-4 py-4 md:px-6">
      <ol className="flex items-center gap-1.5">
        {t.howItWorks.map((s, i) => (
          <li key={i} className="flex flex-1 flex-col gap-1">
            <div className={`h-1.5 rounded-full transition-colors ${i <= current ? 'bg-forest-600' : 'bg-cream-200'}`} />
            <span className={`hidden truncate text-xs sm:block ${i === current ? 'font-bold text-forest-800' : 'text-earth-700/70'}`}>{s}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
