import test from 'node:test';
import assert from 'node:assert/strict';
import { roleName, spaceMenu } from '../src/screens/space/spaceRules.ts';

const all = [
  'earnings', 'groups', 'resources', 'profile', 'pricing',
  'withdrawals', 'claims', 'alerts', 'notices', 'application',
];
const pagesOf = (menu) => Object.values(menu).flat().map(({ page }) => page);

test('un professionnel voit toutes les pages prêtes, une seule fois chacune', () => {
  const pages = pagesOf(spaceMenu('PROFESSIONAL', all));
  assert.deepEqual([...pages].sort(), [...all].sort());
});

test('un référent ne voit pas les groupes et ne règle pas le prix de consultation', () => {
  const menu = spaceMenu('VOLUNTEER', all);
  assert.equal(pagesOf(menu).includes('groups'), false);
  const pricing = menu.money.find(({ page }) => page === 'pricing');
  assert.match(pricing.label, /messages/);
  assert.doesNotMatch(pricing.detail, /consultation/);
});

test('une page qui n’est pas prête n’est pas proposée', () => {
  assert.deepEqual(pagesOf(spaceMenu('PROFESSIONAL', ['claims'])), ['claims']);
  assert.deepEqual(pagesOf(spaceMenu('PROFESSIONAL', [])), []);
});

test('une nouvelle notification se lit aussi, sans compter sur la couleur', () => {
  const notice = (fresh) =>
    spaceMenu('PROFESSIONAL', all, fresh).account.find(({ page }) => page === 'notices');
  assert.equal(notice(true).waiting, true);
  assert.notEqual(notice(true).detail, notice(false).detail);
  assert.equal(roleName.VOLUNTEER, 'Référent spirituel');
});
