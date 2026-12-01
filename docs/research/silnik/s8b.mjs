import {G,PD,PR,PT,POOL,PROG,allowed,score,dayMin,vec,byKey,PN} from './planlib.mjs';
const FULL=['barbell','dumbbell','machine','cable','smith','ez_bar','other','kettlebell','band'];
const grid=[];for(const days of[2,3,4,5,6])for(const minutes of[45,60,90])for(const goal of['strength','physique','fitness'])for(const priority of[[],['glutes'],['back']])for(const equipment of[FULL,['dumbbell'],['machine','cable']])for(const limits of[[],['knees']])grid.push({days,minutes,goal,priority,equipment,limits});
const has=(d,o)=>d.items.some(i=>i.exercise.key===o.key);
const KIND={full:null,upper:['chest','lats','upper_back','traps','shoulders_front','shoulders_side','shoulders_rear','biceps','triceps'],push:['chest','shoulders_front','shoulders_side','triceps'],pull:['lats','upper_back','traps','shoulders_rear','biceps','lower_back'],lower:['quads','hamstrings','glutes','adductors','abductors','calves','abs'],legs:['quads','hamstrings','glutes','adductors','abductors','calves','abs'],glutes:['glutes','hamstrings','abductors','quads','adductors','calves','abs']};
export function pools(rq){const p=allowed(rq).sort((a,b)=>b.popularity-(b.equipment==='bodyweight'&&rq.equipment.length?40:0)-a.popularity+(a.equipment==='bodyweight'&&rq.equipment.length?40:0)||(a.key<b.key?-1:1));const c={};return p.filter(o=>(c[vec(o).main]=(c[vec(o).main]||0)+1)<=4);}
export function local(week,rq,pool,maxSteps=150,time=true){ // "simple": current-style hill climb + time + remove
 let cur=week,v=score(cur,rq,time).c;
 for(let s=0;s<maxSteps;s++){let bw=null,bv=v-.02;
  for(let d=0;d<cur.length;d++){const day=cur[d],tryIt=items=>{const w=cur.slice();w[d]={...day,items};const x=score(w,rq,time).c;if(x<bv){bv=x;bw=w;}};
   const ok=pool.filter(o=>(!KIND[day.kind]||KIND[day.kind].includes(vec(o).main)||['push','pull'].includes(day.kind)&&false)&&!has(day,o));
   day.items.forEach((it,i)=>{if(it.sets<5)tryIt(day.items.with(i,{...it,sets:it.sets+1}));if(it.sets>2)tryIt(day.items.with(i,{...it,sets:it.sets-1}));if(day.items.length>3)tryIt(day.items.toSpliced(i,1));for(const o of ok)tryIt(day.items.with(i,{...it,exercise:o}));});
   if(day.items.length<6)for(const o of ok)tryIt([...day.items,{exercise:o,sets:2}]);}
  if(!bw)break;cur=bw;v=bv;}
 return cur;}
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const SPL={2:[['full','full'],['upper','lower']],3:[['full','full','full'],['upper','lower','full'],['push','pull','legs']],4:[['upper','lower','upper','lower'],['glutes','upper','legs','upper'],['full','full','full','full']],5:[['upper','lower','push','pull','legs'],['glutes','upper','legs','glutes','upper'],['upper','lower','upper','lower','full']],6:[['push','pull','legs','push','pull','legs'],['upper','lower','upper','lower','upper','lower']]};
export function anneal(start,rq,pool,iters,seed){const r=rng(seed);let cur=start,cv=score(cur,rq).c,best=cur,bv=cv;
 for(let k=0;k<iters;k++){const T=2*Math.pow(.01,k/iters);const d=r()*cur.length|0,day=cur[d],u=r();let items=day.items;const i=r()*items.length|0;
  const pickO=()=>{for(let t=0;t<8;t++){const o=pool[r()*pool.length|0];if((!KIND[day.kind]||KIND[day.kind].includes(vec(o).main))&&!has(day,o))return o;}return null;};
  if(!items.length||u<.2){const o=pickO();if(!o||items.length>=6)continue;items=[...items,{exercise:o,sets:2+(r()*2|0)}];}
  else if(u<.55){const s=items[i].sets+(r()<.5?1:-1);if(s<2||s>5)continue;items=items.with(i,{...items[i],sets:s});}
  else if(u<.9){const o=pickO();if(!o)continue;items=items.with(i,{...items[i],exercise:o});}
  else{if(items.length<4)continue;items=items.toSpliced(i,1);}
  const w=cur.slice();w[d]={...day,items};const x=score(w,rq).c;if(x<cv||r()<Math.exp((cv-x)/T)){cur=w;cv=x;if(x<bv){bv=x;best=w;}}}
 return best;}
const fromGen=g=>g.days.map(d=>({kind:d.kind,items:d.items.map(i=>({exercise:byKey.get(i.exercise),sets:i.sets}))}));
export const gen=(rq)=>fromGen(G.generatePlan(POOL,rq));
export function multi(rq){const pool=pools(rq);let b=null,bv=1e9;const g=gen(rq);for(const s of[g,...SPL[rq.days].map(ks=>ks.map(kind=>({kind,items:[]})))]){const w=local(s,rq,pool);const v=score(w,rq).c;if(v<bv){bv=v;b=w;}}return b;}
function beam(rq,W=4){const pool=pools(rq);let B=SPL[rq.days].map(ks=>ks.map(kind=>({kind,items:[]})));let best=null,bv=1e9;
 for(let s=0;s<rq.days*8;s++){const C=[];for(const w of B)for(let d=0;d<w.length;d++){const day=w[d];const add=items=>{const z=w.slice();z[d]={...day,items};const x=score(z,rq);if(x.over<=0)C.push([x.c,z]);};day.items.forEach((it,i)=>{if(it.sets<5)add(day.items.with(i,{...it,sets:it.sets+1}));});if(day.items.length<6)for(const o of pool.slice(0,60))if((!KIND[day.kind]||KIND[day.kind].includes(vec(o).main))&&!has(day,o))add([...day.items,{exercise:o,sets:2}]);}
  C.sort((a,b)=>a[0]-b[0]);const seen=new Set();B=[];for(const[c,z]of C){const k=c.toFixed(5);if(seen.has(k))continue;seen.add(k);B.push(z);if(B.length>=W)break;}
  if(!B.length)break;if(C[0][0]<bv){bv=C[0][0];best=C[0][1];}}
 return best;}
export function ready(rq){let b=null,bv=1e9;for(const p of PROG){if(p.days_per_week!==rq.days)continue;const al=new Set(allowed(rq).map(o=>o.key));const ws=[];let ok=true;for(let k=0;k<rq.days;k++){const d=p.days[k%p.days.length];const items=[];for(const i of d.items){const e=byKey.get(i.exercise);if(!al.has(i.exercise)){if(e.equipment!=='bodyweight'&&!rq.equipment.includes(e.equipment)||rq.limits.length){if(['time','cardio'].includes(e.setType))continue;ok=false;}continue;}items.push({exercise:e,sets:i.sets});}ws.push({kind:'full',items});}
 if(!ok)continue;const v=score(ws,rq).c;if(v<bv){bv=v;b=ws;}}return b;}
const viol=(w,rq)=>PR.violations(PD.toRuled(w,rq),PD.knownOf(POOL));
if(process.argv[1].endsWith('s8b.mjs')){
const G0=grid.slice();if(process.env.SUB){grid.length=0;G0.forEach((g,i)=>{if(i%9===+process.env.SUB)grid.push(g)});}const methods={current:gen,'+time hill':rq=>local(gen(rq),rq,pools(rq)),'multi-start':multi,'beam4':beam,'anneal20k':rq=>anneal(gen(rq),rq,pools(rq),20000,1),ready};if(!process.env.SUB)for(const k of['beam4','anneal20k'])delete methods[k];
const out={};
for(const[n,f]of Object.entries(methods)){const A=[],sig=new Map();let i=-1;for(const rq of grid){i++;const t=performance.now();const w=f(rq);const ms=performance.now()-t;if(!w)continue;const s=score(w,rq);A.push({i,rq,ms,c:s.c,v:viol(w,rq),over:Math.max(...w.map(d=>dayMin(d.items,rq)))-rq.minutes,R:s.R,dup:s.dup,hinge:s.hinge,sig:JSON.stringify(w.map(d=>d.items.map(x=>[x.exercise.key,x.sets])))});}
 out[n]=A;if(!A.length)continue;const m=f=>A.reduce((a,b)=>a+f(b),0)/A.length;
 let same=0,tot=0,up=0;for(const a of A)if(a.rq.priority[0]==='glutes'){const b=A.find(x=>x.i!==a.i&&JSON.stringify({...x.rq,priority:[]})===JSON.stringify({...a.rq,priority:[]})&&!x.rq.priority.length);if(b){tot++;same+=a.sig===b.sig;up+=a.R[4]-b.R[4];}}
 const ms=A.map(a=>a.ms).sort((a,b)=>a-b);
 console.log(n.padEnd(12),'n',A.length,'cost',m(a=>a.c).toFixed(2),'plans w/ rule violation',(100*m(a=>a.v.length>0)).toFixed(0)+'%','time-over>5min',(100*m(a=>a.over>5)).toFixed(0)+'%','any over',(100*m(a=>a.over>.01)).toFixed(0)+'%','max over',Math.max(...A.map(a=>a.over)).toFixed(0),'glute-prio identical',`${same}/${tot}`,'glute sets +'+(up/tot).toFixed(1),'2hinge',(100*m(a=>a.hinge>0)).toFixed(0)+'%','dup/plan',m(a=>a.dup).toFixed(1),'distinct plans',new Set(A.map(a=>a.sig)).size,'ms med/p95',ms[ms.length>>1].toFixed(0),ms[ms.length*.95|0].toFixed(0));
 for(const M of[45,60,90])console.log('   ',M,'min physique viol',(100*A.filter(a=>a.rq.minutes===M&&a.rq.goal==='physique'&&a.v.length).length/Math.max(1,A.filter(a=>a.rq.minutes===M&&a.rq.goal==='physique').length)).toFixed(0)+'%','over>5',(100*A.filter(a=>a.rq.minutes===M&&a.over>5).length/Math.max(1,A.filter(a=>a.rq.minutes===M).length)).toFixed(0)+'%');}
const b=new Map(out['multi-start'].map(a=>[a.i,a]));const r=out.ready;console.log('ready available',r.length,'/',grid.length,'ready beats multi-start',r.filter(a=>a.c<b.get(a.i).c-.05).length,'beats current',r.filter(a=>a.c<(out.current.find(x=>x.i===a.i)).c).length);
for(const n of['+time hill','beam4','anneal20k'].filter(n=>out[n]))console.log(n,'vs multi-start: better',out[n].filter(a=>a.c<b.get(a.i).c-.1).length,'worse',out[n].filter(a=>a.c>b.get(a.i).c+.1).length);
}
