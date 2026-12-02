import assert from 'node:assert/strict';
import {test} from 'node:test';
import {GameAudio} from '../../../src/audio.ts';

function fixture(rejectResume = false) {
  const contexts = [];
  const param = () => ({value:0, events:[], setTargetAtTime(...a){this.events.push(['target',...a])},
    setValueAtTime(...a){this.events.push(['set',...a])},
    linearRampToValueAtTime(...a){this.events.push(['linear',...a])},
    exponentialRampToValueAtTime(...a){this.events.push(['exp',...a])}});
  const node = extra => ({...extra, connect(to){this.connected = to}});
  globalThis.AudioContext = class {
    currentTime = 4; destination = {}; oscs = []; gains = []; resumes = 0;
    constructor(){contexts.push(this)}
    resume(){this.resumes++;return rejectResume ? Promise.reject(new Error('blocked')) : Promise.resolve()}
    createOscillator(){const o=node({frequency:param(),start(t){this.started = t ?? true},stop(t){this.stopped=t}});this.oscs.push(o);return o}
    createGain(){const g=node({gain:param()});this.gains.push(g);return g}
    createBiquadFilter(){return this.filter=node({frequency:param()})}
  };
  return {game:new GameAudio(),contexts};
}

test('engine is lazy, reused on unmute, and muted when paused or walking', async()=>{
  const {game,contexts} = fixture(true);
  game.update(30,true,false);game.chime();
  assert.equal(contexts.length,0);
  assert.equal(game.toggle(),true);
  const [ctx]=contexts;
  const [engine]=ctx.oscs;
  assert.equal(engine.type,'sawtooth');
  assert.equal(engine.connected.frequency.value,180);
  assert.equal(engine.connected.connected,ctx.gains[0]);
  assert.equal(ctx.gains[0].connected,ctx.destination);
  assert.equal(engine.started,true);
  game.update(-10,true,false); game.update(3,true,true); game.update(3,false,false);
  assert.deepEqual(engine.frequency.events[0],['target',66,4,0.06]);
  assert.deepEqual(ctx.gains[0].gain.events.map(x=>x[1]),[0.07,0,0]);
  assert.equal(game.toggle(),false);
  assert.deepEqual(ctx.gains[0].gain.events.at(-1),['target',0,4,0.1]);
  game.update(5,true,false);
  assert.equal(engine.frequency.events.length,3);
  assert.equal(game.toggle(),true);
  assert.equal(contexts.length,1); assert.equal(ctx.oscs.length,1); assert.equal(ctx.resumes,2);
  await new Promise(setImmediate);
});
test('success and failure signals schedule three distinct notes with envelopes',()=>{
  const {game,contexts} = fixture();
  game.toggle(); game.chime(); game.chime(false);
  const {oscs,gains,destination} = contexts[0];
  assert.deepEqual(oscs.slice(1).map(x=>x.frequency.value),[523,659,784,260,220,170]);
  oscs.slice(1).forEach((x,i)=>{
    const t = 4+i%3*0.11;
    assert.equal(x.type,'sine');assert.equal(x.started,t);assert.equal(x.stopped,t+0.3);
    assert.equal(x.connected,gains[i+1]); assert.equal(x.connected.connected,destination);
    assert.deepEqual(x.connected.gain.events,[['set',0,t],['linear',0.07,t+0.01],['exp',0.001,t+0.25]]);
  });
});
