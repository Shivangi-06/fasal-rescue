import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession, handleMessage, simulateCancellation, bookingView, itemStatus } from '../src/dialog.js';
import { buildPlan, rankProviders } from '../src/matcher.js';
import { loadDb, createApp } from '../src/app.js';

const db = loadDb();

test('matching prefers available providers that meet the deadline', () => {
  const ranked = rankProviders({ providers: db.providers, villages: db.villages, type: 'harvester', village: 'kanke', acres: 2, deadlineHours: 24 });
  assert.ok(ranked.length >= 2);
  assert.ok(ranked.every((r) => r.provider.availableInHours != null), 'busy providers are excluded');
  assert.equal(ranked[0].provider.id, 'P01', 'local Kanke harvester ranks first');
});

test('labour groups are combined to reach the requested head-count', () => {
  const plan = buildPlan({ village: 'kanke', farmSize: { acres: 2 }, machinery: ['harvester'], labour: 7, deadline: { hours: 24 } }, db);
  const workers = plan.items.filter((i) => i.type === 'labour').reduce((s, i) => s + i.workers, 0);
  assert.equal(workers, 7);
  assert.ok(plan.items.filter((i) => i.type === 'labour').length >= 2);
  assert.equal(plan.unfulfilled.length, 0);
  assert.equal(plan.totalCost, plan.items.reduce((s, i) => s + i.cost, 0));
});

test('full voice journey: request -> follow-ups -> correction -> plan -> booking -> cancel -> backup', () => {
  const s = createSession('hi');
  let r = handleMessage(s, 'Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye', db);
  assert.equal(s.stage, 'collecting');
  assert.equal(s.pendingField, 'village');

  r = handleMessage(s, 'Pithoria', db);
  assert.equal(s.pendingField, 'village', 'unknown village asks again instead of guessing');

  handleMessage(s, 'kanke', db);
  assert.equal(s.pendingField, 'farmSize');

  r = handleMessage(s, 'do acre', db);
  assert.equal(s.stage, 'review');
  assert.match(r.reply, /कांके/);

  handleMessage(s, 'paanch nahi saat mazdoor', db);
  assert.equal(s.request.labour, 7);
  assert.equal(s.stage, 'review', 'correction keeps the conversation going');

  r = handleMessage(s, 'haan sahi hai', db);
  assert.equal(s.stage, 'plan');
  assert.ok(s.plan.feasible);
  assert.match(r.reply, /डेमो/);

  handleMessage(s, 'haan confirm kar do', db);
  assert.equal(s.stage, 'booked');
  assert.match(s.booking.id, /^FR-\d{4}$/);
  assert.equal(s.booking.simulated, true);

  const cancelledName = s.booking.items[0].name;
  simulateCancellation(s, db);
  assert.equal(s.stage, 'backup_pending');
  assert.notEqual(s.pendingBackup.backup.name, cancelledName);

  handleMessage(s, 'haan', db);
  assert.equal(s.stage, 'booked');
  assert.ok(s.booking.items.some((i) => i.isBackup));
  assert.ok(s.booking.items.some((i) => i.status === 'cancelled'));
});

test('declining a backup drops the item and keeps the rest', () => {
  const s = createSession('en');
  handleMessage(s, 'My wheat is ready, storm in 2 days, need a harvester and 6 workers in Namkum, 4 acres', db);
  assert.equal(s.stage, 'review');
  handleMessage(s, 'yes', db);
  handleMessage(s, 'yes confirm', db);
  simulateCancellation(s, db);
  handleMessage(s, 'no', db);
  assert.equal(s.stage, 'booked');
  assert.ok(s.booking.items.some((i) => i.status === 'dropped'));
});

test('tracker status advances with (accelerated) time', () => {
  const item = { startedAt: 0, etaMinutes: 30, status: 'requested' };
  assert.equal(itemStatus(item, 1000), 'requested');
  assert.equal(itemStatus(item, 4000), 'accepted');
  assert.equal(itemStatus(item, 10000), 'en_route');
  assert.equal(itemStatus(item, 60000), 'arrived');
  assert.equal(bookingView(null), null);
});

test('empty and unclear input asks again without losing state', () => {
  const s = createSession('en');
  handleMessage(s, 'my paddy needs harvesting tomorrow', db);
  const before = JSON.stringify(s.request);
  const r = handleMessage(s, '   ', db);
  assert.match(r.reply, /didn't hear/);
  const r2 = handleMessage(s, 'blah blah', db);
  assert.equal(JSON.stringify(s.request), before);
  assert.equal(s.pendingField, 'village');
  assert.match(r2.reply, /Kanke/, 'lists the pilot villages instead of guessing');
  handleMessage(s, 'Kanke', db);
  handleMessage(s, 'hmm', db);
  assert.equal(s.pendingField, 'farmSize');
  assert.equal(s.retries, 1);
});

test('HTTP API works end to end without any keys', async () => {
  const server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.keysRequired, false);
    const s = await (await fetch(`${base}/api/sessions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"lang":"en"}' })).json();
    const res = await fetch(`${base}/api/sessions/${s.id}/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'paddy, rain tomorrow, harvester and 5 labourers, Kanke, 2 acres' }) });
    const body = await res.json();
    assert.equal(body.session.stage, 'review');
    const bad = await fetch(`${base}/api/sessions/${s.id}/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(bad.status, 400);
    const missing = await fetch(`${base}/api/sessions/nope`);
    assert.equal(missing.status, 404);
  } finally {
    server.close();
  }
});
