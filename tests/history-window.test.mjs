import test from 'node:test';
import assert from 'node:assert/strict';
import {historyWindow} from '../src/screens/messages/historyWindow.ts';

const rows = Array.from({length: 10003}, (_, i) => ({id: String(i)}));

test('long thread opens at the latest batch and expands without gaps or duplicates', () => {
  const first = historyWindow(rows);
  assert.deepEqual(first.visible, rows.slice(-40));
  const second = historyWindow(rows, first.earlier);
  assert.deepEqual(second.visible, rows.slice(-80));
  const short = rows.slice(0, 43);
  const all = historyWindow(short, historyWindow(short).earlier);
  assert.deepEqual(all.visible, short);
  assert.equal(all.earlier, undefined);
});

test('live arrivals preserve the first displayed message and any expanded batch', () => {
  const initial = rows.slice(0, 99);
  const expanded = historyWindow(initial, historyWindow(initial).earlier);
  const next = historyWindow(rows.slice(0, 101), expanded.first);
  assert.equal(next.visible[0], expanded.visible[0]);
  assert.equal(next.visible.at(-1), rows[100]);
  assert.equal(next.visible.length, 82);
});

test('expired or unavailable rows never survive a reload', () => {
  const old = historyWindow(rows);
  const updated = rows.filter(row => row.id !== old.first.id);
  assert.deepEqual(historyWindow(updated, old.first).visible, updated.slice(-40));
  assert.deepEqual(historyWindow([], old.first).visible, []);
  assert.equal(historyWindow(rows.slice(0,40)).earlier, undefined);
});
