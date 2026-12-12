import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, loadDb } from '../src/app.js';
import { buildPlan } from '../src/matcher.js';

const db = loadDb();
const REQ = 'कल बारिश है, दो एकड़ गेहूं, हार्वेस्टर चाहिए, गांव कांके, कल तक';

async function withApp(fn) {
  const app = createApp({ svc: { fetch: null, ai: null, wispr: null } });
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const j = (p, b, m = b ? 'POST' : 'GET') => fetch(base + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then((r) => r.json());
  const farmer = async (lines) => {
    const s = await j('/api/sessions', { lang: 'hi' });
    let r = null;
    for (const t of lines) r = await j(`/api/sessions/${s.id}/messages`, { text: t });
    return { id: s.id, r };
  };
  const say = (id, text) => j(`/api/sessions/${id}/messages`, { text });
  try { await fn({ j, farmer, say }); } finally { server.close(); }
}

test('every chosen provider carries the reasons it was chosen', () => {
  const plan = buildPlan({ crop: 'wheat', village: 'kanke', farmSize: { acres: 2 }, machinery: ['harvester'], labour: 4, deadline: { hours: 24 } }, db);
  const h = plan.items.find((i) => i.type === 'harvester');
  assert.ok(h.why, 'a harvester has reasons');
  assert.equal(typeof h.why.onTime, 'boolean');
  assert.ok(h.why.considered >= 1);
  assert.ok(plan.items.filter((i) => i.type === 'labour').every((i) => i.why));
});

test('the plan says why in words', async () => {
  await withApp(async ({ farmer }) => {
    const { r } = await farmer([REQ, 'हां सही है']);
    assert.match(r.reply, /को चुना: .*(समय पर पहुंचेंगे|सबसे नज़दीक)/);
  });
});

test('one harvester is never booked by two farmers at once', async () => {
  await withApp(async ({ farmer, j }) => {
    const a = await farmer([REQ, 'हां सही है', 'हां कन्फर्म कर दो']);
    const b = await farmer([REQ, 'हां सही है']);
    const sa = await j(`/api/sessions/${a.id}`);
    const sb = await j(`/api/sessions/${b.id}`);
    const taken = sa.booking.items.find((i) => i.type === 'harvester').providerId;
    const offered = sb.plan.items.find((i) => i.type === 'harvester');
    assert.notEqual(offered.providerId, taken);
    assert.ok(offered.why.busy >= 1, 'the plan knows someone was skipped as busy');
    assert.match(b.r.reply, /दूसरे किसान के काम पर/);
  });
});

test('confirming re-checks availability and re-plans honestly instead of double booking', async () => {
  await withApp(async ({ farmer, say, j }) => {
    const c = await farmer([REQ, 'हां सही है']);
    const d = await farmer([REQ, 'हां सही है']);
    const pc = (await j(`/api/sessions/${c.id}`)).plan.items[0].providerId;
    assert.equal((await j(`/api/sessions/${d.id}`)).plan.items[0].providerId, pc, 'both were offered the same harvester');
    await say(c.id, 'हां कन्फर्म कर दो');
    const r = await say(d.id, 'हां कन्फर्म कर दो');
    assert.equal(r.session.stage, 'plan', 'not booked on a provider who is gone');
    assert.match(r.reply, /किसी और किसान के काम पर बुक हो गए/);
    const again = await say(d.id, 'हां कन्फर्म कर दो');
    assert.equal(again.session.stage, 'booked');
    assert.notEqual(again.session.booking.items[0].providerId, pc);
  });
});

test('a booking can be cancelled by voice, only after a confirmation', async () => {
  await withApp(async ({ farmer, say, j }) => {
    const a = await farmer([REQ, 'हां सही है', 'हां कन्फर्म कर दो']);
    let r = await say(a.id, 'बुकिंग रद्द करो');
    assert.match(r.reply, /रद्द कर दूं\?/);
    r = await say(a.id, 'नहीं');
    assert.equal(r.session.stage, 'booked', 'a no keeps it');
    await say(a.id, 'cancel booking');
    r = await say(a.id, 'हां, रद्द करो');
    assert.equal(r.session.stage, 'start');
    const s = await j(`/api/sessions/${a.id}`);
    assert.ok(s.booking.items.every((i) => i.status === 'cancelled'));
    // the freed harvester can be offered to the next farmer
    const next = await farmer([REQ, 'हां सही है']);
    assert.equal((await j(`/api/sessions/${next.id}`)).plan.items[0].providerId, s.booking.items[0].providerId);
  });
});

test('two needs in one sentence: rescue first, the other answered after booking', async () => {
  await withApp(async ({ farmer, say }) => {
    const a = await farmer([`${REQ}, और मेरी पीएम किसान की किस्त भी नहीं आई`]);
    assert.match(a.r.reply, /बुकिंग के बाद उसका जवाब दूंगा/);
    assert.equal(a.r.session.stage, 'review');
    await say(a.id, 'हां सही है');
    const b = await say(a.id, 'हां कन्फर्म कर दो');
    assert.equal(b.session.stage, 'booked');
    assert.match(b.reply, /अब आपके दूसरे सवाल पर: .*पीएम-किसान/);
  });
});

test('a Seva Saathi who accepted and then cannot come: the farmer is told and offered a backup, and can accept it by voice', async () => {
  await withApp(async ({ farmer, say, j }) => {
    await j('/api/provider/P01/jobs'); // Ramesh opens his app (online)
    const a = await farmer([REQ, 'हां सही है', 'हां कन्फर्म कर दो']);
    const job = (await j('/api/provider/P01/jobs')).jobs[0];
    assert.equal((await j(`/api/provider/P01/jobs/${job.jobId}`, { text: 'हां, आ रहा हूं' })).result, 'accepted');
    const w = await j(`/api/provider/P01/jobs/${job.jobId}`, { text: 'माफ़ कीजिए, मशीन खराब हो गई, नहीं आ पाऊंगा' });
    assert.equal(w.result, 'withdrawn');
    const s = await j(`/api/sessions/${a.id}`);
    assert.equal(s.stage, 'backup_pending');
    const backup = s.pendingBackup.backup.providerId;
    assert.notEqual(backup, 'P01');
    const r = await say(a.id, 'हां');
    assert.equal(r.session.stage, 'booked');
    assert.ok(r.session.booking.items.some((i) => i.providerId === backup && i.isBackup));
  });
});

test('simultaneous confirmations: eight farmers and a Kisan Mitra confirming at the same instant never share a provider', async () => {
  await withApp(async ({ j }) => {
    const ids = [];
    for (let k = 0; k < 8; k++) {
      const s = await j('/api/sessions', { lang: 'hi' });
      await j(`/api/sessions/${s.id}/messages`, { text: REQ });
      await j(`/api/sessions/${s.id}/messages`, { text: 'हां सही है' }); // all eight are shown a plan at once
      ids.push(s.id);
    }
    const desk = await j('/api/mitra/bookings', { lang: 'hi', text: 'रामू जी, कांके, धान तीन एकड़, कल तक हार्वेस्टर चाहिए।' });
    // fire every confirmation together
    await Promise.all([
      ...ids.map((id) => j(`/api/sessions/${id}/messages`, { text: 'हां कन्फर्म कर दो' })),
      j('/api/mitra/confirm', { ids: desk.farmers.map((f) => f.id) }),
    ]);
    // whoever was told "taken" confirms again on the new plan
    for (const id of ids) {
      const s = await j(`/api/sessions/${id}`);
      if (s.stage === 'plan') await j(`/api/sessions/${id}/messages`, { text: 'हां कन्फर्म कर दो' });
    }
    const all = [...ids, ...desk.farmers.map((f) => f.id)];
    const held = [];
    for (const id of all) {
      const s = await j(`/api/sessions/${id}`);
      if (s.booking) for (const i of s.booking.items) if (!['cancelled', 'dropped'].includes(i.status) && i.providerId) held.push(i.providerId);
    }
    assert.ok(held.length >= 2, 'several bookings were made');
    assert.equal(new Set(held).size, held.length, `a provider was reserved twice: ${held.join(', ')}`);
  });
});
