"use strict";
/* =====================================================================
   TRAINING PROGRAMS
   Each program builds one day of a progressive plan:
     PROGRAMS[id].day(week, dayIndex, ctx) -> {title, items[], total}
   An item: {id, block, name, g (guide key), eq[], cat (log category),
             sets?, reps?, rest?, min, dist?, how}
   ===================================================================== */

/* ---------- helpers ---------- */
function planBuilder(di){
  const items=[]; let n=0;
  return {
    items,
    add(o){ items.push({id:`${di}-${n++}`, eq:[], ...o, min:Math.max(0,Math.round(o.min||0))}); },
    done(title){ return {title, items, total:items.reduce((a,x)=>a+(x.min||0),0)}; }
  };
}
const cycle4 = week => { const wip=(week-1)%4; return {wip, light: wip===3}; };

/* =====================================================================
   1) GYM — strength + conditioning (machines → dumbbells → barbells)
   ===================================================================== */
const GYM_LIB = {
  introA:{1:[["Bodyweight box squat","Bench"],["Incline push-up (hands on bench)","Bench"],["Lat pulldown","Cable"],["Glute bridge","Bodyweight"],["Bird dog","Mat","core"]]},
  introB:{1:[["Box step-up","Plyo box"],["Seated cable row","Cable"],["Glute bridge","Bodyweight"],["Incline push-up (hands on bench)","Bench"],["Dead bug","Mat","core"]]},
  fullA:{1:[["Leg press","Machine"],["Chest press machine","Machine"],["Lat pulldown","Cable"],["Glute bridge","Bodyweight"],["Seated cable row","Cable"],["Plank","Mat","core"]]},
  fullB:{1:[["Bodyweight box squat","Bench"],["Seated shoulder press machine","Machine"],["Seated cable row","Cable"],["Lying leg curl machine","Machine"],["Incline push-up (hands on bench)","Bench"],["Dead bug","Mat","core"]]},
  push:{2:[["Dumbbell bench press","Dumbbells"],["Seated dumbbell shoulder press","Dumbbells"],["Incline dumbbell press","Dumbbells"],["Push-up","Bodyweight"],["Cable triceps pushdown","Cable"],["Dumbbell lateral raise","Dumbbells"]],
        3:[["Barbell bench press","Barbell"],["Standing overhead press","Barbell"],["Incline dumbbell press","Dumbbells"],["Dips (assisted if needed)","Dip station"],["Cable fly","Cable"],["Overhead triceps extension","Cable"]]},
  legs:{2:[["Goblet squat","Dumbbells"],["Dumbbell Romanian deadlift","Dumbbells"],["Leg press","Machine"],["Walking lunge","Dumbbells"],["Lying leg curl machine","Machine"],["Calf raise","Machine"]],
        3:[["Barbell back squat","Barbell"],["Barbell Romanian deadlift","Barbell"],["Bulgarian split squat","Dumbbells"],["Leg press","Machine"],["Lying leg curl machine","Machine"],["Standing calf raise","Machine"]]},
  pull:{2:[["Lat pulldown","Cable"],["One-arm dumbbell row","Dumbbells"],["Chest-supported row machine","Machine"],["Face pull","Cable"],["Dumbbell hammer curl","Dumbbells"],["Back extension","Bench"]],
        3:[["Pull-up (assisted if needed)","Pull-up bar"],["Barbell bent-over row","Barbell"],["Lat pulldown","Cable"],["Face pull","Cable"],["EZ-bar curl","EZ bar"],["Back extension","Bench"]]},
  core:{1:[["Plank","Mat"],["Dead bug","Mat"],["Bird dog","Mat"],["Side plank","Mat"]],
        2:[["Plank","Mat"],["Bicycle crunch","Mat"],["Russian twist","Medicine ball"],["Side plank","Mat"]],
        3:[["Hanging knee raise","Pull-up bar"],["Cable woodchop","Cable"],["Ab wheel rollout","Mat"],["Plank with shoulder tap","Mat"]]},
};
const gymLib = (k,ph) => { const L=GYM_LIB[k]; for(let p=Math.min(ph,3); p>=1; p--) if(L[p]) return L[p]; return []; };
const GYM_PHASE = {
  1:{name:"Foundation", sets:[2,2,3,2], reps:"12–15", rest:90, effort:"Light weights. Learn the movement; stop with 4+ reps left in the tank.", hiitCap:12, core:"30 sec"},
  2:{name:"Build", sets:[3,3,3,2], reps:"10–12", rest:75, effort:"Moderate. Finish each set with 2–3 reps left. Add weight when all sets hit 12.", hiitCap:18, core:"40 sec"},
  3:{name:"Strength", sets:[3,4,4,3], reps:"8–10", rest:90, effort:"Challenging. 1–2 reps left. Add 2.5 kg when you reach the top of the range.", hiitCap:22, core:"45 sec"},
  4:{name:"Performance", sets:[4,4,4,3], reps:"6–8", rest:120, effort:"Heavy main lifts with perfect form; keep accessories at 10–12.", hiitCap:25, core:"60 sec"},
};
const GYM_CARDIO = {
  1:["Incline treadmill walk","Treadmill","Easy pace — you can talk in full sentences (zone 2)."],
  2:["Rowing machine","Rowing machine","Steady pace; in the last 10 min do 5 × 1 min faster, 1 min easy."],
  3:["Treadmill intervals","Treadmill","Warm up 5 min, then 6 × 2 min hard / 2 min easy, rest steady."],
  4:["Rowing machine intervals","Rowing machine","8 × 90 s hard / 90 s easy, rest steady."],
};
const GYM_LONG = {1:["Incline treadmill walk","Treadmill"],2:["Elliptical","Elliptical"],3:["Elliptical","Elliptical"],4:["Stationary bike","Stationary bike"]};
const GYM_HIIT = {
  1:{on:30,off:30,st:[["Air bike","Air bike"],["Box step-up","Plyo box"],["Seated cable row","Cable"],["Goblet squat","Dumbbells"]]},
  2:{on:40,off:20,st:[["Kettlebell swing","Kettlebell"],["Jump rope","Jump rope"],["Mountain climber","Bodyweight"],["Box step-up","Plyo box"]]},
  3:{on:40,off:20,st:[["Burpee","Bodyweight"],["Battle ropes","Battle ropes"],["Kettlebell swing","Kettlebell"],["Air bike sprint","Air bike"]]},
  4:{on:45,off:15,st:[["Air bike sprint","Air bike"],["Slam ball","Slam ball"],["Box jump","Plyo box"],["Sled push","Sled"]]},
};
const fourPhase = week => Math.min(4, Math.ceil(week/4));

function gymDay(week, di, ctx){
  const ph=fourPhase(week), {wip,light}=cycle4(week), P=GYM_PHASE[ph];
  const total=ctx.min, warm=total>=60?10:6, cool=total>=60?10:5, main=total-warm-cool;
  const rStr = ctx.goal==="lose"?0.6 : ctx.goal==="gain"?0.8 : 0.7;
  const sets=P.sets[wip], B=planBuilder(di);
  const keys=["str1","cardio","str2","hiit","str3","long","rest"], key=keys[di];
  B.add({block:"Warm-up", name:"Easy treadmill walk", eq:["Treadmill"], cat:"Cardio", min:warm-4, how:"Brisk but easy pace, no incline. Just get warm."});
  B.add({block:"Warm-up", name:"Arm circles", eq:["Bodyweight"], cat:"Other", sets:1, reps:"10 each way", min:1, how:"Small circles growing bigger, forwards then backwards."});
  B.add({block:"Warm-up", name:"Leg swings", eq:["Bodyweight"], cat:"Other", sets:1, reps:"10 each leg", min:1, how:"Hold a rack or wall for balance; swing forward and back, relaxed."});
  B.add({block:"Warm-up", name:"Bodyweight squat", eq:["Bodyweight"], cat:"Strength", sets:1, reps:"10", min:2, how:"Slow and controlled — wake up the hips and knees."});
  const cardio=(mins,label,long)=>{ const c=long?GYM_LONG[ph]:GYM_CARDIO[ph];
    B.add({block:label, name:c[0], eq:[c[1]], cat:"Cardio", min:mins, how: light||long ? "Steady, comfortable pace — you can talk in full sentences." : c[2]}); };
  const core=mins=>{ const L=gymLib("core",ph); const per=Math.max(1,Math.round(mins/4)); const k=Math.min(L.length, Math.max(2, Math.floor(mins/per)));
    L.slice(0,k).forEach(([nm,eq])=>B.add({block:"Core", name:nm, eq:[eq], cat:"Strength", sets:light?2:Math.min(3,sets), reps:/plank/i.test(nm)?P.core:"10 each side", min:per, how:"Rest 30 s between sets. Keep your lower back flat."})); };
  let title;
  if(key.startsWith("str")){
    const k = ph===1 ? (week===1 ? (key==="str2"?"introB":"introA") : (key==="str2"?"fullB":"fullA")) : {str1:"push",str2:"legs",str3:"pull"}[key];
    title = week===1 ? `Intro: full body ${key==="str2"?"B":"A"}` : ph===1 ? `Full body ${key==="str2"?"B":"A"}` : {str1:"Upper body — push",str2:"Lower body",str3:"Upper body — pull"}[key];
    const L=gymLib(k,ph), budget=Math.round(main*rStr); let used=0;
    for(let j=0;j<L.length;j++){ const [nm,eq,kind]=L[j], main2=j<2&&ph>=3;
      const s=kind==="core"?Math.min(3,sets):sets, rest=kind==="core"?30:(main2?P.rest:Math.min(P.rest,75));
      const reps=kind==="core"?(/plank/i.test(nm)?P.core:"10 each side"):(ph===4&&!main2?"10–12":P.reps);
      const est=Math.round(s*(0.75+rest/60)+1.5); if(used+est>budget+5 && used>0) break;
      used+=est; B.add({block:"Strength", name:nm, eq:[eq], cat:"Strength", sets:s, reps, rest, min:est,
        how: week===1 ? "Intro week: no or very light weight. Learn the movement and how it should feel." : main2?P.effort:(ph>=3?"Controlled reps, 1–2 left in the tank.":P.effort)}); }
    cardio(main-used, "Cardio finisher");
  } else if(key==="cardio"||key==="long"){
    title = key==="long" ? "Long cardio + core" : "Cardio + core";
    const c=Math.round(main*(key==="long"?0.8:0.7)); cardio(c, key==="long"?"Long steady cardio":"Cardio", key==="long"); core(main-c);
  } else if(key==="hiit"){
    title="Conditioning + core";
    const h=Math.min(Math.round(main*0.35), light?Math.round(P.hiitCap*0.6):P.hiitCap), H=GYM_HIIT[ph];
    const rounds=Math.max(2, Math.round(h*60/(H.st.length*(H.on+H.off)))), per=Math.round(rounds*(H.on+H.off)/60);
    H.st.forEach(([nm,eq],i)=>B.add({block:`Conditioning · ${rounds} rounds`, name:nm, eq:[eq], cat:"HIIT", sets:rounds, reps:`${H.on} s on / ${H.off} s off`, min:per,
      how:(i===0?`Go through all ${H.st.length} stations in order, then repeat. `:"")+(ph===1?"Easy pace — rest longer if you need.":"Work hard but keep good form.")}));
    const cr=Math.round(main*0.25); cardio(main-per*H.st.length-cr, "Steady cardio", true); core(cr);
  } else {
    title="Light recovery session";
    const bike=Math.round(main*0.4);
    B.add({block:"Easy cardio", name:"Stationary bike", eq:["Stationary bike"], cat:"Cardio", min:bike, how:"Very easy pace — this day is for recovery, not effort."});
    [["Leg extension","Machine"],["Chest press machine","Machine"],["Seated cable row","Cable"],["Seated shoulder press machine","Machine"]]
      .forEach(([nm,eq])=>B.add({block:"Light machines", name:nm, eq:[eq], cat:"Strength", sets:2, reps:"15", rest:60, min:5, how:"About half your usual weight. Smooth, full-range reps."}));
    core(Math.max(4, main-bike-20));
  }
  const cd = cool>=10 ? [3,2,2,1,2] : [2,0,1,1,1];
  [["Easy stationary bike","Stationary bike","Very easy spin to bring your heart rate down."],["Foam rolling","Foam roller","Slowly roll the muscles you trained, about 30 s per area."],
   ["Hamstring stretch","Bench","Heel on a bench, lean forward with a flat back. Hold 30 s each leg."],["Quad stretch","Bodyweight","Pull your heel to your glute, knees together. Hold 30 s each leg."],
   ["Chest stretch","Rack","Forearm on a rack upright, turn your body away gently. Hold 30 s each side."]]
   .forEach(([nm,eq,how],i)=>{ if(cd[i]) B.add({block:"Cool-down", name:nm, eq:[eq], cat:i===0?"Cardio":"Other", min:cd[i], how}); });
  return B.done(title);
}

/* =====================================================================
   2) HOME — no-equipment bodyweight program
   ===================================================================== */
const HOME_STR = {
  A:{1:[["Bodyweight squat","Bodyweight"],["Knee push-up","Mat"],["Glute bridge","Mat"],["Reverse lunge","Bodyweight"],["Superman","Mat"],["Plank","Mat"]],
     2:[["Bodyweight squat","Bodyweight"],["Push-up","Bodyweight"],["Reverse lunge","Bodyweight"],["Single-leg glute bridge","Mat"],["Superman","Mat"],["Side plank","Mat"]],
     3:[["Jump squat","Bodyweight"],["Decline push-up","Chair"],["Bulgarian split squat","Chair"],["Single-leg glute bridge","Mat"],["Chair dip","Chair"],["Plank with shoulder tap","Mat"]]},
  B:{1:[["Wall sit","Wall"],["Incline push-up (hands on bench)","Chair"],["Step-up","Stairs"],["Glute bridge","Mat"],["Dead bug","Mat"],["Calf raise","Stairs"]],
     2:[["Wall sit","Wall"],["Push-up","Bodyweight"],["Step-up","Stairs"],["Chair dip","Chair"],["Bird dog","Mat"],["Calf raise","Stairs"]],
     3:[["Bulgarian split squat","Chair"],["Push-up","Bodyweight"],["Jump squat","Bodyweight"],["Chair dip","Chair"],["Bicycle crunch","Mat"],["Calf raise","Stairs"]]},
};
const HOME_HIIT = {
  1:{on:30,off:30,st:[["March in place","Bodyweight"],["Bodyweight squat","Bodyweight"],["Incline push-up (hands on bench)","Chair"],["Jumping jacks","Bodyweight"]]},
  2:{on:40,off:20,st:[["Jumping jacks","Bodyweight"],["Mountain climber","Bodyweight"],["Reverse lunge","Bodyweight"],["High knees","Bodyweight"]]},
  3:{on:40,off:20,st:[["Burpee","Bodyweight"],["Jump squat","Bodyweight"],["Mountain climber","Bodyweight"],["High knees","Bodyweight"]]},
};
const HOME_PHASE = {
  1:{name:"Foundation", sets:[2,2,3,2], reps:"10–12", effort:"Slow and controlled. Stop 3–4 reps before you'd fail."},
  2:{name:"Build", sets:[3,3,3,2], reps:"12–15", effort:"Moderate. Last 2–3 reps should feel hard."},
  3:{name:"Strength", sets:[3,4,4,3], reps:"10–12", effort:"Harder variations. Keep perfect form."},
  4:{name:"Performance", sets:[4,4,4,3], reps:"12–15", effort:"Slow lowering (3 seconds) on every rep."},
};
function homeDay(week, di, ctx){
  const ph=fourPhase(week), {wip,light}=cycle4(week), P=HOME_PHASE[ph], lp=Math.min(ph,3);
  const total=ctx.min, warm=total>=30?5:3, cool=total>=30?4:2, main=total-warm-cool, sets=P.sets[wip], B=planBuilder(di);
  const titles=["Full body A","Cardio + core","Full body B","Mobility + core","Full body A","HIIT","Rest + easy walk"];
  B.add({block:"Warm-up", name:"March in place", eq:["Bodyweight"], cat:"Cardio", min:warm-2, how:"Lift knees, swing arms. Get your heart rate up gently."});
  B.add({block:"Warm-up", name:"Arm circles", eq:["Bodyweight"], cat:"Other", sets:1, reps:"10 each way", min:1, how:"Small to big circles, both directions."});
  B.add({block:"Warm-up", name:"Leg swings", eq:["Wall"], cat:"Other", sets:1, reps:"10 each leg", min:1, how:"Hold a wall for balance."});
  const strength=(list)=>{ let used=0;
    for(const [nm,eq] of list){ const plank=/plank/i.test(nm)||/wall sit/i.test(nm); const est=Math.round(sets*(plank?1.25:1.5)+0.5); if(used+est>main+2 && used>0) break; used+=est;
      B.add({block:"Strength", name:nm, eq:[eq], cat:"Strength", sets, reps: plank ? ["30 sec","40 sec","45 sec","60 sec"][ph-1] : /lunge|split|step-up|single/i.test(nm) ? `${P.reps} each side` : P.reps, rest:45, min:est, how: week===1?"Intro week: learn the movement, no rush.":P.effort}); }
    return used; };
  const circuit=(mins)=>{ const H=HOME_HIIT[lp]; const rounds=Math.max(2,Math.round(mins*60/(H.st.length*(H.on+H.off)))), per=Math.round(rounds*(H.on+H.off)/60);
    H.st.forEach(([nm,eq],i)=>B.add({block:`Circuit · ${rounds} rounds`, name:nm, eq:[eq], cat:"HIIT", sets:rounds, reps:`${H.on} s on / ${H.off} s off`, min:per, how:(i===0?"Do each move in order, then repeat. ":"")+(ph===1?"Go at your own pace.":"Push the pace, keep the form.")}));
    return per*H.st.length; };
  const core=(mins)=>{ const L=[["Dead bug","Mat"],["Bird dog","Mat"],["Side plank","Mat"],["Bicycle crunch","Mat"]]; const per=Math.max(2,Math.round(mins/3));
    L.slice(0,Math.max(2,Math.min(4,Math.floor(mins/per)))).forEach(([nm,eq])=>B.add({block:"Core", name:nm, eq:[eq], cat:"Strength", sets:light?2:3, reps:/plank/i.test(nm)?"30 sec":"10 each side", min:per, how:"Slow and controlled."})); };
  if(di===0||di===4){ const used=strength(HOME_STR.A[lp]); if(main-used>=4) circuit(main-used); }
  else if(di===2){ const used=strength(HOME_STR.B[lp]); if(main-used>=4) circuit(main-used); }
  else if(di===1){ const c=Math.round(main*0.65); B.add({block:"Cardio", name:ph===1?"Brisk walk":"Easy run", g:ph===1?"Brisk walk":"Easy run", eq:["Outdoors"], cat:ph===1?"Cardio":"Run", min:c, how: ph===1?"Walk fast enough that talking takes a little effort.":"Easy, conversational pace. Walk breaks are fine."}); core(main-c); }
  else if(di===3){ const m=Math.round(main*0.6); [["Cat-cow","Mat"],["Low lunge","Mat"],["Downward dog","Mat"],["Child's pose","Mat"]].forEach(([nm,eq])=>B.add({block:"Mobility", name:nm, eq:[eq], cat:"Yoga", min:Math.round(m/4), how:"Breathe slowly; never force the stretch."})); core(main-m); }
  else if(di===5){ const used=circuit(Math.min(main, [12,16,20,22][ph-1]*(light?0.7:1))); if(main-used>=3) core(main-used); }
  else { B.add({block:"Recovery", name:"Easy walk", g:"Brisk walk", eq:["Outdoors"], cat:"Cardio", min:main, how:"Relaxed pace. Today is for recovery."}); }
  [["Hamstring stretch","Mat"],["Quad stretch","Wall"],["Child's pose","Mat"]].slice(0, cool>=4?3:2).forEach(([nm,eq])=>B.add({block:"Cool-down", name:nm, eq:[eq], cat:"Other", min:Math.max(1,Math.round(cool/3)), how:"Hold each stretch about 30 s, breathe slowly."}));
  return B.done(week===1&&[0,2,4].includes(di)?"Intro: "+titles[di]:titles[di]);
}

/* =====================================================================
   3) YOGA — foundations → flow → strength & balance → deepen
   ===================================================================== */
const YOGA_PHASE = {
  1:{name:"Foundations", breaths:3, note:"Learn the shapes. Use blocks or bend your knees whenever you need."},
  2:{name:"Flow", breaths:5, note:"Link breath and movement. Move on the exhale, lengthen on the inhale."},
  3:{name:"Strength & balance", breaths:6, note:"Longer holds and balancing poses. Steady breath above all."},
  4:{name:"Deepen", breaths:8, note:"Long, quiet holds. Explore each pose with patience."},
};
const YOGA_THEMES = [
  {t:"Standing foundations", p:{1:["Mountain pose","Warrior II","Triangle pose","Tree pose","Chair pose"],2:["Mountain pose","Warrior I","Warrior II","Triangle pose","Tree pose","Chair pose"],3:["Warrior I","Warrior II","Triangle pose","Warrior III","Tree pose","Chair pose"]}},
  {t:"Hips & hamstrings", p:{1:["Low lunge","Garland squat","Butterfly pose","Seated forward fold","Bridge pose"],2:["Low lunge","Garland squat","Pigeon pose","Butterfly pose","Seated forward fold","Bridge pose"]}},
  {t:"Core & balance", p:{1:["Plank pose","Bird dog","Tree pose","Boat pose","Side plank"],2:["Plank pose","Side plank","Boat pose","Tree pose","Warrior III","Bridge pose"]}},
  {t:"Gentle & restorative", p:{1:["Child's pose","Supine twist","Butterfly pose","Legs up the wall","Bridge pose"]}},
  {t:"Sun salutation flow", p:{1:["Sun salutation","Warrior I","Warrior II","Low lunge"],2:["Sun salutation","Warrior I","Warrior II","Triangle pose","Chair pose"],3:["Sun salutation","Chair pose","Warrior III","Warrior II","Triangle pose"]}},
  {t:"Strength flow", p:{1:["Chair pose","Warrior II","Plank pose","Cobra pose","Downward dog","Boat pose"],2:["Chair pose","Warrior I","Plank pose","Cobra pose","Downward dog","Boat pose","Side plank"]}},
  {t:"Rest: breath & relaxation", p:{1:["Supine twist","Legs up the wall"]}, short:true},
];
const SIDED = /Warrior|Triangle|Tree|Low lunge|Pigeon|Side plank|Supine twist|Warrior III|Bird dog/;
function yogaDay(week, di, ctx){
  const ph=fourPhase(week), {light}=cycle4(week), P=YOGA_PHASE[ph], T=YOGA_THEMES[di], B=planBuilder(di);
  const total = T.short ? Math.min(20, ctx.min) : ctx.min;
  const center=total>=30?3:2, warm=total>=30?6:3, cool=total>=30?4:2, sav=total>=30?5:3, main=total-center-warm-cool-sav;
  const pick=(o)=>{ for(let p=Math.min(ph,3); p>=1; p--) if(o[p]) return o[p]; return []; };
  const br = light ? Math.max(3,P.breaths-2) : P.breaths;
  B.add({block:"Centering", name:"Easy seat breathing", eq:["Mat"], cat:"Yoga", min:center, how:"Sit tall, close your eyes, breathe in for 4 and out for 6."});
  [["Cat-cow","Mat"],["Child's pose","Mat"],["Downward dog","Mat"]].forEach(([nm,eq])=>B.add({block:"Warm-up", name:nm, eq:[eq], cat:"Yoga", min:warm/3, reps: nm==="Cat-cow"?"8 rounds":`${br} breaths`, how: nm==="Downward dog"?"Bend your knees as much as you need; pedal your feet.":"Move slowly with your breath."}));
  const poses=pick(T.p); const per=Math.max(1.5, main/poses.length);
  poses.forEach(nm=>{ const sun=nm==="Sun salutation"; const rounds=[3,5,6,8][ph-1]-(light?1:0);
    B.add({block:T.t, name:nm, eq: /Bridge|Legs up/.test(nm)?["Mat","Block"]:["Mat"], cat:"Yoga", min: sun?Math.max(per, rounds*1.2):per,
      reps: sun ? `${rounds} rounds${ph===1?" (knees down)":""}` : `${br} breaths${SIDED.test(nm)?" each side":""}`, how:P.note}); });
  B.add({block:"Cool-down", name:"Seated forward fold", eq:["Mat"], cat:"Yoga", min:cool/2, reps:`${br+2} breaths`, how:"Bend your knees; fold from the hips, not the back."});
  B.add({block:"Cool-down", name:"Supine twist", eq:["Mat"], cat:"Yoga", min:cool/2, reps:`${br} breaths each side`, how:"Keep both shoulders heavy on the mat."});
  B.add({block:"Relaxation", name:"Savasana", eq:["Mat"], cat:"Yoga", min:sav, how:"Lie still, let your breath be natural. Stay for the full time."});
  const r=B.done(T.t);
  // round to whole minutes but keep the total honest
  return r;
}

/* =====================================================================
   4) RUNNING — couch to 5K, then toward 10K
   ===================================================================== */
// each run: [label, guideKey, description, minutes of running+walking]
const RUN_WEEKS = {
  1:[["Run/walk intervals","Run/walk intervals","8 × (1 min easy run + 1½ min walk)",20]],
  2:[["Run/walk intervals","Run/walk intervals","6 × (1½ min run + 2 min walk)",21]],
  3:[["Run/walk intervals","Run/walk intervals","2 × (1½ min run, 1½ min walk, 3 min run, 3 min walk)",18]],
  4:[["Run/walk intervals","Run/walk intervals","2 × (3 min run, 1½ min walk, 5 min run, 2½ min walk)",24]],
  5:[["Run/walk intervals","Run/walk intervals","3 × (5 min run + 3 min walk)",24],["Run/walk intervals","Run/walk intervals","2 × (8 min run + 5 min walk)",26],["Continuous run","Easy run","20 minutes of easy running, no walking",20]],
  6:[["Run/walk intervals","Run/walk intervals","3 × (6 min run + 2 min walk)",24],["Run/walk intervals","Run/walk intervals","2 × (10 min run + 3 min walk)",26],["Continuous run","Easy run","22 minutes of easy running",22]],
  7:[["Continuous run","Easy run","25 minutes easy",25]],
  8:[["Continuous run","Easy run","28 minutes easy",28]],
  9:[["Continuous run","Easy run","30 minutes easy",30],["Continuous run","Easy run","30 minutes easy",30],["5K run","Easy run","Run 5 km at a steady pace — your first 5K!",33]],
  10:[["Easy run","Easy run","30 minutes conversational pace",30],["Interval run","Run intervals","5 × (3 min hard + 2 min easy jog)",25],["Long run","Long run","40 minutes easy",40]],
  11:[["Easy run","Easy run","30 minutes easy",30],["Tempo run","Tempo run","3 × (8 min comfortably hard + 2 min jog)",30],["Long run","Long run","50 minutes easy",50]],
  12:[["Easy run","Easy run","30 minutes easy",30],["Interval run","Run intervals","6 × (3 min hard + 2 min jog)",30],["10K run","Long run","Run 10 km at an easy, steady pace",65]],
};
const runWeek = w => { if(w<=12) return RUN_WEEKS[w]; const light=cycle4(w).light;
  return [["Easy run","Easy run","35 minutes easy",35],["Interval run","Run intervals",light?"4 × (3 min hard + 2 min jog)":"6 × (3 min hard + 2 min jog)",light?20:30],["Long run","Long run",light?"45 minutes easy":"60 minutes easy",light?45:60]]; };
const RUN_PHASE = w => w<=4?{name:"Start running",note:"Walk breaks are part of the plan. Go slower than you think."}:w<=9?{name:"Build to 5K",note:"Keep easy runs truly easy — you should be able to talk."}:w<=12?{name:"Toward 10K",note:"One hard run a week, the rest easy."}:{name:"Maintain",note:"Keep the habit: easy, intervals, long."};
function runDay(week, di){
  const B=planBuilder(di), runs=runWeek(week), ph=RUN_PHASE(week);
  const runIdx={0:0,2:1,4:2}[di];
  if(runIdx!==undefined){ const r=runs[Math.min(runIdx, runs.length-1)];
    B.add({block:"Warm-up", name:"Brisk walk", eq:["Running shoes"], cat:"Cardio", min:5, how:"Walk briskly to warm up."});
    B.add({block:"Run", name:r[0], g:r[1], eq:["Running shoes"], cat:"Run", min:r[3], reps:r[2], how:ph.note});
    B.add({block:"Cool-down", name:"Easy walk", g:"Brisk walk", eq:["Running shoes"], cat:"Cardio", min:5, how:"Slow walk to bring your heart rate down."});
    [["Calf stretch","Wall"],["Hamstring stretch","Mat"],["Quad stretch","Wall"]].forEach(([nm,eq])=>B.add({block:"Cool-down", name:nm, eq:[eq], cat:"Other", min:1, how:"Hold 30 s each side."}));
    return B.done(r[0]);
  }
  if(di===1){ const s=week<=4?2:3;
    [["Bodyweight squat","Bodyweight","12"],["Reverse lunge","Bodyweight","10 each side"],["Glute bridge","Mat","15"],["Calf raise","Stairs","15"],["Plank","Mat","30 sec"],["Side plank","Mat","20 sec each side"]]
      .forEach(([nm,eq,reps])=>B.add({block:"Strength for runners", name:nm, eq:[eq], cat:"Strength", sets:s, reps, rest:45, min:3, how:"Strong legs and hips protect your knees. Slow and controlled."}));
    return B.done("Strength for runners");
  }
  if(di===5){ B.add({block:"Cross-training", name:"Easy bike ride", g:"Bike ride", eq:["Bike or stationary bike"], cat:"Bike", min:30, how:"Easy spin. Keeps you fit without the pounding of running."});
    B.add({block:"Mobility", name:"Low lunge", eq:["Mat"], cat:"Yoga", min:3, reps:"5 breaths each side", how:"Opens tight hip flexors from running."});
    B.add({block:"Mobility", name:"Downward dog", eq:["Mat"], cat:"Yoga", min:2, reps:"5 breaths", how:"Stretches calves and hamstrings."});
    return B.done("Cross-training"); }
  B.add({block:"Recovery", name:"Rest day", eq:[], cat:"Other", min:0, how:di===3?"Take the day off, or go for a gentle 20-minute walk.":"Full rest. Sleep well and drink plenty of water."});
  return B.done("Rest day");
}

/* =====================================================================
   5) TRIATHLON — sprint distance (750 m swim · 20 km bike · 5 km run)
   ===================================================================== */
const TRI_VOL = [1,1.1,1.2,0.8,1.3,1.4,1.5,1,1.6,1.7,1.1,0.6];
const triPhase = w => w<=3?{name:"Base",note:"Build the habit and technique. Everything easy."}:w===4||w===8?{name:"Recovery week",note:"Less volume so you absorb the training."}:w<=7?{name:"Build",note:"Add some faster efforts; keep most training easy."}:w<=10?{name:"Peak",note:"Your biggest weeks. Sleep and eat well."}:w===11?{name:"Taper",note:"Volume drops so you're fresh. Keep a little speed."}:w===12?{name:"Race week",note:"Short and sharp. Trust your training."}:{name:"Maintain",note:"Keep all three sports ticking over."};
const r50 = m => Math.max(50, Math.round(m/50)*50);
const swimMin = m => Math.round(m/100*2.6); // beginner pace incl. rests
function triDay(week, di){
  const B=planBuilder(di), ph=triPhase(week);
  const f = week<=12 ? TRI_VOL[week-1] : (cycle4(week).light?1:1.3);
  const swim=(label, sets)=>{ B.add({block:"Swim warm-up", name:"Easy freestyle", g:"Freestyle swim", eq:["Pool"], cat:"Swim", min:swimMin(200), reps:"200 m easy", how:"Relaxed, any stroke if you need a break."});
    sets.forEach(([nm,g,eq,reps,m])=>B.add({block:label, name:nm, g, eq, cat:"Swim", min:swimMin(m), reps, how:ph.note}));
    B.add({block:"Swim cool-down", name:"Easy swim", g:"Freestyle swim", eq:["Pool"], cat:"Swim", min:swimMin(100), reps:"100 m easy", how:"Long, slow strokes."}); };
  const bike=(nm,mins,reps,g="Bike ride")=>B.add({block:"Bike", name:nm, g, eq:["Bike or indoor trainer"], cat:"Bike", min:mins, reps, how:ph.note});
  const run=(nm,mins,reps,g="Easy run")=>B.add({block:"Run", name:nm, g, eq:["Running shoes"], cat:"Run", min:mins, reps, how:ph.note});
  if(week===12){
    const race=[()=>{swim("Swim",[["Freestyle","Freestyle swim",["Pool"],"4 × 50 m relaxed",200]]); return "Easy swim";},
      ()=>{bike("Easy ride with fast bursts",20,"20 min easy, include 3 × 1 min faster"); return "Short ride";},
      ()=>{run("Easy run with strides",15,"15 min easy + 4 × 20 s quick strides","Easy run"); return "Short run";},
      ()=>{swim("Swim",[["Freestyle","Freestyle swim",["Pool"],"300 m easy, sighting practice",300]]); return "Easy swim";},
      ()=>{B.add({block:"Rest", name:"Rest day", eq:[], cat:"Other", min:0, how:"Rest. Pack your race bag and check your bike."}); return "Rest + prep";},
      ()=>{bike("Shake-out ride",10,"10 min easy"); run("Shake-out run",5,"5 min easy","Brick run"); return "Shake-out";},
      ()=>{B.add({block:"Race", name:"Swim 750 m", g:"Freestyle swim", eq:["Pool or open water"], cat:"Swim", min:22, reps:"750 m", how:"Start steady, find your rhythm."});
           B.add({block:"Race", name:"Bike 20 km", g:"Bike ride", eq:["Bike"], cat:"Bike", min:45, reps:"20 km", how:"Even effort; eat and drink a little."});
           B.add({block:"Race", name:"Run 5 km", g:"Brick run", eq:["Running shoes"], cat:"Run", min:30, reps:"5 km", how:"Legs feel heavy for the first km — that's normal. Enjoy it!"}); return "🏁 Race day";}];
    return B.done(race[di]());
  }
  let title;
  if(di===0){ title="Swim technique";
    swim("Swim drills",[["Kick drill","Kick drill",["Pool","Kickboard"],"4 × 25 m with a kickboard",100],["Catch-up drill","Catch-up drill",["Pool"],"4 × 25 m",100],["Freestyle","Freestyle swim",["Pool"],`${Math.round(6*f)} × 50 m, 20 s rest`,r50(300*f)]]); }
  else if(di===1){ title="Bike endurance"; const m=Math.round(30*f);
    if(week>=5&&week<=11&&week!==8) bike("Bike intervals",m,`${m} min incl. ${week>=9?6:5} × 3 min hard, 2 min easy`,"Bike intervals"); else bike("Steady ride",m,`${m} min easy-steady`); }
  else if(di===2){ title="Run"; const m=Math.round(20*f);
    if(week>=5&&week!==8&&week<=11) run("Run intervals",m,`${m} min incl. ${week>=9?8:6} × 1 min fast, 1 min easy`,"Run intervals"); else run("Easy run",m,`${m} min easy`); }
  else if(di===3){ title="Swim endurance + core"; const n=Math.max(3,Math.round(4*f));
    swim("Main set",[["Freestyle","Freestyle swim",["Pool"],week>=9&&week<=10?`${r50(600*f)} m continuous`:`${n} × 100 m, 30 s rest`,week>=9&&week<=10?r50(600*f):n*100],["Pull buoy swim","Pull buoy swim",["Pool","Pull buoy"],"4 × 50 m",200]]);
    [["Plank","Mat","40 sec"],["Dead bug","Mat","10 each side"],["Side plank","Mat","20 sec each side"]].forEach(([nm,eq,reps])=>B.add({block:"Core", name:nm, eq:[eq], cat:"Strength", sets:2, reps, min:3, how:"A strong core keeps your form when tired."})); }
  else if(di===4){ title="Brick: bike → run"; const bm=Math.round(30*f), rm=Math.max(8,Math.round(10*f));
    bike("Bike",bm,`${bm} min steady`); B.add({block:"Transition", name:"Quick transition", g:"Transition", eq:["Running shoes"], cat:"Other", min:2, how:"Rack bike, helmet off, shoes on — practise doing it fast."});
    run("Run off the bike",rm,`${rm} min steady`,"Brick run"); }
  else if(di===5){ const ride=week%2===1; title=ride?"Long ride":"Long run";
    if(ride) bike("Long ride",Math.round(45*f),`${Math.round(45*f)} min easy`); else run("Long run",Math.round(30*f),`${Math.round(30*f)} min easy`,"Long run"); }
  else { title="Rest day"; B.add({block:"Recovery", name:"Rest day", eq:[], cat:"Other", min:0, how:"Full rest. Recovery is when you get fitter."}); }
  return B.done(title);
}

/* =====================================================================
   REGISTRY
   ===================================================================== */
const PROGRAMS = {
  gym:{id:"gym", name:"Gym strength", icon:"🏋️", blurb:"Machines → dumbbells → barbells, with cardio and conditioning.", min:90, range:[30,150],
       phase:w=>({name:GYM_PHASE[fourPhase(w)].name, note: cycle4(w).light?"Lighter week: fewer sets so you recover.": `${GYM_PHASE[fourPhase(w)].reps} reps · ${GYM_PHASE[fourPhase(w)].effort}`, light:cycle4(w).light}),
       day:gymDay, usesGoal:true},
  home:{id:"home", name:"Home workout", icon:"🏠", blurb:"No equipment. Bodyweight strength, circuits and mobility.", min:30, range:[15,60],
       phase:w=>({name:HOME_PHASE[fourPhase(w)].name, note: cycle4(w).light?"Lighter week: fewer sets.": HOME_PHASE[fourPhase(w)].effort, light:cycle4(w).light}),
       day:homeDay, usesGoal:true},
  yoga:{id:"yoga", name:"Yoga", icon:"🧘", blurb:"Foundations to flowing sequences, strength and balance.", min:45, range:[15,90],
       phase:w=>({name:YOGA_PHASE[fourPhase(w)].name, note: cycle4(w).light?"Gentler week: shorter holds.": YOGA_PHASE[fourPhase(w)].note, light:cycle4(w).light}),
       day:yogaDay},
  run:{id:"run", name:"Running: 0 → 5K → 10K", icon:"🏃", blurb:"Walk/run intervals to a 5K in 9 weeks, then on to 10K.", min:null,
       phase:w=>({...RUN_PHASE(w), light:w>12&&cycle4(w).light}), day:runDay},
  tri:{id:"tri", name:"Sprint triathlon", icon:"🏊", blurb:"12 weeks to a 750 m swim, 20 km bike, 5 km run.", min:null,
       phase:w=>({...triPhase(w), light:w===4||w===8||w===11}), day:triDay,
       requirement:"You should be able to swim 50 m of freestyle without stopping before you start."},
};
const PROGRAM_ORDER = ["gym","home","yoga","run","tri"];
