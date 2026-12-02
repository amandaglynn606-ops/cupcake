const {test,expect}=require('@playwright/test');
const {dictionaries}=require('../lib/localization');
const catalog=require('../lib/catalog').buildCatalog(require('../lib/load-catalog').loadCatalog(),{curated:true}).catalog;
for(const lang of ['ar','ru','de'])test('translated mobile menu, quote cart and language switching: '+lang,async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/'+lang+'/');await page.waitForFunction(()=>typeof window.maisonTranslate==='function');
 await expect(page.locator('html')).toHaveAttribute('lang',lang+'-AE');if(lang==='ar')await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await page.locator('[data-open="mobile-navigation"]').click();await page.locator('.mobile-cake-menu>summary').click();
 for(const link of await page.locator('#mobile-navigation a').all()){
  const href=await link.getAttribute('href');if(href.startsWith('/'))expect(href).toMatch(new RegExp('^/'+lang+'/'));
  const box=await link.boundingBox();if(box){expect(box.x).toBeGreaterThanOrEqual(-1);expect(box.x+box.width).toBeLessThanOrEqual(391);}
 }
 await page.keyboard.press('Escape');await page.goto('/'+lang+'/collections/wedding-cakes');
 const card=page.locator('.product-card').first(),id=await card.getAttribute('data-product-id'),product=catalog.products.find(p=>p.id===id);
 await card.locator('[data-quote]').click();await expect(page.locator('#bag-drawer')).toBeVisible();
 await expect(page.locator('#bag-drawer .cart-item h3')).toHaveText(dictionaries[lang][product.title]||product.title);
 await page.locator('#bag-drawer a[href="/'+lang+'/cart"]').click();await expect(page.locator('#submit-order')).toBeEnabled();
 await page.waitForFunction(()=>typeof window.maisonTranslate==='function');
 await expect(page.locator('h1')).toHaveText(dictionaries[lang]['Your cart.']);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('cake-cart-v1')));expect(saved[0].productId).toBe(product.id);expect(saved[0].quantity).toBe(1);
 await page.locator('[data-currency-selector]').selectOption('EUR');
  await expect(page.locator('[data-delivery-fee]')).toContainText('EUR');
  await page.locator('[data-currency-selector]').selectOption('USD');
  await expect(page.locator('[data-delivery-fee]')).toContainText('USD');
 await page.waitForTimeout(200);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:'artifacts/languages-'+lang+'-mobile.png',fullPage:true,animations:'disabled'});
 const route='/'+lang+'/cakes/'+product.handle+'?variant='+product.variants[0].id+'#product-form';await page.goto(route);
 await page.locator('#site-language').selectOption('en');await expect(page).toHaveURL(new RegExp('/cakes/'+product.handle+'\\?variant='+product.variants[0].id+'#product-form$'));
 expect(errors).toEqual([]);
});
test('language pages remain readable without JavaScript and at narrow/desktop sizes',async({browser,baseURL})=>{
 const context=await browser.newContext({baseURL,javaScriptEnabled:false});const page=await context.newPage();
 try{for(const lang of ['ar','ru','de'])for(const width of [320,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/'+lang+'/');
  await expect(page.locator('.language-bar noscript a')).toHaveCount(4);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await expect(page.locator('title')).not.toHaveText('Wedding Cakes in Dubai & UAE | Maison Zavi');
 }}finally{await context.close();}
});
