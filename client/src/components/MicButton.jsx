export default function MicButton({ listening, onClick, size = 'lg', label, disabled }) {
  const dim = size === 'xl' ? 'h-36 w-36 text-6xl' : size === 'lg' ? 'h-20 w-20 text-4xl' : 'h-14 w-14 text-2xl';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={listening}
      className={`relative grid shrink-0 place-items-center rounded-full ${dim} text-cream-50 shadow-xl transition active:scale-95 disabled:opacity-50 ${
        listening ? 'bg-alert-600 shadow-alert-600/30' : 'bg-forest-700 shadow-forest-900/30 hover:bg-forest-600'
      }`}
    >
      {listening && (
        <>
          <span className="pulse-ring absolute inset-0 rounded-full bg-alert-600" aria-hidden />
          <span className="pulse-ring delay absolute inset-0 rounded-full bg-alert-600" aria-hidden />
        </>
      )}
      <span className="relative" aria-hidden>
        {listening ? (
          <span className="eq inline-flex items-end"><span /><span /><span /><span /></span>
        ) : (
          <svg viewBox="0 0 24 24" className="h-[1em] w-[1em]" fill="currentColor"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
        )}
      </span>
    </button>
  );
}
