"use strict";
/* =====================================================================
   APP: views and interactions
   ===================================================================== */
const setRing = (el, frac) => { const r=+el.getAttribute("r"), c=2*Math.PI*r; el.style.strokeDasharray=c; el.style.strokeDashoffset=c*(1-Math.max(0,Math.min(1,frac||0))); };
const byTime = (a,b) => (a.time||"99")<(b.time||"99")?-1:(a.time||"99")>(b.time||"99")?1:0;

/* ---------- tasks ---------- */
function addTask(dateKey, title, time){ const dd=day(dateKey); dd.tasks.push({id:uid(), t:title, time:time||"", done:false}); dd.tasks.sort(byTime); save(); }
function taskLi(dateKey, tk){
  return `<li class="${tk.done?"done":""}" data-d="${dateKey}" data-id="${tk.id}"><button class="chk" data-act="toggle" aria-label="${tk.done?"Mark not done":"Mark done"}"></button>${tk.time?`<span class="time">${fmtTime(tk.time)}</span>`:""}<span class="t">${esc(tk.t)}</span><button class="icon" data-act="del" aria-label="Delete">✕</button></li>`;
}
document.addEventListener("click", safe(e=>{
  const b=e.target.closest("[data-act]"); if(!b) return;
  const li=b.closest("li"); if(!li||!li.dataset.d) return;
  const dd=day(li.dataset.d), i=dd.tasks.findIndex(x=>x.id===li.dataset.id); if(i<0) return;
  if(b.dataset.act==="toggle"){ dd.tasks[i].done=!dd.tasks[i].done; save(); renderAll(); }
  else undoable("Task deleted", ()=>dd.tasks.splice(i,1));
}));

/* ---------- TODAY ---------- */
function sleepHours(dd){ if(!dd.bed||!dd.wake) return null; const [bh,bm]=dd.bed.split(":").map(Number),[wh,wm]=dd.wake.split(":").map(Number); let h=(wh*60+wm-(bh*60+bm))/60; if(h<=0) h+=24; return h; }
function scale(id, icons, labels, val){ $(id).innerHTML = icons.map((ic,i)=>`<button class="${val===i+1?"on":""}" data-sc="${id}" data-v="${i+1}" aria-label="${labels[i]}" title="${labels[i]}">${ic}</button>`).join(""); }
function renderToday(){
  const k=ymd(today()), dd=day(k), n=dd.tasks.length, done=dd.tasks.filter(t=>t.done).length;
  $("todayList").innerHTML = n ? dd.tasks.map(t=>taskLi(k,t)).join("") : `<li class="empty">Nothing yet. Add a task${on("dump")?" or clear your head":""}.</li>`;
  $("todayCount").textContent = n?`${done}/${n} done`:"";
  setRing($("todayRing"), n?done/n:0); $("todayPct").textContent = n?Math.round(done/n*100)+"%":"—";
  $("inboxList").innerHTML = S.inbox.length ? S.inbox.map(x=>`<li class="${x.done?"done":""}" data-inbox="${x.id}"><button class="chk" data-ib="toggle" aria-label="Done"></button><span class="t">${esc(x.t)}</span><button class="btn ghost sm mini" data-ib="today">→ Today</button><button class="icon" data-ib="del" aria-label="Delete">✕</button></li>`).join("") : `<li class="empty">Your list is clear.</li>`;
  $("inboxCount").textContent = S.inbox.filter(x=>!x.done).length || "";
  const W=S.goalsCfg.water, w=dd.water||0;
  $("glasses").innerHTML = Array.from({length:Math.max(W,w)},(_,i)=>`<button class="glass ${i<w?"on":""}" data-g="${i}" aria-label="Glass ${i+1}${i<w?" (drunk)":""}"></button>`).join("");
  $("waterLbl").textContent = `${w}/${W} glasses`;
  const setv=(id,v)=>{ const el=$(id); if(document.activeElement!==el) el.value=v; };
  setv("bed",dd.bed||""); setv("wake",dd.wake||"");
  $("sleepLbl").textContent = sleepHours(dd)!=null ? `${sleepHours(dd).toFixed(1)} h` : "";
  renderLog(dd);
  const mv=moveMin(dd); setRing($("moveRing"), mv/S.goalsCfg.move); $("moveLbl").textContent=`${mv}/${S.goalsCfg.move} min`;
  const pg=dd.pages||0; setv("pages",pg||""); $("readLbl").textContent=`${pg}/${S.goalsCfg.pages} pages`; $("readBar").style.width=Math.min(100,pg/S.goalsCfg.pages*100)+"%";
  scale("mood",["😞","🙁","😐","🙂","😄"],["Awful","Low","Okay","Good","Great"],dd.mood);
  scale("energy",["🪫","😴","⚡","⚡⚡","🔥"],["Drained","Tired","Okay","Energised","On fire"],dd.energy);
  renderTodayTraining();
}
$("todayForm").addEventListener("submit", safe(e=>{
  e.preventDefault(); const inp=$("todayInput"); if(!inp.value.trim()) return;
  const p=parseEntry(inp.value); addTask(ymd(p.date||today()), p.title, p.time);
  if(p.date && ymd(p.date)!==ymd(today())) toast(`Added to ${fmtDate(p.date,{weekday:"short",day:"numeric",month:"short"})}`);
  inp.value=""; renderAll();
}));
$("sortDump").addEventListener("click", safe(()=>{
  const ta=$("dump"), lines=ta.value.split(/\n|;/).map(s=>s.trim().replace(/^[-*•]\s*/,"")).filter(Boolean); if(!lines.length){ toast("Write a few thoughts first, one per line"); return; }
  let toWeek=0, toList=0;
  for(const ln of lines){ const p=parseEntry(ln); if(p.date||p.time){ addTask(ymd(p.date||today()), p.title, p.time); toWeek++; } else { S.inbox.push({id:uid(), t:p.title, done:false}); toList++; } }
  ta.value=""; save(); renderAll(); toast(`${toWeek} to your days · ${toList} to your list`);
}));
$("inboxList").addEventListener("click", safe(e=>{
  const b=e.target.closest("[data-ib]"); if(!b) return; const id=b.closest("li").dataset.inbox, i=S.inbox.findIndex(x=>x.id===id); if(i<0) return;
  if(b.dataset.ib==="toggle"){ S.inbox[i].done=!S.inbox[i].done; save(); renderAll(); }
  else if(b.dataset.ib==="today"){ addTask(ymd(today()), S.inbox[i].t, ""); S.inbox.splice(i,1); save(); renderAll(); toast("Moved to today"); }
  else undoable("Removed from list", ()=>S.inbox.splice(i,1));
}));
$("glasses").addEventListener("click", safe(e=>{ const g=e.target.closest("[data-g]"); if(!g) return; const dd=day(ymd(today())), i=+g.dataset.g; dd.water=(dd.water||0)===i+1?i:i+1; save(); renderAll(); }));
["bed","wake"].forEach(id=>$(id).addEventListener("change", safe(e=>{ day(ymd(today()))[id]=e.target.value; save(); renderToday(); })));
document.querySelectorAll("[data-move]").forEach(b=>b.addEventListener("click", safe(()=>{ const dd=day(ymd(today())); dd.move=Math.max(0,(dd.move||0)+ +b.dataset.move); save(); renderAll(); })));
$("pages").addEventListener("change", safe(e=>{ day(ymd(today())).pages=Math.max(0,Math.min(5000,+e.target.value||0)); save(); renderAll(); }));
$("pagesPlus").addEventListener("click", safe(()=>{ const dd=day(ymd(today())); dd.pages=(dd.pages||0)+10; save(); renderAll(); }));
document.addEventListener("click", safe(e=>{ const b=e.target.closest("[data-sc]"); if(!b) return; const dd=day(ymd(today())), v=+b.dataset.v; dd[b.dataset.sc]=dd[b.dataset.sc]===v?undefined:v; save(); renderToday(); }));

/* ---------- WORKOUT LOG ---------- */
const LOGCATS = {
  Strength:{icon:"🏋️", name:"Exercise (e.g. Bench press)", needName:true, fields:["sets","reps","kg","min"], eq:["Barbell","Dumbbells","Kettlebell","Machine","Cable","Smith machine","EZ bar","Bench","Pull-up bar","Resistance band","Bodyweight"]},
  Cardio:{icon:"❤️", name:"Activity (optional)", fields:["min","km","kcal","level"], eq:["Treadmill","Elliptical","Stationary bike","Rowing machine","Stair climber","Air bike","Ski erg","Jump rope"]},
  HIIT:{icon:"⚡", name:"Workout (optional, e.g. Tabata)", fields:["min","rounds","kcal"], eq:["Bodyweight","Kettlebell","Dumbbells","Battle ropes","Plyo box","Sled","Slam ball","Jump rope","TRX"]},
  Run:{icon:"🏃", name:"Run (optional, e.g. Easy run)", fields:["min","km","kcal"], eq:["Outdoors","Treadmill","Track","Trail"]},
  Swim:{icon:"🏊", name:"Swim (optional, e.g. Drills)", fields:["min","m","kcal"], eq:["Pool","Open water","Kickboard","Pull buoy","Fins"]},
  Bike:{icon:"🚴", name:"Ride (optional)", fields:["min","km","kcal"], eq:["Road bike","Indoor trainer","Stationary bike","Spin bike","Mountain bike"]},
  Yoga:{icon:"🧘", name:"Session (optional, e.g. Vinyasa)", fields:["min"], eq:["Mat","Blocks","Strap","Bolster"]},
  Sports:{icon:"🏸", name:"Notes on the game (optional)", fields:["min","kcal"], eq:["Badminton","Football","Cricket","Tennis","Table tennis","Squash","Basketball","Volleyball","Boxing"]},
  Other:{icon:"✨", name:"What did you do?", needName:true, fields:["min","kcal"], eq:[]},
};
const GF = {min:["Minutes","20"], sets:["Sets","3"], reps:["Reps","10"], kg:["kg","60"], km:["km","3"], m:["Metres","750"], kcal:["kcal","250"], rounds:["Rounds","5"], level:["Level","6"]};
let logCat="Strength", logSel=new Set();
const catOf = g => LOGCATS[g.cat] ? g.cat : (LOGCATS[g.type] ? g.type : (g.cat==="Mobility"?"Yoga":"Other"));
const logMin = dd => (dd.gym||[]).reduce((a,g)=>a+(+g.min||0),0);
const moveMin = dd => (dd.move||0) + logMin(dd);
function logDetail(g){ const p=[];
  if(g.sets&&g.reps) p.push(`${g.sets}×${g.reps}`); else if(g.sets) p.push(`${g.sets} sets`); else if(g.reps) p.push(`${g.reps} reps`);
  if(g.kg) p.push(`${g.kg} kg`); if(g.km) p.push(`${g.km} km`); if(g.m) p.push(`${g.m} m`); if(g.rounds) p.push(`${g.rounds} rounds`); if(g.level) p.push(`level ${g.level}`);
  if(g.min) p.push(`${g.min} min`); if(g.kcal) p.push(`${g.kcal} kcal`); return p.join(" · "); }
const logEquipment = cat => [...LOGCATS[cat].eq, ...((S.gymEq||{})[cat]||[])];
function renderLogForm(){
  $("gymCats").innerHTML = Object.entries(LOGCATS).map(([k,c])=>`<button type="button" class="${k===logCat?"on":""}" data-gc="${k}">${c.icon} ${k}</button>`).join("");
  const eq=logEquipment(logCat);
  $("gymEq").innerHTML = eq.map(e=>`<button type="button" class="${logSel.has(e)?"on":""}" data-ge="${esc(e)}">${esc(e)}</button>`).join("") || `<span class="small muted">Add what you used below.</span>`;
  $("gymEqHint").textContent = logCat==="Sports" ? "— pick the sport" : "— tap all you used";
  const nm=$("gymName"); nm.placeholder=LOGCATS[logCat].name; nm.required=!!LOGCATS[logCat].needName;
  const keep={}; document.querySelectorAll("#gymFields input").forEach(i=>keep[i.dataset.f]=i.value);
  $("gymFields").innerHTML = LOGCATS[logCat].fields.map(f=>`<label class="small muted"><span>${GF[f][0]}</span><input type="number" min="0" step="${["kg","km","level"].includes(f)?"0.5":"1"}" inputmode="decimal" data-f="${f}" placeholder="${GF[f][1]}" value="${esc(keep[f]||"")}"></label>`).join("");
}
$("gymCats").addEventListener("click", safe(e=>{ const b=e.target.closest("[data-gc]"); if(!b) return; logCat=b.dataset.gc; logSel=new Set(); renderLogForm(); renderLog(day(ymd(today()))); }));
$("gymEq").addEventListener("click", safe(e=>{ const b=e.target.closest("[data-ge]"); if(!b) return; const v=b.dataset.ge;
  if(logCat==="Sports") logSel = logSel.has(v)?new Set():new Set([v]); else logSel.has(v)?logSel.delete(v):logSel.add(v); renderLogForm(); }));
function addOwnEq(){ const i=$("gymEqNew"), v=i.value.trim(); if(!v) return;
  S.gymEq ||= {}; (S.gymEq[logCat] ||= []); if(!logEquipment(logCat).some(x=>x.toLowerCase()===v.toLowerCase())) S.gymEq[logCat].push(v.slice(0,40));
  logSel.add(logEquipment(logCat).find(x=>x.toLowerCase()===v.toLowerCase())); i.value=""; save(); renderLogForm(); }
$("gymEqAdd").addEventListener("click", safe(addOwnEq));
$("gymEqNew").addEventListener("keydown", e=>{ if(e.key==="Enter"){ e.preventDefault(); safe(addOwnEq)(); } });
function renderLog(dd){
  const gl=dd.gym||[];
  $("gymList").innerHTML = gl.length ? gl.map(g=>{ const c=catOf(g), title=g.name||(g.eq||[]).join(", ")||c, eqTxt=g.name&&(g.eq||[]).length?(g.eq||[]).join(", "):"";
    const key=g.g||g.name, known=key&&exInfo(key);
    return `<li data-gym="${g.id}"${known?` data-exname="${esc(key)}" data-extitle="${esc(title)}" data-expresc="${esc(logDetail(g))}"`:""}><span class="pill">${LOGCATS[c].icon} ${c}</span><div class="t"><div class="exn">${esc(title)}${known?'<span class="info" aria-hidden="true">i</span>':""}</div><div class="small muted">${esc([eqTxt, logDetail(g)].filter(Boolean).join(" · "))}${g.note?` — ${esc(g.note)}`:""}</div></div><button class="icon" data-gdel aria-label="Delete">✕</button></li>`; }).join("") : `<li class="empty">Nothing logged yet today.</li>`;
  const by={}; gl.forEach(g=>{ const c=catOf(g); by[c]=(by[c]||0)+(+g.min||0); });
  const m=logMin(dd); $("gymLbl").textContent = gl.length ? (m ? Object.entries(by).filter(([,v])=>v).map(([k,v])=>`${LOGCATS[k].icon} ${v}m`).join("  ")+`  · ${m} min` : `${gl.length} logged`) : "";
  const names=new Set(); Object.values(S.days).forEach(d=>(d.gym||[]).forEach(g=>{ if(g.name && catOf(g)===logCat) names.add(g.name); }));
  $("gymNames").innerHTML=[...names].slice(0,200).map(n=>`<option value="${esc(n)}">`).join("");
}
$("gymForm").addEventListener("submit", safe(e=>{
  e.preventDefault();
  const name=$("gymName").value.trim().slice(0,80), note=$("gymNote").value.trim().slice(0,200);
  const entry={id:uid(), cat:logCat, name, eq:[...logSel], note};
  document.querySelectorAll("#gymFields input").forEach(i=>{ const v=Math.max(0,Math.min(100000,+i.value||0)); if(v) entry[i.dataset.f]=v; });
  if(!name && !entry.eq.length && !entry.min){ toast("Add an exercise, equipment or minutes"); return; }
  (day(ymd(today())).gym ||= []).push(entry);
  $("gymName").value=""; $("gymNote").value=""; document.querySelectorAll("#gymFields input").forEach(i=>i.value="");
  save(); renderAll(); toast(`Logged ${logCat}`);
}));
$("gymName").addEventListener("change", safe(e=>{
  const name=e.target.value.trim().toLowerCase(); if(!name) return;
  for(const k of Object.keys(S.days).sort().reverse()){ const g=(S.days[k].gym||[]).slice().reverse().find(x=>(x.name||"").toLowerCase()===name && catOf(x)===logCat); if(g){
    if(!logSel.size) logSel=new Set((g.eq||[]).filter(x=>logEquipment(logCat).includes(x))); renderLogForm();
    document.querySelectorAll("#gymFields input").forEach(i=>{ if(!i.value && g[i.dataset.f]) i.value=g[i.dataset.f]; }); break; } }
}));
$("gymRepeat").addEventListener("click", safe(()=>{
  const t=ymd(today()), k=Object.keys(S.days).filter(x=>x<t && (S.days[x].gym||[]).some(g=>!String(g.id).startsWith("tr-"))).sort().pop();
  if(!k){ toast("No earlier session to repeat"); return; }
  const src=S.days[k].gym.filter(g=>!String(g.id).startsWith("tr-"));
  undoable(`Copied ${src.length} from ${fmtDate(parseYmd(k),{weekday:"short",day:"numeric",month:"short"})}`, ()=>(day(t).gym ||= []).push(...src.map(g=>({...g, id:uid()}))));
}));
$("gymList").addEventListener("click", safe(e=>{
  if(!e.target.closest("[data-gdel]")) return; const id=e.target.closest("li").dataset.gym, dd=day(ymd(today()));
  undoable("Workout removed", ()=>{ dd.gym=(dd.gym||[]).filter(g=>g.id!==id);
    if(id.startsWith("tr-")){ const k=`${S.training.program}|${ymd(today())}`; S.training.done[k]=(S.training.done[k]||[]).filter(x=>"tr-"+x!==id); } });
}));

/* ---------- WEEK ---------- */
let weekStart = mondayOf(today());
function renderWeek(){
  const t=ymd(today()), end=addDays(weekStart,6);
  $("wkLabel").textContent = `${fmtDate(weekStart)} – ${fmtDate(end)}`;
  $("week").innerHTML = DOW.map((n,i)=>{ const d=addDays(weekStart,i), k=ymd(d), dd=S.days[k]||{tasks:[]};
    const tp = on("training") && S.training.start && k>=S.training.start ? planFor(k) : null;
    return `<div class="day ${k===t?"today":""}"><h3><span>${n} ${d.getDate()}</span><button class="icon small" data-addday="${k}" aria-label="Add to ${n} ${d.getDate()}">+</button></h3>${tp&&tp.items.length&&tp.title!=="Rest day"?`<button class="trainchip" data-goto="training" data-gotoday="${k}">${PROGRAMS[S.training.program].icon} ${esc(tp.title)}</button>`:""}<ul class="list">${dd.tasks.map(tk=>taskLi(k,tk)).join("")}</ul></div>`; }).join("");
}
$("weekForm").addEventListener("submit", safe(e=>{
  e.preventDefault(); const inp=$("weekInput"); if(!inp.value.trim()) return;
  const isThis = ymd(weekStart)===ymd(mondayOf(today())), p=parseEntry(inp.value, today(), isThis?null:weekStart);
  const d=p.date || (isThis?today():weekStart); addTask(ymd(d), p.title, p.time); inp.value="";
  const ws=mondayOf(d); if(ymd(ws)!==ymd(weekStart)){ weekStart=ws; toast(`Added to ${fmtDate(d,{weekday:"short",day:"numeric",month:"short"})}`); }
  renderAll();
}));
$("week").addEventListener("click", safe(e=>{ const b=e.target.closest("[data-addday]"); if(!b) return; const k=b.dataset.addday;
  ask(`Add to ${fmtDate(parseYmd(k),{weekday:"long",day:"numeric",month:"short"})}`, "e.g. Call Ana 5pm", v=>{ const p=parseEntry(v); addTask(k, p.title, p.time); renderAll(); }); }));
$("wkPrev").onclick=safe(()=>{ weekStart=addDays(weekStart,-7); renderWeek(); });
$("wkNext").onclick=safe(()=>{ weekStart=addDays(weekStart,7); renderWeek(); });

/* ---------- HABITS ---------- */
let newHabDays=[0,1,2,3,4,5,6];
function renderHabDays(){ $("habDays").innerHTML = DOW.map((n,i)=>`<button type="button" class="${newHabDays.includes(i)?"on":""}" data-hd="${i}" aria-label="${n}" aria-pressed="${newHabDays.includes(i)}">${n[0]}</button>`).join(""); }
$("habDays").addEventListener("click", e=>{ const b=e.target.closest("[data-hd]"); if(!b) return; const i=+b.dataset.hd; newHabDays=newHabDays.includes(i)?newHabDays.filter(x=>x!==i):[...newHabDays,i].sort(); renderHabDays(); });
function habitStreak(h){
  let n=0, d=today(); if(h.days.includes(dowIdx(d)) && !h.log[ymd(d)]) d=addDays(d,-1);
  for(let g=0; g<1000; g++, d=addDays(d,-1)){ if(!h.days.includes(dowIdx(d))) continue; if(h.log[ymd(d)]) n++; else break; }
  return n;
}
function renderHabits(){
  const ws=mondayOf(today()), t=ymd(today());
  const head=`<tr><th></th>${DOW.map((n,i)=>`<th${ymd(addDays(ws,i))===t?' class="now"':""}>${n[0]}</th>`).join("")}<th title="Streak">🔥</th><th></th></tr>`;
  const rows=S.habits.map(h=>`<tr><td class="n">${esc(h.name)}</td>${DOW.map((n,i)=>{ const k=ymd(addDays(ws,i)), act=h.days.includes(i);
    return `<td><button class="hcell ${act?(h.log[k]?"on":""):"off"}" ${act?`data-h="${h.id}" data-k="${k}" aria-label="${esc(h.name)} ${n}${h.log[k]?" done":""}"`:"disabled aria-hidden=\"true\""}></button></td>`; }).join("")}<td><strong>${habitStreak(h)}</strong></td><td><button class="icon" data-hdel="${h.id}" aria-label="Delete habit">✕</button></td></tr>`).join("");
  $("habTable").innerHTML = head + (rows || `<tr><td colspan="10" class="empty" style="text-align:left">Add your first habit below.</td></tr>`);
  $("quitList").innerHTML = S.quits.length ? S.quits.map(q=>{ const n=Math.max(0,Math.round((today()-parseYmd(q.since))/864e5));
    return `<li data-q="${q.id}"><span class="t">${esc(q.name)}</span><span class="big" style="font-size:20px">${n}</span><span class="small muted">day${n===1?"":"s"}</span><button class="btn ghost sm" data-qa="reset">Reset</button><button class="icon" data-qa="del" aria-label="Remove">✕</button></li>`; }).join("") : `<li class="empty">Count the days since you quit something.</li>`;
}
$("habForm").addEventListener("submit", safe(e=>{ e.preventDefault(); const n=$("habName"); if(!n.value.trim()) return; if(!newHabDays.length){ toast("Pick at least one day"); return; }
  S.habits.push({id:uid(), name:n.value.trim().slice(0,60), days:[...newHabDays], log:{}}); n.value=""; save(); renderAll(); }));
$("habTable").addEventListener("click", safe(e=>{
  const c=e.target.closest("[data-h]"), del=e.target.closest("[data-hdel]");
  if(c){ const h=S.habits.find(x=>x.id===c.dataset.h); if(!h) return; if(h.log[c.dataset.k]) delete h.log[c.dataset.k]; else h.log[c.dataset.k]=1; save(); renderAll(); }
  if(del) undoable("Habit deleted", ()=>S.habits=S.habits.filter(x=>x.id!==del.dataset.hdel));
}));
$("quitDate").value = ymd(today());
$("quitForm").addEventListener("submit", safe(e=>{ e.preventDefault(); const n=$("quitName"), d=$("quitDate"); if(!n.value.trim()) return;
  S.quits.push({id:uid(), name:n.value.trim().slice(0,60), since:d.value&&d.value<=ymd(today())?d.value:ymd(today())}); n.value=""; save(); renderHabits(); }));
$("quitList").addEventListener("click", safe(e=>{ const b=e.target.closest("[data-qa]"); if(!b) return; const id=b.closest("li").dataset.q, q=S.quits.find(x=>x.id===id); if(!q) return;
  if(b.dataset.qa==="reset") undoable("Counter reset to today", ()=>q.since=ymd(today()));
  else undoable("Streak removed", ()=>S.quits=S.quits.filter(x=>x.id!==id)); }));

/* ---------- TRAINING ---------- */
const prog = () => PROGRAMS[S.training.program] || PROGRAMS.gym;
const progMin = () => prog().min==null ? null : (+S.training.min[prog().id] || prog().min);
const trStart = () => S.training.start || ymd(today());
const curWeight = () => { const w=S.body.weights; return w.length ? w[w.length-1].kg : null; };
const bmiOf = (kg,cm) => kg&&cm ? kg/((cm/100)**2) : null;
const bmiCat = b => b<18.5?"Underweight":b<25?"Healthy":b<30?"Overweight":"Obese";
function trGoal(){ const w=curWeight(), t=+S.body.target; if(!w||!t) return "maintain"; return t<w-0.5?"lose":t>w+0.5?"gain":"maintain"; }
const progDay = d => Math.round((d-parseYmd(trStart()))/864e5);
const progWeekOf = d => Math.floor(progDay(d)/7)+1;
const progDi = d => ((progDay(d)%7)+7)%7;
const doneKey = dk => `${prog().id}|${dk}`;
function planOf(week, di){ return prog().day(Math.max(1,week), di, {goal:trGoal(), min:progMin()||60}); }
function planFor(dk){ const d=parseYmd(dk); return planOf(progWeekOf(d), progDi(d)); }
let trWeek=null, trDaySel=null;

function renderProgCard(){
  const P=prog(), wk=Math.max(1,progWeekOf(today())), ph=P.phase(wk);
  const startTxt = trStart()>ymd(today()) ? `Starts ${fmtDate(parseYmd(trStart()),{weekday:"short",day:"numeric",month:"short"})}` : `Week ${wk} · ${ph.name}`;
  $("progCard").innerHTML = `<div class="prog-head"><div class="prog-icon">${P.icon}</div><div class="grow"><div class="small muted">Your program</div><h2 style="margin:2px 0 2px;font-size:18px">${esc(P.name)}</h2><div class="small muted">${esc(P.blurb)}</div></div><button class="btn ghost sm" id="changeProg">Change</button></div>
    ${P.requirement?`<p class="small note">${esc(P.requirement)}</p>`:""}
    <div style="margin-top:12px"><span class="pill">${esc(startTxt)}</span></div>
    <div class="row wrap progset">
      ${P.min!=null?`<label class="small muted grow">Minutes a day<input type="number" id="trMin" min="${P.range[0]}" max="${P.range[1]}" step="5" inputmode="numeric" value="${progMin()}"></label>`:`<div class="small muted grow" style="align-self:center">Session length is set by the plan</div>`}
      <label class="small muted grow">Start date<input type="date" id="trStart" value="${trStart()}"></label>
    </div>`;
  $("changeProg").onclick=safe(openProgramPicker);
  if($("trMin")) $("trMin").onchange=safe(e=>{ const v=+e.target.value, [lo,hi]=P.range; if(v>=lo&&v<=hi){ S.training.min[P.id]=v; save(); renderAll(); } else { toast(`Pick between ${lo} and ${hi} minutes`); e.target.value=progMin(); } });
  $("trStart").onchange=safe(e=>{ if(!e.target.value) return; S.training.start=e.target.value; trWeek=null; trDaySel=null; save(); renderAll(); });
}
function programCardsHTML(sel){
  return `<div class="progpick">${PROGRAM_ORDER.map(id=>{ const P=PROGRAMS[id]; return `<button type="button" class="progopt ${sel===id?"on":""}" data-prog="${id}"><span class="prog-icon">${P.icon}</span><span><strong>${esc(P.name)}</strong><span class="small muted">${esc(P.blurb)}</span></span></button>`; }).join("")}</div>`;
}
function openProgramPicker(){
  let pick=S.training.program;
  sheet({title:"Choose a program", wide:true, body:programCardsHTML(pick)+`<p class="small muted" style="margin:12px 0 0">Switching starts the new program from today. Your past workouts stay in your log.</p>`,
    onOpen:b=>b.querySelectorAll("[data-prog]").forEach(x=>x.onclick=()=>{ pick=x.dataset.prog; b.querySelectorAll("[data-prog]").forEach(y=>y.classList.toggle("on",y===x)); }),
    actions:[{label:"Cancel",kind:"ghost"},{label:"Start program",run:()=>{ if(pick===S.training.program && S.training.start) return; S.training.program=pick; S.training.start=ymd(today()); trWeek=null; trDaySel=null; save(); renderAll(); toast(`${PROGRAMS[pick].name} starts today`); }}]});
}
function renderTraining(){
  renderProgCard();
  const B=S.body, w=curWeight(), h=+B.height, t=+B.target, b=bmiOf(w,h);
  const set=(id,v)=>{ const el=$(id); if(document.activeElement!==el) el.value=v; };
  set("trSex",B.sex||""); set("trAge",B.age||""); set("trHeight",B.height||""); set("trWeight",w||""); set("trTarget",B.target||"");
  $("trBmi").textContent = b ? b.toFixed(1) : "—";
  $("trBmiCat").textContent = b ? bmiCat(b) : "add height and weight";
  const dot=$("trBmiDot"); if(b){ dot.style.display="block"; dot.style.left=Math.max(0,Math.min(100,(b-15)/20*100))+"%"; } else dot.style.display="none";
  let g="";
  if(h){ g=`Healthy weight for your height: ${(18.5*(h/100)**2).toFixed(1)}–${(24.9*(h/100)**2).toFixed(1)} kg. `; }
  if(w&&t&&h){ const diff=t-w, tb=bmiOf(t,h);
    if(Math.abs(diff)<=0.5) g+="You're at your target. ";
    else { const wk=Math.ceil(Math.abs(diff)/(diff<0?0.5:0.25)); g+=`${diff<0?"Lose":"Gain"} ${Math.abs(diff).toFixed(1)} kg — about ${wk} weeks at a healthy ${diff<0?"0.5":"0.25"} kg a week.${prog().usesGoal?` Your plan leans toward ${diff<0?"more cardio":"more strength work"}.`:""}`; }
    if(tb<18.5) g+=` ⚠️ That target is below a healthy BMI (${tb.toFixed(1)}). Consider at least ${(18.5*(h/100)**2).toFixed(1)} kg.`; }
  $("trGoalTxt").textContent=g;
  const sex=B.sex, age=+B.age, st=[];
  if(b&&sex&&age){ const bf=1.20*b+0.23*age-10.8*(sex==="m"?1:0)-5.4, c=sex==="m"?[[6,"Athletic"],[14,"Fit"],[18,"Average"],[25,"High"]]:[[14,"Athletic"],[21,"Fit"],[25,"Average"],[32,"High"]];
    const cat=bf<c[0][0]?"Very low":bf<c[1][0]?c[0][1]:bf<c[2][0]?c[1][1]:bf<c[3][0]?c[2][1]:c[3][1];
    st.push(`<div><div class="small muted">Est. body fat</div><div class="big" style="font-size:22px">${Math.max(3,bf).toFixed(0)}%</div><div class="small muted">${cat} for ${sex==="m"?"men":"women"}</div></div>`); }
  if(w&&h&&sex&&age){ const bmr=10*w+6.25*h-5*age+(sex==="m"?5:-161), tdee=Math.round(bmr*1.55/10)*10, goal=trGoal();
    const tg=goal==="lose"?Math.max(sex==="m"?1500:1200,tdee-500):goal==="gain"?tdee+250:tdee;
    st.push(`<div><div class="small muted">Calories a day</div><div class="big" style="font-size:22px">${tg}</div><div class="small muted">${goal==="lose"?`maintenance ${tdee} − 500`:goal==="gain"?`maintenance ${tdee} + 250`:"to maintain"}</div></div>`); }
  if(!sex||!age) st.push(`<div class="small muted">Add sex and age for body fat and calories.</div>`);
  $("trStats").innerHTML=st.join("");
  // progress
  const W=B.weights, first=W.length?W[0].kg:null; let pct=0; if(first!=null&&t&&w!=null&&first!==t) pct=Math.max(0,Math.min(1,(first-w)/(first-t)));
  $("trProgBar").style.width=pct*100+"%";
  $("trProgLbl").textContent = t&&w!=null ? `${w} → ${t} kg · ${Math.round(pct*100)}%` : "";
  const ch=$("trChart");
  if(W.length){ const vals=W.map(x=>x.kg).concat(t?[t]:[]), mn=Math.min(...vals)-1, mx=Math.max(...vals)+1, X=i=>W.length===1?150:12+i*276/(W.length-1), Y=v=>100-(v-mn)/(mx-mn)*88;
    ch.innerHTML=(t?`<line x1="0" x2="300" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--accent2)" stroke-dasharray="4 4"/><text x="296" y="${Y(t)-4}" text-anchor="end" font-size="10" fill="var(--accent2)">target ${t}</text>`:"")+
      `<polyline points="${W.map((x,i)=>X(i)+","+Y(x.kg)).join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2"/>`+W.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x.kg)}" r="3" fill="var(--accent)"><title>${x.date}: ${x.kg} kg</title></circle>`).join(""); }
  else ch.innerHTML=`<text x="150" y="58" text-anchor="middle" font-size="12" fill="var(--muted)">Your weight chart appears here</text>`;
  renderPlan();
}
function renderPlan(){
  const P=prog(), rawWk=progWeekOf(today()), curWk=Math.max(1,rawWk);
  if(trWeek==null) trWeek=curWk;
  const ph=P.phase(trWeek), ws=addDays(parseYmd(trStart()),(trWeek-1)*7), tk=ymd(today());
  $("trWeekLbl").textContent=`Week ${trWeek}${trWeek===rawWk?" · this week":rawWk<1&&trWeek===1?" · starts soon":""}`;
  $("trPhaseLbl").textContent=`${ph.name}${ph.light?" · lighter week":""} · ${fmtDate(ws)}–${fmtDate(addDays(ws,6))}`;
  $("trPhaseNote").textContent=ph.note;
  if(trDaySel==null||trDaySel.week!==trWeek) trDaySel={week:trWeek, di: trWeek===rawWk?progDi(today()):0};
  $("trDays").innerHTML=[0,1,2,3,4,5,6].map(i=>{ const d=addDays(ws,i), k=ymd(d), pl=planOf(trWeek,i), dn=(S.training.done[doneKey(k)]||[]).length;
    return `<button class="${i===trDaySel.di?"on":""} ${k===tk?"today":""} ${dn&&dn>=pl.items.length?"done":""} ${pl.title==="Rest day"?"rest":""}" data-tdi="${i}" aria-label="${fmtDate(d,{weekday:"long",day:"numeric",month:"short"})}: ${esc(pl.title)}">${DOW[dowIdx(d)]}<b>${d.getDate()}</b></button>`; }).join("");
  const di=trDaySel.di, dk=ymd(addDays(ws,di)), plan=planOf(trWeek,di), done=new Set(S.training.done[doneKey(dk)]||[]);
  const blocks=[]; plan.items.forEach(it=>{ let b=blocks.find(x=>x.name===it.block); if(!b) blocks.push(b={name:it.block,items:[],min:0}); b.items.push(it); b.min+=it.min||0; });
  const doneMin=plan.items.filter(x=>done.has(x.id)).reduce((a,x)=>a+(x.min||0),0);
  const presc=it=>it.sets?`${it.sets} × ${it.reps}${it.rest?` · rest ${it.rest}s`:""}`:it.reps?`${it.reps}${it.min?` · ${it.min} min`:""}`:it.min?`${it.min} min`:"";
  $("trDay").innerHTML = `<div class="dayhead"><div><strong>${esc(plan.title)}</strong><div class="small muted">Day ${(trWeek-1)*7+di+1} · ${fmtDate(parseYmd(dk),{weekday:"long",day:"numeric",month:"short"})}${plan.total?` · ${plan.total} min`:""}</div></div><span class="pill">${done.size}/${plan.items.length}${plan.total?` · ${doneMin} min`:""}</span></div>
    <div class="blocks">${blocks.map(b=>`<div class="block"><h3><span>${esc(b.name)}</span><span>${b.min?b.min+" min":""}</span></h3><ul class="list">${b.items.map(it=>{ const key=it.g||it.name, known=exInfo(key);
      return `<li class="ex ${done.has(it.id)?"done":""}" data-tri="${it.id}" data-trk="${dk}"${known?` data-exname="${esc(key)}" data-extitle="${esc(it.name)}" data-expresc="${esc(presc(it))}"`:""}><button class="chk" data-tr="toggle" aria-label="Done"></button><div class="t"><div class="exn">${esc(it.name)}${known?'<span class="info" aria-hidden="true">i</span>':""}</div><div class="tags">${it.sets?`<span class="tag hi">${it.sets} × ${esc(it.reps)}</span>`:it.reps?`<span class="tag hi">${esc(it.reps)}</span>`:""}${it.min&&!it.sets?`<span class="tag ${it.reps?"":"hi"}">${it.min} min</span>`:""}${it.rest?`<span class="tag">rest ${it.rest}s</span>`:""}${(it.eq||[]).map(e=>`<span class="tag">${esc(e)}</span>`).join("")}</div><small>${esc(it.how||"")}</small></div></li>`; }).join("")}</ul></div>`).join("")}</div>`+
    (dk<=tk&&dk>=trStart()?`<div class="row wrap" style="margin-top:12px"><button class="btn ghost sm" data-tr-all="${dk}">${done.size===plan.items.length?"Clear all":"Mark all done"}</button><span class="small muted">Ticked items are added to that day's workout log.</span></div>`:"");
}
function trSync(dk, plan, ids){
  const dd=day(dk); dd.gym=(dd.gym||[]).filter(g=>!String(g.id).startsWith("tr-"));
  plan.items.filter(it=>ids.includes(it.id) && it.min>0).forEach(it=>{ const e={id:"tr-"+it.id, cat:LOGCATS[it.cat]?it.cat:"Other", name:it.name, g:it.g||it.name, eq:(it.eq||[]).slice(), note:`${prog().name} plan`};
    if(it.sets){ e.sets=it.sets; const r=parseInt(it.reps); if(/^\d+(–\d+)?$/.test(it.reps||"") && r) e.reps=r; } e.min=it.min; dd.gym.push(e); });
}
$("trPlanCard").addEventListener("click", safe(e=>{
  const dbtn=e.target.closest("[data-tdi]"); if(dbtn){ trDaySel.di=+dbtn.dataset.tdi; renderPlan(); return; }
  const all=e.target.closest("[data-tr-all]"); if(all){ const dk=all.dataset.trAll, plan=planFor(dk), k=doneKey(dk); const ids=(S.training.done[k]||[]).length===plan.items.length?[]:plan.items.map(x=>x.id); S.training.done[k]=ids; trSync(dk,plan,ids); save(); renderAll(); if(ids.length) toast("Nice work! Session complete 🎉"); return; }
  const tg=e.target.closest("[data-tr]"); if(tg){ const li=tg.closest("li"), dk=li.dataset.trk, id=li.dataset.tri;
    if(dk>ymd(today())){ toast("You can tick this off on the day"); return; }
    if(dk<trStart()){ toast("That's before your program starts"); return; }
    const k=doneKey(dk), s=new Set(S.training.done[k]||[]); s.has(id)?s.delete(id):s.add(id); S.training.done[k]=[...s]; const plan=planFor(dk); trSync(dk,plan,S.training.done[k]); save(); renderAll();
    if(s.size===plan.items.length) toast("Nice work! Session complete 🎉"); }
}));
$("trPrev").onclick=safe(()=>{ if(trWeek>1){ trWeek--; renderPlan(); } });
$("trNext").onclick=safe(()=>{ if(trWeek<104){ trWeek++; renderPlan(); } });
$("trSex").addEventListener("change", safe(e=>{ S.body.sex=e.target.value; save(); renderTraining(); }));
$("trAge").addEventListener("change", safe(e=>{ const v=+e.target.value; S.body.age=v>=16&&v<=90?v:""; if(e.target.value&&!S.body.age) toast("Age between 16 and 90"); save(); renderTraining(); }));
$("trHeight").addEventListener("change", safe(e=>{ const v=+e.target.value; S.body.height=v>=100&&v<=250?v:""; if(e.target.value&&!S.body.height) toast("Height between 100 and 250 cm"); save(); renderTraining(); }));
$("trTarget").addEventListener("change", safe(e=>{ const v=+e.target.value; S.body.target=v>=25&&v<=350?v:""; save(); renderAll(); }));
$("trWeight").addEventListener("change", safe(e=>{ const v=Math.round((+e.target.value)*10)/10; if(!(v>=25&&v<=350)){ toast("Weight between 25 and 350 kg"); return; }
  const W=S.body.weights, k=ymd(today()), i=W.findIndex(x=>x.date===k); if(i>=0) W[i].kg=v; else { W.push({date:k,kg:v}); W.sort((a,b)=>a.date<b.date?-1:1); } save(); renderAll(); toast("Weight saved for today"); }));
function renderTodayTraining(){
  const el=$("todayTrain"), tk=ymd(today()), P=prog();
  if(!S.training.start){ el.innerHTML=`<h2>Training</h2><div class="row" style="justify-content:space-between"><div><strong>Pick a training plan</strong><div class="small muted">Gym, home, yoga, running or triathlon.</div></div><button class="btn sm" data-goto="training">Choose</button></div>`; return; }
  if(tk<trStart()){ el.innerHTML=`<h2>Training</h2><div class="row" style="justify-content:space-between"><div><strong>${P.icon} ${esc(P.name)} starts ${fmtDate(parseYmd(trStart()),{weekday:"short",day:"numeric",month:"short"})}</strong></div><button class="btn sm" data-goto="training">Open</button></div>`; return; }
  const plan=planFor(tk), done=(S.training.done[doneKey(tk)]||[]).length, wk=Math.max(1,progWeekOf(today()));
  el.innerHTML=`<h2>Today's training <small>${done}/${plan.items.length} done</small></h2><div class="row" style="justify-content:space-between"><div><strong>${P.icon} ${esc(plan.title)}</strong><div class="small muted">Week ${wk} · ${esc(P.phase(wk).name)}${plan.total?` · ${plan.total} min`:""}</div></div><button class="btn sm" data-goto="training">Open</button></div>`;
}
document.addEventListener("click", safe(e=>{ const b=e.target.closest("[data-goto]"); if(!b) return;
  if(b.dataset.goto==="training"){ trWeek=null; trDaySel=null; if(!S.training.start){ go("training"); openProgramPicker(); return; }
    if(b.dataset.gotoday){ const d=parseYmd(b.dataset.gotoday); trWeek=Math.max(1,progWeekOf(d)); trDaySel={week:trWeek,di:progDi(d)}; } renderTraining(); }
  go(b.dataset.goto); }));

/* ---------- YEAR ---------- */
function planYear(){ const t=today(); return t.getMonth()===11 && t.getDate()>=15 ? t.getFullYear()+1 : t.getFullYear(); }
function renderWheel(){
  const cx=130, cy=130, R=100, n=WHEEL.length, pt=(i,v)=>{ const a=-Math.PI/2+i*2*Math.PI/n; return [cx+Math.cos(a)*R*v/10, cy+Math.sin(a)*R*v/10]; };
  let svg=""; for(let r=2;r<=10;r+=2) svg+=`<polygon points="${WHEEL.map((_,i)=>pt(i,r).join(",")).join(" ")}" fill="none" stroke="var(--line)"/>`;
  WHEEL.forEach((k,i)=>{ const [x,y]=pt(i,10), [lx,ly]=pt(i,12.1); svg+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/><text x="${lx}" y="${ly+4}" text-anchor="middle" font-size="11" fill="var(--muted)">${k}</text>`; });
  svg+=`<polygon points="${WHEEL.map((k,i)=>pt(i,S.wheel[k]||5).join(",")).join(" ")}" fill="color-mix(in srgb,var(--accent) 35%,transparent)" stroke="var(--accent)" stroke-width="2"/>`;
  $("wheel").innerHTML=svg; $("wheelHint").textContent=`start with ${WHEEL.reduce((a,k)=>S.wheel[k]<S.wheel[a]?k:a, WHEEL[0])}`;
}
function renderWheelSliders(){ $("wheelSliders").innerHTML=WHEEL.map(k=>`<label class="row small slider"><span>${k}</span><input type="range" min="1" max="10" value="${S.wheel[k]||5}" data-w="${k}" aria-label="${k}"><span id="wv-${k}">${S.wheel[k]||5}</span></label>`).join(""); }
$("wheelSliders").addEventListener("input", safe(e=>{ const k=e.target.dataset.w; if(!k) return; S.wheel[k]=+e.target.value; $("wv-"+k).textContent=e.target.value; save(); renderWheel(); }));
function renderGoals(){
  document.querySelectorAll(".yr").forEach(x=>x.textContent=planYear());
  $("goals").innerHTML = S.goals.length ? S.goals.map(g=>{ const n=g.steps.length, d=g.steps.filter(s=>s.done).length;
    return `<div class="goal" data-goal="${g.id}"><div class="row"><strong class="grow">${esc(g.name)}</strong><span class="small muted">${d}/${n}</span><button class="icon" data-ga="del" aria-label="Delete goal">✕</button></div>
    <div class="bar" style="margin:8px 0"><span style="width:${n?d/n*100:0}%"></span></div>
    <ul class="list">${g.steps.map(s=>`<li class="${s.done?"done":""}" data-step="${s.id}"><button class="chk" data-ga="step" aria-label="Done"></button><span class="t">${esc(s.t)}</span><button class="icon" data-ga="sdel" aria-label="Delete step">✕</button></li>`).join("")}</ul>
    <form class="row" data-gform style="margin-top:6px"><input type="text" placeholder="Add a step" aria-label="Add a step"><button class="btn ghost sm">+</button></form></div>`; }).join("") : `<div class="empty">What do you want this year to be about? Add a goal and break it into steps.</div>`;
}
$("goalForm").addEventListener("submit", safe(e=>{ e.preventDefault(); const n=$("goalName"); if(!n.value.trim()) return; S.goals.push({id:uid(), name:n.value.trim().slice(0,80), steps:[]}); n.value=""; save(); renderGoals(); }));
$("goals").addEventListener("submit", safe(e=>{ e.preventDefault(); const f=e.target.closest("[data-gform]"), inp=f.querySelector("input"); if(!inp.value.trim()) return; const g=S.goals.find(x=>x.id===f.closest("[data-goal]").dataset.goal); g.steps.push({id:uid(), t:inp.value.trim().slice(0,80), done:false}); save(); renderGoals(); }));
$("goals").addEventListener("click", safe(e=>{ const b=e.target.closest("[data-ga]"); if(!b) return; const g=S.goals.find(x=>x.id===b.closest("[data-goal]").dataset.goal); if(!g) return;
  if(b.dataset.ga==="del") return undoable("Goal deleted", ()=>S.goals=S.goals.filter(x=>x!==g));
  const sid=b.closest("[data-step]").dataset.step, i=g.steps.findIndex(s=>s.id===sid);
  if(b.dataset.ga==="step"){ g.steps[i].done=!g.steps[i].done; save(); renderGoals(); } else undoable("Step deleted", ()=>g.steps.splice(i,1)); }));
function dayScore(k){
  const dd=S.days[k], d=parseYmd(k), parts=[];
  if(dd){ if(dd.tasks.length) parts.push(dd.tasks.filter(t=>t.done).length/dd.tasks.length);
    if(on("water")&&dd.water) parts.push(Math.min(1,dd.water/S.goalsCfg.water)); if(moveMin(dd)) parts.push(Math.min(1,moveMin(dd)/S.goalsCfg.move)); if(on("reading")&&dd.pages) parts.push(Math.min(1,dd.pages/S.goalsCfg.pages)); }
  const hs=on("habits")?S.habits.filter(h=>h.days.includes(dowIdx(d))):[]; if(hs.length){ const h=hs.filter(h=>h.log[k]).length/hs.length; if(h>0||parts.length) parts.push(h); }
  return parts.length ? parts.reduce((a,b)=>a+b,0)/parts.length : 0;
}
function renderYear(){
  const y=planYear(), t=ymd(today()); let html="", d=new Date(y,0,1), filled=0, total=0;
  while(d.getFullYear()===y){ const k=ymd(d), s=dayScore(k); total++; if(s>0) filled++;
    html+=`<i class="${k===t?"t":""}" title="${d.toDateString()}${s?` · ${Math.round(s*100)}%`:""}"${s?` style="background:color-mix(in srgb,var(--accent) ${Math.round(20+s*80)}%,transparent)"`:""}></i>`; d=addDays(d,1); }
  $("yearGrid").innerHTML=html; $("yearLbl").textContent=`${y} · ${filled} of ${total} days lit`;
}

/* ---------- SETTINGS ---------- */
function applyLook(){
  const L=S.look, r=document.documentElement.style;
  for(const k of ["bg","bg2","text","muted","accent","accent2","card","line"]) if(L[k]) r.setProperty("--"+k, L[k]);
  r.setProperty("--blur", (+L.blur||0)+"px"); r.setProperty("--radius", (+L.radius||0)+"px");
  const light = /Paper|Sand/.test(L.theme) || (L.bg && parseInt(L.bg.slice(1,3),16)>180);
  document.documentElement.classList.toggle("light", !!light);
  document.querySelector('meta[name=theme-color]').content=L.bg;
}
function renderSettings(){
  const setv=(id,v)=>{ const el=$(id); if(document.activeElement!==el) el.value=v; };
  setv("meName",S.name); setv("gWater",S.goalsCfg.water); setv("gMove",S.goalsCfg.move); setv("gPages",S.goalsCfg.pages);
  $("presets").innerHTML = Object.entries(PRESETS).map(([k,p])=>`<button type="button" class="btn ghost sm" data-preset="${k}">${p.name}</button>`).join("");
  const groups=[...new Set(MODULES.map(m=>m.group))];
  $("modules").innerHTML = groups.map(g=>`<div class="modgroup"><div class="small muted">${g}</div>${MODULES.filter(m=>m.group===g).map(m=>`<label class="toggle"><span><strong>${m.name}</strong><span class="small muted">${m.desc}</span></span><input type="checkbox" role="switch" data-mod-t="${m.id}" ${on(m.id)?"checked":""}><i></i></label>`).join("")}</div>`).join("");
  $("themes").innerHTML = Object.entries(THEMES).map(([n,t])=>`<button class="theme ${S.look.theme===n?"on":""}" data-th="${n}" style="background:linear-gradient(135deg,${t.bg} 55%,${t.accent} 55%,${t.accent} 78%,${t.accent2} 78%)" aria-label="${n} theme"><span>${n}</span></button>`).join("");
  setv("cAccent",S.look.accent); setv("cAccent2",S.look.accent2); setv("cBg",S.look.bg); setv("cBlur",S.look.blur); setv("cRadius",S.look.radius);
  $("appVer").textContent=APP_VERSION;
}
$("modules").addEventListener("change", safe(e=>{ const id=e.target.dataset.modT; if(!id) return; S.modules[id]=e.target.checked; save(); applyModules(); renderAll();
  if(id==="training" && e.target.checked && !S.training.start) toast("Pick a program in the Training tab"); }));
$("presets").addEventListener("click", safe(e=>{ const b=e.target.closest("[data-preset]"); if(!b) return; const p=PRESETS[b.dataset.preset];
  undoable(`${p.name} turned on`, ()=>MODULES.forEach(m=>S.modules[m.id]=p.on.includes(m.id))); applyModules(); renderSettings(); }));
$("themes").addEventListener("click", safe(e=>{ const b=e.target.closest("[data-th]"); if(!b) return; S.look={...S.look, ...THEMES[b.dataset.th], theme:b.dataset.th}; save(); applyLook(); renderSettings(); }));
[["cAccent","accent"],["cAccent2","accent2"],["cBg","bg"]].forEach(([id,k])=>$(id).addEventListener("input", safe(e=>{ S.look[k]=e.target.value; if(k==="bg") S.look.bg2=e.target.value; S.look.theme="Custom"; save(); applyLook(); })));
[["cBlur","blur"],["cRadius","radius"]].forEach(([id,k])=>$(id).addEventListener("input", safe(e=>{ S.look[k]=+e.target.value; save(); applyLook(); })));
$("meName").addEventListener("input", safe(e=>{ S.name=e.target.value.slice(0,40); save(); renderHeader(); }));
[["gWater","water",1,20],["gMove","move",5,300],["gPages","pages",1,500]].forEach(([id,k,lo,hi])=>$(id).addEventListener("change", safe(e=>{ const v=+e.target.value; if(v>=lo&&v<=hi){ S.goalsCfg[k]=v; save(); renderAll(); } else { toast(`Pick between ${lo} and ${hi}`); e.target.value=S.goalsCfg[k]; } })));
$("exportBtn").addEventListener("click", safe(downloadBackup));
$("importFile").addEventListener("change", safe(async e=>{
  const f=e.target.files[0]; e.target.value=""; if(!f) return;
  let data; try{ data=JSON.parse(await f.text()); if(typeof data!=="object"||!data||!data.days) throw 0; } catch(_){ toast("That file isn't a planner backup"); return; }
  confirmSheet("Restore backup?", "This replaces everything on this device with the backup.", "Restore", ()=>{ S=migrate(data); save(); refreshAll(); toast("Backup restored"); });
}));
$("resetBtn").addEventListener("click", ()=>confirmSheet("Erase everything?", "All your tasks, habits, workouts and settings on this device will be deleted. Save a backup first if you might want them back.", "Erase all", ()=>{ S=defaults(); save(); refreshAll(); startOnboarding(); }, true));
$("demoBtn").addEventListener("click", ()=>confirmSheet("Load demo data?", "This replaces everything on this device with six weeks of sample data — handy for showing the app. Save a backup first if you have real data.", "Load demo", ()=>{ S=demoData(); save(); refreshAll(); toast("Demo data loaded"); }));
$("setupBtn").addEventListener("click", ()=>startOnboarding());

/* ---------- module visibility ---------- */
const VIEW_NEEDS = {habits:["habits","streaks"], training:["training"], year:["wheel","goals","yeargrid"]};
function applyModules(){
  document.querySelectorAll("[data-mod]").forEach(el=>el.hidden=!on(el.dataset.mod));
  for(const [v,mods] of Object.entries(VIEW_NEEDS)){ const vis=mods.some(on); const b=document.querySelector(`#tabs [data-v="${v}"]`); if(b) b.hidden=!vis; }
  const anyDash=["training","dump","water","move","sleep","workout","reading","checkin"].some(on);
  $("emptyDash").hidden=anyDash;
  $("voiceTop").hidden=!on("dump");
  const cur=S._view||"today"; if(VIEW_NEEDS[cur] && !VIEW_NEEDS[cur].some(on)) go("today");
}

/* ---------- voice ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(){
  if(!SR){ toast("Voice input isn't supported in this browser — try Chrome or Safari"); return; }
  try{ const r=new SR(); r.lang=navigator.language||"en-US"; r.interimResults=false;
    r.onresult=ev=>{ const txt=[...ev.results].map(x=>x[0].transcript).join(" "), ta=$("dump");
      ta.value=(ta.value?ta.value.trimEnd()+"\n":"")+txt.split(/\s*(?:,|\band then\b|\bthen\b|\balso\b|\.)\s*/i).filter(Boolean).join("\n"); go("today"); ta.focus(); };
    r.onerror=()=>toast("Didn't catch that"); r.start(); toast("Listening…"); }
  catch(_){ toast("Couldn't start the microphone"); }
}
$("voiceDump").onclick=listen; $("voiceTop").onclick=listen;

/* ---------- navigation ---------- */
const TITLES={today:"Today",week:"Week",habits:"Habits",training:"Training",year:"Year",settings:"Settings"};
function go(v){
  if(!TITLES[v]) v="today";
  document.querySelectorAll(".view").forEach(x=>x.classList.toggle("on",x.id==="v-"+v));
  document.querySelectorAll("#tabs button[data-v]").forEach(b=>{ b.classList.toggle("on",b.dataset.v===v); b.setAttribute("aria-current", b.dataset.v===v?"page":"false"); });
  S._view=v; renderHeader(); if(location.hash!=="#"+v) history.replaceState(null,"","#"+v); window.scrollTo(0,0);
}
$("tabs").addEventListener("click", e=>{ const b=e.target.closest("[data-v]"); if(b) go(b.dataset.v); });
function renderHeader(){
  const v=S._view||"today", h=new Date().getHours();
  $("hello").textContent = v==="today" ? (S.name?`${h<12?"Good morning":h<18?"Good afternoon":"Good evening"}, ${S.name}`:"Today") : TITLES[v];
  $("dateline").textContent = new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
}
function renderAll(){
  for(const f of [renderToday, renderWeek, renderHabits, renderTraining, renderWheel, renderGoals, renderYear, renderHeader]){ try{ f(); }catch(e){ showError(e); } }
}
function refreshAll(){ trWeek=null; trDaySel=null; weekStart=mondayOf(today()); applyLook(); applyModules(); renderHabDays(); renderWheelSliders(); renderLogForm(); renderSettings(); renderAll(); }

/* ---------- ONBOARDING ---------- */
function startOnboarding(){
  const st={step:0, name:S.name||"", preset:"all", mods:{...S.modules}, program:S.training.start?S.training.program:"", body:{...S.body}};
  const steps=["Welcome","Features","Training","About you"];
  const render=(box,close)=>{
    const dots=`<div class="steps">${steps.map((s,i)=>`<span class="${i===st.step?"on":i<st.step?"done":""}"></span>`).join("")}</div>`;
    let body="";
    if(st.step===0) body=`<p class="lead">Plan your day, build habits, track your health and follow a training plan — all in one place, private to this device.</p><label class="small muted">What should we call you?<input type="text" id="obName" value="${esc(st.name)}" placeholder="Your name" autocomplete="given-name"></label>`;
    if(st.step===1) body=`<p class="muted" style="margin-top:0">Pick a starting point. You can turn any feature on or off later in Settings.</p><div class="presetpick">${Object.entries(PRESETS).map(([k,p])=>`<button type="button" class="progopt ${st.preset===k?"on":""}" data-ps="${k}"><span><strong>${p.name}</strong><span class="small muted">${p.on.map(id=>MODULES.find(m=>m.id===id).name).join(" · ")}</span></span></button>`).join("")}</div>`;
    if(st.step===2) body=`<p class="muted" style="margin-top:0">Want a progressive training plan? It starts easy and builds up week by week, like a personal coach.</p>${programCardsHTML(st.program)}<button type="button" class="progopt ${st.program===""?"on":""}" data-prog="" style="margin-top:8px"><span class="prog-icon">—</span><span><strong>No training plan</strong><span class="small muted">You can add one any time.</span></span></button>`;
    if(st.step===3) body=`<p class="muted" style="margin-top:0">Used for BMI, calories and to tune your plan. Optional — you can fill it in later.</p>
      <div class="row"><label class="small muted grow">Sex<select id="obSex"><option value="">Select</option><option value="m" ${st.body.sex==="m"?"selected":""}>Male</option><option value="f" ${st.body.sex==="f"?"selected":""}>Female</option></select></label><label class="small muted grow">Age<input type="number" id="obAge" value="${esc(st.body.age)}" min="16" max="90" inputmode="numeric"></label></div>
      <div class="row" style="margin-top:8px"><label class="small muted grow">Height (cm)<input type="number" id="obH" value="${esc(st.body.height)}" inputmode="decimal"></label><label class="small muted grow">Weight (kg)<input type="number" id="obW" value="${esc(curWeight()||"")}" step="0.1" inputmode="decimal"></label><label class="small muted grow">Target (kg)<input type="number" id="obT" value="${esc(st.body.target)}" step="0.1" inputmode="decimal"></label></div>
      ${st.program&&PROGRAMS[st.program].requirement?`<p class="small note">${esc(PROGRAMS[st.program].requirement)}</p>`:""}`;
    box.querySelector(".sheet-body").innerHTML = dots+body;
    box.querySelector(".sheet-head h2").textContent = steps[st.step];
    const acts=box.querySelector(".sheet-actions");
    acts.innerHTML=`${st.step>0?`<button class="btn ghost" data-ob="back">Back</button>`:`<button class="btn ghost" data-ob="skip">Skip</button>`}<button class="btn" data-ob="next">${st.step===steps.length-1||(st.step===2&&!st.program)?"Finish":"Next"}</button>`;
    box.querySelectorAll("[data-ps]").forEach(b=>b.onclick=()=>{ st.preset=b.dataset.ps; render(box,close); });
    box.querySelectorAll("[data-prog]").forEach(b=>b.onclick=()=>{ st.program=b.dataset.prog; render(box,close); });
    const grab=()=>{ if(st.step===0) st.name=($("obName").value||"").trim().slice(0,40);
      if(st.step===3){ st.body.sex=$("obSex").value; const a=+$("obAge").value; st.body.age=a>=16&&a<=90?a:""; const h=+$("obH").value; st.body.height=h>=100&&h<=250?h:""; const t=+$("obT").value; st.body.target=t>=25&&t<=350?t:""; st.weight=+$("obW").value; } };
    const finish=()=>{ grab(); S.name=st.name; MODULES.forEach(m=>S.modules[m.id]=PRESETS[st.preset].on.includes(m.id));
      if(st.program){ S.modules.training=true; if(S.training.program!==st.program||!S.training.start){ S.training.program=st.program; S.training.start=ymd(today()); } }
      else if(!S.training.start) S.modules.training=false;
      Object.assign(S.body, {sex:st.body.sex, age:st.body.age, height:st.body.height, target:st.body.target});
      if(st.weight>=25&&st.weight<=350){ const k=ymd(today()), W=S.body.weights, i=W.findIndex(x=>x.date===k); if(i>=0) W[i].kg=st.weight; else W.push({date:k,kg:Math.round(st.weight*10)/10}); }
      S.onboarded=true; save(); refreshAll(); close(); go(st.program?"training":"today"); toast(st.name?`You're all set, ${st.name}!`:"You're all set!"); };
    acts.querySelector('[data-ob="next"]').onclick=()=>{ grab(); if(st.step===steps.length-1||(st.step===2&&!st.program)) finish(); else { st.step++; render(box,close); } };
    const bk=acts.querySelector('[data-ob="back"]'); if(bk) bk.onclick=()=>{ grab(); st.step--; render(box,close); };
    const sk=acts.querySelector('[data-ob="skip"]'); if(sk) sk.onclick=()=>{ S.onboarded=true; save(); close(); };
    const f=box.querySelector(".sheet-body input"); if(f) setTimeout(()=>f.focus(),60);
  };
  sheet({title:"Welcome", wide:true, actions:[{label:"…"}], onOpen:(box,close)=>render(box,close)});
}

/* ---------- DEMO DATA (for showing the app) ---------- */
function demoData(){
  let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; };
  const D=defaults(); D.name="Alex"; D.onboarded=true;
  const t=today(), start=addDays(t,-24);
  D.training={program:"gym", start:ymd(start), min:{gym:75}, done:{}};
  D.body={sex:"m", age:29, height:178, target:78, weights:[]};
  for(let w=0; w<=3; w++) D.body.weights.push({date:ymd(addDays(start,w*7)), kg:Math.round((86-w*0.6-rnd()*0.3)*10)/10});
  D.habits=[{id:"h1",name:"Meditate",days:[0,1,2,3,4,5,6],log:{}},{id:"h2",name:"Read 20 pages",days:[0,1,2,3,4,5,6],log:{}},{id:"h3",name:"No phone after 10pm",days:[0,1,2,3,4],log:{}}];
  D.quits=[{id:"q1",name:"Sugary drinks",since:ymd(addDays(t,-26))},{id:"q2",name:"Smoking",since:ymd(addDays(t,-73))}];
  D.goals=[{id:"g1",name:"Run a 10K",steps:[{id:"s1",t:"Run 5K without stopping",done:true},{id:"s2",t:"Sign up for a race",done:true},{id:"s3",t:"Run 8K",done:false},{id:"s4",t:"Race day",done:false}]},
           {id:"g2",name:"Save for a trip to Japan",steps:[{id:"s5",t:"Open a savings pot",done:true},{id:"s6",t:"Book flights",done:false}]}];
  D.inbox=[{id:"i1",t:"Renew passport",done:false},{id:"i2",t:"Gift ideas for Sam",done:false},{id:"i3",t:"Fix the bike light",done:false}];
  D.wheel={Health:7,Career:6,Money:5,Family:8,Friends:6,Love:7,Growth:5,Fun:4};
  const taskPool=["Team stand-up","Reply to emails","Grocery run","Call mom","Plan the week","Pay electricity bill","Draft the report","Water the plants","1:1 with manager","Book dentist"];
  const S0=S; S=D; // reuse plan helpers against demo state
  for(let i=42;i>=0;i--){ const d=addDays(t,-i), k=ymd(d), dd=(D.days[k]={tasks:[]});
    const n=2+Math.floor(rnd()*3); for(let j=0;j<n;j++){ const tm=rnd()<0.5?`${pad(9+Math.floor(rnd()*9))}:00`:""; dd.tasks.push({id:uid(),t:taskPool[Math.floor(rnd()*taskPool.length)],time:tm,done:i>0?rnd()<0.8:j===0}); }
    dd.tasks.sort(byTime);
    if(i>0||rnd()<0.5){ dd.water=3+Math.floor(rnd()*6); dd.pages=Math.floor(rnd()*35); dd.mood=2+Math.floor(rnd()*4); dd.energy=2+Math.floor(rnd()*4); dd.bed=`${pad(22+Math.floor(rnd()*2))}:${rnd()<0.5?"00":"30"}`; dd.wake=`0${6+Math.floor(rnd()*2)}:${rnd()<0.5?"00":"30"}`; dd.move=Math.floor(rnd()*3)*10; }
    D.habits.forEach(h=>{ if(h.days.includes(dowIdx(d)) && (i>0||rnd()<0.4) && rnd()<0.78) h.log[k]=1; });
    if(k>=D.training.start && i>0 && rnd()<0.85){ const plan=planFor(k); const ids=plan.items.map(x=>x.id); D.training.done[`gym|${k}`]=ids; trSync(k,plan,ids); }
    else if(k<D.training.start && rnd()<0.35){ dd.gym=[{id:uid(),cat:"Run",name:"Easy run",eq:["Outdoors"],min:30,km:5}]; }
  }
  S=S0; return D;
}
