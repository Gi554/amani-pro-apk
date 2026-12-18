import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name) => readFileSync(new URL(`../assets/brand/${name}`, import.meta.url));

const opaque = ['icon', 'adaptive-background'];
const transparent = ['adaptive-foreground', 'adaptive-monochrome', 'splash-icon'];

test('Chaque image de marque est un PNG carré de 1024, avec sa source SVG', () => {
  for (const name of [...opaque, ...transparent]) {
    const png = read(`${name}.png`);
    assert.equal(png.toString('latin1', 1, 4), 'PNG', name);
    assert.equal(png.readUInt32BE(16), 1024, name);
    assert.equal(png.readUInt32BE(20), 1024, name);
    assert.match(read(`${name}.svg`).toString('utf8'), /^<svg /, name);
  }
});

test('Le dessin, la version une couleur et le démarrage gardent un fond transparent', () => {
  // Type 6 : couleurs avec transparence.
  for (const name of transparent) assert.equal(read(`${name}.png`)[25], 6, name);
});
