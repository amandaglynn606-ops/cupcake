import {submitRequest,$,data,esc,money,imageUrl,getCart,setCart,quoteCart,personalisationText,orderText,downloadText} from './app.js';
import {getCartDetails,clearCartDetails} from './cart-details.js';
import {setDisclosure} from './disclosure-motion.js';
import {prepareWhatsAppHandoff,addMessageActions} from './whatsapp-handoff.js';
const form=$('#checkout-form'),cartDetails=getCartDetails(),profileKey='xavi-checkout-profile-v1';
const profileFields=['name','lastName','email','phone','emirate','city','area','address'];
let quote,quoteRequest=0,requestKey='',lastPayload='',completed=false,pending=false;

try{const profile=JSON.parse(localStorage.getItem(profileKey));if(profile){for(const key of profileFields)if(typeof profile[key]==='string')form.elements[key].value=profile[key];form.elements.saveInfo.checked=true;}}catch{/* A saved profile is optional. */}
if(cartDetails){form.elements.fulfilment.value=cartDetails.fulfilment||'delivery';form.elements.emirate.value=cartDetails.emirate||'Dubai';form.elements.date.value=cartDetails.date||'';form.elements.notes.value=cartDetails.instructions||'';form.elements.time.value=cartDetails.time||'10am-7pm';}
function syncFields(){
 const pickup=form.elements.fulfilment.value==='pickup';
 $('#shipping-fields').hidden=pickup;$('#pickup-note').hidden=!pickup;
 for(const key of ['city','area','address']){form.elements[key].required=false;form.elements[key].disabled=pickup;}
 $('[data-pickup-time]').hidden=!pickup;$('[data-pickup-time]').disabled=!pickup;
 if(!pickup&&form.elements.time.value==='10am-10pm')form.elements.time.value='10am-7pm';
}
function persistProfile(){try{if(form.elements.saveInfo.checked)localStorage.setItem(profileKey,JSON.stringify(Object.fromEntries(profileFields.map(key=>[key,form.elements[key].value]))));else localStorage.removeItem(profileKey);}catch{/* Checkout continues if browser storage is unavailable. */}}
form.elements.saveInfo.addEventListener('change',()=>{if(!form.elements.saveInfo.checked)persistProfile();});
form.addEventListener('change',event=>{syncFields();if(['emirate','fulfilment'].includes(event.target.name))refresh();});
async function refresh(){
 if(completed)return;
 const current=++quoteRequest;$('#submit-order').disabled=true;quote=null;
 try{
  const snapshot=getCart().slice();
  const result=await quoteCart(form.elements.fulfilment.value,form.elements.emirate.value);if(current!==quoteRequest)return;quote=result;
  $('#checkout-empty').hidden=!!quote.items.length;$('#checkout-layout').hidden=!quote.items.length;
  if(!quote.items.length)return;
  $('#delivery-method-label').textContent=quote.fulfilment==='pickup'?'Pickup — no delivery fee':'Delivery to '+quote.emirate;
  $('#delivery-method-price').textContent=money(quote.deliveryFeeFils);
  $('#checkout-summary').innerHTML=`<div class="summary-heading"><div><p class="eyebrow">YOUR ORDER</p><h2>Order summary</h2></div><a href="/collections/all">Add cakes</a></div>${quote.hasStartingPrices?'<p class="starting-price-note">Starting design estimate. Final specifications and the complete quotation must be agreed on WhatsApp before ordering.</p>':''}${quote.items.map(item=>`<article class="summary-item"><a class="summary-photo" href="/cakes/${esc(item.handle)}"><img class="${item.cakeImage?'cake-image':''}" src="${esc(imageUrl(item.image))}" alt="${esc(item.imageAlt||item.title)}" width="80" height="96"><span aria-label="Quantity ${item.quantity}">${item.quantity}</span></a><div><h3>${esc(item.title)}</h3><p>${esc(item.variation)}</p>${personalisationText(item).map(text=>`<p class="summary-personalisation">${esc(text)}</p>`).join('')}${item.confirmationNotes?.map(note=>`<p class="summary-personalisation">${esc(note)}</p>`).join('')||''}${item.handle?`<a class="summary-edit" href="/cakes/${esc(item.handle)}?variant=${esc(item.variantId)}&amp;edit=${item.index}">Edit cake</a>`:''}<button type="button" class="cart-remove" data-remove="${esc(snapshot[item.index]?.lineId||'')}">Remove</button></div><span>${money(item.lineTotalFils)}</span></article>`).join('')}<div class="fee-row"><span>Subtotal · ${quote.items.reduce((n,i)=>n+i.quantity,0)} items</span><span>${money(quote.subtotalFils)}</span></div><div class="fee-row" data-delivery-fee><span>${quote.fulfilment==='pickup'?'Pickup':'Delivery · '+esc(quote.emirate)}</span><span>${money(quote.deliveryFeeFils)}</span></div><div class="summary-total" data-grand-total><span>Total</span><strong data-amount-only>${money(quote.totalFils)}</strong></div><p class="summary-note">Delivery across the UAE: AED 100 in Dubai; AED 200 in all other emirates. Pickup has no delivery fee.</p><div class="summary-whatsapp"><span class="eyebrow">CONFIRMED ON WHATSAPP</span><p>Your cake, date and delivery arrangements are confirmed personally with you.</p></div>`;
  $('.form-error',form).textContent='';
  $('#submit-order').disabled=!quote.canOrder||pending;
 }catch(error){if(current===quoteRequest)$('#checkout-summary').innerHTML=`<p class="form-error">${esc(error.message)}</p><button type="button" class="text-link" id="retry-checkout">Try again</button>`;}
}
document.addEventListener('click',event=>{if(event.target.closest('#retry-checkout'))refresh();if(event.target.closest('[data-next-delivery]')){setDisclosure($('[data-checkout-contact]'),false);setDisclosure($('[data-checkout-delivery]'),true);$('[data-checkout-delivery] summary').focus({preventScroll:true});}});
form.addEventListener('submit',async event=>{
 event.preventDefault();if(pending||!getCart().length||!quote?.items.length)return;
 const invalid=[...form.elements].find(field=>field.validity&&!field.disabled&&!field.validity.valid);
 if(invalid){const section=invalid.closest('details');if(section)setDisclosure(section,true,{immediate:true});invalid.reportValidity();return;}
 document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
 const fields=Object.fromEntries(new FormData(form));
 const shipping=fields.fulfilment==='delivery'?{firstName:fields.name,lastName:fields.lastName,country:'United Arab Emirates',emirate:fields.emirate,city:fields.city,area:fields.area,street:fields.address}:undefined;
 const customer={name:[fields.name,fields.lastName].join(' '),phone:fields.phone,email:fields.email,date:fields.date,address:fields.address||'',emirate:fields.emirate,notes:fields.notes,...(shipping?{shipping}:{})};
 const payload=JSON.stringify({items:getCart(),customer,fulfilment:fields.fulfilment,preferredTime:fields.time,consent:form.elements.consent.checked});
 if(payload!==lastPayload){requestKey=crypto.randomUUID();lastPayload=payload;}
 const handoff=prepareWhatsAppHandoff();
 const button=$('#submit-order'),errorEl=$('.form-error',form);pending=true;button.disabled=true;button.textContent='Preparing your order…';errorEl.textContent='';
 try{
  const result=await submitRequest('/api/orders',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':requestKey},body:payload,signal:AbortSignal.timeout(20000)});
  completed=true;persistProfile();setCart([]);clearCartDetails();$('#checkout-layout').hidden=true;$('#order-success').hidden=false;
  const order=result.order,text=orderText(order),number=data.config.whatsapp||'',contact=/^\d{7,15}$/.test(number)?'https://wa.me/'+number+'?text='+encodeURIComponent(text):'';
  $('#order-success').innerHTML=`<div class="request-success"><p class="eyebrow">ONE LAST STEP</p><h2 id="success-title" tabindex="-1">Ready for WhatsApp.</h2><p>Press Send in WhatsApp to deliver your order to Maison Zavi. Your message has not been sent yet. We will confirm your cake and delivery date.</p><p class="request-reference">${esc(order.id)}</p>${order.hasStartingPrices?'<p class="starting-price-note">Starting estimate only. Final design and quotation require confirmation.</p>':''}<div class="fee-row"><span>Cake subtotal</span><span>${money(order.subtotalFils)}</span></div><div class="fee-row"><span>${order.fulfilment==='pickup'?'Pickup':'Delivery · '+esc(order.emirate)}</span><span>${money(order.deliveryFeeFils)}</span></div><div class="summary-total"><span>Total</span><strong data-amount-only>${money(order.totalFils)}</strong></div><details class="order-message"><summary>Review your WhatsApp message</summary><pre>${esc(text)}</pre></details><div class="success-actions">${contact?`<a class="button" id="send-whatsapp-order" href="${esc(contact)}" target="_blank" rel="noopener">Send order on WhatsApp &nearr;</a>`:'<p class="form-error">WhatsApp ordering will be available once the maison’s number is configured. You can download your prepared order below.</p>'}<button class="text-link" id="download-order">Download your order &darr;</button><a class="text-link" href="/collections/all">Browse more cakes &rarr;</a></div></div>`;
  if(result.emailAccepted){const panel=$('#order-success');$('.eyebrow',panel).textContent='Maison Zavi';$('h2 + p',panel).textContent='Your request was emailed to Maison Zavi’s support team. You can also send a copy on WhatsApp. Confirmation is still required.';}
  $('#download-order').addEventListener('click',()=>downloadText(order.id+'.txt',text));$('#success-title').focus();$('#order-success').scrollIntoView();
  addMessageActions($('#order-success .success-actions'),{text});handoff.open(contact);
 }catch(error){handoff.close();errorEl.textContent=error.name==='TimeoutError'?'This took too long. Please try again; your reference prevents duplicates.':error.message;}
 finally{pending=false;button.disabled=false;button.textContent='Proceed to WhatsApp';}
});
window.addEventListener('cart-change',refresh);syncFields();refresh();
