// Side view, right-facing. All exercises are DATA: joint angles in degrees (0=right, 90=up), bone lengths in % of height.
const DARK={base:'#57575E',rest:'none',lv:['#8398CC','#8398CC','#3D7BFF'],bg:'#131315'};
const rad=a=>a*Math.PI/180,P=(o,a,l)=>[o[0]+Math.cos(rad(a))*l,o[1]+Math.sin(rad(a))*l];
const ang=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const ik=(a,b,l1,l2,s)=>{const d=Math.min(dist(a,b),l1+l2-.01);const k=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))));return P(a,ang(a,b)+s*k*180/Math.PI,l1)};
export const L={shank:41,thigh:42,torso:50,ua:29,fa:26};
// Profiles: [t along bone, width to the front, width to the back]
const PR={shank:[[-.02,3,3.4],[.12,3,3.2],[.4,3.6,5.2],[.68,4.4,7.6],[.86,4.6,6],[.97,4.6,4.6],[1.01,3,3]],
thigh:[[-.03,3.2,3],[.02,4.8,4.4],[.14,5.8,5.2],[.35,8,7],[.6,9.2,8.4],[.85,8.6,9.6],[.97,7.6,9],[1.06,4,6]],
torso:[[-.1,6.6,10.4],[.0,7.4,11.6],[.12,8,9.6],[.3,7.8,7],[.48,8.4,7.4],[.66,9.8,9.2],[.82,10.2,10],[.94,8,9.4],[1.03,4.6,6.6],[1.1,3,4.4]],
ua:[[-.2,3,3],[-.12,5,5],[.1,6.8,6.8],[.35,5.6,5.8],[.6,5,5.2],[.88,3.8,3.8],[1.0,3,3.2]],
fa:[[-.04,3.6,3.8],[.2,4.6,4.4],[.5,3.8,3.6],[.85,2.5,2.5],[1,2.3,2.5]]};
const at=(pr,t)=>{for(let i=1;i<pr.length;i++)if(t<=pr[i][0]){const[a,b,c]=pr[i-1],[d,e,f]=pr[i],k=(t-a)/(d-a);return[b+(e-b)*k,c+(f-c)*k]}return pr.at(-1).slice(1)};
const FRm={feminine:{torso:.88,ua:.8,fa:.85,thigh:1.02,shank:.93,n:.9},masculine:{torso:1.1,ua:1.17,fa:1.1,thigh:1.03,shank:1.04,n:1.1},neutral:{torso:.97,ua:.95,fa:.96,thigh:1,shank:1,n:1}};
const smooth=(p)=>{const n=p.length,g=i=>p[(i+n)%n];let o='M'+g(0).map(v=>v.toFixed(2)).join(' ');for(let i=0;i<n;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),s=.17;o+='C'+[b[0]+(c[0]-a[0])*s,b[1]+(c[1]-a[1])*s,c[0]-(d[0]-b[0])*s,c[1]-(d[1]-b[1])*s,c[0],c[1]].map(v=>v.toFixed(2)).join(' ')}return o+'Z'};
export const joints=p=>{let j={};
 if(p.ankle){j.ankle=p.ankle;if(p.hip){j.hip=p.hip;j.knee=ik(p.hip,p.ankle,L.thigh,L.shank,1)}else{j.knee=P(j.ankle,p.shank,L.shank);j.hip=P(j.knee,p.thigh,L.thigh)}}
 j.shoulder=P(j.hip,p.torso,L.torso);j.bend=p.bend||0;
 const la=L.ua*(p.fua||1),lf=L.fa*(p.ffa||1);
 if(p.hand){j.hand=p.hand;j.elbow=ik(j.shoulder,p.hand,la,lf,p.es||-1)}else{j.elbow=P(j.shoulder,p.ua,la);j.hand=P(j.elbow,p.fa,lf)}
 j.head=P(j.shoulder,p.neck??p.torso,0);return j};
export const person=(p,hi,form='neutral',t=DARK)=>{const j=joints(p),F=FRm[form];
 const strip=(n,a,b,[t0,t1],[w0,w1],bl)=>{const l=dist(a,b),A=rad(ang(a,b)),u=[Math.cos(A),Math.sin(A)],f=[u[1],-u[0]];const pr=PR[n];const N=9,fr=[],bk=[];for(let i=0;i<=N;i++){const tt=t0+(t1-t0)*i/N,[x,y]=at(pr,tt).map(v=>v*F[n]);const bulge=bl?Math.sin(Math.PI*Math.min(1,Math.max(0,i/N)))**.55:1;const lo=-y,hi=x;const mid=lo+(hi-lo)*(w0+w1)/2,half=(hi-lo)*(w1-w0)/2*bulge;const bow=n==='torso'?(p.bend||0)*Math.sin(Math.PI*Math.max(0,tt)):0;const q=d=>[a[0]+u[0]*l*tt+f[0]*(d+bow),a[1]+u[1]*l*tt+f[1]*(d+bow)];fr.push(q(mid+half));bk.unshift(q(mid-half))}return smooth([...fr,...bk])};
 const seg={shank:[j.ankle,j.knee],thigh:[j.knee,j.hip],torso:[j.hip,j.shoulder],ua:[j.shoulder,j.elbow],fa:[j.elbow,j.hand]};
 const M={quads:['thigh',[.06,.97],[.5,.9],1],hamstrings:['thigh',[.04,.8],[.1,.46],1],calves:['shank',[.42,.97],[.06,.52],1],tibialis:['shank',[.2,.9],[.62,.95],1],abs:['torso',[.06,.62],[.74,.95],1],obliques:['torso',[.1,.5],[.44,.7],1],lower_back:['torso',[.12,.42],[.06,.3],1],lats:['torso',[.26,.9],[.08,.56],1],chest:['torso',[.58,1],[.5,.92],1],traps:['torso',[.8,1.08],[.06,.36],1],biceps:['ua',[.3,.95],[.54,.94],1],triceps:['ua',[.2,.95],[.06,.46],1],delt:['ua',[-.16,.46],[.1,.9],1],forearms:['fa',[.02,.7],[.08,.92],1]};
 const full=n=>`<path d="${strip(n,...seg[n],[PR[n][0][0],PR[n].at(-1)[0]],[0,1])}" fill="${t.base}" stroke="${t.base}" stroke-width="1.6" stroke-linejoin="round"/>`;
 const mus=n=>Object.entries(M).filter(([,v])=>v[0]===n).map(([m,v])=>`<path d="${strip(n,...seg[n],v[1],v[2],v[3])}" fill="${hi[m]?t.lv[hi[m]-1]:t.rest}"/>`).join('');
 const circ=(c,r,col=t.base)=>`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${col}"/>`;
 const na=p.neck??p.torso,n0=P(j.shoulder,p.torso,0),h=P(P(n0,na,20.5),na-90,2.2),nk=P(n0,na,11);
 const head=`<path d="M${n0} L${nk}" stroke="${t.base}" stroke-width="${8.6*F.n}" stroke-linecap="round"/><ellipse cx="${h[0]}" cy="${h[1]}" rx="11.2" ry="8.4" transform="rotate(${na} ${h})" fill="${t.base}"/>`;
 // glutes follow the bisector of torso and thigh
 const gA=(()=>{const a=rad(ang(j.hip,j.shoulder)+90),b=rad(ang(j.knee,j.hip)+90);return Math.atan2(Math.sin(a)+Math.sin(b),Math.cos(a)+Math.cos(b))*180/Math.PI})();
 const gc=P(j.hip,gA,4.2);
 const gl=(r,k,col)=>`<ellipse cx="${gc[0]}" cy="${gc[1]}" rx="${10*r*k}" ry="${13*r*k}" transform="rotate(${gA} ${gc})" fill="${col}"/>`;
 const fd=p.foot??0,hl=P(j.ankle,fd+180,4.5),to=P(j.ankle,fd,15);const dn=q=>P(q,fd-90,4.2);
 const ft=smooth([P(j.ankle,fd+180,4),P(hl,fd-90,3),P(dn(hl),fd-90,.6),P(P(j.ankle,fd,6),fd-90,4.8),P(P(j.ankle,fd,16.5),fd-90,4.8),P(P(j.ankle,fd,18),fd-90,2.6),P(P(j.ankle,fd,12),fd-90,.4),P(P(j.ankle,fd,4),fd+90,2.4)]);
 const r=form==='feminine'?1.05:1;
 const legs=`<path d="${ft}" fill="${t.base}"/>`+full('shank')+full('thigh')+circ(j.knee,5)+mus('shank')+mus('thigh');
 const arm=full('ua')+full('fa')+circ(j.elbow,3.8)+`<ellipse cx="${j.hand[0]}" cy="${j.hand[1]}" rx="4" ry="4" fill="${t.base}"/>`;
 return {j,body:head+full('torso')+mus('torso')+legs+gl(r,1,t.base)+`<path d="${[0].map(()=>{const A=rad(gA),u=[Math.cos(A),Math.sin(A)],v=[-u[1],u[0]],q=(x,y)=>[gc[0]+u[0]*x+v[0]*y,gc[1]+u[1]*x+v[1]*y];return smooth([q(-3.5,10),q(3,10.4),q(7.4,6),q(8.4,0),q(7.4,-6),q(3,-10.4),q(-3.5,-10),q(-5.6,-4),q(-5.8,4)])})}" fill="${hi.glutes?t.lv[hi.glutes-1]:'none'}"/>`,arm:`<g stroke="${t.bg||'#131315'}" stroke-width="5" paint-order="stroke">${arm.replaceAll(/stroke="[^"]*" stroke-width="1.6"/g,'')}</g>`+arm+mus('ua')+mus('fa')}};
