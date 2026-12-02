'use strict';
const {siteOrigin}=require('./seo');

function llms(ctx){
 const origin=siteOrigin(ctx.config);
 const label=value=>String(value).replace(/[\r\n\[\]<>]/g,' ').trim();
 const link=(title,route,description='')=>'- ['+label(title)+']('+origin+route+')'+(description?': '+label(description):'');
 return [
  '# Maison Zavi',
  '',
  '> Wedding, luxury and celebration cake designs, with custom cake enquiries and delivery across the United Arab Emirates.',
  '',
  'The public website is the source for current design details and quoted or starting prices. Prices are in AED. Final pricing, availability, customisation and delivery dates require confirmation with Maison Zavi. Sending an enquiry does not confirm an order. No online payment is collected on the website.',
  '',
  'Catalogue photographs are design references. Dietary requirements and allergens must be discussed with Maison Zavi before ordering.',
  '',
  'Customers may enquire from any country about a wedding or celebration taking place in Dubai or elsewhere in the UAE. Delivery service is within the United Arab Emirates, not worldwide shipping. Share the UAE venue, wedding date and design requirements on WhatsApp; final availability and pricing require confirmation.',
  '',
  '## Languages',
  link('English','/'),link('Arabic','/ar/'),link('Russian','/ru/'),link('German','/de/'),
  'Each language version has its own translated page content, metadata and canonical URL. The UAE is the event and delivery destination; visitors are welcome from all countries.',
  '',
  '## Main pages',
  link('Home','/'),link('All cake designs','/collections/all'),link('Our story','/atelier'),link('Custom cake enquiries','/bespoke'),link('Contact','/contact'),link('Delivery','/delivery'),link('Frequently asked questions','/faq'),
  '',
  '## Collections',
  ...ctx.collections.map(c=>link(c.name||c.title||c.slug,'/collections/'+c.slug)),
  '',
  '## Cake designs',
  ...ctx.catalog.products.map(p=>link(p.title,'/cakes/'+p.handle,p.metaDescription)),
  '',
  '## Policies',
  link('Privacy','/privacy'),link('Terms and conditions','/policies/terms-of-service'),link('Refunds and cancellations','/policies/refund-policy'),
  '',
  '## Discovery',
  link('English XML sitemap','/sitemap.xml'),link('Arabic XML sitemap','/sitemap-ar.xml'),link('Russian XML sitemap','/sitemap-ru.xml'),link('German XML sitemap','/sitemap-de.xml'),
  ''
 ].join('\n');
}

module.exports={llms};
