let serial=0;
export const DoubleSide=2;
export class Vector3{
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 clone(){return new Vector3(this.x,this.y,this.z)}
 copy(v){return this.set(v.x,v.y,v.z)}
 add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z)}
 sub(v){return this.set(this.x-v.x,this.y-v.y,this.z-v.z)}
 multiplyScalar(k){return this.set(this.x*k,this.y*k,this.z*k)}
 distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}
 normalize(){return this.multiplyScalar(1/Math.hypot(this.x,this.y,this.z))}
}
class Material {
 constructor({color,...options}){
   this.rgb=color;this.color={r:(color>>16&255)/255,g:(color>>8&255)/255,b:(color&255)/255};
   Object.assign(this,options);this.uuid=String(++serial);
 }
 dispose(){this.disposed=true}
}
export class MeshStandardMaterial extends Material{}
export class MeshBasicMaterial extends Material{}
export class BufferAttribute {constructor(array,itemSize){Object.assign(this,{array,itemSize,count:array.length/itemSize})}}
export class Float32BufferAttribute extends BufferAttribute{}
export class BufferGeometry {
 attributes={position:new BufferAttribute([0,0,0,1,0,0,0,1,0],3),uv:{}};
 clone(){const g=new BufferGeometry();g.attributes={...this.attributes};g.indices=this.indices;return g}
 deleteAttribute(k){delete this.attributes[k]}
 clearGroups(){this.cleared=true}
 applyMatrix4(matrix){this.matrix=matrix}
 getAttribute(k){return this.attributes[k]}
 setAttribute(k,v){this.attributes[k]=v}
 setIndex(i){this.indices=i}
 computeVertexNormals(){this.normals=true}
 dispose(){this.disposed=true}
}
export class BoxGeometry extends BufferGeometry{}
export class CylinderGeometry extends BufferGeometry{}
export class CircleGeometry extends BufferGeometry{}
export class RingGeometry extends BufferGeometry{}
export class ConeGeometry extends BufferGeometry{}
class Object3D {
 name='';position=new Vector3();scale=new Vector3(1,1,1);rotation={};
 quaternion={setFromUnitVectors:(_a,b)=>this.axis=b};
 children=[];
 getObjectByName(n){for(const c of this.children){if(c.name===n)return c;const found=c.getObjectByName?.(n);if(found)return found}}
 add(x){this.children.push(x)}
 remove(x){this.children=this.children.filter(v=>v!==x)}
 updateMatrix(){this.matrix={xyz:this.position.clone(),scale:this.scale.clone(),rotation:{...this.rotation},axis:this.axis}}
}
export class Mesh extends Object3D{constructor(g,m){super();this.geometry=g;this.material=m}}
export class Group extends Object3D{}
export function mergeGeometries(geometries,groups){const g=new BufferGeometry();Object.assign(g,{sources:geometries,groups});return g}
