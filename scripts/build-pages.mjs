import {cp,mkdir,readFile,readdir,writeFile,stat} from 'node:fs/promises';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';

const target=process.argv[2];
if(!['app','landing','site'].includes(target))throw new Error('Use: node scripts/build-pages.mjs app|landing|site');
const root=resolve(import.meta.dirname,'..');
const source=join(root,'apps',target,'dist');
const output=join(root,'.cloudflare',target);
await mkdir(output,{recursive:true});
await cp(source,output,{recursive:true});
const origins={
 'https://studio-med-stickers.studiomed1231.chatgpt.site':'https://app.sejamedcreate.com.br',
 'https://studio-med-apresentacao.studiomed1231.chatgpt.site':'https://site.sejamedcreate.com.br',
 'https://medcreate-assinatura.studiomed1231.chatgpt.site':'https://sejamedcreate.com.br',
};
let count=0;
async function walk(dir){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const file=join(dir,entry.name);
  if(entry.isDirectory()){await walk(file);continue;}
  if((await stat(file)).size>25*1024*1024)throw new Error('Cloudflare Pages asset exceeds 25 MiB: '+relative(root,file));
  if(/\.(html|css|js|json|svg|webmanifest)$/.test(entry.name)){
   let text=await readFile(file,'utf8');
   for(const [oldOrigin,newOrigin] of Object.entries(origins))text=text.replaceAll(oldOrigin,newOrigin);
   await writeFile(file,text);
  }
  count++;
 }
}
await walk(output);
if(target==='app'){
 const notes=await readFile(join(source,'release-notes.js'),'utf8');
 const version=createHash('sha256').update(notes).digest('hex').slice(0,12);
 const html=await readFile(join(output,'index.html'),'utf8');
 await writeFile(join(output,'index.html'),html.replace(/release-notes\.js\?v=[^"]+/,'release-notes.js?v='+version));
}
const csp="default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https://lufigftqdgksjvacpllq.supabase.co; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://challenges.cloudflare.com https://lufigftqdgksjvacpllq.supabase.co wss://lufigftqdgksjvacpllq.supabase.co; media-src 'self' blob: data:; worker-src 'self' blob:; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests";
await writeFile(join(output,'_headers'),`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000
  Permissions-Policy: camera=(self), microphone=(self), geolocation=(), payment=(), usb=()
  Content-Security-Policy: ${csp}

/
  Cache-Control: no-cache

/index.html
  Cache-Control: no-cache
`);
console.log(`Prepared ${target}: ${count} files in ${relative(root,output)}`);
