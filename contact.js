(function(){
  "use strict";
  const cfg=window.HCON_CONFIG||{},track=window.hconTrack||(()=>{});
  document.querySelectorAll("[data-year]").forEach(el=>el.textContent=new Date().getFullYear());
  document.querySelectorAll("[data-track]").forEach(el=>el.addEventListener("click",()=>{
    const event=el.dataset.track;
    track(event,event==="linkedin_click"?{platform:"linkedin"}:{});
  }));
  const dialog=document.getElementById("contact-dialog"),form=document.getElementById("contact-form");
  if(!dialog||!form) return;
  const status=document.getElementById("form-status"),submit=form.querySelector("button[type=submit]"),
    confirmation=document.getElementById("confirmation"),title=document.getElementById("confirmation-title"),
    message=document.getElementById("confirmation-message"),clock=document.getElementById("countdown");
  let lastFocus,interval=0,resetAt=0;
  const seenThisSession=new Set();
  const prefix="hcon-contact-"+(cfg.previewMode?"preview":"live")+"-";
  function showStatus(message,kind=""){status.textContent=message;status.dataset.kind=kind;}
  function open(opener){lastFocus=opener;dialog.showModal();document.body.style.overflow="hidden";track("contact_open",{contact_location:"main"});}
  document.querySelectorAll("[data-contact]").forEach(b=>b.addEventListener("click",()=>open(b)));
  dialog.querySelector("[data-close]").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener("close",()=>{document.body.style.overflow="";lastFocus?.focus();});
  if(location.hash==="#contact"){const opener=document.querySelector("[data-contact]");if(opener)open(opener);}
  let endpoint;
  try{const u=new URL(cfg.appsScriptUrl);if(u.protocol==="https:"&&u.hostname==="script.google.com"&&/^\/macros\/s\/[\w-]+\/exec$/.test(u.pathname))endpoint=u.href;}catch{}
  function initialStatus(){
    if(!endpoint&&!cfg.previewMode){submit.disabled=true;showStatus("The inquiry form is not available yet. Please call us instead.");}
    else if(cfg.previewMode)showStatus("Preview mode — no information will be submitted.");
    else showStatus("");
  }
  initialStatus();
  function tick(){
    const seconds=Math.max(0,Math.ceil((resetAt-Date.now())/1000));clock.textContent=String(seconds);
    if(seconds===0){clearInterval(interval);interval=0;confirmation.hidden=true;form.hidden=false;form.reset();submit.disabled=false;initialStatus();if(dialog.open)form.querySelector("input").focus();}
  }
  function confirm(duplicate){
    form.reset();form.hidden=true;confirmation.hidden=false;
    title.textContent=duplicate?"We’ve received your inquiry.":"Thank you for your inquiry!";
    message.textContent=(duplicate?"We’ll contact you as soon as possible.":"Our team will be in touch as soon as possible.")+(cfg.previewMode?" (Preview only — no information submitted.)":"");
    resetAt=Date.now()+30000;clearInterval(interval);tick();interval=setInterval(tick,250);
    if(dialog.open)title.focus();
  }
  async function hashedEmail(email){
    try{const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(email));return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("");}catch{return null;}
  }
  function previouslySubmitted(email,hash){
    if(seenThisSession.has(email))return true;
    try{return !!hash&&localStorage.getItem(prefix+hash)==="submitted";}catch{return false;}
  }
  function remember(email,hash){
    seenThisSession.add(email);
    // Persistent check is browser-local. Do not store the email address itself.
    if(hash)try{localStorage.setItem(prefix+hash,"submitted");}catch{}
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    if((!endpoint&&!cfg.previewMode)||submit.disabled||!form.reportValidity())return;
    const values=new FormData(form),body=new URLSearchParams();
    const email=String(values.get("email")).trim().toLowerCase();
    submit.disabled=true;submit.textContent="Sending…";showStatus("");
    const hash=await hashedEmail(email);
    if(previouslySubmitted(email,hash)){
      track("contact_duplicate",{form_name:"quick_contact"});confirm(true);submit.textContent="Submit inquiry";return;
    }
    if(cfg.previewMode){remember(email,hash);confirm(false);submit.textContent="Submit inquiry";return;}
    for(const [key,value] of values.entries())body.set(cfg.fieldMap?.[key]||key,key==="email"?email:String(value).trim());
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
    try{
      const response=await fetch(endpoint,{method:"POST",body,redirect:"follow",signal:controller.signal});
      if(!response.ok)throw new Error("HTTP "+response.status);
      const result=await response.json();
      const duplicate=result.duplicate===true||result.alreadySubmitted===true||result.status==="duplicate";
      if(duplicate){remember(email,hash);track("contact_duplicate",{form_name:"quick_contact"});confirm(true);}
      else if(result.success===true||result.ok===true||result.status==="success"){
        remember(email,hash);track("generate_lead",{form_name:"quick_contact"});confirm(false);
      }else showStatus("Your submission could not be confirmed. Please call us to confirm your inquiry.","error");
    }catch(error){
      // A cross-origin response may be inaccessible even when the backend received a request.
      showStatus("We could not confirm your submission. Please call us to confirm before trying again.","error");
    }finally{clearTimeout(timeout);submit.disabled=false;submit.textContent="Submit inquiry";}
  });
})();
