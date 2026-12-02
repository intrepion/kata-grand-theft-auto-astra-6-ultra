import {registerHooks} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const main=new URL('../../../src/main.ts',import.meta.url).href;
const urls=Object.fromEntries(['atmosphere','camera','models','world'].map(x=>[new URL('../../../src/'+x+'.ts',import.meta.url).href,x]));
registerHooks({
 resolve(spec,ctx,next){
   const p=ctx.parentURL;
   if(p===main&&spec==='./style.css')return next(new URL('./startup-css.mjs',import.meta.url).href,ctx);
   if(p===main&&spec==='three')return next(new URL('./startup-renderer.mjs',import.meta.url).href,ctx);
   const name=urls[p];
   if(name&&(spec==='three'||(name==='models'&&spec.startsWith('three/addons/'))))
    return next(new URL(name==='camera'?'./three-double.mjs':'./'+name+'-double.mjs',import.meta.url).href,ctx);
   return next(spec,ctx);
 },
 load(url,ctx,next){
   const r=next(url,ctx);
   // Reproduce Vite's dev environment on the emitted test module only.
   if(url===main)return {...r,source:'import.meta.env = Object.freeze({DEV:true});\n'+r.source};
   return r;
 }
});
function setup(){
 const elements=new Map(),frames=[],timers=[],doc={};
 const context=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})});
 class El {
  children=[];style={};attrs={};handlers={};flags=new Set();
  classList={add:k=>this.flags.add(k),remove:k=>this.flags.delete(k),contains:k=>this.flags.has(k),toggle:(k,v)=>v?this.flags.add(k):this.flags.delete(k)};
  contains(x){return this.children.includes(x)}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,f){this.handlers[k]=f}
  click(){this.handlers.click?.()}
  focus(){doc.activeElement=this}
  querySelector(){return this.children[0]}
  querySelectorAll(){return this.children}
  append(x){x.parent=this;this.children.push(x)}
  setPointerCapture(p){this.captured=p}
  get firstElementChild(){return this.children[0]}
  remove(){this.parent.children.splice(this.parent.children.indexOf(this),1)}
  getContext(){return context}
 }
 const get=id=>{if(!elements.has(id))elements.set(id,new El());return elements.get(id)};
 const steps=Array.from({length:3},()=>{const e=new El();e.append(new El());return e});
 for(let i=0;i<5;i++)get('wanted').append(new El());
 const modals=['welcome','pause','help','result'].map(x=>get(x+'-modal'));
 for(const [i,id] of ['start-button','resume-button','close-help','result-done'].entries()) modals[i].append(get(id));
 modals.slice(1).forEach(m=>m.classList.add('hidden'));
 Object.assign(doc,{body:new El(),getElementById:get,
   querySelectorAll:s=>s==='.mission-step'?steps:[],
   querySelector:s=>s.startsWith('#')?get(s.slice(1)):modals.find(x=>!x.flags.has('hidden'))??null,
   addEventListener:(k,f)=>doc[k]=f,createElement:()=>new El()});
 const win={devicePixelRatio:3,innerWidth:800,innerHeight:600,setTimeout:f=>timers.push(f),addEventListener:(k,f)=>win[k]=f};
 Object.assign(globalThis,{document:doc,window:win,location:{search:'?test'},requestAnimationFrame:f=>frames.push(f)});
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({cash:425,missionCount:2}),setItem(k,v){globalThis.__savedVice=[k,JSON.parse(v)]}}});
 return {doc,get,win,frames};
}
test('entry starts, pauses, walks, takes and exits a vehicle, and recovers the interrupted job',async()=>{
 const {doc,get,win,frames}=setup();
 await import(main);
 const r=globalThis.__renderer;
 assert.equal(r.options.canvas,get('game'));assert.equal(r.ratio,1.75);
 assert.deepEqual(r.sizes,[[800,600]]);
 assert.equal(get('cash').textContent,'$425');
 assert.equal(win.__vice.snapshot().started,false);
 assert.equal(win.__vice.snapshot().paused,true);
 get('start-button').click();
 assert.equal(doc.activeElement,get('game'));
 assert.equal(win.__vice.snapshot().started,true);
 assert.equal(win.__vice.snapshot().paused,false);
 win.blur();assert.equal(win.__vice.snapshot().paused,true);
 assert.equal(get('pause-modal').flags.has('hidden'),false);
 get('resume-button').click();
 assert.equal(win.__vice.snapshot().paused,false);
 doc.hidden=true;doc.visibilitychange();assert.equal(win.__vice.snapshot().paused,true);
 win.innerWidth=1024;win.innerHeight=768;win.resize();
 assert.deepEqual(r.sizes.at(-1),[1024,768]);
 assert.equal(frames.length,1);
 frames.shift()(performance.now()+20);
 assert.equal(r.info.render.calls,1);assert.equal(frames.length,1);
 const snapshot=()=>win.__vice.snapshot();
 const key=(k,repeat=false)=>{let handled=false;win.keydown({key:k,repeat,preventDefault(){handled=true}});return handled};
 let now=performance.now()+60;
 const frame=()=>{frames.shift()(now);now+=40};
 assert.equal(key('e'),true);assert.equal(snapshot().onFoot,true);
 get('resume-button').click();
 const before=snapshot();
 assert.equal(key('w'),true); frame(); win.keyup({key:'w'});
 const moved=snapshot();
 assert.ok(Math.hypot(moved.x-before.x,moved.z-before.z)>0.01);
 frame();assert.deepEqual([snapshot().x,snapshot().z],[moved.x,moved.z]);
 win.__vice.teleport(90,110);
 assert.equal(key('e'),true);assert.equal(snapshot().onFoot,true);
 win.__vice.teleport(5,12);
 assert.equal(key('e'),true);assert.equal(snapshot().onFoot,false);
 assert.equal(snapshot().wanted,1);assert.equal(snapshot().missionStep,1);
 assert.equal(key('e',true),true);assert.equal(snapshot().onFoot,false);
 key('w');frame();win.keyup({key:'w'});
 assert.ok(snapshot().speed>0);
 win.__vice.teleport(3.5,9);
 key('e');assert.equal(snapshot().onFoot,true);
 key('e');assert.equal(snapshot().onFoot,false);assert.ok(snapshot().wanted<=1);
 assert.equal(key('r'),true);
 assert.equal(snapshot().cash,175);assert.equal(snapshot().wanted,0);
 assert.equal(snapshot().onFoot,true);assert.equal(snapshot().missionStep,0);
 assert.equal(get('result-title').textContent,'Back on the road.');
 get('result-done').click();assert.equal(snapshot().paused,false);

 win.__vice.teleport(-44.5,-61);
 key('e');assert.equal(snapshot().onFoot,false);
 win.__vice.clearHeat();frame();assert.equal(snapshot().missionStep,2);
 assert.equal(snapshot().cash,175);
 const dest=win.__vice.destination();
 win.__vice.setHealth(60);win.__vice.teleport(dest.x,dest.z);frame();
 assert.equal(get('result-title').textContent,'Job complete.');
 assert.equal(snapshot().cash,1675);assert.equal(snapshot().health,100);
 assert.equal(snapshot().missionCount,3);
 assert.deepEqual(globalThis.__savedVice,['vice-district-save-v1',{cash:1675,missionCount:3}]);
 assert.deepEqual(win.__vice.destination(),{x:48,z:-78});
 get('result-done').click();frame();assert.equal(snapshot().cash,1675);
 const canvas=get('game');
 const mouse=(k,x,y,id=7,button=0)=>{let handled=false;canvas.handlers[k]({button,clientX:x,clientY:y,pointerId:id,preventDefault(){handled=true}});return handled};
 const yaw=snapshot().cameraYaw;
 assert.equal(mouse('pointerdown',10,10,7,1),false);
 assert.equal(mouse('pointerdown',10,10),true);assert.equal(canvas.captured,7);
 mouse('pointermove',130,50,8);assert.equal(snapshot().cameraYaw,yaw);
 mouse('pointermove',130,50);assert.notEqual(snapshot().cameraYaw,yaw);
 assert.equal(canvas.flags.has('looking'),true);
 mouse('pointercancel',0,0);assert.equal(canvas.flags.has('looking'),false);
 const orbitYaw=snapshot().cameraYaw;key('c');frame();assert.notEqual(snapshot().cameraYaw,orbitYaw);

});
