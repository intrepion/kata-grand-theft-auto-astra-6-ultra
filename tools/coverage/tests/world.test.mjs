import {registerHooks} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,InstancedMesh} from './world-double.mjs';
registerHooks({resolve(spec,ctx,next){return spec==='three'&&ctx.parentURL===new URL('../../../src/world.ts',import.meta.url).href?next(new URL('./world-double.mjs',import.meta.url).href,ctx):next(spec,ctx)}});
const {createWorld,groundHeight}=await import('../../../src/world.ts');
test('walkable elevations distinguish roads, sidewalks, normal paving and plaza tiers',()=>{
 for(const [x,z,h] of [[0,0,0.175],[103.5,0,0.405],[0,-103.5,0.405],[-72,-72,0.4525],[-55,-72,0.425],[24,24,0.545],[29,29,0.675],[28,27,0.51],[40.8,24,0.425],[-72,72,0.545],[-72,57.2,0.545],[-58,72,0.545],[-58,86,0.51]]) assert.equal(groundHeight(x,z),h,`at ${x}, ${z}`);
});
function build(withCanvas){
 const labels=[];
 globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext(kind){assert.equal(kind,'2d');return withCanvas?{fillRect(){},fillText(label){labels.push(label)}}:null}}}};
 const scene=new Group();
 return {world:createWorld(scene),labels,batches:scene.children.filter(m=>m instanceof InstancedMesh),signs:scene.children.filter(m=>m.material.map)};
}
const position=p=>[p.x,p.y,p.z];
test('city has separate accessible road anchors, solid footprints and repeatable instance batches',()=>{
 const a=build(true), b=build(false);
 assert.deepEqual(a.world.roadXs,[-96,-48,0,48,96]);assert.deepEqual(a.world.roadZs,a.world.roadXs);assert.notEqual(a.world.roadXs,a.world.roadZs);
 assert.equal(a.world.bounds,121);
 for(const [name,coords] of [['spawn',[5,0.5,12]],['garage',[-48,0.3,-79]],['missionPickup',[48,0.3,25]]]){
   const p=a.world[name];assert.deepEqual(position(p),coords);
   assert.ok(a.world.obstacles.every(o=>p.x<o.minX||p.x>o.maxX||p.z<o.minZ||p.z>o.maxZ));
 }
 assert.ok(a.world.obstacles.length>30);
 assert.ok(a.world.obstacles.every(o=>o.minX<o.maxX&&o.minZ<o.maxZ));
 assert.deepEqual(a.world.obstacles,b.world.obstacles);
 for(const m of a.batches){
    assert.ok(m.count>0&&m.bounded&&m.castShadow&&m.receiveShadow);
    assert.ok(m.instanceMatrix.needsUpdate&&m.instanceColor.needsUpdate);
    assert.equal(m.matrices.length,m.count);assert.equal(m.colors.length,m.count);
    assert.ok(m.matrices.every(parts=>parts.length===9&&parts.every(Number.isFinite)));
 }
 assert.deepEqual(a.batches.map(m=>m.matrices),b.batches.map(m=>m.matrices));
 assert.deepEqual(a.batches.map(m=>m.colors),b.batches.map(m=>m.colors));
 assert.ok(a.labels.includes('VICE DISTRICT'));assert.ok(a.labels.includes('OCEAN DRIVE'));assert.ok(a.labels.includes('PALM PLAZA'));
 assert.equal(a.signs.length,a.labels.length);assert.ok(a.signs.some(m=>m.rotation.x===-Math.PI/2));
 assert.equal(b.signs.length,0);
});
