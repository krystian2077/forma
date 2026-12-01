import {figure,DARK,LIGHT} from './body2.mjs';import {shot} from './shot.mjs';
const hiF={chest:2,chest_upper:3,delt_front:2,triceps:1,quads:2,adductors:1,abs:1,biceps:1},hiB={glutes:3,glute_med:2,hamstrings:2,adductors:1,lats:2,rotator:1,traps_mid:1,triceps:1};
const page=(t,bg,b)=>`<body style="margin:0;background:${bg};color:${t===DARK?'#98989F':'#555'};font:500 15px Segoe UI;padding:20px">${b}</body>`;
const row=(t,w,o={})=>['neutral','feminine','masculine'].map(f=>`<div style="display:inline-block;text-align:center;margin-right:26px">${figure({w,t,form:f,hi:hiF,...o})}${figure({w,t,form:f,side:'back',hi:hiB,...o})}<br>${f}</div>`).join('');
shot(page(DARK,'#0B0B0C',row(DARK,240)),'body_dark.png',1660,760);
shot(page(LIGHT,'#FFFFFF',row(LIGHT,240)),'body_light.png',1660,760);
shot(page(DARK,'#0B0B0C',figure({w:400,hi:hiF})+figure({w:400,side:'back',hi:hiB})),'body_400.png',860,1190);
