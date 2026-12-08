import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { replyIntent } from '../src/live.js';

function server() {
  const srv = createApp({ svc: { fetch: null, ai: null } }).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (path, body, method = body ? 'POST' : 'GET') => {
    const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json() };
  };
  return { srv, call };
}

async function bookKanke(call) {
  const s = (await call('/api/sessions', { lang: 'hi' })).body;
  for (const t of ['कल बारिश होने वाली है, मेरी धान की फसल तैयार है, मुझे मशीन और पांच मजदूर चाहिए', 'कांके', 'दो एकड़', 'हां, सही है', 'हां, कन्फर्म कर दो']) {
    await call(`/api/sessions/${s.id}/messages`, { text: t });
  }
  return (await call(`/api/sessions/${s.id}`)).body;
}

test('provider replies are understood in Hindi and Hinglish', () => {
  assert.equal(replyIntent('haan, aa raha hoon'), 'accept');
  assert.equal(replyIntent('हां, मैं आ रहा हूं'), 'accept');
  assert.equal(replyIntent('ठीक है'), 'accept');
  assert.equal(replyIntent('nahi, aaj busy hoon'), 'decline');
  assert.equal(replyIntent('नहीं आ पाऊंगा'), 'decline');
  assert.equal(replyIntent('kitne paise milenge'), null);
});

test('live mode: an online provider is matched first, gets the job, and accepting starts the farmer map', async () => {
  const { srv, call } = server();
  try {
    // Anil Munda (Ormanjhi) opens the partner app; offline he would lose to Ramesh Mahto of Kanke
    assert.equal((await call('/api/provider/P03/jobs')).body.jobs.length, 0);
    const roster = (await call('/api/provider/roster')).body.providers;
    assert.ok(roster.find((p) => p.id === 'P03').online);

    const s = await bookKanke(call);
    assert.equal(s.stage, 'booked');
    const harvester = s.booking.items.find((i) => i.type === 'harvester');
    assert.equal(harvester.providerId, 'P03');
    assert.equal(harvester.live, true);
    assert.equal(harvester.status, 'requested'); // waiting for him, not the demo timeline

    const jobs = (await call('/api/provider/P03/jobs')).body.jobs;
    assert.equal(jobs.length, 1);
    assert.equal(jobs[0].status, 'offered');
    assert.match(jobs[0].prompt, /कांके/);
    assert.match(jobs[0].prompt, /हां या नहीं/);

    const unclear = await call(`/api/provider/P03/jobs/${jobs[0].jobId}`, { text: 'kitne baje?' });
    assert.equal(unclear.body.result, 'unclear');
    const ok = await call(`/api/provider/P03/jobs/${jobs[0].jobId}`, { text: 'haan, aa raha hoon' });
    assert.equal(ok.body.result, 'accepted');
    assert.equal(ok.body.jobs[0].status, 'accepted');

    const after = (await call(`/api/sessions/${s.id}`)).body;
    const h2 = after.booking.items.find((i) => i.jobId === jobs[0].jobId);
    assert.equal(h2.status, 'accepted');
    const last = after.transcript.at(-1);
    assert.equal(last.live, true);
    assert.match(last.text, /Anil Munda ने आपका काम स्वीकार कर लिया/);
    // other providers stayed on the simulated timeline
    assert.ok(after.booking.items.filter((i) => i.type === 'labour').every((i) => !i.live));
  } finally {
    srv.close();
  }
});

test('live mode: a provider saying no offers the farmer a backup, approved by voice', async () => {
  const { srv, call } = server();
  try {
    await call('/api/provider/P03/jobs');
    const s = await bookKanke(call);
    const job = (await call('/api/provider/P03/jobs')).body.jobs[0];
    const no = await call(`/api/provider/P03/jobs/${job.jobId}`, { text: 'nahi, aaj busy hoon' });
    assert.equal(no.body.result, 'declined');
    let farm = (await call(`/api/sessions/${s.id}`)).body;
    assert.equal(farm.stage, 'backup_pending');
    assert.equal(farm.transcript.at(-1).live, true);
    // the farmer accepts the backup by voice
    await call(`/api/sessions/${s.id}/messages`, { text: 'हां' });
    farm = (await call(`/api/sessions/${s.id}`)).body;
    assert.equal(farm.stage, 'booked');
    assert.ok(farm.booking.items.some((i) => i.isBackup && i.type === 'harvester' && i.providerId !== 'P03'));
    // answering twice is safe
    assert.equal((await call(`/api/provider/P03/jobs/${job.jobId}`, { action: 'accept' })).body.result, 'already_answered');
  } finally {
    srv.close();
  }
});

test('without anyone online, bookings run the demo timeline as before', async () => {
  const { srv, call } = server();
  try {
    const s = await bookKanke(call);
    assert.ok(s.booking.items.every((i) => !i.live));
    assert.equal((await call('/api/provider/P99/jobs')).status, 404);
  } finally {
    srv.close();
  }
});
