import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linkText, sentText } from '../src/components/feedback/connectionText.ts';

test('après un envoi incertain, on vérifie : jamais de renvoi proposé', () => {
  for (const [kind, { check, message }] of Object.entries(sentText)) {
    assert.doesNotMatch(check, /renvoy|réessay|payer|envoyer/i, kind);
    assert.match(message, /peut-être/, kind);
  }
  const source = readFileSync(new URL('../src/components/feedback/UncertainSend.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /onResend|onRetry|onSend/);
});

test('un paiement incertain met en garde contre un second paiement', () => {
  assert.match(sentText.payment.message, /seconde fois/);
});

test('l’état du réseau ne promet pas un envoi automatique', () => {
  assert.match(linkText.offline.message, /Rien ne part/);
  assert.match(linkText.reconnecting.message, /saisies restent/);
  for (const { message } of Object.values(linkText)) assert.doesNotMatch(message, /automatiquement/);
});
