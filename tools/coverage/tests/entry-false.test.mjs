import {registerHooks} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const entry = new URL('../../../src/main.ts',import.meta.url);
registerHooks({resolve(spec,ctx,next){
 const parent=ctx.parentURL && new URL(ctx.parentURL);
 if(!parent || parent.pathname!==entry.pathname) return next(spec,ctx);
 if(spec==='three') return next(new URL('./entry-webgl-double.mjs',import.meta.url).href,ctx);
 if(spec.startsWith('./')) return next(new URL('./entry-noop.mjs',import.meta.url).href,ctx);
 return next(spec,ctx);
}});
{
 const present = false;
 test(`WebGL startup failure reports recovery and ${present?'retains existing arcade navigation':'does not insert nonexistent navigation'}`,async()=>{
   const canvas={}, arcade=present?{tag:'NAV'}:null;
   const body={innerHTML:'',children:[], prepend(el){this.children.unshift(el)}};
   globalThis.document={body,querySelector(s){if(s==='#game')return canvas;if(s==='[data-kata-arcade-nav]')return arcade;throw Error('unexpected selector')}};
   await assert.rejects(import(entry.href), /^Error: WebGL is unavailable$/);
   assert.equal(globalThis.__entryConstructor.canvas,canvas);
   assert.equal(globalThis.__entryConstructor.antialias,true);
   assert.match(body.innerHTML,/Vice District/);
   assert.match(body.innerHTML,/Enable hardware acceleration in your browser, then reload to play/);
   assert.deepEqual(body.children,present?[arcade]:[]);
 });
}
