'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {makeServer}=require('../server'),{loadCatalog}=require('../lib/load-catalog'),config=require('../store.config.json');
const {translateHtml,normalize}=require('../lib/localization');
(async()=>{
 const server=makeServer({catalog:loadCatalog(),config});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const strings=new Set(),roles=new Map();
 try{
  const xml=await(await fetch(base+'/sitemap.xml')).text();
  const routes=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
  const ctx=require('../lib/catalog').buildCatalog(loadCatalog(),{curated:true});
  for(const collection of ['all',...ctx.collections.map(c=>c.slug)]){const result=ctx.query(collection,new URLSearchParams());for(let page=2;page<=result.pageCount;page++)routes.push('/collections/'+collection+'?page='+page);}
  routes.push('/search','/wishlist','/cart','/bag','/checkout','/404');
  for(const route of routes){const html=await(await fetch(base+route)).text();translateHtml(html,'en',config.siteUrl,strings);for(const [pattern,role] of [[/<title>([^<]+)<\/title>/g,'metaTitle'],[/<meta name="description" content="([^"]+)"/g,'metaDescription']])for(const m of html.matchAll(pattern))roles.set(normalize(m[1]),role);}
  for(const file of fs.readdirSync('assets/js').filter(f=>f.endsWith('.js')&&!['languages.js','currency.js'].includes(f))){
   const source=fs.readFileSync(path.join('assets/js',file),'utf8');
   for(const m of source.matchAll(/>([^<>]+)</g))if(/[A-Za-z]/.test(m[1])&&!/[{};=`]|['"]\s*\+/.test(m[1])&&m[1].length<500)strings.add(normalize(m[1]));
   for(const match of source.matchAll(/(['"])((?:\\.|(?!\1)[^\\\r\n])*)\1/g)){
    const value=match[2].replace(/\\(['"\\])/g,'$1').replace(/\\n/g,' ');
    if(value.includes('<')){try{translateHtml(value,'en',config.siteUrl,strings);}catch{}}
    else if(/[A-Za-z]{2}\s+[A-Za-z]{2}/.test(value)&&!/[{}=]|\b(?:const|function|return)\b|https?:|\/(?:api|assets)\//.test(value))strings.add(normalize(value));
   }
  }
  strings.add('All orders are quoted in AED.');strings.add('Language');
  for(const text of require('../data/translations/ui-templates.json'))strings.add(text);
  const protectedNames=new Set(['Maison Zavi','MAISON','ZAVI','MAISON ZAVI','WhatsApp','AED','CAD','USD','EUR','Dubai','Abu Dhabi','Sharjah','Ajman','Umm Al Quwain','Ras Al Khaimah','Fujairah','English','Deutsch','Hyperhive','HyperHive']);
  const codeFragment=s=>/\b(?:class|id|type|value|name|href|rel|target|data-[\w-]+)=|^[.#][\w-]+(?:[,.#>\s]|$)|^["'>]|^(?:option|select|input|button|details|div)(?:\s|$)|^-(?:type|weight|sponge|filling)/.test(s);
  const entries=[...strings].filter(s=>/[A-Za-z]/.test(s)&&!protectedNames.has(s)&&!/@|https?:|^\/[a-z]|^(?:M|m)\d/.test(s)&&!codeFragment(s)&&s.length<6000).map(text=>({id:createHash('sha256').update(text).digest('hex').slice(0,16),text,role:roles.get(text)||'copy'}));
  fs.mkdirSync('artifacts/translations',{recursive:true});fs.writeFileSync('artifacts/translations/source.json',JSON.stringify(entries,null,2));
  console.log(JSON.stringify({pages:routes.length,strings:entries.length,characters:entries.reduce((s,e)=>s+e.text.length,0),longest:Math.max(...entries.map(e=>e.text.length))}));
 }finally{server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
