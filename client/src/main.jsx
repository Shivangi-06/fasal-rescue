import { StrictMode, Suspense, lazy, useState } from 'react';
import { createRoot } from 'react-dom/client';
import RolePicker from './screens/RolePicker.jsx';
import Welcome, { isOnboarded } from './screens/Welcome.jsx';
import BuiltWith from './ui/BuiltWith.jsx';
// each screen loads only when opened, so a farmer's phone downloads less on a weak network
const App = lazy(() => import('./App.jsx'));
const ProviderApp = lazy(() => import('./screens/ProviderApp.jsx'));
const MitraDesk = lazy(() => import('./screens/MitraDesk.jsx'));
const Story = lazy(() => import('./screens/Story.jsx'));
const QrPage = lazy(() => import('./screens/QrPage.jsx'));
const Impact = lazy(() => import('./screens/Impact.jsx'));
import { getRole, saveRole, roleFromUrl } from './roles.js';
import { logout, wantsFreshStart } from './logout.js';
import './index.css';

// One app at one address. Farmers, machine/labour providers and Kisan Mitras all
// open "/", pick who they are once, and can switch from the header.
// /story and /qr are presentation pages for the stage, not part of the app.
function OneApp() {
  // a demo link: start clean at the login screen
  if (wantsFreshStart() && !window.__freshDone) { window.__freshDone = true; logout(); window.history.replaceState(null, '', '/'); }
  const [role, setRole] = useState(() => {
    const fromUrl = roleFromUrl();
    if (fromUrl.role && fromUrl.save) saveRole(fromUrl.role);
    // keep the address simple; the farmer screen still needs ?session= to open that rescue
    const keep = new URLSearchParams(window.location.search).get('session');
    if (!new URLSearchParams(window.location.search).has('tour') && (window.location.pathname !== '/' || (window.location.search && !keep))) window.history.replaceState(null, '', keep ? `/?session=${keep}` : '/');
    return fromUrl.role || getRole();
  });
  // first run: language, who you are, name and village, then a short spoken tour
  const [welcome, setWelcome] = useState(() => (!role && !isOnboarded() ? 'full' : new URLSearchParams(window.location.search).has('tour') ? 'tour' : null));
  const pick = (r) => { saveRole(r); setRole(r); window.scrollTo(0, 0); };
  const switchRole = () => { saveRole(null); setRole(null); window.scrollTo(0, 0); };
  const signOut = () => { logout(); setRole(null); setWelcome('full'); window.scrollTo(0, 0); };
  if (welcome) {
    return <Welcome tourOnly={welcome === 'tour'} onDone={(r) => { setWelcome(null); window.history.replaceState(null, '', '/'); pick(role && welcome === 'tour' ? role : r); }} />;
  }
  if (!role) return <RolePicker onPick={pick} />;
  if (role === 'provider') return <ProviderApp onSwitchRole={signOut} />;
  if (role === 'mitra') return <MitraDesk onSwitchRole={signOut} />;
  return <App onSwitchRole={switchRole} onLogout={signOut} />;
}

function Loading() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper-100" role="status" aria-label="Loading">
      <div className="eq text-hara-600"><span /><span /><span /><span /></div>
    </div>
  );
}

const path = window.location.pathname;
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BuiltWith />
    <Suspense fallback={<Loading />}>
      {path.startsWith('/story') ? <Story /> : path.startsWith('/qr') ? <QrPage /> : path.startsWith('/impact') ? <Impact /> : <OneApp />}
    </Suspense>
  </StrictMode>,
);
