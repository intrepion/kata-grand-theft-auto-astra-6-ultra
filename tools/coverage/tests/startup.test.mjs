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
   if(url===main)return {...r,source:'import.meta.env = Object.freeze({DEV:true});\n'+r.source+`
     Object.assign(window.__vice, {fixture: () => ({
       activeCar, cars, policePool, pedestrians, world, heat,
     })});
   `};
   return r;
 }
});
function setup(){
 const elements=new Map(),frames=[],timers=[],doc={};
 const arcs=[];
 const contexts=[];
 const context=new Proxy({arc(x,z,r){arcs.push({x,z,r,color:this.fillStyle});}},
  {get:(o,k)=>o[k]??(()=>{})});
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
 const moveTouch=get('touch-forward'), brakeTouch=get('touch-brake');
 moveTouch.dataset={control:'w'};brakeTouch.dataset={control:'space'};
 const steps=Array.from({length:3},()=>{const e=new El();e.append(new El());return e});
 for(let i=0;i<5;i++)get('wanted').append(new El());
 const modals=['welcome','pause','help','result'].map(x=>get(x+'-modal'));
 for(const [i,id] of ['start-button','resume-button','close-help','result-done'].entries()) modals[i].append(get(id));
 modals.slice(1).forEach(m=>m.classList.add('hidden'));
 Object.assign(doc,{body:new El(),getElementById:get,
   querySelectorAll:s=>s==='.mission-step'?steps:s==='[data-control]'?[moveTouch,brakeTouch]:[],
   querySelector:s=>s.startsWith('#')?get(s.slice(1)):modals.find(x=>!x.flags.has('hidden'))??null,
   addEventListener:(k,f)=>doc[k]=f,createElement:()=>new El()});
 const win={devicePixelRatio:3,innerWidth:800,innerHeight:600,setTimeout:f=>timers.push(f),addEventListener:(k,f)=>win[k]=f};
 const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 const channel=defaults=>({...defaults,connect(){}});
 class Audio {
  currentTime=0; destination={}; starts=0;
  constructor(){contexts.push(this);}
  resume(){return Promise.resolve();}
  createGain(){return channel({gain:param()});}
  createBiquadFilter(){return channel({frequency:param()});}
  createOscillator(){return channel({frequency:param(),start:()=>this.starts++,stop(){}});}
 }
 Object.assign(globalThis,{document:doc,window:win,AudioContext:Audio,location:{search:'?test'},requestAnimationFrame:f=>frames.push(f)});
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({cash:425,missionCount:2}),setItem(k,v){globalThis.__savedVice=[k,JSON.parse(v)]}}});
 return {doc,get,win,frames,arcs,contexts};
}
test('entry starts, pauses, walks, takes and exits a vehicle, and recovers the interrupted job',async()=>{
 const {doc,get,win,frames,arcs,contexts}=setup();
 await import(main);
 const r=globalThis.__renderer;
 assert.equal(r.options.canvas,get('game'));assert.equal(r.ratio,1.75);
 assert.deepEqual(r.sizes,[[800,600]]);
 assert.equal(get('cash').textContent,'$425');
 assert.equal(win.__vice.snapshot().started,false);
 assert.equal(win.__vice.snapshot().paused,true);
 const preflight=get('game');
 let scrollPrevented=false;
 preflight.handlers.wheel({deltaY:100,preventDefault(){scrollPrevented=true}});
 assert.equal(scrollPrevented,true);
 preflight.handlers.pointerdown({button:0,pointerId:12,preventDefault(){assert.fail('welcome must ignore look gestures')}});
 assert.equal(preflight.flags.has('looking'),false);
 win.keydown({key:'Escape',preventDefault(){}});
 assert.equal(win.__vice.snapshot().paused,true);
 const welcomeTime=performance.now()+20;
 frames.shift()(welcomeTime);
 assert.equal(r.info.render.calls,1,'welcome draws without starting movement');
 assert.equal(contexts.length,0);
 get('start-button').click();
 get('sound-button').click();
 assert.equal(contexts.length,1);
 assert.equal(contexts[0].starts,1);
 assert.equal(get('sound-button').attrs['aria-pressed'],'true');
 get('sound-button').click();
 assert.equal(get('sound-button').attrs['aria-pressed'],'false');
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
 frames.shift()(welcomeTime+40);
 assert.equal(r.info.render.calls,2);assert.equal(frames.length,1);
 const snapshot=()=>win.__vice.snapshot();
 const key=(k,repeat=false)=>{let handled=false;win.keydown({key:k,repeat,preventDefault(){handled=true}});return handled};
 let now=welcomeTime+80;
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

 // Editing fields and focused button activation must retain native input.
 const inputKey=(key,target)=>{let blocked=false;win.keydown({key,target,repeat:false,preventDefault(){blocked=true}});return blocked;};
 const editing={matches:selector=>selector==='input,textarea,select'};
 const button={matches:()=>false,closest:selector=>selector==='button'};
 assert.equal(inputKey('p',editing),false);
 assert.equal(snapshot().paused,false);
 assert.equal(inputKey(' ',button),false);
 assert.equal(inputKey('q',button),false);
 assert.equal(mouse('pointerdown',10,10,7,2),true);
 assert.equal(mouse('pointerdown',13,15,8,0),false);
 assert.equal(canvas.captured,7);
 const lockedYaw=snapshot().cameraYaw;
 key('p');assert.equal(snapshot().paused,true);
 mouse('pointermove',90,40);
 assert.equal(snapshot().cameraYaw,lockedYaw);
 mouse('lostpointercapture',0,0);
 assert.equal(canvas.flags.has('looking'),false);
 assert.equal(mouse('pointerdown',10,10,9,0),false);
 const stopped=snapshot();
 const pointer=id=>({pointerId:id,preventDefault(){}});
 get('touch-forward').handlers.pointerdown(pointer(8));
 get('touch-forward').handlers.pointerup();
 frame();assert.deepEqual([snapshot().x,snapshot().z],[stopped.x,stopped.z]);
 doc.visibilitychange();win.blur();
 assert.equal(snapshot().paused,true);
 get('resume-button').click();
 win.__vice.teleport(0,10);
 // Recover once while storage refuses persistence; the paid recovery still
 // restores player control. The fixture simulates a browser storage refusal.
 const previousCash=snapshot().cash;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem(){throw Error('write refused');}}});
 key('r');
 assert.equal(snapshot().cash,previousCash-250);
 assert.equal(get('result-title').textContent,'Back on the road.');
 get('result-done').click();
 assert.equal(snapshot().onFoot,true);
 win.__vice.teleport(0,10);
 const touch=get('touch-forward'), from=snapshot();
 touch.handlers.pointerdown(pointer(9));
 frame();
 const movedByTouch=snapshot();
 assert.equal(touch.captured,9);
 assert.ok(Math.hypot(movedByTouch.x-from.x,movedByTouch.z-from.z)>.02);
 touch.handlers.pointercancel();
 frame();
 assert.deepEqual([snapshot().x,snapshot().z],[movedByTouch.x,movedByTouch.z]);
 for(let i=0;i<12;i++)frame();
 const beforeZoom=snapshot();
 const cameraDistance=s=>Math.hypot(s.cameraX-s.x,s.cameraZ-s.z);
 canvas.handlers.wheel({deltaY:-400,preventDefault(){}});
 for(let i=0;i<3;i++)frame();
 assert.ok(cameraDistance(snapshot()) < cameraDistance(beforeZoom) - .2, 'wheel zoom brings the camera closer');
 mouse('pointerdown',100,100);
 mouse('pointermove',170,110);
 mouse('pointerup',170,110);
 const newYaw=snapshot().cameraYaw;
 get('camera-reset').click();frame();
 assert.notEqual(snapshot().cameraYaw,newYaw);

 for(const [x,z,district] of [[-90,0,'MARINA BAY'],[90,0,'OCEAN DRIVE'],[0,-70,'NORTHSIDE'],[0,75,'PALM PROMENADE']]) {
  win.__vice.teleport(x,z);
  for(let i=0;i<3;i++)frame();
  assert.equal(get('district').textContent,district);
 }


 // Stage the fictional game world, then drive its ordinary input and frame loop.
 // A decorative fixture wall traps both sides only for the blocked-exit check.
 const fixture=win.__vice.fixture;
 win.__vice.teleport(0,0);
 const runStart=snapshot();
 key('shift');key('w');frame();win.keyup({key:'w'});win.keyup({key:'shift'});
 const runEnd=snapshot();
 assert.ok(Math.hypot(runEnd.x-runStart.x,runEnd.z-runStart.z)>.4);
 const parked=fixture().cars.find(car=>!car.police && !car.traffic);
 parked.mesh.position.set(3.5,0.1,9);
 win.__vice.teleport(3.5,9);
 get('interact-touch').click();
 assert.equal(snapshot().onFoot,false);
 fixture().activeCar.state.speed=8;
 get('interact-touch').click();
 assert.match(get('toast-region').children.at(-1).textContent,/Slow down/);
 assert.equal(snapshot().onFoot,false);
 win.__vice.teleport(0,0);
 const {world}=fixture();
 const wall={minX:-6,maxX:6,minZ:-6,maxZ:6};
 world.obstacles.push(wall);
 get('interact-touch').click();
 assert.match(get('toast-region').children.at(-1).textContent,/doors are blocked/);
 assert.equal(snapshot().onFoot,false);
 world.obstacles.pop();

 // An expired in-game countdown advances the mission, removes patrol markers,
 // and permits the same rendering objects to be recycled.
 const {cars,heat,policePool}=fixture();
 heat.wanted=1;
 frame();frame();
 const renderedCops=cars.filter(car=>car.police);
 assert.ok(renderedCops.length>0);
 renderedCops.forEach(car=>car.mesh.position.set(96,0.1,-96));
 Object.assign(heat,{wanted:1,hiddenFor:7.99,grace:0});
 win.__vice.teleport(0,0);
 const arcStart=arcs.length;
 frame();frame();frame();
 assert.equal(snapshot().wanted,0);
 assert.equal(snapshot().missionStep,2);
 assert.equal(cars.filter(car=>car.police).length,0);
 assert.equal(policePool.at(-1).mesh.visible,false);
 assert.ok(arcs.slice(arcStart).some(arc=>arc.r===5),'delivery marker still draws');
 const pooled=policePool.at(-1);
 heat.wanted=1;
 frame();
 assert.ok(cars.includes(pooled));
 assert.equal(pooled.mesh.visible,true);
 assert.equal(snapshot().missionStep,1);
 win.__vice.teleport(108,85);
 pooled.mesh.position.set(0,0.1,0);
 pooled.waypoint=undefined;
 frame();
 assert.ok(pooled.waypoint,'a distant actor receives an intersection waypoint');
 const pathBlock={minX:-5,maxX:5,minZ:-5,maxZ:5};
 world.obstacles.push(pathBlock);
 frame();
 world.obstacles.pop();
 assert.equal(pooled.waypoint,undefined,'static collision releases the old waypoint');
 pooled.mesh.position.set(-108,0.1,-95);
 frame();
 assert.ok(Math.hypot(pooled.mesh.position.x-108,pooled.mesh.position.z-85)<75);
 for(let i=0;i<3;i++)frame();
 assert.ok(arcs.slice(arcStart).some(arc=>arc.r===3.5 && /#e45b5b|#588dcb/.test(arc.color)));

 // On a disposable stretch of the virtual map, impact reduces health once,
 // and a later fatal impact restores play with the stated in-game deduction.
 const active=fixture().activeCar;
 const obstacle={minX:-12,maxX:12,minZ:19.6,maxZ:20};
 world.obstacles.push(obstacle);
 win.__vice.teleport(0,18);
 active.state.angle=0;
 active.state.speed=20;
 const prior=snapshot().health;
 frame();
 assert.ok(snapshot().health<prior);
 assert.equal(canvas.flags.has('impact'),true);
 assert.ok(snapshot().speed<0);
 active.state.speed=20;
 const after=snapshot().health;
 frame();
 assert.equal(snapshot().health,after,'impact cooldown prevents repeat damage next frame');
 world.obstacles.pop();
 win.__vice.teleport(0,15);
 for(let i=0;i<20;i++)frame();
 world.obstacles.push(obstacle);
 win.__vice.teleport(0,18);
 active.state.angle=0;
 active.state.speed=20;
 win.__vice.setHealth(1);
 const beforeCrash=snapshot().cash;
 frame();
 world.obstacles.pop();
 assert.equal(snapshot().health,100);
 assert.equal(snapshot().cash,Math.max(0,beforeCrash-500));
 assert.equal(snapshot().onFoot,true);
 assert.equal(get('result-title').textContent,'Busted.');


 get('result-done').click();
 for(let i=0;i<20;i++)frame();
 const {pedestrians}=fixture();
 const nearby=cars.find(car=>!car.police && !car.traffic);
 const prop=cars.find(car=>car!==nearby && !car.police && !car.traffic);
 nearby.mesh.position.set(0,0.1,10);
 prop.mesh.position.set(0,0.1,12.1);
 prop.collisionCooldown=0;
 win.__vice.teleport(0,10);
 get('interact-touch').click();
 assert.equal(fixture().activeCar,nearby);
 Object.assign(fixture().activeCar.state,{speed:15,angle:0});
 const bystander=pedestrians[0];
 bystander.origin={x:0,z:11};bystander.axis='x';bystander.mesh.position.set(0,0.1,11);
 const collisionHealth=snapshot().health;
 frame();
 assert.ok(snapshot().health<collisionHealth);
 assert.ok(snapshot().speed<0);
 assert.ok(prop.collisionCooldown>0);
 assert.match(get('toast-region').children.at(-1).textContent,/Hit and run reported/);
 assert.equal(canvas.flags.has('impact'),true);

 // Contact in the simulation accumulates only while the player's vehicle is stopped.
 for(const cop of cars.filter(car=>car.police)) cop.mesh.position.set(3,0.1,10);
 const stoppedCar=fixture().activeCar;
 const charges=snapshot().cash;
 for(let i=0;i<78 && get('result-modal').flags.has('hidden');i++){
  win.__vice.teleport(0,10);
  stoppedCar.state.angle=0;
  for(const cop of cars.filter(car=>car.police))cop.mesh.position.set(0,0.1,12);
  frame();
 }
 assert.equal(get('result-title').textContent,'Busted.');
 assert.equal(snapshot().cash,Math.max(0,charges-500));
 assert.equal(snapshot().wanted,0);
 get('result-done').click();
 key('p');get('reset-button').click();
 assert.equal(get('result-title').textContent,'Back on the road.');
 assert.equal(snapshot().onFoot,true);

});
