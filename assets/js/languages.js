const languages=['en','ar','ru','de'];
const language=document.documentElement.lang.split('-')[0];
const selector=document.getElementById('site-language');
function translatedPath(path,lang){const base=path.replace(/^\/(ar|ru|de)(?=\/|$)/,'')||'/';return lang==='en'?base:'/'+lang+(base==='/'?'/':base);}
selector?.addEventListener('change',()=>{if(languages.includes(selector.value))location.assign(translatedPath(location.pathname,selector.value)+location.search+location.hash);});
if(language!=='en'){
 const response=await fetch('/api/translations/'+language,{credentials:'same-origin'}).catch(()=>null);
 if(response?.ok){
  const dictionary=await response.json();
  const excluded='script,style,textarea,input,[contenteditable],[data-no-translate]';
  const templates=[
   [/^Subtotal · (\d+) items$/,'Subtotal · {count} items',['count']],
   [/^Delivery · (.+)$/,'Delivery · {place}',['place']],
   [/^Delivery to (.+)$/,'Delivery to {place}',['place']],
   [/^(\d+) tiers? — bespoke quotation$/,'{count} tiers — bespoke quotation',['count']],
   [/^Quantity (\d+)$/,'Quantity {count}',['count']],
   [/^Delivery across the UAE: (.+?) in Dubai; (.+?) in all other emirates\. Pickup has no delivery fee\.$/,'Delivery across the UAE: {dubai} in Dubai; {other} in all other emirates. Pickup has no delivery fee.',['dubai','other']],
   [/^Approximate (AED|CAD|USD|EUR) display\. Orders are quoted in AED\. Exchange rates: (.+)\.$/,'Approximate {currency} display. Orders are quoted in AED. Exchange rates: {date}.',['currency','date']]
  ];
  function translate(value){
   const key=value.replace(/\s+/g,' ').trim();let translated=dictionary[key];
   if(!translated)for(const [pattern,template,names] of templates){const match=key.match(pattern);if(!match||!dictionary[template])continue;translated=dictionary[template].replace(/\{(\w+)\}/g,(token,name)=>{const index=names.indexOf(name);return index<0?token:match[index+1];});break;}
   return translated?(value.match(/^\s*/)?.[0]||'')+translated+(value.match(/\s*$/)?.[0]||''):value;
  }
  function update(){
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
   const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
   for(const node of nodes){if(node.parentElement?.closest(excluded))continue;const next=translate(node.nodeValue);if(next!==node.nodeValue){if(node.parentElement?.tagName==='OPTION'&&!node.parentElement.hasAttribute('value'))node.parentElement.value=node.parentElement.textContent;node.nodeValue=next;}}
   for(const el of document.querySelectorAll('[alt],[title],[placeholder],[aria-label]')){if(el.closest('[data-no-translate]'))continue;for(const key of ['alt','title','placeholder','aria-label']){if(el.hasAttribute(key)){const value=el.getAttribute(key),next=translate(value);if(value!==next)el.setAttribute(key,next);}}}
   for(const el of document.querySelectorAll('a[href],form[action],[data-product-url]')){if(el.closest('[data-no-translate]'))continue;for(const key of ['href','action','data-product-url']){const raw=el.getAttribute(key);if(!raw?.startsWith('/')||raw.startsWith('//'))continue;const url=new URL(raw,location.origin);if(/^\/(?:$|collections(?:\/|$)|cakes\/|atelier$|bespoke$|contact$|delivery$|privacy$|faq$|policies\/|search$|wishlist$|cart$|bag$|checkout$)/.test(url.pathname))el.setAttribute(key,translatedPath(url.pathname,language)+url.search+url.hash);}}
  }
  // Expose text translation for dynamic notices without changing form values.
  window.maisonTranslate=translate;
  let scheduled=false;const observer=new MutationObserver(()=>{if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;observer.disconnect();update();observe();});});
  function observe(){observer.observe(document.body,{subtree:true,childList:true,characterData:true});}
  update();observe();document.dispatchEvent(new Event('maison:language-ready'));
 }
}
