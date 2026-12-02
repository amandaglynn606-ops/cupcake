'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {makeServer}=require('../server');
const {loadCatalog}=require('../lib/load-catalog');
const {buildCatalog}=require('../lib/catalog');
const config=require('../store.config.json');
const {card}=require('../lib/ui');

test('public discovery uses the live origin and includes every active cake without private URLs',async t=>{
 const catalog=loadCatalog(),ctx=buildCatalog(catalog,{curated:true});
 const server=makeServer({catalog,config});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const base='http://127.0.0.1:'+server.address().port;
 const robotsResponse=await fetch(base+'/robots.txt');assert.equal(robotsResponse.status,404);
 assert.ok(!(await robotsResponse.text()).includes('Disallow:'));
 const sitemapResponse=await fetch(base+'/sitemap.xml');
 assert.equal(sitemapResponse.status,200);
 assert.match(sitemapResponse.headers.get('content-type'),/^application\/xml/);
 const sitemap=await sitemapResponse.text();
 const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
 assert.equal(urls.length,816);
 assert.equal(new Set(urls).size,urls.length);
 const childUrls=[];
 for(const language of ['en','ar','ru','de']){
  const response=await fetch(base+'/sitemap-'+language+'.xml');
  assert.equal(response.status,200);
  const xml=await response.text();
  const localized=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
  assert.equal(localized.length,204);
  childUrls.push(...localized);
 }
 assert.deepEqual([...urls].sort(),childUrls.sort());
 const response=await fetch(base+'/llms.txt');
 assert.equal(response.status,200);
 assert.match(response.headers.get('content-type'),/^text\/plain/);
 const guide=await response.text();
 assert.match(guide,/^# Maison Zavi\n/);
 for(const p of ctx.catalog.products){
  assert.ok(urls.includes('https://www.weddingcakes.ae/cakes/'+p.handle),p.handle);
  assert.ok(guide.includes('(https://www.weddingcakes.ae/cakes/'+p.handle+')'),p.handle);
 }
 for(const route of ['/private/','/api/','/checkout','/cart','/wishlist']){
  assert.ok(!urls.some(url=>url.includes(route)),route);
  assert.ok(!guide.includes('https://www.weddingcakes.ae'+route),route);
 }
 const html=await(await fetch(base+'/')).text();
 assert.match(html,/<link rel="canonical" href="https:\/\/www\.weddingcakes\.ae\/">/);
 assert.match(html,/<meta name="robots" content="index, follow,/);
 for(const route of ['/search','/cart','/checkout','/wishlist'])assert.match(await(await fetch(base+route)).text(),/<meta name="robots" content="noindex, follow">/);
 for(const route of ['/sitemap.xml','/llms.txt','/sitemap-en.xml','/sitemap-ar.xml','/sitemap-ru.xml','/sitemap-de.xml']){
  const head=await fetch(base+route,{method:'HEAD'});
  assert.equal(head.status,200);assert.equal(await head.text(),'');
 }
});

test('unfiltered collection links reach every canonical product URL; filtered options remain selectable',()=>{
 const ctx=buildCatalog(loadCatalog(),{curated:true});
 const reached=new Set();
 const first=ctx.query('all',new URLSearchParams());
 for(let page=1;page<=first.pageCount;page++){
  const result=ctx.query('all',new URLSearchParams({page:String(page)}));
  for(const product of result.products){
   const html=card(product,ctx);
   const canonical='/cakes/'+product.handle;
   assert.ok(html.includes('class="card-details" href="'+canonical+'"'),product.handle);
   assert.ok(!html.includes('?variant='),product.handle);
   assert.ok(html.includes('data-quote-variant="'+product.listingVariantId+'"'),product.handle);
   reached.add(canonical);
  }
 }
 assert.equal(reached.size,ctx.catalog.products.length);
 const product=ctx.catalog.products.find(p=>p.variants.filter(v=>v.available).length>1);
 assert.ok(product,'A cake with multiple available options must exercise filtered navigation');
 const variants=product.variants.filter(v=>v.available).sort((a,b)=>(a.priceFils??0)-(b.priceFils??0));
 const selected=variants[1];
 const html=card({...product,listingVariantId:selected.id,listingPriceFils:selected.priceFils},ctx);
 const selectedURL='/cakes/'+product.handle+'?variant='+selected.id;
 assert.ok(html.includes('class="card-details" href="'+selectedURL+'"'));
 assert.ok(html.includes('href="'+selectedURL+'#product-form"'));
 assert.ok(html.includes('data-quote-variant="'+selected.id+'"'));
});
