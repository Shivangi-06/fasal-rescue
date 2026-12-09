// Copy the photo reader (Tesseract) and its Hindi + English packs into public/tess,
// so reading a photo works without internet (other languages load from the CDN).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const nm = (...p) => path.join(root, 'node_modules', ...p);
const out = path.join(root, 'public', 'tess');
fs.mkdirSync(path.join(out, 'lang'), { recursive: true });
const copy = (from, to) => fs.copyFileSync(from, path.join(out, to));
copy(nm('tesseract.js', 'dist', 'worker.min.js'), 'worker.min.js');
for (const f of ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.js', 'tesseract-core-simd-lstm.js']) {
  if (fs.existsSync(nm('tesseract.js-core', f))) copy(nm('tesseract.js-core', f), f);
}
for (const l of ['hin', 'eng']) copy(nm('@tesseract.js-data', l, '4.0.0_best_int', `${l}.traineddata.gz`), path.join('lang', `${l}.traineddata.gz`));
console.log('[ocr] reader copied to public/tess');
