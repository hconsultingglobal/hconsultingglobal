(function(){
  "use strict";
  const config=window.HCON_CONFIG||{};
  window.dataLayer=window.dataLayer||[];
  window.dataLayer.push({website_phase:config.phase||"prelaunch"});
  window.hconTrack=(event,params={})=>window.dataLayer.push({event,website_phase:config.phase||"prelaunch",...params});
  // Do not include contact form values in any analytics event.
  if(!config.previewMode&&/^GTM-[A-Z0-9]+$/.test(config.gtmId||"")){
    window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});
    const script=document.createElement("script");
    script.async=true;script.src="https://www.googletagmanager.com/gtm.js?id="+encodeURIComponent(config.gtmId);
    document.head.appendChild(script);
  }
})();
