import { stopSpeaking } from './speech.js';
// Log out: forget who is signed in on this device and go back to the first screen.
// The farmer's conversation stays on the server until it expires (3 days) or he says "मेरा डेटा मिटाओ".
const KEYS = ['fr:profile', 'fr:profile-skip', 'fr:role', 'fr:onboarded', 'fr:ui-lang', 'fr:wispr-mode', 'fr:wispr-count', 'fr:partner', 'fr:learn', 'fr:lang', 'fr:voice-rate', 'fr:voice-on', 'fasal-rescue-session'];

export function logout() {
  try { for (const k of KEYS) localStorage.removeItem(k); } catch { /* private mode */ }
  stopSpeaking();
}

/** /start (or ?start) opens the app at the login screen, for a demo on any device. */
export function wantsFreshStart() {
  const { pathname, search } = window.location;
  return pathname.startsWith('/start') || new URLSearchParams(search).has('start');
}
