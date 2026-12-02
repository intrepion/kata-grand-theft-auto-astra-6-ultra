import {registerHooks} from 'node:module';
registerHooks({resolve(spec,ctx,next){return spec==='three'&&ctx.parentURL===new URL('../../../src/camera.ts',import.meta.url).href?next(new URL('./three-double.mjs',import.meta.url).href,ctx):next(spec,ctx);}});
