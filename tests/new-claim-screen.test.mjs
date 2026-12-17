import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkClaim,
  claimErrorMessage,
  claimReasons,
  reasonLabel,
  stopOf,
  toClaimError,
} from '../src/screens/finance/newClaimRules.ts';

const draft = { reason: 'WRONG_AMOUNT', amount: '5 000', description: ' Prix différent. ' };

test('propose les motifs acceptés par le service pour une opération', () => {
  assert.deepEqual(claimReasons.map(({ value }) => value).sort(), [
    'COMMISSION', 'CONNECTION_ISSUE', 'DOUBLE_CHARGE', 'OTHER', 'SESSION_NOT_HELD', 'WRONG_AMOUNT',
  ]);
  for (const { value, label } of claimReasons) assert.equal(reasonLabel(value), label);
});

test('prépare la demande sans espaces inutiles', () => {
  assert.deepEqual(checkClaim(7, draft, '5000.00'), {
    request: {
      operation: 7, reason: 'WRONG_AMOUNT', amount: '5000.00', description: 'Prix différent.',
    },
  });
});

test('demande un motif, un montant lisible et une explication pour un autre problème', () => {
  const empty = { reason: '', amount: '', description: '' };
  assert.deepEqual(checkClaim(7, empty, undefined).problems, ['reason', 'amount']);
  const other = { ...draft, reason: 'OTHER', description: '  ' };
  assert.deepEqual(checkClaim(7, other, '5000.00').problems, ['description']);
  assert.equal(checkClaim(7, { ...draft, description: '' }, '5000.00').problems, undefined);
});

test('empêche un second envoi après un résultat incertain', () => {
  assert.equal(stopOf('claim-check'), 'claim-check');
  assert.equal(stopOf('claim-existing'), 'claim-existing');
  assert.equal(stopOf('claim-changed'), 'claim-changed');
  assert.equal(stopOf('offline'), undefined);
  assert.equal(stopOf(), undefined);
  assert.match(claimErrorMessage('claim-check'), /peut-être enregistrée/);
  assert.equal(toClaimError('busy'), undefined);
  assert.equal(toClaimError('constructor'), 'unavailable');
});
