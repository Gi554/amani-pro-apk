import test from 'node:test';
import assert from 'node:assert/strict';
import { describeDocument } from '../src/components/forms/describeDocument.ts';
import {
  attemptOf,
  byDay,
  duration,
  spokenDuration,
  threadDetail,
  threadName,
  verdictOf,
} from '../src/screens/messages/chatRules.ts';
import {
  attemptText,
  chatErrorMessage,
  toChatError,
} from '../src/screens/messages/chatMessages.ts';

const message = (id, extra = {}) => ({
  id, mine: true, audio: false, body: 'Bonjour', time: 0, ...extra,
});

test('nomme une conversation sans pseudonyme par un repère court', () => {
  assert.equal(threadName({ id: '3f2a8b1c', label: ' ' }), 'Conversation 3f2a');
  assert.equal(threadName({ id: '3f2a8b1c', label: 'Baobab 12' }), 'Baobab 12');
});

test('ne dit « tout est lu » que si le serveur le confirme', () => {
  const thread = { id: 'a', unread: 0 };
  assert.equal(threadDetail(thread), 'Tout est lu');
  assert.equal(threadDetail({ ...thread, unread: null }), 'Ouvrir la conversation');
  assert.equal(threadDetail({ ...thread, unread: 1, waiting: 'draft' }), '1 message non lu');
  assert.equal(threadDetail({ ...thread, unread: 3, waiting: 'file' }), 'Pièce jointe à confirmer');
});

test('range les messages par jour', () => {
  const at = (day, hour) => new Date(2030, 0, day, hour).getTime();
  const days = byDay([
    message('1', { time: at(1, 23) }),
    message('2', { time: at(2, 0) }),
    message('3', { time: at(2, 8) }),
  ]);
  assert.deepEqual(days.map(({ messages }) => messages.map(({ id }) => id)), [['1'], ['2', '3']]);
});

test('retrouve un envoi incertain sans confondre avec un ancien message identique', () => {
  const before = [message('1')];
  const attempt = attemptOf('text', before, ' Bonjour ');
  assert.equal(verdictOf(attempt, before, false), 'unknown');
  assert.equal(verdictOf(attempt, before, true), 'missing');
  assert.equal(verdictOf(attempt, [...before, message('2')], true), 'found');
  assert.equal(verdictOf(attempt, [...before, message('2', { mine: false })], true), 'missing');
  assert.equal(verdictOf(attempt, [...before, message('2', { body: 'Autre' })], true), 'missing');
});

test('reconnaît un vocal envoyé, pas un texte', () => {
  const attempt = attemptOf('voice', []);
  assert.equal(verdictOf(attempt, [message('1')], true), 'missing');
  assert.equal(verdictOf(attempt, [message('1', { audio: true, body: '' })], true), 'found');
});

test('écrit et dit les durées', () => {
  assert.equal(duration(42_900), '0:42');
  assert.equal(duration(300_000), '5:00');
  assert.equal(duration(Number.NaN), '0:00');
  assert.equal(spokenDuration(61_000), '1 minute 1 seconde');
  assert.equal(spokenDuration(0), '0 seconde');
});

test('ne montre jamais un texte technique', () => {
  assert.equal(toChatError('cancelled'), undefined);
  assert.equal(toChatError('constructor'), 'unavailable');
  assert.equal(toChatError('chat-check'), 'chat-check');
  assert.match(chatErrorMessage('chat-check'), /avant de renvoyer/);
  for (const { found, missing } of Object.values(attemptText)) assert.notEqual(found, missing);
});

test('nomme le type des pièces jointes', () => {
  assert.equal(describeDocument('video/mp4', 2 * 1024 * 1024), 'Vidéo, 2,0 Mo');
  assert.equal(describeDocument('audio/mpeg', 2048), 'Audio, 2 Ko');
  assert.equal(describeDocument('inconnu', 2048), 'Document, 2 Ko');
});

test('a later text or unrelated file cannot confirm an uncertain attachment',()=>{
  const previous=message('1',{attachment:'IMAGE'});
  for(const [mime,matching] of [
    ['image/png',{attachment:'IMAGE'}],['application/pdf',{attachment:'FILE'}],
    ['video/mp4',{attachment:'VIDEO'}],['audio/mpeg',{audio:true}],
  ]){
    const pending=attemptOf('file',[previous],'',mime);
    assert.equal(verdictOf(pending,[previous,message('2')],false),'unknown');
    assert.equal(verdictOf(pending,[previous,message('2')],true),'missing');
    assert.equal(verdictOf(pending,[message('3',{...matching,mine:false})],true),'missing');
    assert.equal(verdictOf(pending,[message('4',matching)],true),'found');
  }
  assert.equal(verdictOf(attemptOf('file',[],'','image/jpeg'),[message('5',{attachment:'VIDEO'})],true),'missing');
  assert.equal(verdictOf(attemptOf('text',[],'hello'),[message('6',{body:'hello',attachment:'FILE'})],true),'missing');
});
