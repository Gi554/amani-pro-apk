import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const {expo}=JSON.parse(readFileSync(new URL('../app.json',import.meta.url),'utf8'));
const brand='./assets/brand/';

test('Android uses the approved launcher layers and fallback',()=>{
  assert.equal(expo.icon,brand+'icon.png');
  const icon=expo.android.adaptiveIcon;
  assert.equal(icon.foregroundImage,brand+'adaptive-foreground.png');
  assert.equal(icon.backgroundImage,brand+'adaptive-background.png');
  assert.equal(icon.monochromeImage,brand+'adaptive-monochrome.png');
  assert.equal(icon.backgroundColor,'#2E2359');
});

test('native startup uses the approved day and night artwork',()=>{
  const [,splash]=expo.plugins.find(item=>item[0]==='expo-splash-screen');
  assert.equal(splash.image,brand+'splash-icon.png');
  assert.equal(splash.backgroundColor,'#2E2359');
  // La nuit reprend l'image du jour. La déclarer deux fois fait échouer Expo au hasard :
  // il lit dans son cache un fichier encore en cours d'écriture.
  assert.notEqual(splash.dark.image,splash.image);
  assert.equal(splash.dark.backgroundColor,'#3D3270');
  assert.equal(splash.resizeMode,'contain');
});
