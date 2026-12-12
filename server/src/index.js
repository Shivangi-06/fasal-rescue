import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './env.js';

const loaded = loadEnv(); // optional keys from server/.env; must run before the app reads them
const { createApp } = await import('./app.js');

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const STATIC_DIR = path.resolve(process.env.STATIC_DIR || path.join(here, '..', '..', 'client', 'dist'));
const STORE_FILE = process.env.SESSION_STORE_FILE || path.join(here, '..', 'runtime', 'sessions.json');

const app = createApp({ storeFile: STORE_FILE, staticDir: STATIC_DIR });
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Bolo Kisan running on http://localhost:${PORT} (no API keys required)`);
  if (loaded.length) console.log(`Optional keys read from .env: ${loaded.filter((k) => /KEY|TOKEN|SECRET/.test(k)).join(', ') || 'none'} (values not shown)`);
});
