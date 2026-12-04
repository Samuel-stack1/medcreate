import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
await build({entryPoints:['native/runtime.js'],bundle:true,format:'iife',target:['safari16','chrome110'],outfile:'dist/native-runtime.js',minify:true,legalComments:'eof'});
await mkdir('.native-web',{recursive:true});
await cp('dist','.native-web',{recursive:true});
// A local origin with bundled assets; never load a remote website with native privileges.
const html=await readFile('.native-web/index.html','utf8');
await writeFile('.native-web/index.html',html.replace('<head>','<head><meta name="medcreate-native-build" content="1">'));
