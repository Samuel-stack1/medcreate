const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../dist/catalog-client.js'),'utf8');
const fn=source.slice(source.indexOf('async function catalogFetchAll('),source.indexOf('async function refreshCatalog('));
const ctx={Error,Array};vm.createContext(ctx);vm.runInContext(fn,ctx);
(async()=>{
 for(const total of [0,741,1000,1200,1501]){
  const rows=Array.from({length:total},(_,id)=>({id})),ranges=[];
  const result=await ctx.catalogFetchAll(async(from,to)=>{ranges.push([from,to]);return {data:rows.slice(from,to+1),error:null};});
  assert.equal(result.error,null);assert.equal(result.data.length,total);assert.equal(new Set(result.data.map(x=>x.id)).size,total);
  assert.equal(ranges.length,Math.floor(total/500)+1);
 }
 const error=new Error('Request failed');let requests=0;
 const failed=await ctx.catalogFetchAll(async()=>++requests===1?{data:Array(500).fill({}),error:null}:{data:null,error});
 assert.equal(failed.error,error);assert.equal(failed.data,null);
 console.log('PASS: catalog pagination loads all stickers, memberships and favorites beyond 1000; no partial catalog on page errors.');
})().catch(e=>{console.error(e);process.exitCode=1});
