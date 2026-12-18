import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  reportErrorMessage,
  reportReasons,
  stopOf,
  toReportError,
} from '../src/screens/report/reportRules.ts';

test('propose exactement les motifs acceptés par le service', () => {
  const api = readFileSync(new URL('../src/api/proApi.ts', import.meta.url), 'utf8');
  const type = /export type ReportReason=([^;]+);/.exec(api)?.[1] ?? '';
  const accepted = [...type.matchAll(/'([^']+)'/g)].map(([, value]) => value);
  assert.deepEqual(reportReasons.map(({ value }) => value).sort(), accepted.sort());
});

test('empêche un second envoi après une réponse perdue ou un signalement déjà fait', () => {
  for (const code of ['report-unknown', 'report-sent', 'chat-access']) {
    assert.equal(stopOf(code), code);
  }
  for (const code of ['offline', 'limited', undefined]) assert.equal(stopOf(code), undefined);
  assert.match(reportErrorMessage('report-unknown'), /peut-être enregistré/);
});

test('garde un message sûr pour un code inconnu', () => {
  assert.equal(toReportError('busy'), undefined);
  assert.equal(toReportError('cancelled'), undefined);
  assert.equal(toReportError('toString'), 'unavailable');
});
