'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {makeServer}=require('../server'),{loadCatalog}=require('../lib/load-catalog');
const {languages,decode,localPath,translateHtml,dictionaries}=require('../lib/localization');
const config=require('../store.config.json');
test('every language serves canonical indexable pages with reciprocal global language alternates',async t=>{
 const catalog=loadCatalog(),ctx=require('../lib/catalog').buildCatalog(catalog,{curated:true});
 const server=makeServer({catalog,config});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>{server.closeAllConnections();server.close();});const base='http://127.0.0.1:'+server.address().port;
 let checked=0;const english=new Map();
 for(const [lang,language] of Object.entries(languages)){
  const xml=await(await fetch(base+'/sitemap'+(lang==='en'?'':'-'+lang)+'.xml')).text();
  const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]));
  assert.equal(urls.length,204);const titles=new Set(),descriptions=new Set();
  for(const url of urls){
   const route=new URL(url).pathname,res=await fetch(base+route),html=await res.text();
   assert.equal(res.status,200,route);assert.equal(res.headers.get('content-language'),language.tag);
   assert.ok(html.includes('<html lang="'+language.tag+'"'+(lang==='ar'?' dir="rtl"':'')),route);
   assert.equal([...html.matchAll(/<link rel="canonical"/g)].length,1,route);
   assert.ok(html.includes('<link rel="canonical" href="'+url+'">'),route);
   assert.match(html,/<meta name="robots" content="index, follow,/);
   assert.equal([...html.matchAll(/rel="alternate" hreflang=/g)].length,5,route);
   for(const code of ['en','ar','ru','de'])assert.ok(html.includes('hreflang="'+code+'" href="'+config.siteUrl+localPath(route,code)+'"'),route+' '+code);
   const title=decode(html.match(/<title>([^<]+)<\/title>/)[1]),description=decode(html.match(/<meta name="description" content="([^"]+)"/)[1]);
   assert.ok(!titles.has(title),route+' duplicate title');assert.ok(!descriptions.has(description),route+' duplicate description');titles.add(title);descriptions.add(description);
   if(lang==='en')english.set(route,{title,description});
   else{const original=english.get(localPath(route,'en'));assert.notEqual(title,original.title,route+' untranslated title');assert.notEqual(description,original.description,route+' untranslated description');assert.ok(title.length<=60,route+' title '+title.length);assert.ok(description.length<=160,route+' description '+description.length);}
   const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
   const page=graph.find(n=>n.inLanguage&&n['@type']!=='WebSite');assert.equal(page.inLanguage,language.tag);assert.equal(page.spatialCoverage.identifier,'AE');
   checked++;
  }
  for(const suffix of ['/robots.txt','/.git/config','/private/orders','/data/translations/ar.json'])assert.equal((await fetch(base+localPath(suffix,lang))).status,404);
  const pagination=await(await fetch(base+localPath('/collections/all',lang)+'?page=2')).text();
  assert.ok(pagination.includes('rel="canonical" href="'+config.siteUrl+localPath('/collections/all',lang)+'?page=2"'));
  for(const collection of ['all',...ctx.collections.map(c=>c.slug)])for(let number=2;number<=ctx.query(collection,new URLSearchParams()).pageCount;number++){
   const route=localPath('/collections/'+collection,lang)+'?page='+number,html=await(await fetch(base+route)).text();
   const title=decode(html.match(/<title>([^<]+)<\/title>/)[1]),description=decode(html.match(/<meta name="description" content="([^"]+)"/)[1]);
   assert.ok(title.includes(String(number)),route+' missing page number');assert.ok(!titles.has(title),route+' duplicate pagination title');assert.ok(!descriptions.has(description),route+' duplicate pagination description');titles.add(title);descriptions.add(description);
   if(lang!=='en'){assert.ok(title.length<=60,route+' title '+title.length);assert.ok(description.length<=160,route+' description '+description.length);}
   assert.ok(html.includes('rel="canonical" href="'+config.siteUrl+route+'"'),route);
  }
  const alias=await fetch(base+localPath('/pages/contact-us',lang)+'?source=test',{redirect:'manual'});assert.equal(alias.status,301);assert.equal(alias.headers.get('location'),localPath('/contact',lang)+'?source=test');
 }
 console.log('Verified multilingual SEO on '+checked+' public pages.');
});
test('translation preserves form payloads and escapes translated content',()=>{
 dictionaries.de['Pick one']='Auswählen';dictionaries.de['Test display']='<img src=x onerror=alert(1)>';
 const html=translateHtml('<option>Pick one</option><input value="Pick one" placeholder="Pick one"><p>Test display</p><script>const value="Pick one";</script>','de',config.siteUrl);
 assert.ok(html.includes('<option value="Pick one">Auswählen</option>'));
 assert.ok(html.includes('value="Pick one" placeholder="Auswählen"'));
 assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));assert.ok(html.includes('<script>const value="Pick one";</script>'));
 delete dictionaries.de['Pick one'];delete dictionaries.de['Test display'];
});
test('saved translations preserve reference codes, ISO amounts and dynamic placeholders',()=>{
 for(const dictionary of Object.values(dictionaries))for(const [source,translated] of Object.entries(dictionary)){
  const reference=/^DESIGN REFERENCE · (\d+)$/.exec(source);if(reference)assert.ok(translated.endsWith(' · '+reference[1]),source);
  if(/^(?:AED|CAD|USD|EUR)\s+[\d,.]+$/.test(source))assert.equal(translated,source);
  assert.deepEqual((source.match(/\{\w+\}/g)||[]).sort(),(translated.match(/\{\w+\}/g)||[]).sort(),source);
 }
});
