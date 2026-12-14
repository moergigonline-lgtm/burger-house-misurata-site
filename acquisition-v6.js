(() => {
  'use strict';
  const dialog=document.getElementById('welcomeOffer');
  if(!dialog)return;
  const form=document.getElementById('welcomeForm');
  const result=document.getElementById('welcomeResult');
  const close=document.getElementById('welcomeClose');
  let previousFocus=null;
  function markSeen(){try{sessionStorage.setItem('bh-first-visit-seen-v6','1');}catch{}}
  function openOffer(){
    if(dialog.open||document.querySelector('dialog[open]'))return;
    previousFocus=document.activeElement;form.hidden=false;result.hidden=true;form.reset();
    dialog.showModal();markSeen();close.focus();
  }
  document.querySelectorAll('[data-open-welcome]').forEach(button=>button.addEventListener('click',openOffer));
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
  dialog.addEventListener('close',()=>{form.reset();previousFocus?.focus();});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    // Prototype only: no contact storage, logging, transmission, or redeemable code.
    if(!form.reportValidity())return;
    form.reset();form.hidden=true;result.hidden=false;
  });
  let seen=false;try{seen=sessionStorage.getItem('bh-first-visit-seen-v6')==='1';}catch{}
  if(document.body.dataset.page==='index'&&!document.body.classList.contains('review-capture')&&!seen){
    setTimeout(()=>{if(document.visibilityState==='visible')openOffer();},5500);
  }
})();
