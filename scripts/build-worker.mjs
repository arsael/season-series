import { readFile,readdir,writeFile,mkdir } from 'node:fs/promises';
import { builtinModules } from 'node:module';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const base=new URL('../',import.meta.url);
const types={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',json:'application/json',woff2:'font/woff2'};
const assets={};
async function walk(dir,prefix=''){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    if(entry.isDirectory())await walk(new URL(`${entry.name}/`,dir),`${prefix}${entry.name}/`);
    else if(!entry.name.endsWith('.map')){
      const name=`/${prefix}${entry.name}`;
      const binary=entry.name.endsWith('.woff2');
      const bytes=await readFile(new URL(entry.name,dir));
      const content=bytes.toString(binary?'base64':'utf8');
      assets[name]={binary,type:types[entry.name.split('.').at(-1)]||'text/plain; charset=utf-8',content,etag:`"${createHash('sha256').update(content).digest('hex').slice(0,20)}"`};
    }
  }
}
await walk(new URL('dist/client/',base));
await mkdir(new URL('.runtime/',base),{recursive:true});
await writeFile(new URL('.runtime/assets.mjs',base),`export const assets=${JSON.stringify(assets)};`);
await mkdir(new URL('dist/server/',base),{recursive:true});
const builtins=new Set(builtinModules.map(name=>name.replace(/^node:/,'')));
await build({entryPoints:[fileURLToPath(new URL('server/worker.mjs',base))],outfile:fileURLToPath(new URL('dist/server/worker.mjs',base)),bundle:true,platform:'node',conditions:['workerd'],format:'esm',target:'es2022',minify:true,sourcemap:'external',external:['cloudflare:*','pg-native'],banner:{js:"import {createRequire as __createRequire} from 'node:module';const require=__createRequire('/worker.mjs');"},plugins:[{name:'node-builtins',setup(build){build.onResolve({filter:/.*/},args=>{const name=args.path.replace(/^node:/,'');if(builtins.has(name))return{path:`node:${name}`,external:true};});}}]});
console.log(JSON.stringify({event:'worker_built',assets:Object.keys(assets).length,sourceMap:'dist/server/worker.mjs.map'}));
