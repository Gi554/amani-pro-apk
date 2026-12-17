import test from 'node:test';
import assert from 'node:assert/strict';
import {callRecovery} from '../src/services/callRecovery.ts';

test('a long media outage interrupts once even with repeated events',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let failures=0;
  const recovery=callRecovery(()=>failures++);
  recovery.state('disconnected');
  t.mock.timers.tick(19000);
  recovery.state('disconnected');
  recovery.state('connecting');
  assert.equal(failures,0);
  t.mock.timers.tick(1000);
  recovery.state('disconnected');
  t.mock.timers.tick(20000);
  assert.equal(failures,1);
});

test('brief interruptions recover and each new outage gets its own deadline',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let failures=0;
  const recovery=callRecovery(()=>failures++);
  recovery.state('disconnected');
  t.mock.timers.tick(18000);
  recovery.state('connected');
  recovery.state('disconnected');
  t.mock.timers.tick(3000);
  assert.equal(failures,0);
  t.mock.timers.tick(17000);
  assert.equal(failures,1);
});

test('leaving cancels interruption even if another disconnect arrives',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const recovery=callRecovery(()=>assert.fail());
  recovery.state('disconnected');
  recovery.stop();
  recovery.state('disconnected');
  t.mock.timers.tick(30000);
});

test('acceptance just before the ringing deadline gives media its own window',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let failures=0;
  const recovery=callRecovery(()=>failures++);
  recovery.waitFor('pending');
  t.mock.timers.tick(89000);
  recovery.waitFor('active');
  t.mock.timers.tick(29000);
  recovery.waitFor('pending');
  recovery.waitFor('active');
  assert.equal(failures,0);
  t.mock.timers.tick(1000);
  assert.equal(failures,1);
});
