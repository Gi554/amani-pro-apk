import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { darkColors, darkTableColors, lightColors, lightTableColors } from '../src/theme/colors.ts';

const light = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const themes = {
  jour: lightColors,
  nuit: darkColors,
  'table de jour': lightTableColors,
  'table de nuit': darkTableColors,
};
// Texte : 4,5 au moins. Contour d'un champ ou d'un bouton : 3 au moins.
const pairs = [
  ['ink', 'paper', 4.5],
  ['inkMuted', 'paper', 4.5],
  ['ink', 'surface', 4.5],
  ['inkMuted', 'surface', 4.5],
  ['onTint', 'tint', 4.5],
  ['onAction', 'action', 4.5],
  ['action', 'paper', 4.5],
  ['onWait', 'wait', 4.5],
  ['onAlert', 'alert', 4.5],
  ['control', 'paper', 3],
  ['control', 'surface', 3],
];

test('chaque couleur de texte se lit sur son fond, de jour comme de nuit', () => {
  for (const [name, colors] of Object.entries(themes)) {
    for (const [text, background, minimum] of pairs) {
      const value = ratio(colors[text], colors[background]);
      assert.ok(value >= minimum, `${name} : ${text} sur ${background} = ${value.toFixed(2)}`);
    }
  }
});

test('le bouton retour d’Android suit la flèche de chaque écran qui en a une', () => {
  const root = new URL('../src/screens/', import.meta.url);
  for (const folder of readdirSync(root)) {
    for (const file of readdirSync(new URL(`${folder}/`, root))) {
      if (!file.endsWith('Screen.tsx')) continue;
      const source = readFileSync(new URL(`${folder}/${file}`, root), 'utf8');
      if (!/\bonBack=\{/.test(source)) continue;
      assert.match(
        source,
        /useBack\(|hardwareBackPress|<ObjectPage|<FinancePage/,
        `${folder}/${file} n’écoute pas le bouton retour`,
      );
    }
  }
});
