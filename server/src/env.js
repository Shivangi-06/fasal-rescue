// Read optional keys from server/.env (or the repo's .env) when started with `npm start`.
// Docker Compose passes them itself. Values already in the environment always win.
// Nothing is printed: key values never reach the console or the browser.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ENV_FILES = [path.join(here, '..', '.env'), path.join(here, '..', '..', '.env')];

export function parseEnv(text) {
  const out = {};
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    out[m[1]] = v;
  }
  return out;
}

/** Load the first .env files found; returns the names (not values) that were set. */
export function loadEnv(files = ENV_FILES, env = process.env) {
  const set = [];
  for (const f of files) {
    let text;
    try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
    for (const [k, v] of Object.entries(parseEnv(text))) {
      if (env[k] === undefined && v !== '') { env[k] = v; set.push(k); }
    }
  }
  return set;
}
