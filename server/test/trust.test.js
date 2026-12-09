import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { impactSummary, isDeleteRequest } from '../src/impact.js';

const start = (opts = {}) => {
  const srv = createApp({ svc: { fetch: null, ai: null, wispr: null }, ...opts }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, p, body) => {
    const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, headers: r.headers, body: await r.json().catch(() => null) };
  };
  return { srv, call };
};

test('"delete my data" is understood in Hindi, Hinglish and English', () => {
  assert.ok(isDeleteRequest('मेरा डेटा मिटाओ'));
  assert.ok(isDeleteRequest('मेरी सारी जानकारी हटा दो'));
  assert.ok(isDeleteRequest('mera data delete karo'));
  assert.ok(isDeleteRequest('Please delete my data'));
  assert.ok(!isDeleteRequest('मेरा गेहूं खराब हो गया'));
});

test('impact numbers come from sessions, with no personal details', () => {
  const sessions = [
    { lang: 'hi', booking: { id: 'b' }, request: { farmSize: { acres: 3 } }, transcript: [
      { role: 'user', text: 'Ramesh, Kanke, harvester chahiye', via: 'wispr' },
      { role: 'assistant', card: { type: 'claim', hoursLeft: 40 }, mode: 'claim' },
      { role: 'assistant', card: { type: 'bill', short: 600 } },
      { role: 'assistant', card: { type: 'daam', loss: 1400 } },
      { role: 'assistant', card: { type: 'dhokha', level: 'red' } },
      { role: 'assistant', card: { type: 'sehat', call: '108' } },
    ] },
    { lang: 'ta', transcript: [{ role: 'user', text: 'hello' }] },
    { lang: 'hi', transcript: [{ role: 'assistant', text: 'welcome only' }] },
  ];
  const m = impactSummary(sessions);
  assert.equal(m.farmers, 2);
  assert.equal(m.rescues, 1);
  assert.equal(m.acres, 3);
  assert.equal(m.claims, 1);
  assert.equal(m.claimsInTime, 1);
  assert.equal(m.rupees, 2000);
  assert.equal(m.fraud, 1);
  assert.equal(m.health108, 1);
  assert.equal(m.wisprShare, 50);
  assert.deepEqual(m.languages, { hi: 1, ta: 1 });
  const json = JSON.stringify(m);
  assert.ok(!json.includes('Ramesh') && !json.includes('Kanke'));
});

test('security headers, impact route, delete by API and by voice', async () => {
  const { srv, call } = start();
  try {
    const h = await call('GET', '/api/impact');
    assert.equal(h.status, 200);
    assert.equal(h.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(h.headers.get('referrer-policy'));
    assert.ok(h.body.definitions.rupees);

    const a = (await call('POST', '/api/sessions', { lang: 'hi' })).body;
    await call('POST', `/api/sessions/${a.id}/messages`, { text: 'do quintal dhaan 4000 mein becha' });
    assert.equal((await call('GET', '/api/impact')).body.farmers, 1);
    const del = await call('DELETE', `/api/sessions/${a.id}`);
    assert.equal(del.body.deleted, true);
    assert.equal((await call('GET', `/api/sessions/${a.id}`)).status, 404);

    const b = (await call('POST', '/api/sessions', { lang: 'hi' })).body;
    const v = await call('POST', `/api/sessions/${b.id}/messages`, { text: 'मेरा डेटा मिटाओ' });
    assert.equal(v.body.deleted, true);
    assert.match(v.body.reply, /मिटा/);
    assert.equal((await call('GET', `/api/sessions/${b.id}`)).status, 404);
  } finally {
    srv.close();
  }
});

test('one phone cannot flood the server', async () => {
  const { srv, call } = start({ rateLimit: 3 });
  try {
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await call('POST', '/api/sessions', {})).status);
    assert.deepEqual(codes, [201, 201, 201, 429, 429]);
    assert.equal((await call('GET', '/api/impact')).status, 200); // reading is never blocked
  } finally {
    srv.close();
  }
});
