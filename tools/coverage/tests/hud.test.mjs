import assert from 'node:assert/strict';
import {test} from 'node:test';
import {HUD} from '../../../src/hud.ts';

function fixture() {
  const elements = new Map(), timers = [];
  const doc = {};
  class El {
    children = []; style = {}; attrs = {}; handlers = {}; flags = new Set();
    classList = { add: k => this.flags.add(k), remove: k => this.flags.delete(k),
      contains: k => this.flags.has(k), toggle: (k,v) => v ? this.flags.add(k) : this.flags.delete(k) };
    setAttribute(k,v) { this.attrs[k] = v; }
    addEventListener(k,f) { this.handlers[k] = f; }
    click() { this.handlers.click?.(); }
    focus() { doc.activeElement = this; }
    querySelector() { return this.children[0]; }
    querySelectorAll() { return this.children; }
    contains(x) { return this.children.includes(x); }
    append(x) { x.parent = this; this.children.push(x); }
    get firstElementChild() { return this.children[0]; }
    remove() { this.parent.children.splice(this.parent.children.indexOf(this),1); }
  }
  const get = id => { if(!elements.has(id)) elements.set(id,new El()); return elements.get(id); };
  const steps = Array.from({length:3}, () => { const e = new El(); e.append(new El()); return e; });
  for(let i=0;i<5;i++) get('wanted').append(new El());
  const modals = ['welcome','pause','help','result'].map(x=>get(x+'-modal'));
  modals[0].append(get('start-button')); modals[0].append(get('welcome-other'));
  modals[1].append(get('resume-button'));
  modals[2].append(get('close-help'));
  modals[3].append(get('result-done'));
  modals.slice(1).forEach(x=>x.classList.add('hidden'));
  Object.assign(doc, {body:new El(),getElementById:get, querySelectorAll:()=>steps,
    querySelector:()=>modals.find(x=>!x.flags.has('hidden')) ?? null,
    addEventListener:(k,f)=>doc[k]=f, createElement:()=>new El()});
  globalThis.document = doc;
  globalThis.window = {setTimeout:f=>timers.push(f)};
  const state = {cash:1250.2,wanted:2.1,speed:200,vehicle:'coupe',health:20,missionTitle:'Delivery',
    missionText:'Go',missionStep:1,district:'docks',onFoot:false,paused:false,missionCount:2,reward:1999};
  let hud, starts=0, sound=false;
  const update = () => hud.update(state);
  hud = new HUD({start:()=>starts++,togglePause:()=>{state.paused=!state.paused;update();},
    toggleSound:()=>sound=!sound,interact:()=>{},reset:()=>{}});
  return {doc,get,steps,timers,hud,state,update,starts:()=>starts};
}

test('HUD displays money, mission progress, wanted stars and capped meters', () => {
  const {get,steps,state,update} = fixture();
  update();
  assert.equal(get('cash').textContent,'$1,250');
  assert.equal(get('mission-reward-amount').textContent,'+$1,999');
  assert.equal(get('mission-count').textContent,'STORY / 03');
  assert.equal(get('wanted').attrs['aria-label'],'Wanted level 3 of 5');
  assert.equal(get('wanted').children.filter(x=>x.flags.has('lit')).length,3);
  assert.equal(steps[0].children[0].textContent,'✓');
  assert.equal(steps[1].flags.has('active'),true);
  assert.equal(get('health-fill').style.background,'var(--orange)');
  assert.equal(get('speed-progress').style.width,'100%');
  Object.assign(state,{health:110,wanted:12,onFoot:true,speed:0});
  update(); update();
  assert.equal(get('health-fill').style.width,'100%');
  assert.equal(get('speed').textContent,'000');
  assert.equal(get('wanted').attrs['aria-label'],'Wanted level 5 of 5');
  assert.equal(get('interaction-text').textContent,'ENTER A NEARBY VEHICLE');
});
test('welcome traps focus; help restores the previous pause state', () => {
  const {doc,get,state,starts} = fixture();
  let trapped=false;
  doc.keydown({key:'Tab',shiftKey:true,preventDefault:()=>trapped=true});
  assert.equal(trapped,true);
  assert.equal(doc.activeElement,get('welcome-other'));
  get('help-button').click();
  assert.equal(state.paused,false);
  get('start-button').click();
  assert.equal(starts(),1);
  assert.equal(doc.activeElement,get('game'));
  get('help-button').click();
  assert.equal(state.paused,true);
  assert.equal(doc.activeElement,get('close-help'));
  get('help-done').click();
  assert.equal(state.paused,false);
  get('pause-button').click();
  get('pause-help').click();
  get('close-help').click();
  assert.equal(state.paused,true);
  get('resume-button').click();
  assert.equal(state.paused,false);
});
test('sound and mission results update accessibility and clean up toasts', () => {
  const {get,hud,state,timers} = fixture();
  get('start-button').click();
  get('sound-button').click();
  assert.equal(get('sound-button').attrs['aria-pressed'],'true');
  get('sound-button').click();
  assert.equal(get('sound-button').attrs['aria-label'],'Enable sound');
  hud.toast('A'); hud.toast('B','danger');
  assert.equal(get('toast-region').children.length,3);
  while(timers.length) timers.shift()();
  assert.equal(get('toast-region').children.length,0);
  hud.showResult('Complete','Done');
  assert.equal(get('result-title').textContent,'Complete');
  assert.equal(state.paused,true);
  assert.equal(get('pause-modal').flags.has('hidden'),true);
  get('result-done').click();
  assert.equal(state.paused,false);
  assert.equal(get('result-modal').flags.has('hidden'),true);
});

test('keyboard focus wraps both ways only while a modal is active', () => {
  const {doc,get,state,update}=fixture();
  get('pause-button').click();
  assert.equal(state.paused,false,'pause is inactive on the welcome screen');
  const dispatch=(key,shiftKey=false)=>{
    let blocked=false;
    doc.keydown({key,shiftKey,preventDefault(){blocked=true;}});
    return blocked;
  };
  get('welcome-other').focus();
  assert.equal(dispatch('Tab'),true);
  assert.equal(doc.activeElement,get('start-button'));
  assert.equal(dispatch('Tab'),false,'ordinary tab navigation inside a modal is not replaced');
  get('game').focus();
  assert.equal(dispatch('Tab',true),true);
  assert.equal(doc.activeElement,get('welcome-other'));
  get('game').focus();
  assert.equal(dispatch('Tab'),true);
  assert.equal(doc.activeElement,get('start-button'));
  assert.equal(dispatch('Enter'),false);
  get('start-button').click();
  assert.equal(dispatch('Tab'),false,'ordinary gameplay keeps native tab navigation');
  get('help-button').click();
  assert.equal(state.paused,true);
  get('pause-button').click();
  assert.equal(get('help-modal').flags.has('hidden'),true);
  assert.equal(state.paused,false);
  assert.equal(doc.activeElement,get('game'));
  get('help-button').click();
  state.paused=false;update();
  assert.equal(get('help-modal').flags.has('hidden'),true,'external resume closes the help overlay');
  get('result-done').click();
  assert.equal(state.paused,false,'dismissal cannot pause already-resumed gameplay');
});

test('focus is not trapped when a dialog has no usable controls', () => {
  const {doc,get}=fixture();
  get('welcome-modal').children.length=0;
  const previous=doc.activeElement;
  let prevented=false;
  doc.keydown({key:'Tab',preventDefault(){prevented=true;}});
  assert.equal(prevented,false);
  assert.equal(doc.activeElement,previous);
});

test('startup identifies missing HUD markup before attaching listeners', () => {
  const {doc}=fixture();
  const get=doc.getElementById;
  doc.getElementById=id=>id==='speed'?null:get(id);
  assert.throws(()=>new HUD({}), /Missing HUD element: speed/);
});
