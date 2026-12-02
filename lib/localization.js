'use strict';
const fs=require('node:fs'),path=require('node:path');
const languages={en:{tag:'en-AE',locale:'en_AE',label:'English',dir:'ltr'},ar:{tag:'ar-AE',locale:'ar_AE',label:'العربية',dir:'rtl'},ru:{tag:'ru-AE',locale:'ru_AE',label:'Русский',dir:'ltr'},de:{tag:'de-AE',locale:'de_AE',label:'Deutsch',dir:'ltr'}};
const dictionaries={};
for(const lang of ['ar','ru','de']){const file=path.join(__dirname,'..','data','translations',lang+'.json');dictionaries[lang]=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};}
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const decode=value=>value.replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39|#x27|rarr|darr|nearr|copy|middot|mdash|ndash);|&#(?:x[0-9a-f]+|\d+);/gi,entity=>({ '&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&nbsp;':' ','&rarr;':'→','&darr;':'↓','&nearr;':'↗','&copy;':'©','&middot;':'·','&mdash;':'—','&ndash;':'–'}[entity.toLowerCase()]||String.fromCodePoint(parseInt(entity.slice(2,-1).replace(/^x/i,''),/^&#x/i.test(entity)?16:10))));
const normalize=value=>decode(String(value)).replace(/\s+/g,' ').trim();
const privatePaths=new Set(['/search','/wishlist','/cart','/bag','/checkout','/404']);
function splitPath(value){const match=/^\/(ar|ru|de)(?=\/|$)/.exec(value);return {lang:match?match[1]:'en',path:match?value.slice(match[0].length)||'/':value};}
function localPath(value,lang){const route=splitPath(value).path;return lang==='en'?route:'/'+lang+(route==='/'?'/':route);}
function localUrl(value,lang,origin){
 if(typeof value!=='string'||!value||value.startsWith('#'))return value;
 let url;try{url=new URL(decode(value),origin);}catch{return value;}
 if(url.origin!==origin||!/^\/(?:$|collections(?:\/|$)|cakes\/|atelier$|bespoke$|contact$|delivery$|privacy$|faq$|policies\/|pages\/|search$|wishlist$|cart$|bag$|checkout$|ar(?:\/|$)|ru(?:\/|$)|de(?:\/|$))/.test(url.pathname))return value;
 const translated=localPath(url.pathname,lang)+url.search+url.hash;return value.startsWith('/')?translated:origin+translated;
}
function translator(lang,collect){return value=>{const key=normalize(value);if(collect&&/[A-Za-z]/.test(key))collect.add(key);return dictionaries[lang]?.[key]||key;};}
const textKeys=new Set(['name','description','headline','text','caption','serviceType','articleSection']);
function schemaTranslate(value,lang,origin,t,key=''){
 if(Array.isArray(value))return value.map(v=>schemaTranslate(v,lang,origin,t,key));
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,schemaTranslate(v,lang,origin,t,k)]));
 if(typeof value!=='string')return value;
 if(key==='inLanguage')return languages[lang].tag;
 if(['url','@id','item','mainEntityOfPage','shippingSettingsLink'].includes(key))return localUrl(value,lang,origin);
 return textKeys.has(key)?t(value):value;
}
function translateHtml(html,lang,origin,collect){
 const t=translator(lang,collect);
 // Translate headings as complete phrases when inline emphasis splits their grammar.
 html=html.replace(/(<h([1-6])\b[^>]*>)([\s\S]*?)(<\/h\2>)/gi,(whole,open,level,inside,close)=>{
  if(!/<(?:em|br)\b/i.test(inside)||/<(?:a|button|input)\b/i.test(inside))return whole;
  const key=normalize(inside.replace(/<br\s*\/?>/gi,' ').replace(/<[^>]*>/g,''));t(key);
  return lang!=='en'&&dictionaries[lang]?.[key]?open+escape(dictionaries[lang][key])+close:whole;
 });
 // Make implicit option values explicit before translating their labels.
 html=html.replace(/<option(?![^>]*\bvalue=)([^>]*)>([^<]*)<\/option>/g,(_,attrs,label)=>'<option value="'+escape(decode(label))+'"'+attrs+'>'+label+'</option>');
 let skipText=false;
 return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>|[^<]+/gi,token=>{
  if(/^<script\b/i.test(token)){
   if(!/type="application\/ld\+json"/.test(token))return token;
   return token.replace(/>([\s\S]*?)<\/script>$/,(_,json)=>'>'+JSON.stringify(schemaTranslate(JSON.parse(json),lang,origin,t)).replace(/</g,'\\u003c')+'</script>');
  }
  if(/^<style\b/i.test(token))return token;
  if(token.startsWith('<')){
   if(/^<(?:textarea|title)\b/i.test(token))skipText=/^<textarea/i.test(token);
   if(/^<\/(?:textarea|title)>/i.test(token))skipText=false;
   token=token.replace(/\b(alt|title|placeholder|aria-label)="([^"]*)"/g,(_,key,value)=>key+'="'+escape(t(value))+'"');
   if(/^<meta\b/i.test(token)&&/(?:name="description"|(?:name|property)="(?:og|twitter):(?:title|description|image:alt)")/.test(token))token=token.replace(/content="([^"]*)"/,(_,value)=>'content="'+escape(t(value))+'"');
   if(/^<meta\b/i.test(token)&&/property="og:locale"/.test(token))token=token.replace(/content="[^"]*"/,'content="'+languages[lang].locale+'"');
   if(/^<meta\b/i.test(token)&&/property="og:url"/.test(token))token=token.replace(/content="([^"]*)"/,(_,value)=>'content="'+escape(localUrl(value,lang,origin))+'"');
   return token.replace(/\b(href|action|data-product-url)="([^"]*)"/g,(_,key,value)=>key+'="'+escape(localUrl(value,lang,origin))+'"');
  }
  if(skipText||!token.trim())return token;
  return (token.match(/^\s*/)?.[0]||'')+escape(t(token))+(token.match(/\s*$/)?.[0]||'');
 });
}
function localize(html,lang,origin,requestPath){
 if(!languages[lang])lang='en';
 const canonical=decode(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]||origin+requestPath);
 const canonicalPath=new URL(canonical,origin).pathname+new URL(canonical,origin).search;
 if(lang!=='en')html=translateHtml(html,lang,origin);
 html=html.replace(/<html lang="[^"]*"(?: dir="[^"]*")?>/,'<html lang="'+languages[lang].tag+'"'+(lang==='ar'?' dir="rtl"':'')+'>');
 html=html.replace(/<link\b[^>]*hreflang="[^"]*"[^>]*>/g,'');
 const noindex=/<meta name="robots" content="[^"]*noindex/.test(html);
 if(!noindex)html=html.replace('</head>',Object.entries(languages).map(([code,l])=>'<link rel="alternate" hreflang="'+code+'" href="'+escape(origin+localPath(canonicalPath,code))+'">').join('')+'<link rel="alternate" hreflang="x-default" href="'+escape(origin+localPath(canonicalPath,'en'))+'"></head>');
 const label={en:'Language',ar:'اللغة',ru:'Язык',de:'Sprache'}[lang];
 const picker='<div class="language-bar" data-no-translate><label for="site-language">'+label+'</label><select id="site-language" aria-label="'+label+'">'+Object.entries(languages).map(([code,l])=>'<option value="'+code+'" lang="'+l.tag+'"'+(lang===code?' selected':'')+'>'+l.label+'</option>').join('')+'</select><noscript><nav aria-label="'+label+'">'+Object.entries(languages).map(([code,l])=>'<a href="'+escape(localPath(canonicalPath,code))+'" lang="'+l.tag+'">'+l.label+'</a>').join(' ')+'</nav></noscript></div>';
 html=html.replace('<header class="site-header zavi-header">',picker+'<header class="site-header zavi-header">');
 return html.replace('</head>','<link rel="stylesheet" href="/assets/css/languages.css"><script type="module" src="/assets/js/languages.js"></script></head>');
}
function sitemap(origin,routes,lang){
 const selected=lang?[lang]:Object.keys(languages);
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+selected.flatMap(language=>routes.map(route=>'<url><loc>'+escape(origin+localPath(route,language))+'</loc>'+Object.entries(languages).map(([code,l])=>'<xhtml:link rel="alternate" hreflang="'+code+'" href="'+escape(origin+localPath(route,code))+'"/>').join('')+'<xhtml:link rel="alternate" hreflang="x-default" href="'+escape(origin+route)+'"/></url>')).join('')+'</urlset>';
}
module.exports={languages,dictionaries,normalize,decode,translateHtml,localize,localPath,splitPath,sitemap};
