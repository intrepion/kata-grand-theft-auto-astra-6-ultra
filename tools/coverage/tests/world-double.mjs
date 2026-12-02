import {Vector3 as Base,Mesh,BufferGeometry} from './models-double.mjs';
export {Mesh,BufferGeometry,BoxGeometry,CylinderGeometry,ConeGeometry,Float32BufferAttribute,DoubleSide,Group} from './models-double.mjs';
export const FrontSide=0,SRGBColorSpace='srgb';
export class Vector3 extends Base {
 applyAxisAngle(axis,a){if(axis.x||axis.y!==1||axis.z)throw Error('unexpected axis');return this.set(this.x*Math.cos(a)+this.z*Math.sin(a),this.y,-this.x*Math.sin(a)+this.z*Math.cos(a))}
}
export class Euler extends Base{}
export class Color {constructor(value){this.value=value}}
export class MeshStandardMaterial {constructor(o){Object.assign(this,o)}}
export class IcosahedronGeometry extends BufferGeometry{}
export class PlaneGeometry extends BufferGeometry{}
export class CanvasTexture {constructor(image){this.image=image}}
export class Quaternion {setFromEuler(e){this.euler=e}}
export class Matrix4 {
 compose(p,q,s){this.values=[p.x,p.y,p.z,q.euler.x,q.euler.y,q.euler.z,s.x,s.y,s.z]}
}
export class InstancedMesh extends Mesh {
 matrices=[];colors=[];instanceMatrix={};instanceColor={};
 constructor(g,m,count){super(g,m);this.count=count}
 setMatrixAt(i,m){this.matrices[i]=m.values.slice()}
 setColorAt(i,c){this.colors[i]=c.value}
 computeBoundingSphere(){this.bounded=true}
}
