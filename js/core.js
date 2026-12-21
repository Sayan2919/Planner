"use strict";
/* =====================================================================
   CORE: storage, data migration, dates, parsing, shared UI helpers
   ===================================================================== */
const APP_VERSION = "11 · Programs & settings";
const KEY = "planner.v1";
const SCHEMA = 2;

const THEMES = {
  Midnight:{bg:"#111318",bg2:"#1a1d24",text:"#eef0f4",muted:"#9aa1ad",accent:"#7c9cff",accent2:"#5ee0b5",card:"rgba(255,255,255,.055)",line:"rgba(255,255,255,.10)"},
  Ember:   {bg:"#16110f",bg2:"#221a16",text:"#f6eee9",muted:"#b19f94",accent:"#ff7a45",accent2:"#ffc857",card:"rgba(255,255,255,.055)",line:"rgba(255,255,255,.10)"},
  Forest:  {bg:"#0f1512",bg2:"#17201b",text:"#e9f3ec",muted:"#94a99b",accent:"#5fd08a",accent2:"#a6e3a1",card:"rgba(255,255,255,.055)",line:"rgba(255,255,255,.10)"},
  Ocean:   {bg:"#0b1420",bg2:"#122033",text:"#e8f1fb",muted:"#8fa6bf",accent:"#38bdf8",accent2:"#818cf8",card:"rgba(255,255,255,.055)",line:"rgba(255,255,255,.10)"},
  Rose:    {bg:"#1a1016",bg2:"#26171f",text:"#fbecf3",muted:"#bb98a9",accent:"#f472b6",accent2:"#fda4af",card:"rgba(255,255,255,.055)",line:"rgba(255,255,255,.10)"},
  Paper:   {bg:"#f5f3ee",bg2:"#ffffff",text:"#1d1c1a",muted:"#6f6b63",accent:"#2f5bea",accent2:"#0f9d76",card:"rgba(255,255,255,.8)",line:"rgba(0,0,0,.09)"},
  Sand:    {bg:"#efe6d8",bg2:"#fbf6ee",text:"#2b241c",muted:"#7b6e5d",accent:"#c2410c",accent2:"#a16207",card:"rgba(255,255,255,.65)",line:"rgba(0,0,0,.09)"},
  Mono:    {bg:"#0c0c0c",bg2:"#171717",text:"#f2f2f2",muted:"#999",accent:"#f2f2f2",accent2:"#bdbdbd",card:"rgba(255,255,255,.05)",line:"rgba(255,255,255,.12)"},
};
const WHEEL = ["Health","Career","Money","Family","Friends","Love","Growth","Fun"];

/* Modules the user can switch on/off in Settings */
const MODULES = [
  {id:"dump",     group:"Plan",    name:"Clear your head", desc:"Brain dump that sorts itself into your days and list"},
  {id:"water",    group:"Health",  name:"Water",           desc:"Tap a glass for each one you drink"},
  {id:"sleep",    group:"Health",  name:"Sleep",           desc:"Bed and wake times"},
  {id:"move",     group:"Health",  name:"Move",            desc:"Daily movement ring"},
  {id:"workout",  group:"Health",  name:"Workout log",     desc:"Log any workout by category and equipment"},
  {id:"reading",  group:"Health",  name:"Reading",         desc:"Pages a day"},
  {id:"checkin",  group:"Health",  name:"Check-in",        desc:"Ten-second mood and energy"},
  {id:"training", group:"Fitness", name:"Training plans",  desc:"Gym, home, yoga, running or triathlon program"},
  {id:"habits",   group:"Habits",  name:"Habits",          desc:"Weekly habit grid with streaks"},
  {id:"streaks",  group:"Habits",  name:"Quit streaks",    desc:"Days since you quit something"},
  {id:"wheel",    group:"Year",    name:"Life wheel",      desc:"Rate eight areas of your life"},
  {id:"goals",    group:"Year",    name:"Yearly goals",    desc:"Goals broken into steps"},
  {id:"yeargrid", group:"Year",    name:"Year in days",    desc:"A square for every day of the year"},
];
const PRESETS = {
  all:     {name:"Everything",       on:MODULES.map(m=>m.id)},
  focus:   {name:"Productivity",     on:["dump","habits","streaks","goals","wheel","yeargrid","checkin"]},
  fitness: {name:"Health & fitness", on:["water","sleep","move","workout","training","habits","checkin","yeargrid"]},
  minimal: {name:"Minimal",          on:["dump"]},
};

const defaults = () => ({
  v:SCHEMA, name:"", onboarded:false,
  modules:Object.fromEntries(MODULES.map(m=>[m.id,true])),
  days:{}, inbox:[], habits:[], quits:[], goals:[], gymEq:{},
  wheel:Object.fromEntries(WHEEL.map(k=>[k,5])),
  goalsCfg:{water:8, move:30, pages:20},
  look:{theme:"Midnight", ...THEMES.Midnight, blur:14, radius:18},
  body:{sex:"", age:"", height:"", target:"", weights:[]},
  training:{program:"gym", start:"", min:{}, done:{}},
});

/* Bring any older saved data up to the current shape. Never throws. */
function migrate(raw){
  const d = defaults();
  if(!raw || typeof raw!=="object") return d;
  const S0 = Object.assign(d, raw);
  // v1 → v2: trainer → body + training
  if(raw.trainer){
    const T=raw.trainer;
    S0.body = {sex:T.sex||"", age:T.age||"", height:T.height||"", target:T.target||"", weights:Array.isArray(T.weights)?T.weights:[]};
    S0.training = {program:"gym", start:T.start||"", min:{gym:T.min||90}, done:{}};
    for(const [k,v] of Object.entries(T.done||{})) S0.training.done["gym|"+k]=v;
    delete S0.trainer;
    S0.onboarded = true; // an existing user — don't show the welcome flow
  }
  if(!raw.v && (Object.keys(raw.days||{}).length || (raw.habits||[]).length)) S0.onboarded = true;
  // fill any missing nested fields
  S0.modules = Object.assign(Object.fromEntries(MODULES.map(m=>[m.id,true])), S0.modules||{});
  S0.goalsCfg = Object.assign({water:8,move:30,pages:20}, S0.goalsCfg||{});
  S0.look = Object.assign({theme:"Midnight",...THEMES.Midnight,blur:14,radius:18}, S0.look||{});
  S0.body = Object.assign({sex:"",age:"",height:"",target:"",weights:[]}, S0.body||{});
  S0.training = Object.assign({program:"gym",start:"",min:{},done:{}}, S0.training||{});
  if(!PROGRAMS[S0.training.program]) S0.training.program="gym";
  for(const k of ["inbox","habits","quits","goals"]) if(!Array.isArray(S0[k])) S0[k]=[];
  if(typeof S0.days!=="object"||!S0.days) S0.days={};
  for(const dd of Object.values(S0.days)) if(!Array.isArray(dd.tasks)) dd.tasks=[];
  S0.v = SCHEMA;
  return S0;
}

let S;
try { S = migrate(JSON.parse(localStorage.getItem(KEY)||"null")); } catch(e){ S = defaults(); }
let saveWarned=false;
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify(S)); saveWarned=false; }
  catch(e){ if(!saveWarned){ saveWarned=true; toast("Couldn't save — your browser storage is full or blocked. Save a backup from Settings."); } }
}

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2,"0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y,m,d]=String(s).split("-").map(Number); return new Date(y,(m||1)-1,d||1); };
const addDays = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x; };
const today = () => { const d=new Date(); d.setHours(0,0,0,0); return d; };
const mondayOf = d => addDays(d, -((d.getDay()+6)%7));
const DOW = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const dowIdx = d => (d.getDay()+6)%7;
const fmtDate = (d,o={day:"numeric",month:"short"}) => d.toLocaleDateString(undefined,o);
const day = key => (S.days[key] ||= {tasks:[]});
const uid = () => Math.random().toString(36).slice(2,10);
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtTime = t => { if(!t) return ""; const [h,m]=t.split(":").map(Number); const ap=h>=12?"pm":"am"; const hh=h%12||12; return m?`${hh}:${pad(m)}${ap}`:`${hh}${ap}`; };
const $ = id => document.getElementById(id);
const on = (id) => !!S.modules[id];

/* ---------- natural language parsing ("Dentist Tue 4pm") ---------- */
const MONTHS = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
const WD = {mon:0,monday:0,tue:1,tues:1,tuesday:1,wed:2,weds:2,wednesday:2,thu:3,thur:3,thurs:3,thursday:3,fri:4,friday:4,sat:5,saturday:5,sun:6,sunday:6};
function parseEntry(text, base=today(), weekRef=null){
  let s = " " + String(text).trim() + " ";
  let date=null, time=null, m;
  const take = re => { const mm = s.match(re); if(mm){ s = s.replace(mm[0]," "); } return mm; };
  if((m = take(/\s(?:at\s+|@\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?=[\s,.!?])/i))){ let h=+m[1]%12; if(/p/i.test(m[3])) h+=12; time=`${pad(h)}:${pad(+(m[2]||0))}`; }
  else if((m = take(/\s(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=[\s,.!?])/i))){ time=`${pad(+m[1])}:${m[2]}`; }
  else if((m = take(/\s(noon|midday)(?=[\s,.!?])/i))){ time="12:00"; }
  else if((m = take(/\sat\s+(\d{1,2})(?=[\s,.!?])/i))){ let h=+m[1]; if(h>=1 && h<=7) h+=12; if(h<24) time=`${pad(h)}:00`; }
  if((m = take(/\s(today|tonight)(?=[\s,.!?])/i))){ date=new Date(base); if(/night/i.test(m[1]) && !time) time="20:00"; }
  else if((m = take(/\s(tomorrow|tmrw|tmr)(?=[\s,.!?])/i))){ date=addDays(base,1); }
  else if((m = take(/\s(?:(next|this|on)\s+)?(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)(?=[\s,.!?])/i))){
    const w = WD[m[2].toLowerCase()];
    if(weekRef && !m[1]) date = addDays(weekRef, w);
    else { let diff=(w - dowIdx(base) + 7)%7; if(m[1] && m[1].toLowerCase()==="next" && diff===0) diff=7; date=addDays(base,diff); }
  }
  else if((m = take(/\s(\d{4})-(\d{2})-(\d{2})(?=[\s,.!?])/))){ date=new Date(+m[1],+m[2]-1,+m[3]); }
  else if((m = take(/\s(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?=[\s,.!?])/i))){ date=nextMD(base, MONTHS.indexOf(m[2].toLowerCase().slice(0,3)), +m[1]); }
  else if((m = take(/\s(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?=[\s,.!?])/i))){ date=nextMD(base, MONTHS.indexOf(m[1].toLowerCase().slice(0,3)), +m[2]); }
  else if((m = take(/\sin\s+(\d{1,2})\s+days?(?=[\s,.!?])/i))){ date=addDays(base,+m[1]); }
  if(date && isNaN(date)) date=null;
  const title = s.replace(/\s+(on|at|by)\s*$/i," ").replace(/\s{2,}/g," ").trim().replace(/[,\s]+$/,"");
  return {title: title || String(text).trim(), date, time};
}
function nextMD(base, mon, d){ let x=new Date(base.getFullYear(),mon,d); if(x<base) x=new Date(base.getFullYear()+1,mon,d); return x; }

/* ---------- toast with optional Undo ---------- */
function toast(msg, undo){
  const t=$("toast"); if(!t) return;
  t.innerHTML = esc(msg) + (undo?` <button class="toast-undo" type="button">Undo</button>`:"");
  t.classList.add("on");
  if(undo) t.querySelector(".toast-undo").onclick=()=>{ undo(); t.classList.remove("on"); };
  clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove("on"), undo?5000:2400);
}
/* Run a change that can be undone (snapshot-based). */
function undoable(msg, fn){
  const snap=JSON.stringify(S); fn(); save(); renderAll();
  toast(msg, ()=>{ S=migrate(JSON.parse(snap)); save(); renderAll(); toast("Restored"); });
}

/* ---------- small dialogs (no browser prompt/confirm blocking) ---------- */
function sheet({title, body, actions=[], onOpen, wide}={}){
  const m=$("sheet"), box=m.querySelector(".sheet");
  box.classList.toggle("wide", !!wide);
  box.innerHTML = `<div class="sheet-head"><h2>${esc(title||"")}</h2><button class="icon" data-close aria-label="Close">✕</button></div><div class="sheet-body">${body||""}</div>`+
    (actions.length?`<div class="sheet-actions">${actions.map((a,i)=>`<button class="btn ${a.kind||""}" data-act-i="${i}" type="button">${esc(a.label)}</button>`).join("")}</div>`:"");
  const close=()=>{ m.classList.remove("on"); document.body.classList.remove("noscroll"); };
  box.querySelectorAll("[data-close]").forEach(b=>b.onclick=close);
  m.onclick=e=>{ if(e.target===m) close(); };
  actions.forEach((a,i)=>box.querySelector(`[data-act-i="${i}"]`).onclick=()=>{ if(a.run && a.run(box)===false) return; close(); });
  m.classList.add("on"); document.body.classList.add("noscroll");
  if(onOpen) onOpen(box, close);
  const f=box.querySelector("input,select,textarea,button.btn"); if(f) setTimeout(()=>f.focus(),50);
  return close;
}
function ask(title, placeholder, cb){
  sheet({title, body:`<form id="askForm"><input type="text" id="askInput" placeholder="${esc(placeholder)}" autocomplete="off"></form>`,
    actions:[{label:"Cancel",kind:"ghost"},{label:"Add",run:b=>{ const v=b.querySelector("#askInput").value.trim(); if(v) cb(v); }}],
    onOpen:(b,close)=>b.querySelector("#askForm").onsubmit=e=>{ e.preventDefault(); const v=b.querySelector("#askInput").value.trim(); if(v) cb(v); close(); }});
}
function confirmSheet(title, text, okLabel, run, danger){
  sheet({title, body:`<p class="muted" style="margin:0">${esc(text)}</p>`, actions:[{label:"Cancel",kind:"ghost"},{label:okLabel,kind:danger?"danger":"",run}]});
}

/* ---------- never leave the user on a blank screen ---------- */
let errShown=false;
function showError(err){
  if(errShown) return; errShown=true;
  console.error(err);
  const b=$("errBanner"); if(!b) return;
  b.innerHTML=`Something went wrong on this screen. Your data is safe. <button class="btn sm" id="errReload">Reload</button> <button class="btn ghost sm" id="errBackup">Save backup</button>`;
  b.classList.add("on");
  $("errReload").onclick=()=>location.reload();
  $("errBackup").onclick=()=>downloadBackup();
}
window.addEventListener("error", e=>showError(e.error||e.message));
window.addEventListener("unhandledrejection", e=>showError(e.reason));
function safe(fn){ return function(...a){ try{ return fn.apply(this,a); }catch(e){ showError(e); } }; }

function downloadBackup(){
  const blob=new Blob([JSON.stringify(S,null,2)],{type:"application/json"}); const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=`planner-backup-${ymd(today())}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
