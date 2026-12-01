// One engine: facts -> state -> candidates -> arbiter. Pure, deterministic. Prototype.
import {byKey,vec,PN,allowed,score} from './planlib.mjs';
import {PD,PR,POOL} from './planlib.mjs';
export const KG=o=>o.equipment==='dumbbell'?2:2.5;
export const estMin=(items,f)=>(180+items.reduce((a,i)=>a+(i.sets?i.sets*(40+i.rest)+45:0),0))*f/60;
export const viol=(plan,rq)=>PR.violations(PD.toRuled(plan.map(d=>({kind:d.kind,items:d.items.map(i=>({exercise:byKey.get(i.ex),sets:i.sets}))})),rq),PD.knownOf(POOL));
// ---- STATE: one fold over facts (never stored as truth)
export function state(facts,today){
 const F=[...facts].filter(f=>f.day<=today).sort((a,b)=>a.day-b.day||(a.id<b.id?-1:1));
 const ex={},parts=PN.map(()=>0),times=[];let last=null,returnUntil=null,returnF=1,light=null,n=0;const muted={},swaps={},seen=new Set();
 for(const f of F){if(seen.has(f.id))continue;seen.add(f.id);
  if(f.t==='session'){if(last!==null&&f.day-last>=14){returnUntil=f.day+6;returnF=f.day-last>=56?.8:f.day-last>=28?.875:.925;}
   last=f.day;n++;if(f.mode==='normal'&&f.est)times.push(f.min/f.raw);
   for(const s of f.sets){const e=ex[s.ex]??={h:[],last:null};e.last=f.day;e.h.push({day:f.day,w:s.w,reps:s.reps,full:s.reps.length>=s.planned,mode:f.mode,lo:s.lo,hi:s.hi});if(today-f.day<7)vec(byKey.get(s.ex)).w.forEach((x,i)=>parts[i]+=x*s.reps.length);}
   for(const s of f.swaps||[]){(swaps[s.from]??=[]).push({day:f.day,to:s.to});}}
  if(f.t==='accept'&&f.kind==='light')light={from:f.day,to:f.day+6};
  if(f.t==='decline')muted[f.key]=f.day;
 }
 const tf=times.slice(-8).sort((a,b)=>a-b),m=tf.length?tf[tf.length>>1]:1,timeF=Math.max(.7,Math.min(1.6,(m*tf.length+1)/(tf.length+1)));
 const gap=last===null?0:today-last;let mode='normal',factor=1;
 if(last!==null&&gap>=14){mode='returning';factor=gap>=56?.8:gap>=28?.875:.925;}
 else if(returnUntil!==null&&today<=returnUntil){mode='returning';factor=returnF;}
 else if(light&&today>=light.from&&today<=light.to)mode='light';
 return {ex,parts,timeF,last,n,mode,factor,muted,swaps,today,light};}
// ---- LOAD decision: table, exactly one of up/hold/reps/down, only in normal mode, only from normal full sessions
export function loadFor(st,it){const e=st.ex[it.ex];if(!e)return{dir:'none',w:null,why:'pierwszy raz, wpisz swój ciężar'};
 const N=e.h.filter(h=>h.mode==='normal');const all=e.h.at(-1),L=N.at(-1)??all;const g=KG(byKey.get(it.ex)),rd=x=>Math.max(g,Math.round(x/g)*g);
 if(st.mode==='returning'){const had=e.h.filter(h=>h.mode==='normal'&&h.day<st.today).at(-1)??all;return{dir:'return',w:Math.min(had.w,rd(had.w*st.factor)),why:`przerwa, −${Math.round((1-st.factor)*100)}%`};}
 if(st.mode==='light')return{dir:'hold',w:L.w,why:'lżejszy tydzień: ten sam ciężar'};
 if(!N.length)return{dir:'hold',w:all.w,why:'po powrocie jeszcze raz tyle samo'};
 if(e.h.at(-1).mode==='light')return{dir:'hold',w:L.w,why:'po lżejszym tygodniu ten sam ciężar'};const ret=e.h.at(-1).mode==='returning';if(ret)return{dir:'hold',w:e.h.at(-1).w,why:'po powrocie jeszcze raz tyle samo'};
 if(!L.full)return{dir:'hold',w:L.w,why:'mniej serii niż w planie, bez wniosku'};
 const same=(h)=>h.w===L.w;if(L.reps.every(r=>r>=it.hi)){if(g/L.w>.10&&!L.reps.every(r=>r>=it.hi+2))return{dir:'reps',w:L.w,why:`krok to ${Math.round(100*g/L.w)}%, najpierw ${it.hi+2} powt.`};return{dir:'up',w:L.w+g,why:`${L.reps.length} × ${it.hi}`};}
 const P=N.filter(h=>h!==L&&h.full&&same(h)).at(-1);
 if(P&&N.indexOf(P)===N.length-2&&Math.max(...L.reps)<it.lo&&Math.max(...P.reps)<it.lo&&L.w-g>=g){return{dir:'down',w:Math.max(L.w-Math.max(g,Math.floor(.1*L.w/g)*g),g),why:'dwa razy poniżej zakresu'};}
 return{dir:'hold',w:L.w,why:'w zakresie'};}
export function fit(items,budget,st,pr,timeF){const raw=items.map(i=>i.sets);const val=s=>{let a=0;PN.forEach((_,p)=>{const x=items.reduce((q,i,k)=>q+vec(byKey.get(i.ex)).w[p]*s[k],0);a+=(pr.includes(PN[p])?2:1)*(Math.sqrt(st.parts[p]+x)-Math.sqrt(st.parts[p]));});return a+items.reduce((q,i,k)=>q+.3*Math.sqrt(s[k])/(1+k),0);};
 let best=null,bv=-1;const s=[];const rec=k=>{if(k===items.length){if(!s.some(x=>x)||estMin(items.map((i,j)=>({...i,sets:s[j]})),timeF)>budget*.92)return;const v=val(s);if(v>bv+1e-9){bv=v;best=s.slice();}return;}for(let x=raw[k];x>=0;x--){s[k]=x;rec(k+1);}s.length=k;};rec(0);
 return best?items.map((i,k)=>({...i,sets:best[k]})).filter(i=>i.sets):null;}
export function substitute(day,ex,rq,busy){const o=byKey.get(ex),v=vec(o);const c=allowed(rq).filter(x=>x.key!==ex&&!day.some(i=>i.ex===x.key)&&!busy.has(x.equipment+':'+x.key)&&vec(x).main===v.main&&vec(x).pp===v.pp&&vec(x).d.every((b,i)=>b>=v.d[i]));
 return c.sort((a,b)=>(b.isCompound===o.isCompound)-(a.isCompound===o.isCompound)||(a.equipment===o.equipment)-(b.equipment===o.equipment)||b.popularity-a.popularity)[0]?.key??null;}
// ---- ARBITER: one mode, one line, one proposal list without conflicts
export function today(plan,facts,rq,day,planIdx,ask={}){const st=state(facts,day);let items=plan[planIdx].items.map(i=>({...i})),notes=[];
 if(st.mode==='light')items=items.map(i=>({...i,sets:Math.max(1,Math.ceil(i.sets/2))}));
 const have=i=>{const e=byKey.get(i.ex).equipment;return e==='bodyweight'||rq.equipment.includes(e);};const missing=items.filter(i=>!have(i)).map(i=>i.ex);
 for(const b of new Set([...missing,...(ask.busy||[])])){const k=items.findIndex(i=>i.ex===b);if(k<0)continue;const to=substitute(items,b,rq,new Set((ask.busy||[]).map(x=>byKey.get(x).equipment+':'+x)));if(to){items[k]={...items[k],ex:to,from:b};notes.push({k:'swap',from:b,to});}else{notes.push({k:missing.includes(b)?'none':'later',from:b});if(missing.includes(b))items=items.filter(i=>i.ex!==b);}}
 const cap=ask.minutes??rq.minutes;let trimmed=false;
 if(estMin(items,st.timeF)>cap*.92+1e-9){const f=fit(items,cap,st,rq.priority,st.timeF);if(f){trimmed=f.reduce((a,i)=>a+i.sets,0)<items.reduce((a,i)=>a+i.sets,0);items=f;}}
 items=items.map(i=>({...i,load:i.from?(st.ex[i.ex]?{...loadFor(st,i),dir:loadFor(st,i).dir==='up'?'hold':loadFor(st,i).dir,w:loadFor(st,i).dir==='up'?st.ex[i.ex].h.at(-1).w:loadFor(st,i).w,why:'zamiennik dziś'}:loadFor(st,i)):loadFor(st,i)}));
 const props=[];
 if(st.mode==='normal'){
  for(const i of plan[planIdx].items.filter(have)){const l=loadFor(st,i);const key=`load:${i.ex}:${st.ex[i.ex]?.h.at(-1)?.day}`;if((l.dir==='up'||l.dir==='down')&&!(key in st.muted)&&!props.some(p=>p.ex===i.ex))props.push({kind:'load',ex:i.ex,dir:l.dir,w:l.w,key,why:l.why});}
  // lighter week: >=3 exercises of different parts falling 2 weeks, never 21 days after return/light
  const fall=Object.entries(st.ex).filter(([k,e])=>{const h=e.h.filter(x=>x.day>day-21&&x.full);if(h.length<3||h.some(x=>x.mode!=='normal'))return false;const v=h.slice(-3).map(x=>Math.max(...x.reps.map(r=>x.w*(1+Math.min(r,20)/30))));return v[1]<v[0]*.985&&v[2]<v[1]*.985;});
  const mains=new Set(fall.map(([k])=>vec(byKey.get(k)).w.indexOf(Math.max(...vec(byKey.get(k)).w))));
  if(mains.size>=3&&!(st.light&&day-st.light.to<21)){const key=`light:${Math.floor(day/21)}`;if(!(key in st.muted)){props.length=0;props.push({kind:'light',key,why:`${fall.length} ćwiczenia spadają drugi tydzień`});}}
  if(!props.some(p=>p.kind==='light'))for(const[from,l]of Object.entries(st.swaps)){const r=l.filter(x=>day-x.day<28);const c={};r.forEach(x=>c[x.to]=(c[x.to]||0)+1);const to=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];if(to&&c[to]>=3){const at=plan.findIndex(d=>d.items.some(i=>i.ex===from));if(at<0)continue;const np=plan.map(d=>({...d,items:d.items.map(i=>i.ex===from?{...i,ex:to}:i)}));const key=`swap:${from}:${to}`;const bad=np.some(d=>new Set(d.items.map(i=>i.ex)).size<d.items.length);const before=new Set(viol(plan,rq));if(!bad&&!viol(np,rq).some(x=>!before.has(x))&&!(key in st.muted)&&!props.some(p=>p.ex===from)&&np.every(d=>estMin(d.items,st.timeF)<=Math.max(rq.minutes,...plan.map(q=>estMin(q.items,st.timeF)))))props.push({kind:'swap',ex:from,to,key,why:`zamiana ${c[to]}× w 4 tygodnie`});}}
 }
 const line=st.mode==='returning'?`Powrót po przerwie: dziś ${Math.round((1-st.factor)*100)}% lżej`:st.mode==='light'?'Lżejszy tydzień: połowa serii':trimmed?`Na ${cap} min: ${items.reduce((a,i)=>a+i.sets,0)} serii`:`${plan[planIdx].kind}, ok. ${Math.round(estMin(items,st.timeF)/5)*5} min`;
 return{mode:st.mode,items,props,line,notes,trimmed,est:estMin(items,st.timeF),cap,st};}
// ---- BASELINE: independent rules, as docs/09 describes them (each looks at facts alone)
export function separate(plan,facts,rq,day,planIdx,ask={}){const st=state(facts,day);const ex=st.ex;const props=[];let items=plan[planIdx].items.map(i=>({...i}));
 for(const i of plan[planIdx].items){const L=ex[i.ex]?.h.at(-1);if(L&&L.reps.length>=i.sets&&L.reps.every(r=>r>=i.hi))props.push({kind:'load',ex:i.ex,dir:'up',w:L.w+KG(byKey.get(i.ex))});}
 for(const[k,e]of Object.entries(ex)){const rec=e.h.filter(x=>day-x.day<21),b=e.h.filter(x=>day-x.day>=21).at(-1);const mx=h=>Math.max(...h.reps.map(r=>r<=12?h.w*(1+r/30):0));if(b&&rec.length>=3&&!rec.some(x=>mx(x)>mx(b)||x.w===b.w&&x.reps.reduce((a,c)=>a+c,0)>b.reps.reduce((a,c)=>a+c,0))){const to=substitute([],k,rq,new Set());if(to)props.push({kind:'swap',ex:k,to});}}
 const st3=props.filter(p=>p.kind==='swap').length;if(st3>=3&&day>=28)props.push({kind:'light'});
 const gap=st.last===null?0:day-st.last;const ret=gap>=14;
 if(ask.minutes)items=items.slice(0,ask.minutes<=30?4:5);
 return{props,ret,items,est:estMin(items,st.timeF),cap:ask.minutes??rq.minutes};}
