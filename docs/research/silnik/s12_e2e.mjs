import {gen,local,pools,multi} from './s8_gen.mjs';import {PD,byKey,vec,PN} from './planlib.mjs';import {today,separate,state,estMin,viol,KG} from './_e.mjs';
const FULL=['barbell','dumbbell','machine','cable','smith','ez_bar','other','kettlebell','band'];
const PEOPLE={beginner:{rq:{days:3,minutes:60,goal:'physique',priority:['glutes'],equipment:FULL,limits:[]},rate:.006},advanced:{rq:{days:4,minutes:90,goal:'physique',priority:[],equipment:FULL,limits:[]},rate:.0008},busy:{rq:{days:3,minutes:45,goal:'fitness',priority:[],equipment:FULL,limits:['knees']},rate:.003,short:.4,miss:.3},home:{rq:{days:2,minutes:45,goal:'physique',priority:['glutes'],equipment:['dumbbell'],limits:[]},rate:.003},slow:{rq:{days:4,minutes:60,goal:'strength',priority:['back'],equipment:['machine','cable'],limits:['back']},rate:.003,slowF:1.35},declining:{rq:{days:5,minutes:60,goal:'physique',priority:[],equipment:FULL,limits:[]},rate:-.004,noise:.05}};
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const V={},C={},K={};let days=0;const bump=(o,k,ex)=>{o[k]??=[0,ex];o[k][0]++;};
const SEEDS=+process.argv[2]||30;const ms=[];const perPlan={};
for(const[name,P]of Object.entries(PEOPLE)){let base,mm=P.rq.minutes;do{base=multi({...P.rq,minutes:mm});mm-=2;}while(Math.max(...base.map(d=>estMin(d.items.map(i=>({ex:i.exercise.key,sets:i.sets,rest:PD.restOf(i.exercise,P.rq.goal)})),1)))>P.rq.minutes*.92);perPlan[name]=viol(base.map(d=>({kind:d.kind,items:d.items.map(i=>({ex:i.exercise.key,sets:i.sets}))})),P.rq);
 for(let seed=0;seed<SEEDS;seed++){const r=rng(seed*7919+name.length),nz=()=>Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.283*r());
 let rq={...P.rq};const mk=o=>{const[lo,hi]=PD.repsOf(o,rq.goal);return{ex:o.key,lo,hi,rest:PD.restOf(o,rq.goal)};};
 let plan=base.map(d=>({kind:d.kind,items:d.items.map(i=>({...mk(i.exercise),sets:i.sets}))}));
 let facts=[],S={},qi=0,id=0,breakAt=70+Math.floor(r()*30),breakLen=[16,35,60][seed%3],lastPart=null;
 const push=f=>facts.push({...f,id:String(++id).padStart(6,'0')});
 for(let day=0;day<182;day++){days++;
  // home screen looked at every day
  const trainDay=[0,1,3,4,5,2,6].slice(0,rq.days).includes(day%7);const ask={};
  if(trainDay&&r()<(P.short??.1))ask.minutes=[20,30,40][r()*3|0];
  if(r()<.25){const it=plan[qi].items;ask.busy=[it[r()*it.length|0].ex];if(r()<.3)ask.busy.push(it[r()*it.length|0].ex);}
  const t0=performance.now();const D=today(plan,facts,rq,day,qi,ask);ms.push(performance.now()-t0);const B=separate(plan,facts,rq,day,qi,ask);
  // ---- invariants (engine) and the same conflicts counted for independent rules
  const ups=D.props.filter(p=>p.dir==='up');
  if(D.mode!=='normal'&&(D.props.length||D.items.some(i=>i.load.dir==='up')))bump(V,'I1 mode≠normal with a load/plan proposal',[name,seed,day]);
  if(D.props.some(p=>p.kind==='light')&&D.props.length>1)bump(V,'I2 lighter week together with another',[name,seed,day]);
  if(D.est>D.cap+1e-6)bump(V,'I3 time cap',[name,seed,day,D.est,D.cap]);
  if(new Set(D.items.map(i=>i.ex)).size<D.items.length)bump(V,'I4 same exercise twice',[name,seed,day]);
  if(D.items.some(i=>!(byKey.get(i.ex).equipment==='bodyweight'||rq.equipment.includes(byKey.get(i.ex).equipment))))bump(V,'I5 equipment',[name,seed,day,D.items.map(i=>i.ex)]);
  if(D.items.some(i=>{const p=plan[qi].items.find(x=>x.ex===(i.from??i.ex));return !p||i.sets>p.sets||i.sets<1;}))bump(V,'I6 more sets than the plan',[name,seed,day]);
  if(D.items.some(i=>i.load.dir==='up'&&state(facts,day).ex[i.ex].h.at(-1).w*1.1+1e-9<i.load.w&&!state(facts,day).ex[i.ex].h.filter(h=>h.mode==='normal').at(-1).reps.every(x=>x>=i.hi+2)))bump(V,'I7 jump >10%',[name,seed,day]);
  if(new Set(D.props.map(p=>p.ex??p.kind)).size<D.props.length)bump(V,'I8 two proposals for one exercise',[name,seed,day]);
  if(D.items.some(i=>!i.load.why)||D.props.some(p=>!p.why))bump(V,'I9 no reason',[name,seed,day]);
  for(const p of D.props.filter(p=>p.kind==='swap')){const b=new Set(viol(plan,rq));const np=plan.map(d=>({...d,items:d.items.map(i=>i.ex===p.ex?{...i,ex:p.to}:i)}));if(viol(np,rq).some(x=>!b.has(x)))bump(V,'I10 swap breaks plan',[name,seed,day]);if(np.some(d=>new Set(d.items.map(i=>i.ex)).size<d.items.length))bump(V,'I10b swap dup',[]);}
  if((D.mode==='returning')!==D.line.startsWith('Powrót')||(D.mode==='light')!==D.line.startsWith('Lżejszy'))bump(V,'I11 home line contradicts',[]);
  for(const n of D.items)for(const p of ups)if(p.ex===n.ex&&n.load.dir==='up'&&n.load.w!==p.w)bump(V,'I12 workout and proposal differ',[name,seed,day]);
  if(D.mode==='returning'&&D.items.some(i=>{const e=state(facts,day).ex[i.ex];return e&&i.load.w>e.h.at(-1).w*1.15+KG(byKey.get(i.ex))&&e.h.at(-1).mode==='normal';}))bump(V,'I13 return heavier',[]);
  if(day%13===0){const sh=[...facts].sort(()=>r()-.5);sh.push(...facts.slice(0,5));const key=x=>JSON.stringify([x.mode,x.items,x.props,x.line]);if(key(today(plan,sh,rq,day,qi,ask))!==key(D))bump(V,'I14 order/duplicate of sync changes answer',[name,seed,day]);}
  const bu=B.props.filter(p=>p.dir==='up'),bl=B.props.some(p=>p.kind==='light');
  if(bl&&bu.length)bump(C,'add weight + lighter week',0);if(B.ret&&bu.length)bump(C,'add weight + return −15%',0);if(B.ret&&bl)bump(C,'lighter week + return',0);if(bu.some(p=>B.props.some(q=>q.kind==='swap'&&q.ex===p.ex)))bump(C,'add weight + swap same exercise',0);
  if(B.est>B.cap)bump(C,'over time cap',0);{const b=new Set(viol(plan,rq));if(B.props.some(p=>p.kind==='swap'&&viol(plan.map(d=>({...d,items:d.items.map(i=>i.ex===p.ex?{...i,ex:p.to}:i)})),rq).some(x=>!b.has(x))))bump(C,'proposed swap breaks plan rules',0);if(B.props.some(p=>p.kind==='swap'&&plan.some(d=>d.items.some(i=>i.ex===p.ex)&&d.items.some(i=>i.ex===p.to))))bump(C,'proposed swap already in the day',0);}
  const bad=(bl&&bu.length)||(B.ret&&(bu.length||bl))||bu.some(p=>B.props.some(q=>q.kind==='swap'&&q.ex===p.ex));if(bad)bump(C,'ANY logical contradiction (days)',0);
  bump(K,'mode '+D.mode,0);D.props.forEach(p=>bump(K,'prop '+p.kind+(p.dir??''),0));if(D.trimmed)bump(K,'trimmed',0);D.notes.forEach(n=>bump(K,'busy '+n.k,0));
  // ---- user answers
  for(const p of D.props){const u=r();if(u<.15)push({t:'decline',day,key:p.key});else if(u<.6&&p.kind==='light')push({t:'accept',day,kind:'light'});else if(u<.6&&p.kind==='swap'&&trainDay){plan=plan.map(d=>({...d,items:d.items.map(i=>i.ex===p.ex?{...i,ex:p.to}:i)}));bump(K,'swap accepted',0);}}
  if(day===120&&seed%2===0)rq={...rq,equipment:rq.equipment.filter(e=>e!=='barbell'&&e!=='smith')}; // gym change mid-way
  for(const k in S)S[k]*=Math.exp(P.rate/7*(.5+r()));
  if(!trainDay||r()<(P.miss??.1)||(day>=breakAt&&day<breakAt+breakLen))continue;
  // ---- workout: the person follows imperfectly
  const D2=today(plan,facts,rq,day,qi,ask);const sets=[];let sec=180;
  for(const i of D2.items){const o=byKey.get(i.ex);S[i.ex]??=15+r()*80;const g=KG(o);let w=i.load.w??Math.max(g,g*Math.round(S[i.ex]/(1+(i.lo+i.hi+2)/60)/g));if(r()<.08)w=Math.max(g,w+(r()<.5?g:-g));const dn=Math.exp(nz()*(P.noise??.03)),reps=[];const did=r()<.06?Math.max(1,i.sets-1):i.sets;
   for(let k=0;k<did;k++)reps.push(Math.max(1,Math.min(i.hi+(r()<.15?2:0),Math.round(30*(S[i.ex]*dn*(1-.03*k)/w-1)-1))));
   const pl=plan[qi].items.find(x=>x.ex===(i.from??i.ex));sets.push({ex:i.ex,w,reps,planned:pl.sets,lo:i.lo,hi:i.hi});sec+=did*(40+i.rest)*(P.slowF??1)*Math.exp(nz()*.15)+45;}
  push({t:'session',day,mode:D2.mode,sets,min:sec/60,raw:estMin(D2.items,1),est:true,swaps:D2.notes.filter(n=>n.k==='swap')});qi=(qi+1)%plan.length;
  bump(K,'workouts',0);if(sec/60>D2.cap*1.1)bump(K,'real workout >10% over cap',name);
 }}}
ms.sort((a,b)=>a-b);console.log('person-days',days,'engine ms med/p99',ms[ms.length>>1].toFixed(2),ms[ms.length*.99|0].toFixed(1));console.log('plan violations at start',JSON.stringify(perPlan));console.log('ENGINE violations',Object.entries(V).map(([k,v])=>k+': '+v[0]+' e.g. '+JSON.stringify(v[1])));console.log('INDEPENDENT RULES',Object.entries(C).map(([k,v])=>`${k}: ${v[0]} (${(100*v[0]/days).toFixed(1)}%)`));console.log('EVENTS',Object.entries(K).map(([k,v])=>`${k}: ${v[0]}`).join(' | '));
