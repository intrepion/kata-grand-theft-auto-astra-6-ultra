import './loader.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Vector3} from './three-double.mjs';
const {ThirdPersonCamera}=await import('../../../src/camera.ts');
const p=new Vector3();
const player=(heading=0,driving=false,speed=0,moving=false)=>({position:p,heading,driving,speed,moving});
const near=(a,b)=>assert.ok(Math.abs(a-b)<0.0001,[a,b]);
test('orbit changes walking direction and normalizes diagonals',()=>{
 const rig=new ThirdPersonCamera([]);rig.reset(p,0);assert.deepEqual(rig.movement(0,0),{x:0,z:0});
 near(rig.movement(1,0).z,1);rig.orbit(-Math.PI/0.008,0);
 const v=rig.movement(1,1);near(v.x,Math.SQRT1_2);near(v.z,-Math.SQRT1_2);
});
test('zoom clamps and camera resize guards zero geometry',()=>{
 const rig=new ThirdPersonCamera([]);rig.resize(800,0);assert.equal(rig.camera.aspect,800);
 rig.reset(p,0);for(let i=0;i<8;i++)rig.zoom(100000);
 for(let i=0;i<80;i++)rig.update(player(),0.1);near(rig.camera.position.z,-7.3*1.5);
 for(let i=0;i<8;i++)rig.zoom(-100000);rig.update(player(),0.1);near(rig.camera.position.z,-7.3*0.74);
});
test('solid building contracts the boom, tall clearance bypasses short wall',()=>{
 const obstacle={minX:-1,maxX:1,minZ:-4,maxZ:-3};
 const blocked=new ThirdPersonCamera([obstacle]);blocked.reset(p,0);assert.ok(blocked.camera.position.z > -3);
 const clear=new ThirdPersonCamera([{...obstacle,maxY:0.1}]);clear.reset(p,0);near(clear.camera.position.z,-7.3);
});

test('vehicle follow disengages during manual orbit and returns after movement',()=>{
 const rig=new ThirdPersonCamera([]);rig.reset(p,0,true);
 rig.orbit(-200,50); const manual=rig.yaw;
 for(let i=0;i<15;i++)rig.update(player(0,true,20,true),0.1);
 near(rig.yaw,manual);
 for(let i=0;i<52;i++)rig.update(player(0,true,60,true),0.1);
 near(rig.yaw,0); near(rig.camera.fov,67);
});
test('manual recenter chooses the short direction across the wrap boundary',()=>{
 const rig=new ThirdPersonCamera([]); rig.reset(p,Math.PI-0.05);
 rig.recenter(-Math.PI+0.05); rig.update(player(),0.1);
 assert.ok(Math.abs(rig.yaw)>3);
 for(let i=0;i<30;i++)rig.update(player(),0.1);
 near(rig.yaw,-Math.PI+0.05);
});
