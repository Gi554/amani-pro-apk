import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canWithdraw,
  checkDraft,
  maskedNumber,
  parseAmount,
  parseNumber,
  spacedNumber,
  wholeAmount,
} from '../src/screens/finance/withdrawalRules.ts';
import {
  networkName,
  statusText,
  withdrawalErrorMessage,
} from '../src/screens/finance/withdrawalMessages.ts';

const limits = { available: '48000.75', minimum: '1000' };
const draft = { amount: '20 000', number: '+229 01 90 00 00 01', network: 'MTN' };

test('lit un montant entier et refuse toute écriture ambiguë', () => {
  for (const text of ['10000', '10 000', '10.000', ' 10\u202f000 ']) {
    assert.equal(parseAmount(text), 10000, text);
  }
  for (const text of ['', '0', '10,5', '10.5', '1 00', '-500', '1e4', '10 000 F']) {
    assert.equal(parseAmount(text), undefined, text);
  }
  assert.equal(parseAmount('99999999999999999999'), undefined);
});

test('lit un numéro du Bénin à dix chiffres', () => {
  for (const text of ['0190000001', '01 90 00 00 01', '+2290190000001', '002290190000001']) {
    assert.equal(parseNumber(text), '0190000001', text);
  }
  for (const text of ['90000001', '+22990000001', '0290000001', '01900000012', 'abc']) {
    assert.equal(parseNumber(text), undefined, text);
  }
  assert.equal(spacedNumber('0190000001'), '01 90 00 00 01');
  assert.equal(spacedNumber('+22990000001'), '+22990000001');
  assert.equal(maskedNumber('0190000042'), 'numéro finissant par 42');
});

test('prépare une demande sans espaces ni indicatif', () => {
  assert.deepEqual(checkDraft(draft, limits), {
    request: { amount: '20000', number: '0190000001', network: 'MTN' },
  });
});

test('refuse un montant hors limites ou une saisie incomplète', () => {
  const problems = (change, bounds = limits) => checkDraft({ ...draft, ...change }, bounds).problems;
  assert.deepEqual(problems({ amount: '48001' }), ['available']);
  assert.deepEqual(problems({ amount: '999' }), ['minimum']);
  assert.equal(problems({ amount: '1000' }), undefined);
  assert.equal(problems({ amount: '48000' }), undefined);
  assert.equal(problems({ amount: '1' }, { available: '48000' }), undefined);
  assert.deepEqual(problems({ amount: '', number: '', network: '' }), ['amount', 'network', 'number']);
});

test('ne propose un retrait que si le solde le permet', () => {
  assert.equal(canWithdraw(limits), true);
  assert.equal(canWithdraw({ available: '1000', minimum: '1000' }), true);
  assert.equal(canWithdraw({ available: '999.99', minimum: '1000' }), false);
  assert.equal(canWithdraw({ available: '0' }), false);
  assert.equal(canWithdraw({ available: 'illisible' }), false);
  assert.equal(wholeAmount('48000.75'), 48000);
});

test('ne confond jamais une demande et un versement', () => {
  assert.doesNotMatch(statusText.REQUESTED.label, /versé/i);
  assert.match(statusText.PAID.label, /Versé/);
  assert.match(withdrawalErrorMessage('offline'), /pas partie/);
  assert.equal(networkName('moov'), 'Moov');
  assert.equal(networkName('Autre'), 'Autre');
});
