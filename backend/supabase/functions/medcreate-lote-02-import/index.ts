// One-time, checksum-allowlisted upload completed. Closed after verification.
Deno.serve(()=>new Response(JSON.stringify({error:'Import completed and closed'}),{status:410,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}}));
