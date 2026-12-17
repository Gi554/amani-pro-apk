import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applied,
  checkPrice,
  draftOf,
  parsePrice,
  plainPrice,
  samePricing,
} from '../src/screens/pricing/pricingRules.ts';
import { toPricingError } from '../src/screens/pricing/pricingMessages.ts';

const now = new Date(2026, 11, 17, 10).getTime();
const day = (number) => new Date(2026, 11, number).getTime();
const base = {
  currency: 'XOF', normal: '10000.00', current: '10000.00', promo: null,
  until: null, enabled: false, active: false, chat: 'FREEMIUM',
};
const promoted = {
  ...base, current: '8000.00', promo: '8000.00',
  until: new Date(2026, 11, 20, 15, 30).toISOString(), enabled: true, active: true,
};
const draft = { normal: '10 000', promo: true, price: '8 000', day: day(20) };

test('lit un prix et refuse zéro ou une écriture ambiguë', () => {
  for (const text of ['12000', '12 000', '12\u202f000', '12000,00']) {
    assert.equal(parsePrice(text), '12000.00', text);
  }
  assert.equal(parsePrice('12,5'), '12.50');
  for (const text of ['', '0', '-5', '12.000.000', '1 00', '12 000 F', '1,234']) {
    assert.equal(parsePrice(text), undefined, text);
  }
  assert.equal(plainPrice('10000.00'), '10000');
  assert.equal(plainPrice('12.50'), '12.50');
});

test('une promotion dure jusqu’au soir du dernier jour', () => {
  const { change } = checkPrice(draft, base, now);
  assert.equal(change.normal, '10000.00');
  assert.equal(change.promotion.price, '8000.00');
  assert.equal(Date.parse(change.promotion.until), new Date(2026, 11, 20, 23, 59).getTime());
});

test('garde l’heure de fin quand le jour ne change pas', () => {
  const { change } = checkPrice(draftOf(promoted, now), promoted, now);
  assert.equal(Date.parse(change.promotion.until), Date.parse(promoted.until));
  assert.equal(applied(change, promoted), true);
});

test('refuse un prix réduit trop haut ou un jour passé', () => {
  assert.deepEqual(checkPrice({ ...draft, price: '10000' }, base, now).problems, ['lower']);
  assert.deepEqual(checkPrice({ ...draft, day: day(16) }, base, now).problems, ['day']);
  assert.deepEqual(checkPrice({ ...draft, normal: '', price: '' }, base, now).problems, [
    'normal',
    'price',
  ]);
});

test('ne confirme que ce que le serveur a enregistré', () => {
  assert.equal(applied({ normal: '10000.00' }, base), true);
  assert.equal(applied({ normal: '10000.00' }, promoted), false);
  assert.equal(applied({ chat: 'FREE' }, base), false);
  assert.equal(samePricing(base, { ...base }), true);
  assert.equal(samePricing(base, promoted), false);
  assert.equal(toPricingError('toString'), 'unavailable');
});
