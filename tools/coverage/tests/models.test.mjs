import {registerHooks} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh} from './models-double.mjs';
registerHooks({resolve(spec,ctx,next){
 const isModel=ctx.parentURL===new URL('../../../src/models.ts',import.meta.url).href;
 return isModel && (spec==='three'||spec==='three/addons/utils/BufferGeometryUtils.js') ? next(new URL('./models-double.mjs',import.meta.url).href,ctx):next(spec,ctx);
}});
const {createCar,createPerson,createMarker}=await import('../../../src/models.ts');
const meshes=o=>o.children.filter(x=>x instanceof Mesh);
const batches=o=>meshes(o).filter(m=>m.geometry.sources);
test('civilian body batches static parts; police beacons remain independent',()=>{
 const vanilla=createCar(0x846622);
 const police=createCar(0x846622,true);
 assert.ok(meshes(vanilla).every(m=>!m.name.startsWith('police-')));
 assert.ok(batches(vanilla).some(m=>m.material.rgb===0x846622));
 const beacons=meshes(police).filter(m=>m.name.startsWith('police-'));
 assert.deepEqual(beacons.map(b=>[b.name,b.position.x,b.material.emissive]),[['police-red',-0.37,0xff405a],['police-blue',0.37,0x42a4ff]]);
 assert.ok(beacons.every(b=>!b.geometry.sources));
 assert.ok(batches(police).some(m=>m.material.rgb===0x21303c));
 assert.ok(batches(police).flatMap(m=>m.geometry.sources).every(g=>g.disposed&&g.cleared&&!('uv' in g.attributes)));
 assert.ok(batches(vanilla).some(m=>m.material.transparent&&m.castShadow===false));
});
test('characters keep four movable limb pivots with vertex colors baked separately',()=>{
 const person=createPerson(0x9f5623);
 const limbs=person.children.filter(x=>x instanceof Group);
 assert.deepEqual(limbs.map(x=>x.name),['leg-left','arm-left','leg-right','arm-right']);
 assert.equal(limbs[0].position.x,-limbs[2].position.x);
 assert.equal(limbs[1].position.x,-limbs[3].position.x);
 for(const limb of limbs){
   const [m]=batches(limb);
   assert.equal(limb.children.length,1);
   assert.equal(m.material.vertexColors,true);
   assert.equal(m.geometry.sources.length,2);
   for(const g of m.geometry.sources) assert.equal(g.getAttribute('color').count,g.getAttribute('position').count);
 }
 assert.ok(batches(person).some(m=>m.material.transparent&&!m.castShadow));
});
test('markers batch the raised arrow apart from both ground rings',()=>{
 const marker=createMarker(0x123456);
 const parts=batches(marker);
 assert.equal(parts.length,2);
 const ring=parts.find(m=>m.material.transparent);
 const arrow=parts.find(m=>m.material.emissive===0x123456);
 assert.equal(ring.geometry.sources.length,2);assert.equal(arrow.geometry.sources.length,2);
 assert.equal(ring.material.depthWrite,false);
 assert.ok(ring.geometry.sources.every(g=>g.matrix.rotation.x===-Math.PI/2));
 assert.ok(arrow.geometry.sources.every(g=>g.matrix.xyz.y>3.5));
});
