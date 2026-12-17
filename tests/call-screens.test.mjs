import test from 'node:test';
import assert from 'node:assert/strict';
import { canToggle, inRoom, nextPhase, spokenLength } from '../src/screens/calls/roomRules.ts';
import { outside, personName, phaseLabel } from '../src/screens/calls/roomMessages.ts';

const play = (events, from = 'ready') => events.reduce(nextPhase, from);

test('suit un appel jusqu’à la connexion', () => {
  assert.equal(play(['connecting']), 'calling');
  assert.equal(play(['connecting', 'answered']), 'answered');
  assert.equal(play(['connecting', 'answered', 'connecting', 'connected']), 'connected');
});

test('le rappel « accepté » du serveur ne remplace pas un appel établi ou en pause', () => {
  assert.equal(play(['connected', 'answered']), 'connected');
  assert.equal(play(['connected', 'disconnected', 'answered']), 'unstable');
  assert.equal(play(['connected', 'paused', 'answered']), 'paused');
});

test('une connexion faible revient, une coupure attend un retour volontaire', () => {
  assert.equal(play(['connected', 'disconnected', 'connected']), 'connected');
  assert.equal(play(['connected', 'paused', 'disconnected']), 'paused');
  assert.equal(play(['connected', 'paused', 'connected']), 'connected');
});

test('un événement tardif ne rouvre pas un appel fini', () => {
  for (const phase of ['closing', 'finished', 'ended', 'failed', 'unknown']) {
    assert.equal(play(['connected', 'paused', 'answered', 'ended'], phase), phase);
  }
});

test('ignore un événement inconnu', () => {
  assert.equal(play(['closed', 'toString', ''], 'connected'), 'connected');
});

test('micro et caméra ne s’ouvrent que dans un appel établi', () => {
  const open = Object.keys(phaseLabel).filter(canToggle);
  assert.deepEqual(open, ['connected', 'unstable']);
  assert.equal(inRoom('paused'), false);
  assert.equal(inRoom('closing'), true);
});

test('ne confirme la fin de la séance que si le serveur l’a confirmée', () => {
  assert.match(outside.finished.message, /est enregistrée/);
  assert.match(outside.ended.message, /Vérifiez/);
  assert.match(outside.unknown.message, /peut-être encore ouverte/);
  assert.match(outside.paused.message, /seront coupés/);
});

test('écrit la durée et garde une personne sans pseudonyme anonyme', () => {
  assert.equal(spokenLength(20_000), 'moins d’une minute');
  assert.equal(spokenLength(65 * 60_000), '1 heure 5 minutes');
  assert.equal(spokenLength(2 * 3_600_000), '2 heures');
  assert.equal(spokenLength(Number.NaN), 'moins d’une minute');
  assert.equal(personName(' '), 'Personne suivie');
});
