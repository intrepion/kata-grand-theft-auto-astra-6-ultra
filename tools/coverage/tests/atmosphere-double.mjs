export const BackSide=1;
export class Vector3 {
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){this.xyz=[x,y,z];return this}
 normalize(){const n=Math.hypot(...this.xyz);return this.set(...this.xyz.map(x=>x/n))}
 setFromMatrixPosition(m){return this.set(...m.xyz)}
}
export class Color {constructor(value){this.value=value}setScalar(x){this.value=x}}
class Descriptor {constructor(...args){this.args=args}}
export class SphereGeometry extends Descriptor{}
export class ShaderMaterial extends Descriptor{}
export class MeshBasicMaterial extends Descriptor{}
export class ExtrudeGeometry extends Descriptor{}
export class BoxGeometry extends Descriptor{}
export class Quaternion{}
export class Matrix4 {compose(p,_q,s){this.values=[...p.xyz,...s.xyz]}}
export class Group{children=[];add(x){this.children.push(x)}}
export class Mesh {
 position=new Vector3();rotation={};updates=0;
 constructor(geometry,material){Object.assign(this,{geometry,material})}
 updateMatrixWorld(){this.updates++}
}
export class Shape {
 points=[];
 moveTo(...xy){this.points.push(xy)}
 lineTo(...xy){this.points.push(xy)}
 closePath(){this.closed=true}
}
export class InstancedMesh extends Mesh {
 matrices=[];colors=[];
 constructor(g,m,count){super(g,m);this.count=count}
 setMatrixAt(i,m){this.matrices[i]=m.values.slice()}
 setColorAt(i,c){this.colors[i]=c.value}
 computeBoundingSphere(){this.bounded=true}
}
