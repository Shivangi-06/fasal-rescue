import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ProviderApp from './screens/ProviderApp.jsx';
import MitraDesk from './screens/MitraDesk.jsx';
import RolePicker from './screens/RolePicker.jsx';
import Story from './screens/Story.jsx';
import QrPage from './screens/QrPage.jsx';
import Impact from './screens/Impact.jsx';
import { getRole, saveRole, roleFromUrl } from './roles.js';
import './index.css';

// One app at one address. Farmers, machine/labour providers and Kisan Mitras all
// open "/", pick who they are once, and can switch from the header.
// /story and /qr are presentation pages for the stage, not part of the app.
function OneApp() {
  const [role, setRole] = useState(() => {
    const fromUrl = roleFromUrl();
    if (fromUrl.role && fromUrl.save) saveRole(fromUrl.role);
    // keep the address simple; the farmer screen still needs ?session= to open that rescue
    const keep = new URLSearchParams(window.location.search).get('session');
    if (window.location.pathname !== '/' || (window.location.search && !keep)) window.history.replaceState(null, '', keep ? `/?session=${keep}` : '/');
    return fromUrl.role || getRole();
  });
  const pick = (r) => { saveRole(r); setRole(r); window.scrollTo(0, 0); };
  const switchRole = () => { saveRole(null); setRole(null); window.scrollTo(0, 0); };
  if (!role) return <RolePicker onPick={pick} />;
  if (role === 'provider') return <ProviderApp onSwitchRole={switchRole} />;
  if (role === 'mitra') return <MitraDesk onSwitchRole={switchRole} />;
  return <App onSwitchRole={switchRole} />;
}

const path = window.location.pathname;
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {path.startsWith('/story') ? <Story /> : path.startsWith('/qr') ? <QrPage /> : path.startsWith('/impact') ? <Impact /> : <OneApp />}
  </StrictMode>,
);
