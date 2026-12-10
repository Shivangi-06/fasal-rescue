// A thin line at the very top of every page: what this was built with and for.
import { BRAND } from './brand.js';

export default function BuiltWith() {
  return (
    <div className="relative z-[60] flex items-center justify-center gap-2 border-b border-paper-200 bg-white/80 px-3 py-1.5 text-[12px] text-mitti-500 backdrop-blur">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lilac-600" aria-hidden />
      <span className="truncate">
        <span className="font-semibold text-mitti-700">{BRAND.en}</span> · Built with <span className="font-semibold text-lilac-600">Wispr Flow</span>
        <span className="hidden sm:inline"> · India Runs on Voice</span> · <span className="font-semibold text-hara-700">#BuildForBharat</span>
      </span>
    </div>
  );
}
