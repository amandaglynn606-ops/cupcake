'use strict';
// Read-only public crawl. No credentials, forms or orders are submitted.
const fs=require('node:fs');
const origin='https://www.weddingcakes.ae';
const report={checked:0,failures:[],sitemaps:[],discovery:[],redirects:[]};
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
async function get(url){return fetch(url,{redirect:'follow',signal:AbortSignal.timeout(25000)});}
(async()=>{
 const jobs=[];
 for(const lang of ['en','ar','ru','de']){
  const url=origin+'/sitemap'+(lang==='en'?'':'-'+lang)+'.xml',res=await get(url),xml=await res.text();
  const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]));
  report.sitemaps.push({url,status:res.status,urls:urls.length});
  if(res.status!==200||urls.length!==204)report.failures.push({url,error:'Invalid sitemap'});
  for(const url of urls)jobs.push({url,lang});
 }
 let cursor=0;
 async function worker(){while(cursor<jobs.length){const {url,lang}=jobs[cursor++];try{
  const res=await get(url),html=await res.text(),canonical=decode(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]||'');
  const error=[];
  if(res.status!==200)error.push('HTTP '+res.status);if(res.url!==url||canonical!==url)error.push('Canonical mismatch');
  if(!html.includes('<html lang="'+lang+'-AE"'))error.push('Language');
  if(lang==='ar'&&!html.includes('dir="rtl"'))error.push('RTL');
  if(!/<meta name="robots" content="index, follow,/.test(html)||/noindex/i.test(res.headers.get('x-robots-tag')||''))error.push('Indexing');
  if([...html.matchAll(/<title>/g)].length!==1||[...html.matchAll(/<meta name="description"/g)].length!==1)error.push('Metadata');
  if([...html.matchAll(/rel="alternate" hreflang=/g)].length!==5)error.push('Language alternates');
  const json=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]||'{}');
  if(!json['@graph']?.some(n=>n.spatialCoverage?.identifier==='AE'))error.push('UAE schema');
  if(error.length)report.failures.push({url,error});report.checked++;
 }catch(e){report.failures.push({url,error:e.name});}}}
 await Promise.all(Array.from({length:4},worker));
 for(const [path,status] of [['/robots.txt',404],['/llms.txt',200],['/.git/config',404],['/.env',404],['/private/orders',404],['/server.js',404]]){
  const res=await get(origin+path),text=await res.text();report.discovery.push({path,status:res.status});
  if(res.status!==status||(path==='/robots.txt'&&text.includes('Disallow:')))report.failures.push({path,error:'Discovery/private-route response'});
 }
 for(const host of ['http://weddingcakes.ae','https://weddingcakes.ae','http://www.weddingcakes.ae','https://www.weddingcakes.ae']){
  try{const res=await get(host+'/de/contact?source=check');report.redirects.push({host,status:res.status,destination:res.url});if(res.status!==200||res.url!==origin+'/de/contact?source=check')report.failures.push({host,error:'Redirect'});}catch(e){report.failures.push({host,error:e.name});}
 }
 fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/international-live.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));if(report.failures.length)process.exitCode=1;
})().catch(e=>{console.error('Live verification failed: '+e.name);process.exitCode=1;});
