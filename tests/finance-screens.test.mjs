import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amount,
  claimAmount,
  dateName,
  isOpenClaim,
  monthName,
  shares,
} from '../src/screens/finance/financeRules.ts';
import { financeErrorMessage, toFinanceError } from '../src/screens/finance/financeMessages.ts';

test('écrit les montants sans arrondir ni perdre de centimes', () => {
  assert.equal(amount('0', 'XOF'), '0 F CFA');
  assert.equal(amount('900', 'XOF'), '900 F CFA');
  assert.equal(amount('12500', 'XOF'), '12 500 F CFA');
  assert.equal(amount('1250000.5', 'XOF'), '1 250 000,50 F CFA');
  assert.equal(amount('12.05', 'EUR'), '12,05 EUR');
  assert.equal(amount('99999999999999.99', 'XOF'), '99 999 999 999 999,99 F CFA');
});

test('lit le montant d’une réclamation, ou le laisse tel quel', () => {
  assert.equal(claimAmount('20000 XOF'), '20 000 F CFA');
  assert.equal(claimAmount('12.5 EUR'), '12,50 EUR');
  assert.equal(claimAmount('à vérifier'), 'à vérifier');
});

test('la barre ne montre que les parts non nulles', () => {
  const wallet = {
    available: '5000', pending: '0', requested: '0', withdrawn: '1000.50', total: '6000.50', currency: 'XOF',
  };
  assert.deepEqual(shares(wallet), [
    { part: 'available', weight: 5000 },
    { part: 'withdrawn', weight: 1000.5 },
  ]);
  assert.deepEqual(shares({ ...wallet, available: '0', withdrawn: '0' }), []);
});

test('nomme les mois et les dates', () => {
  assert.equal(monthName('2026-01'), 'janvier 2026');
  assert.equal(monthName('2026-12'), 'décembre 2026');
  assert.equal(monthName('inconnu'), 'inconnu');
  assert.equal(dateName(new Date(2026, 11, 17).getTime()), '17 décembre 2026');
});

test('distingue une réclamation en cours et garde des erreurs lisibles', () => {
  assert.deepEqual(
    ['Ouverte', 'En cours', 'Résolue', 'Rejetée', 'Statut inconnu'].map(isOpenClaim),
    [true, true, false, false, false],
  );
  assert.equal(toFinanceError('cancelled'), undefined);
  assert.equal(toFinanceError('constructor'), 'unavailable');
  assert.match(financeErrorMessage('offline'), /réseau/);
});
