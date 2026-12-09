import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ProviderApp from './screens/ProviderApp.jsx';
import MitraDesk from './screens/MitraDesk.jsx';
import Story from './screens/Story.jsx';
import QrPage from './screens/QrPage.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {(() => {
      const path = window.location.pathname;
      if (path.startsWith('/provider')) return <ProviderApp />;
      if (path.startsWith('/mitra')) return <MitraDesk />;
      if (path.startsWith('/story')) return <Story />;
      if (path.startsWith('/qr')) return <QrPage />;
      return <App />;
    })()}
  </StrictMode>,
);
