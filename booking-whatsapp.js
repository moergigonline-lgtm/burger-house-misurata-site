(()=>{
 'use strict';
 const en=document.documentElement.lang==='en',t=(a,e)=>en?e:a;
 const inline=document.getElementById('booking-form-mount');
 const surface=document.createElement(inline?'section':'dialog');
 surface.className='bh-booking'+(inline?' booking-inline':'');
 surface.setAttribute('aria-label',t('طلب حجز طاولة','Request a table'));
 const header=inline?'':`<header><h2>${t('طلب حجز طاولة','Request a table')}</h2><button type="button" aria-label="${t('إغلاق الحجز','Close booking')}">×</button></header>`;
 surface.innerHTML=header+`<form>
  <p class="booking-mode">${t('املأ التفاصيل، وأرسل الطلب عبر واتساب. الفريق يراجع التوفر ويؤكد لك في نفس المحادثة.','Fill in your details and send the request through WhatsApp. The team checks availability and confirms in the same conversation.')}</p>
  <div class="booking-fields">
   <label>${t('المطعم ولا الكافيه؟','Restaurant or café?')}<select name="experience"><option value="restaurant">${t('برجر هاوس — المطعم','Burger House — restaurant')}</option><option value="cafe">${t('بي إتش كافيه','BH Café')}</option></select></label>
   <label>${t('عدد الأشخاص','Guests')}<input name="party" type="number" min="1" max="20" value="2" required></label>
   <label>${t('اليوم','Date')}<input name="day" type="date" required></label>
   <label>${t('الوقت المطلوب','Requested time')}<input name="at" type="time" required></label>
   <label>${t('اسمك','Your name')}<input name="name" minlength="2" maxlength="80" autocomplete="name" required></label>
   <label>${t('رقمك على واتساب','Your WhatsApp number')}<input name="phone" type="tel" dir="ltr" pattern="[+0-9 ()-]{7,22}" autocomplete="tel" required></label>
  </div>
  <details class="booking-notes"><summary>${t('عندك ملاحظة؟ — اختياري','Add a note — optional')}</summary><label>${t('ملاحظة للفريق','Note for the team')}<textarea name="note" maxlength="500" rows="2"></textarea></label></details>
  <label class="booking-consent"><input name="consent" type="checkbox" required><span>${t('موافق على استخدام بياناتي للتواصل عبر واتساب بخصوص طلب الحجز.','I agree to my details being used to contact me on WhatsApp about this request.')}</span></label>
  <p class="booking-error" role="alert"></p>
  <button type="submit" class="button booking-submit">${t('أرسل طلب الحجز عبر واتساب ↗','Send request via WhatsApp ↗')}</button>
  <p class="booking-caption">${t('يفتح واتساب برسالة جاهزة؛ اضغط إرسال هناك. الحجز يتأكد بعد رد الفريق. للمجموعات الأكبر من 20 شخص، اتصل بالفريق.','WhatsApp opens with your request ready; tap Send there. Your booking is confirmed only when the team replies. For groups over 20, call the team.')}</p>
 </form>`;
 (inline||document.body).append(surface);
 const form=surface.querySelector('form'),error=form.querySelector('.booking-error'),submit=form.querySelector('[type=submit]');
 let previous,ready=false,sending=false;
 let key=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID(),recorded=false;
 const destination='218914391000'; // Owner-confirmed WhatsApp destination, 14 December 2026.
 const mode=fetch('/api/booking-config',{cache:'no-store',signal:AbortSignal.timeout(2500)}).then(async r=>{if(r.ok){const config=await r.json();ready=config.mode==='team-confirmation';}}).catch(()=>{});
 function bounds(){const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Tripoli',year:'numeric',month:'2-digit',day:'2-digit'});form.elements.day.min=fmt.format(new Date());form.elements.day.max=fmt.format(new Date(Date.now()+180*86400000));}
 bounds();
 function open(event){
  event?.preventDefault();document.querySelectorAll('dialog[open]').forEach(d=>{if(d!==surface)d.close();});
  previous=document.activeElement;bounds();
  if(inline){surface.scrollIntoView({behavior:'smooth',block:'start'});form.elements.experience.focus();}
  else if(!surface.open){surface.showModal();form.elements.experience.focus();}
 }
 document.querySelectorAll('[data-open-booking],a[href]').forEach(link=>{const href=link.getAttribute('href')||'';if(link.hasAttribute('data-open-booking')||/^(?:en\/)?book\.html(?:[?#].*)?$/.test(href))link.addEventListener('click',open);});
 if(!inline){
  surface.querySelector('header button').onclick=()=>surface.close();surface.addEventListener('close',()=>previous?.focus());
  surface.addEventListener('click',event=>{if(event.target!==surface)return;const r=surface.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)surface.close();});
 }
 function unlock(){sending=false;submit.disabled=false;}
 window.addEventListener('pageshow',unlock);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')unlock();});
 form.addEventListener('input',()=>{error.textContent='';if(recorded){key=crypto.randomUUID();token=crypto.randomUUID()+crypto.randomUUID();recorded=false;}});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(sending||!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form));data.party=Number(data.party);data.consent=form.elements.consent.checked;
  if(!BHBooking.validTime(data)){error.textContent=t('اختار يوم ووقت في المستقبل خلال الأشهر الستة الجاية.','Choose a future date and time within the next six months.');return;}
  sending=true;submit.disabled=true;error.textContent='';
  try{
   await mode;let reference='';
   if(ready){
    const response=await fetch('/api/reservations',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(8000),body:JSON.stringify({...data,requestKey:key,guestToken:token})});
    if(!response.ok)throw Error('Could not record request');reference=(await response.json()).id;recorded=true;
   }
   // Opens a prepared message. The guest must press Send in WhatsApp.
   // Navigation is never treated as proof of sending or a confirmed table.
   window.location.assign(BHBooking.whatsappUrl(destination,BHBooking.message(data,en,reference)));
  }catch{error.textContent=t('تعذّر فتح الطلب. جرّب من جديد أو اتصل بالفريق على 091 439 1000.','Could not open the request. Try again or call the team on 091 439 1000.');}
  finally{unlock();}
 });
 const status=document.getElementById('booking-status');
 if(status&&location.hash.length>32){
  const states={pending:t('طلبك قيد المراجعة. لم يتأكد الحجز بعد.','Your request is pending review. It is not confirmed yet.'),confirmed:t('الفريق أكد حجزك.','The team confirmed your booking.'),declined:t('الفريق لم يتمكن من تأكيد الطلب. تواصل عبر واتساب لاختيار وقت آخر.','The team could not confirm this request. Use WhatsApp to arrange another time.'),cancelled:t('الحجز ملغي.','The booking is cancelled.')};
  fetch('/api/reservations/'+encodeURIComponent(location.hash.slice(1)),{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(j=>status.textContent=states[j.status]+' · '+j.day+' '+j.at).catch(()=>status.textContent=t('تعذّر جلب حالة الطلب. تواصل مع الفريق عبر واتساب.','Could not load the status. Contact the team on WhatsApp.'));
 }
})();
