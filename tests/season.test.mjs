import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fringe, largeWeave, smallWeave, zigzag } from '../src/components/season/weave.ts';
import { greeting } from '../src/screens/day/dayRules.ts';
import * as colors from '../src/theme/colors.ts';
import { isNewYear, seasonAt } from '../src/theme/season.ts';

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('la tenue arrive le 26 décembre et part seule après le 28 février', () => {
  assert.equal(seasonAt(new Date(2026, 11, 25, 23, 59)), null);
  assert.equal(seasonAt(new Date(2026, 11, 26)), '2027');
  assert.equal(seasonAt(new Date(2027, 1, 28, 23, 59, 59)), '2027');
  assert.equal(seasonAt(new Date(2027, 2, 1)), null);
  assert.equal(seasonAt(new Date(2027, 11, 31)), null);
});

test('« Bonne année » ne se dit qu’en janvier', () => {
  assert.equal(isNewYear(new Date(2026, 11, 31, 23, 59)), false);
  assert.equal(isNewYear(new Date(2027, 0, 1)), true);
  assert.equal(isNewYear(new Date(2027, 1, 1)), false);
  const morning = new Date(2027, 0, 4, 9).getTime();
  assert.equal(greeting(morning, 'Aïcha', true), 'Bonne année, Aïcha');
  assert.equal(greeting(morning, undefined, true), 'Bonne année');
  assert.equal(greeting(morning, 'Aïcha'), 'Bonjour Aïcha');
});

test('les textes restent lisibles sur la table 2027', () => {
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5]
      .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
      .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };
  for (const table of [colors.lightTable2027, colors.darkTable2027]) {
    for (const text of ['ink', 'inkMuted', 'action']) {
      assert.ok(contrast(table[text], table.paper) >= 4.5, text);
    }
    assert.ok(contrast(table.control, table.paper) >= 3);
  }
  assert.ok(contrast(colors.clothColors.gold, colors.clothColors.ground) >= 3);
});

test('le pagne reste dans son cadre, quelle que soit la largeur', () => {
  for (const columns of [30, 42, 60]) {
    for (const { height, rows } of [smallWeave(columns), largeWeave(columns)]) {
      assert.equal(new Set(rows.map(({ y }) => y)).size, rows.length);
      for (const { y, path } of rows) {
        assert.ok(y >= 0 && y + 10 <= height);
        for (const [, x] of path.matchAll(/M([\d.-]+) /g)) {
          assert.ok(Number(x) >= 0 && Number(x) + 5.2 <= columns * 10, `${columns} : ${x}`);
        }
      }
    }
  }
  assert.equal(zigzag(42, 0, true).length, 3);
  assert.equal(fringe(42, 0).gold.match(/M/g).length, 7);
});

test('les alertes, les appels et les signalements restent sans décor', () => {
  for (const file of ['alerts/AlertsScreen', 'calls/CallRoomScreen', 'report/ReportScreen']) {
    const pages = [...read(`screens/${file}.tsx`).matchAll(/<(?:PlainPage|DeskPage)\s+(\w+)/g)];
    assert.ok(pages.length > 0, file);
    for (const [, first] of pages) assert.equal(first, 'plain', file);
  }
  for (const file of ['alerts/AlertScreen', 'calls/IncomingCallScreen', 'messages/ConversationScreen', 'groups/GroupConversationScreen']) {
    assert.doesNotMatch(read(`screens/${file}.tsx`), /ClothBand|YearCloth|PlainPage|DeskPage/, file);
  }
  assert.match(read('screens/day/DayScreen.tsx'), /festive = season !== null && !alert/);
});

test('l’ouverture se passe d’un toucher et respecte les animations réduites', () => {
  const source = read('screens/opening/Opening2027.tsx');
  assert.match(source, /onPress=\{finish\}/);
  assert.match(source, /if \(reduced\) progress\.setValue\(1\)/);
  assert.match(source, /if \(done\.current\) return/);
  assert.doesNotMatch(source, /Animated\.loop/);
});
