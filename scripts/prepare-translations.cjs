'use strict';
// Merge reviewed, build-time translation batches. No live translation service is used.
const fs=require('node:fs');
const source=JSON.parse(fs.readFileSync('artifacts/translations/source.json','utf8'));
const files=fs.readdirSync('artifacts/translations').filter(f=>/^gemini-(ar|ru|de)-[a-f0-9]+\.json$/.test(f)).sort();
const report={};
const allowed=new Set(source.map(e=>e.text));
fs.mkdirSync('data/translations',{recursive:true});
for(const lang of ['ar','ru','de']){
 const dictionary={};
 for(const file of files.filter(f=>f.includes('-'+lang+'-')))Object.assign(dictionary,JSON.parse(fs.readFileSync('artifacts/translations/'+file,'utf8')));
 const overrides='data/translations/overrides-'+lang+'.json';
 if(fs.existsSync(overrides))Object.assign(dictionary,JSON.parse(fs.readFileSync(overrides,'utf8')));
 for(const key of Object.keys(dictionary)){
  if(!allowed.has(key)){delete dictionary[key];continue;}
  if(/^(?:AED|CAD|USD|EUR)\s+[\d,.]+$/.test(key))dictionary[key]=key;
  const reference=/^DESIGN REFERENCE · (\d+)$/.exec(key);
  if(reference)dictionary[key]=({ar:'مرجع التصميم',ru:'КОД ДИЗАЙНА',de:'DESIGN-REFERENZ'}[lang])+' · '+reference[1];
  if(lang==='ru')dictionary[key]=dictionary[key].replace(/ВА[ЕЭ]/g,'ОАЭ');
  if(lang==='ar')dictionary[key]=dictionary[key].replace(/الحلويات الفاخرة/g,'الكيك الفاخر');
 }
 const missing=source.filter(e=>!dictionary[e.text]);
 const overlong=source.filter(e=>e.role!=='copy'&&dictionary[e.text]?.length>(e.role==='metaTitle'?60:160)).map(e=>({...e,translation:dictionary[e.text],length:dictionary[e.text].length}));
 const numberChanges=source.filter(e=>e.role==='copy'&&dictionary[e.text]&&JSON.stringify(e.text.match(/\d+(?:[.,]\d+)*/g)||[])!==JSON.stringify(dictionary[e.text].match(/\d+(?:[.,]\d+)*/g)||[])).map(e=>({text:e.text,translation:dictionary[e.text]}));
 report[lang]={entries:Object.keys(dictionary).length,missing,overlong,numberChanges};
 fs.writeFileSync('data/translations/'+lang+'.json',JSON.stringify(dictionary,null,2)+'\n');
 console.log(JSON.stringify({lang,entries:Object.keys(dictionary).length,missing:missing.length,overlong:overlong.length,numberChanges:numberChanges.length}));
}
fs.writeFileSync('artifacts/translations/validation.json',JSON.stringify(report,null,2));
// Numeric differences also include valid written-out tier counts and localized times.
// Keep those in the review report; missing strings or overlong metadata block preparation.
if(Object.values(report).some(r=>r.missing.length||r.overlong.length))process.exitCode=1;
