import './hook.mjs';import fs from 'node:fs';
const D='file:///D:/forma-new/apps/mobile/src/features/plan/domain/';
export const G=await import(D+'generator.ts'),PD=await import(D+'planDraft.ts'),PR=await import(D+'planRules.ts'),PT=await import(D+'planTemplates.ts');
const dir='D:/forma-new/content/exercises/';
export const RAW=fs.readdirSync(dir).map(f=>JSON.parse(fs.readFileSync(dir+f)));
export const POOL=RAW.map(x=>({key:x.base_key,equipment:x.equipment,primaryMuscles:x.primary_muscles,secondaryMuscles:x.secondary_muscles,isCompound:x.mechanic==='compound',level:x.level,setType:x.default_set_type,popularity:x.popularity}));
export const PROG=fs.readdirSync('D:/forma-new/content/programs/').map(f=>JSON.parse(fs.readFileSync('D:/forma-new/content/programs/'+f)));
const AV={knees:o=>/squat|lunge|step_up|jump|burpee|stair/.test(o.key),back:o=>(o.equipment==='barbell'&&/deadlift|row|squat/.test(o.key))||/good_morning|rack_pull/.test(o.key),shoulders:o=>/overhead_press|upright_row|pike_push_up|^dip$|bench_dip/.test(o.key)};
export const byKey=new Map(POOL.map(p=>[p.key,p]));
export const allowed=rq=>POOL.filter(o=>o.level!=='advanced'&&['weight_reps','reps_only','bodyweight'].includes(o.setType)&&o.primaryMuscles.length&&(o.equipment==='bodyweight'||rq.equipment.includes(o.equipment))&&!rq.limits.some(l=>AV[l](o)));
const PARTS={chest:['chest'],back:['lats','upper_back','traps','lower_back'],shoulders:['shoulders_front','shoulders_side','shoulders_rear'],legs:['quads','hamstrings','adductors','calves'],glutes:['glutes','abductors']};
export const PN=Object.keys(PARTS);
const PUSH=['chest','shoulders_front','shoulders_side','triceps'],PULL=['lats','upper_back','traps','shoulders_rear','biceps'];
const cache=new Map();
export function vec(o){let v=cache.get(o.key);if(!v){v={w:PN.map(p=>Math.max(0,...o.primaryMuscles.filter(m=>PARTS[p].includes(m)).map(m=>m==='lower_back'?.5:1),...o.secondaryMuscles.filter(m=>PARTS[p].includes(m)).map(m=>m==='lower_back'?.25:.5))),d:PN.map(p=>o.primaryMuscles.some(m=>PARTS[p].includes(m))),pp:PUSH.includes(o.primaryMuscles[0])?1:PULL.includes(o.primaryMuscles[0])?-1:0,main:o.primaryMuscles[0]};cache.set(o.key,v);}return v;}
export const secs=(o,rq)=>40+PD.restOf(o,rq.goal);
export const dayMin=(items,rq)=>(300+items.reduce((s,i)=>s+i.sets*secs(i.exercise,rq),0))/60;
export function score(week,rq,hardTime=true){
 const S=[0,0,0,0,0],Dd=[0,0,0,0,0];let push=0,pull=0,over=0,size=0,n=0,dup=0,pop=0,hinge=0;const use={},mm={};
 for(const day of week){const seen=[0,0,0,0,0];let t=300,ch=0;
  for(const it of day.items){const v=vec(it.exercise);for(let i=0;i<5;i++){S[i]+=it.sets*v.w[i];if(v.d[i])seen[i]=1;}
   if(v.pp>0)push+=it.sets;else if(v.pp<0)pull+=it.sets;t+=it.sets*secs(it.exercise,rq);n+=it.sets;use[it.exercise.key]=(use[it.exercise.key]||0)+1;pop+=it.exercise.popularity;mm[v.main]=(mm[v.main]||0)+it.sets;
   if(/deadlift|rdl|good_morning/.test(it.exercise.key)&&it.exercise.isCompound)ch++;
   if(it.exercise.equipment==='bodyweight'&&rq.equipment.length)pop-=40;}
  for(let i=0;i<5;i++)Dd[i]+=seen[i];over+=Math.max(0,t/60-rq.minutes);size+=Math.max(0,3-day.items.length);hinge+=Math.max(0,ch-1);}
 const strict=rq.goal==='physique';let c=0;
 const R=S.map(x=>Math.floor(x+.5));
 for(let i=0;i<5;i++){if(strict){c+=Math.max(0,10-R[i])*1+Math.max(0,2-Dd[i])*6;}else c+=Math.max(0,4-R[i])*1;
  if(rq.priority.includes(PN[i]))c+=Math.max(0,16-R[i])*.5;else c+=Math.max(0,R[i]-18)*.15;}
 c+=Math.max(0,4*pull-5*push,4*push-5*pull)/4*.6+size*8+hinge*2+(hardTime?over*4:0);
 for(const k in use)dup+=use[k]-1;
 for(const m of['calves','abs','triceps','biceps'])if(!mm[m])c+=.6;
 return {c:c-.0015*pop+.1*dup+.004*n,R,Dd,push,pull,over,hinge,dup};}
