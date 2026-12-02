import {Group,Vector3} from './models-double.mjs';
export {Vector3,Group};
export class Scene extends Group{}
export class WebGLRenderer {
 constructor(o){this.options=o;globalThis.__renderer=this}
 shadowMap={};info={render:{calls:0}};sizes=[];
 setPixelRatio(r){this.ratio=r}
 setSize(w,h){this.sizes.push([w,h])}
 render(){this.info.render.calls++}
}
export class Color {constructor(v){this.value=v}}
export class Fog extends Color{}
export class HemisphereLight extends Group{}
export class DirectionalLight extends Group {shadow={mapSize:{set(){}},camera:{}}}
export const PCFSoftShadowMap=2,SRGBColorSpace='srgb',ACESFilmicToneMapping=4;
