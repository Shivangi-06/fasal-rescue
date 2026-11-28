import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extract, normalize } from '../src/nlu.js';
import { loadDb } from '../src/app.js';

const { villages } = loadDb();
const x = (text, ctx = {}) => extract(text, { villages, ...ctx });

test('normalize unifies Devanagari digits, nukta and chandrabindu', () => {
  assert.equal(normalize('पाँच मज़दूर ५'), 'पांच मजदूर 5');
});

test('Hinglish emergency request is fully extracted', () => {
  const r = x('Kal baarish hone wali hai, meri dhan ki fasal taiyaar hai, mujhe machine aur paanch mazdoor chahiye.');
  assert.equal(r.crop, 'paddy');
  assert.equal(r.emergency, 'rain');
  assert.deepEqual(r.machineryAdd, ['harvester']);
  assert.equal(r.labour, 5);
  assert.equal(r.deadline.id, 'tomorrow');
});

test('Devanagari Hindi request (as returned by hi-IN speech recognition)', () => {
  const r = x('कल बारिश होने वाली है, मेरी धान की फसल तैयार है, मुझे हार्वेस्टिंग मशीन और पांच मज़दूर चाहिए');
  assert.equal(r.crop, 'paddy');
  assert.equal(r.emergency, 'rain');
  assert.deepEqual(r.machineryAdd, ['harvester']);
  assert.equal(r.labour, 5);
});

test('English request with village, area and day-based deadline', () => {
  const r = x('My wheat is ready, storm in 2 days, need a harvester and 6 workers in Namkum, 4 acres');
  assert.equal(r.crop, 'wheat');
  assert.equal(r.emergency, 'storm');
  assert.equal(r.labour, 6);
  assert.equal(r.village, 'namkum');
  assert.equal(r.farmSize.acres, 4);
  assert.equal(r.deadline.hours, 48);
});

test('number corrections: "paanch nahi saat mazdoor" and variants', () => {
  assert.equal(x('Paanch nahi, saat mazdoor').labour, 7);
  assert.equal(x('mazdoor 5 nahi 7 chahiye').labour, 7);
  assert.equal(x('पांच नहीं, सात मजदूर').labour, 7);
  assert.equal(x('not 5, 7 workers').labour, 7);
});

test('machinery corrections and removals', () => {
  const r = x('tractor nahi harvester chahiye');
  assert.deepEqual(r.machineryAdd, ['harvester']);
  assert.deepEqual(r.machineryRemove, ['tractor']);
  assert.equal(x('mazdoor nahi chahiye').labour, 0);
  assert.equal(x('sirf mazdoor chahiye').removeAllMachines, true);
  // "can't find a machine" is a need, not a removal
  assert.deepEqual(x('machine nahi mil rahi, 4 log chahiye').machineryAdd, ['harvester']);
});

test('farm size units incl. local decimal and bigha', () => {
  assert.equal(x('50 dismil').farmSize.acres, 0.5);
  assert.equal(x('do bigha').farmSize.acres, 1.25);
  assert.equal(x('dhai', { pendingField: 'farmSize' }).farmSize.acres, 2.5);
  assert.equal(x('dhai', { pendingField: 'farmSize' }).farmSize.assumedUnit, true);
});

test('villages: known aliases, Devanagari, unknown names and corrections', () => {
  assert.equal(x('mera gaon kanke hai').village, 'kanke');
  assert.equal(x('बेड़ो', { pendingField: 'village' }).village, 'bero');
  assert.equal(x('Pithoria', { pendingField: 'village' }).villageUnknown, 'pithoria');
  assert.equal(x('haan', { pendingField: 'village' }).villageUnknown, undefined, 'a yes is not a village');
  assert.equal(x('kanke nahi bero').village, 'bero');
});

test('yes / no detection, including "sahi nahi"', () => {
  assert.equal(x('haan confirm kar do').yes, true);
  assert.equal(x('हां, कन्फर्म कर दो').yes, true);
  const r = x('sahi nahi hai');
  assert.equal(r.no, true);
});
