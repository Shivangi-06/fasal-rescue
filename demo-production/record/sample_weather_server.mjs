// Recording-only server: the real app, with a SAMPLE Open-Meteo forecast because the recording
// sandbox has no internet. The video labels this. The app itself always uses live Open-Meteo.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { createApp } = await import(path.join(here, '../../server/src/app.js'));
const today = new Date();
const day = (n) => new Date(today.getTime() + n * 864e5).toISOString().slice(0, 10);
const SAMPLE = { daily: { time: [day(0), day(1), day(2)], precipitation_sum: [1.2, 38.5, 6.0], precipitation_probability_max: [35, 90, 55], temperature_2m_max: [27, 23, 25] } };
const fakeFetch = async (url) => {
  if (String(url).includes('api.open-meteo.com/v1/forecast')) return new Response(JSON.stringify(SAMPLE), { headers: { 'content-type': 'application/json' } });
  throw new Error('offline');
};
const app = createApp({ storeFile: process.env.SESSION_STORE_FILE, staticDir: path.join(here, '../../client/dist'), svc: { fetch: fakeFetch, ai: null, wispr: null, tts: null } });
app.listen(Number(process.env.PORT) || 3401, () => console.log('recording server (sample weather) on', process.env.PORT || 3401));
