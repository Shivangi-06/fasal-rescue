// Optional keys from .env, and the bundled walk-in clips (one per fixed sentence, per language).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseEnv, loadEnv } from '../src/env.js';
import { staticLines } from '../../scripts/pregen-audio.mjs';
import { clipKey } from '../../client/src/clipKey.js';
import { stepLine, previewLine, LANGS } from '../../client/src/screens/welcomeWords.js';

test('.env parsing: comments, quotes, export, empty values', () => {
  const e = parseEnv('# c\nA=1\nexport B="two words"\nC=\'x\'\nD=val # note\nE=\n bad line\n');
  assert.deepEqual(e, { A: '1', B: 'two words', C: 'x', D: 'val', E: '' });
});

test('.env loading never overrides the environment and returns names only', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-env-'));
  const f = path.join(dir, '.env');
  fs.writeFileSync(f, 'SARVAM_API_KEY=secret-1\nKEEP=from-file\nEMPTY=\n');
  const env = { KEEP: 'from-shell' };
  const set = loadEnv([f, path.join(dir, 'missing')], env);
  assert.deepEqual(set, ['SARVAM_API_KEY']);
  assert.equal(env.SARVAM_API_KEY, 'secret-1');
  assert.equal(env.KEEP, 'from-shell');
  assert.equal('EMPTY' in env, false);
});

test('clip keys are stable and language-specific', () => {
  assert.equal(clipKey('bn', 'নমস্কার'), clipKey('bn', '  নমস্কার '));
  assert.notEqual(clipKey('bn', 'নমস্কার'), clipKey('hi', 'নমস্কার'));
  assert.match(clipKey('or', 'ନମସ୍କାର'), /^or-[0-9a-f]{8}$/);
});

test('every language has its own preview and walk-in sentences, in its own script', () => {
  const lines = staticLines();
  const SCRIPT = { hi: /[ऀ-ॣ]/, mr: /[ऀ-ॣ]/, bn: /[ঀ-৿]/, ta: /[஀-௿]/, te: /[ఀ-౿]/, kn: /[ಀ-೿]/, gu: /[઀-૿]/, pa: /[਀-੿]/, or: /[଀-୿]/, en: /[A-Za-z]/ };
  for (const [code] of LANGS) {
    const mine = lines.filter((l) => l.lang === code);
    assert.ok(mine.length >= 10, `${code}: ${mine.length} sentences`);
    for (const l of mine) assert.match(l.text, SCRIPT[code], `${code}: "${l.text.slice(0, 30)}"`);
    assert.ok(mine.some((l) => l.text === previewLine(code)), `${code} preview`);
    for (let s = 1; s < 7; s += 1) assert.ok(mine.some((l) => l.text === stepLine(code, s)), `${code} step ${s}`);
  }
  assert.equal(stepLine('bn', 0), '', 'the language screen says nothing by itself');
  assert.equal(new Set(lines.map((l) => clipKey(l.lang, l.text))).size, lines.length, 'no key collisions');
});
