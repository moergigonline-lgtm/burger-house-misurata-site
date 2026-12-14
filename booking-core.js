/* Pure message helpers: no storage, network requests or message sending. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BHBooking=api;})(typeof window==='object'?window:this,()=>{
 'use strict';
 function validTime(data,now=Date.now()){const when=Date.parse(`${data.day}T${data.at}:00+02:00`);return Number.isFinite(when)&&when>now&&when-now<=180*86400000;}
 function message(data,en=false,reference=''){
  const t=(a,e)=>en?e:a;
  const lines=[t('طلب حجز طاولة — برجر هاوس / بي إتش كافيه','Table request — Burger House / BH Café'),
   `${t('المكان','Venue')}: ${data.experience==='cafe'?t('بي إتش كافيه','BH Café'):t('برجر هاوس — المطعم','Burger House — restaurant')}`,
   `${t('التاريخ','Date')}: ${data.day}`,`${t('الوقت — بتوقيت ليبيا','Time — Libya local time')}: ${data.at}`,
   `${t('عدد الأشخاص','Guests')}: ${data.party}`,`${t('الاسم','Name')}: ${data.name.trim()}`,
   `${t('رقم واتساب','WhatsApp number')}: ${data.phone.trim()}`];
  if(data.note.trim())lines.push(`${t('ملاحظة','Note')}: ${data.note.trim()}`);
  if(reference)lines.push(`${t('رقم الطلب','Request reference')}: ${reference}`);
  lines.push(t('يرجى تأكيد التوفر والحجز بالرد هنا على واتساب.','Please confirm availability and the booking by replying here on WhatsApp.'));
  return lines.join('\n');
 }
 function whatsappUrl(number,text){if(!/^[1-9][0-9]{7,14}$/.test(number))throw Error('Invalid WhatsApp destination');return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;}
 return Object.freeze({validTime,message,whatsappUrl});
});
