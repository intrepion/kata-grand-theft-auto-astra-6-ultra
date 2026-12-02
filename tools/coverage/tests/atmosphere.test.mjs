import {registerHooks} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,BackSide} from './atmosphere-double.mjs';
registerHooks({resolve(spec,ctx,next){return spec==='three'&&ctx.parentURL===new URL('../../../src/atmosphere.ts',import.meta.url).href?next(new URL('./atmosphere-double.mjs',import.meta.url).href,ctx):next(spec,ctx)}});
const {createAtmosphere}=await import('../../../src/atmosphere.ts');
const setup=()=>{const scene=new Group();createAtmosphere(scene);return scene.children};
test('sky is drawn behind the scene, follows the camera and refreshes its matrix',()=>{
 const [sky]=setup();const [shader]=sky.material.args;
 assert.equal(sky.name,'coastal-sky');assert.ok(sky.renderOrder<0);assert.equal(sky.frustumCulled,false);
 assert.equal(shader.side,BackSide);assert.equal(shader.depthWrite,false);assert.equal(shader.fog,false);
 assert.ok(Math.abs(Math.hypot(...shader.uniforms.sunDirection.value.xyz)-1)<1e-12);
 sky.onBeforeRender(null,null,{matrixWorld:{xyz:[11,32,-7]}});
 sky.onBeforeRender(null,null,{matrixWorld:{xyz:[21,15,-2]}});
 assert.deepEqual(sky.position.xyz,[21,15,-2]);assert.equal(sky.updates,2);
});
test('coast uses one deterministic instanced skyline with valid transforms and colors',()=>{
 const [,coast]=setup();const [,repeat]=setup();
 assert.equal(coast.name,'distant-coast');assert.equal(coast.children.length,2);
 const [ridge,line]=coast.children;
 assert.ok(ridge.geometry.args[0].closed);assert.equal(ridge.geometry.args[1].depth,28);
 assert.equal(line.count,38);assert.equal(line.matrices.length,38);assert.ok(line.bounded);
 assert.ok(line.matrices.every(m=>m[2]<-264&&m.slice(3).every(v=>v>0)));
 assert.ok(line.colors.every(c=>c>=0.9&&c<=1.06));
 assert.deepEqual(line.matrices,repeat.children[1].matrices);
 assert.deepEqual(line.colors,repeat.children[1].colors);
});
