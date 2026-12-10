// Calm line icons for the app's own buttons and tiles (content pictures in lessons stay emoji).
import {
  Wheat, Landmark, ShieldCheck, FilePenLine, NotebookPen, ShieldAlert, HeartPulse, GraduationCap, BookOpenText,
  Camera, MessageCircleQuestion, CloudHail, MessageSquareWarning, Scale, Banknote, Languages, Sprout, Tractor, Users,
  Hash, Type, SprayCan, LockKeyhole, Wallet, Carrot, Building2, Stethoscope, MessagesSquare,
} from 'lucide-react';

export const SECTION_ICON = {
  rescue: Wheat, yojana: Landmark, claim: ShieldCheck, arzi: FilePenLine, khata: NotebookPen, dhokha: ShieldAlert,
  sehat: HeartPulse, seekho: GraduationCap, padho: BookOpenText, photo: Camera, ask: MessageCircleQuestion,
};
export const LESSON_ICON = { ginti: Hash, akshar: Type, spray: SprayCan, bima: ShieldCheck, fraud: LockKeyhole, pmkisan: Wallet, yojana: Landmark };
export const UNIT_ICON = { crops: Carrot, farm: Sprout, market: Scale, bank: Banknote, office: Building2, doctor: Stethoscope, talk: MessagesSquare };
export const ROLE_ICON = { farmer: Sprout, provider: Tractor, mitra: Users };
export const TRY_ICON = { hail: CloudHail, msg: MessageSquareWarning, price: Scale, kist: Banknote, khata: NotebookPen, yojana: Landmark, english: Languages, snake: HeartPulse };

/** A line icon in a soft tinted circle. */
export function Glyph({ icon: Icon, tone = 'hara', size = 'md', className = '' }) {
  if (!Icon) return null;
  const box = { sm: 'h-8 w-8', md: 'h-11 w-11', lg: 'h-14 w-14' }[size];
  const px = { sm: 16, md: 22, lg: 28 }[size];
  const tint = {
    hara: 'bg-hara-100 text-hara-700', genda: 'bg-genda-100 text-genda-600', kumkum: 'bg-kumkum-100 text-kumkum-600',
    sky: 'bg-sky-100 text-sky-700', lilac: 'bg-lilac-100 text-lilac-600', paper: 'bg-paper-100 text-mitti-600', blush: 'bg-blush-100 text-kumkum-600',
  }[tone];
  return <span className={`grid shrink-0 place-items-center rounded-2xl ${box} ${tint} ${className}`} aria-hidden><Icon size={px} strokeWidth={1.75} /></span>;
}
