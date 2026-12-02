export class Vector3 {
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(v){return this.set(v.x,v.y,v.z)}
 length(){return Math.hypot(this.x,this.y,this.z)}
 addScaledVector(v,s){return this.set(this.x+v.x*s,this.y+v.y*s,this.z+v.z*s)}
}
export class PerspectiveCamera {
 constructor(fov,aspect){Object.assign(this,{fov,aspect,position:new Vector3()})}
 updateProjectionMatrix(){}
 updateMatrixWorld(){}
 lookAt(){}
}
export const MathUtils={lerp:(a,b,t)=>a+(b-a)*t};
