import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/screens/account/AccountScreen.tsx', import.meta.url), 'utf8');

test('ne promet ni chiffrement ni suppression que le serveur n’a pas confirmés', () => {
  for (const word of ['chiffr', 'crypt', 'sécuris', 'supprimé', 'effacé']) {
    assert.equal(source.toLowerCase().includes(word), false, word);
  }
});

test('n’affiche une entrée que si sa page est fournie', () => {
  for (const prop of ['onOpenProfile', 'onOpenApplication', 'onOpenNoticeSettings']) {
    assert.match(source, new RegExp(`${prop} && \\{`));
  }
});
