"use strict";
/* ---------- start-up ---------- */
(function init(){
  try{
    refreshAll();
    const h=location.hash.slice(1); go(TITLES[h] ? h : "today"); applyModules();
    if(!S.onboarded) setTimeout(startOnboarding, 250);
  }catch(e){ showError(e); }

  // roll over at midnight / when returning to the app
  let lastDay=ymd(today());
  const checkDay=()=>{ if(ymd(today())!==lastDay){ lastDay=ymd(today()); weekStart=mondayOf(today()); trWeek=null; trDaySel=null; renderAll(); } };
  setInterval(checkDay,60000);
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) checkDay(); });
  // keep several open tabs in sync
  window.addEventListener("storage", e=>{ if(e.key===KEY){ try{ S=migrate(JSON.parse(e.newValue||"null")); refreshAll(); }catch(_){} } });

  // offline support + instant updates
  if("serviceWorker" in navigator && location.protocol==="https:"){
    navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>{ r.update(); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) r.update(); }); }).catch(()=>{});
    let reloaded=false; navigator.serviceWorker.addEventListener("controllerchange",()=>{ if(!reloaded && navigator.serviceWorker.controller){ reloaded=true; location.reload(); } });
  }
  window.__planner = {parseEntry, ymd, PROGRAMS, planOf, demoData}; // for tests
})();
