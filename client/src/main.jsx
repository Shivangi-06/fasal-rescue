import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ProviderApp from './screens/ProviderApp.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {window.location.pathname.startsWith('/provider') ? <ProviderApp /> : <App />}
  </StrictMode>,
);
