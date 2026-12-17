import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as colors from '../src/theme/colors.ts';
import { borders, sizes } from '../src/theme/layout.ts';
import { fontFamilies, localTextStyle, typography } from '../src/theme/typography.ts';

const palettes = {
  jour: colors.lightColors,
  nuit: colors.darkColors,
  'table de jour': colors.lightTableColors,
  'table de nuit': colors.darkTableColors,
};

const luminance = hex => {
  const [r, g, b] = [1, 3, 5]
    .map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const texts = [
  ['ink', 'paper'], ['ink', 'surface'], ['inkMuted', 'paper'], ['inkMuted', 'surface'],
  ['onTint', 'tint'], ['onAction', 'action'], ['action', 'paper'], ['onTable', 'table'],
  ['onTableMuted', 'table'], ['onWait', 'wait'], ['onAlert', 'alert'],
];

for (const [name, palette] of Object.entries(palettes)) {
  test(`contrastes lisibles : ${name}`, () => {
    for (const [text, background] of texts) {
      const ratio = contrast(palette[text], palette[background]);
      assert.ok(ratio >= 4.5, `${text} sur ${background} : ${ratio.toFixed(2)}`);
    }
    const control = contrast(palette.control, palette.paper);
    assert.ok(control >= 3, `control sur paper : ${control.toFixed(2)}`);
  });
}

test('le compteur se détache du fond de jour grâce à son cerne', () => {
  const { waitOutline, paper, wait } = colors.lightColors;
  assert.ok(contrast(waitOutline, paper) >= 3);
  assert.ok(contrast(waitOutline, wait) >= 3);
});

test('aucun texte sous 13 et des lignes assez hautes', () => {
  for (const [name, style] of Object.entries(typography)) {
    assert.ok(style.fontSize >= 13, name);
    assert.ok(style.lineHeight >= style.fontSize * 1.1, name);
  }
});

test('les zones à toucher font au moins 48 dp', () => {
  for (const name of ['touch', 'button', 'alertButton', 'field', 'row']) {
    assert.ok(sizes[name] >= 48, name);
  }
  assert.ok(borders.focus > borders.control);
});

test('un texte en fon passe entièrement en Noto Sans', () => {
  assert.equal(localTextStyle('Bonjour', 'body'), null);
  assert.equal(localTextStyle('Mɛɖé', 'body')?.fontFamily, fontFamilies.local);
  assert.equal(localTextStyle('Ɛnyɔ', 'title')?.fontFamily, fontFamilies.localStrong);
});

test('chaque police déclarée existe', () => {
  const source = readFileSync(new URL('../src/theme/fonts.ts', import.meta.url), 'utf8');
  const entries = [...source.matchAll(/'([^']+)': require\('\.\.\/([^']+)'\)/g)];
  assert.deepEqual(entries.map(([, name]) => name).sort(), Object.values(fontFamilies).sort());
  for (const [, , path] of entries) {
    assert.ok(existsSync(new URL(`../src/${path}`, import.meta.url)), path);
  }
});
