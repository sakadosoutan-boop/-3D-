/* 鬼: 前かがみの大きな体、金棒を右肩に担ぐ。虎皮の腰布と金棒は後世の絵の型で、ゲームの演出。 */
module.exports=K=>{
  const {ell,cap,strand,bez,taper,both,box,torus,fn,fade,mix,fbm,noise,hash,hex,clamp}=K;
  const SK=0x8c2c1d,SK2=0x9e3a26,DK=0x6e2018,B={hip:0,chest:1,head:2,aL:3,fL:4,aR:5,fR:6,tL:7,sL:8,tR:9,sR:10};
  const sk=(bone,col=SK)=>({bone,col,gloss:.42});
  const el={1:[.80,1.52,-.02],[-1]:[-.80,1.46,-.12]},wr={1:[.66,1.70,.34],[-1]:[-.84,1.02,.10]},sh=s=>[s*.50,1.98,-.02];
  const body=[
    ell([0,1.16,-.01],[.36,.24,.27],0,sk(B.hip)),ell([0,1.36,.06],[.35,.27,.28],0,sk(B.hip,SK2)),ell([0,1.72,-.02],[.44,.38,.29],[.18,0,0],sk(B.chest)),
    ell([0,2.00,-.10],[.40,.20,.22],0,sk(B.chest)),cap([0,2.02,-.02],[0,2.24,.12],.19,.17,sk(B.chest)),
    // 腹のしわと、へその上の肉
    ...[1.50,1.38,1.26].flatMap((y,i)=>both(s=>[ell([s*.10,y,.285-i*.004],[.108,.058,.060],0,{...sk(i<1?B.chest:B.hip,SK2),k:.018})])),
    ...both(s=>[
      ell([s*.205,1.83,.205],[.225,.155,.10],[-.15,s*.35,s*.12],{...sk(B.chest,SK2),k:.045}), // 胸
      ell([s*.30,1.55,.08],[.10,.20,.17],[0,0,s*.10],{...sk(B.chest),k:.06}),cap([s*.36,1.66,.10],[s*.26,1.46,.20],.055,.035,{...sk(B.chest),k:.03}),cap([s*.355,1.56,.10],[s*.27,1.38,.19],.050,.03,{...sk(B.chest),k:.03}),
      cap([s*.10,2.24,.02],[s*.46,2.04,-.06],.12,.13,{...sk(B.chest),k:.08}), // 肩へ張る首の筋
      ell([s*.27,1.86,-.24],[.18,.21,.09],[0,-s*.3,0],{...sk(B.chest),k:.05}),ell([s*.20,1.58,-.23],[.14,.20,.08],[0,-s*.2,0],{...sk(B.chest),k:.05}),
      cap([s*.03,2.16,.17],[s*.17,2.0,.18],.035,.03,{...sk(B.chest),k:.03})])
  ];
  const arm=s=>{const a=s>0?B.aR:B.aL,f=s>0?B.fR:B.fL,S=sh(s),E=el[s],W=wr[s],m=(p,q,t)=>[0,1,2].map(i=>mix(p[i],q[i],t)),add=(p,q)=>p.map((v,i)=>v+q[i]);
    return [ell(add(S,[s*.05,.0,.01]),[.20,.21,.20],[0,0,s*.3],{...sk(a,SK2),k:.05}),cap(S,E,.135,.115,sk(a)),ell(add(m(S,E,.52),s>0?[-.02,.02,.085]:[s*-.01,0,.08]),[.095,.19,.10],[s>0?.15:.1,0,s*.45],{...sk(a,SK2),k:.03}),ell(add(m(S,E,.5),[s*.05,0,-.085]),[.09,.20,.09],[0,0,s*.45],{...sk(a),k:.03}),
      cap(E,W,.125,.082,sk(f)),ell(add(m(E,W,.30),s>0?[.05,-.01,-.01]:[s*.045,0,.03]),[.105,.13,.11],[0,0,0],{...sk(f,SK2),k:.04}),ell(E,[.10,.10,.11],0,{...sk(a),k:.05})];};
  const leg=s=>{const t=s>0?B.tR:B.tL,b=s>0?B.sR:B.sL;return [
    cap([s*.20,1.10,0],[s*.33,.64,.10],.215,.145,sk(t)),ell([s*.27,.90,.11],[.13,.23,.12],[-.2,0,s*.2],{...sk(t,SK2),k:.05}),ell([s*.33,.63,.155],[.095,.095,.075],0,{...sk(t,SK2),k:.05}),
    cap([s*.33,.62,.09],[s*.36,.15,-.02],.125,.080,sk(b)),ell([s*.355,.43,-.03],[.115,.18,.115],0,{...sk(b,SK2),k:.05}),
    cap([s*.36,.10,-.06],[s*.39,.075,.20],.095,.085,{...sk(b),k:.06}),...[-1,0,1].flatMap(i=>[cap([s*.39+i*.065,.07,.20],[s*.40+i*.082,.05,.315],.052,.044,{...sk(b),k:.025})])];};
  const hand=s=>{const f=s>0?B.fR:B.fL,W=wr[s];
    if(s<0){const o=sk(f,SK2);return [ell([-.845,.90,.13],[.075,.115,.10],[.1,0,.05],{...o,k:.05}),...[0,1,2,3].flatMap(i=>{const z=.05+i*.052;return [cap([-.86,.83,z],[-.885,.735,z+.02],.036,.034,{...o,k:.018}),cap([-.885,.735,z+.02],[-.845,.655,z+.03],.034,.027,{...o,k:.012})];}),cap([-.80,.90,.20],[-.765,.80,.245],.040,.036,{...o,k:.02}),cap([-.765,.80,.245],[-.785,.725,.24],.036,.028,{...o,k:.012})];}
    // 金棒を握る拳
    const o=sk(f,SK2),q=[.625,1.80,.44];return [ell(q,[.105,.105,.105],0,{...o,k:.05}),cap(W,q,.085,.095,{...o,k:.05}),...[0,1,2,3].flatMap(i=>{const y=q[1]-.085+i*.054,z=q[2]+.03-i*.026;return [cap([q[0]+.085,y,z+.055],[q[0]-.02,y,z+.105],.036,.036,{...o,k:.014}),cap([q[0]-.02,y,z+.105],[q[0]-.095,y,z+.05],.036,.030,{...o,k:.012})];}),cap([q[0]-.08,q[1]+.02,q[2]-.02],[q[0]-.03,q[1]+.115,q[2]+.06],.040,.032,{...o,k:.02})];};
  const H=[0,2.40,.27],hd=(x,y,z)=>[H[0]+x,H[1]+y,H[2]+z],h=(c=SK,k=.03)=>({bone:B.head,col:c,gloss:.45,k});
  const headAdd=[ell(hd(0,.05,-.05),[.245,.255,.255],0,h()),ell(hd(0,-.13,.045),[.205,.165,.19],0,h(SK,.06)),cap(hd(0,-.05,-.14),[0,2.16,.06],.17,.17,h(SK,.08)),
    ...both(s=>[
      cap(hd(s*.035,.085,.215),hd(s*.175,.135,.150),.052,.042,h(SK2,.03)), // 眉の隆起
      ell(hd(s*.150,-.030,.150),[.075,.058,.062],[0,s*.4,s*.3],h(SK2,.035)), // 頬骨
      cap(hd(s*.055,-.035,.225),hd(s*.135,-.115,.185),.026,.022,h(SK2,.025)), // 鼻から口角への溝の肉
      ell(hd(s*.058,-.022,.252),[.040,.034,.040],0,h(SK2,.02)), // 小鼻
      ell(hd(s*.205,-.150,.02),[.07,.10,.11],0,h(SK,.05)), // 顎のえら
      cap(hd(s*.235,-.01,-.03),hd(s*.375,.075,-.085),.050,.012,h(SK,.03)),ell(hd(s*.27,.0,-.045),[.055,.075,.030],[0,s*.5,-s*.5],h(SK2,.03)), // 耳
      ell(hd(s*.090,.040,.180),[.050,.034,.034],0,h(SK2,.02))]), // まぶた
    cap(hd(0,.075,.215),hd(0,-.005,.285),.030,.045,h(SK2,.025)),ell(hd(0,-.012,.282),[.046,.036,.036],0,h(SK2,.02)), // 鼻
    ...[0,1].flatMap(i=>both(s=>[cap(hd(0,.150+i*.042,.198-i*.014),hd(s*.115,.170+i*.046,.165-i*.012),.016,.010,h(SK2,.02))])), // 額のしわ
    torusLip()];
  function torusLip(){const c=hd(0,-.125,.165);return fn((x,y,z)=>{const u=(x-c[0]),v=(y-c[1]),w=z-c[2]+u*u*2.6+v*v*1.2,R=Math.hypot(u/1.75,v)-.072;return Math.hypot(R*1.15,w)-.026;},c,.20,h(0x7a2a20,.025));}
  const headCut=[ell(hd(0,-.125,.185),[.118,.062,.12],0,{col:0x2a0706,gloss:.6,k:.012,edge:.016}),...both(s=>[ell(hd(s*.090,.038,.226),[.041,.024,.045],[0,s*.35,s*.28],{col:0x1a0504,gloss:.4,k:.008,edge:.010}),ell(hd(s*.040,-.034,.292),[.016,.013,.022],0,{col:0x1a0504,k:.006,edge:.006})])];
  const skinPaint=(p,n,o)=>{const [x,y,z]=p,m=fbm(x*7,y*7,z*7,3),v=fbm(x*22+4,y*22,z*22,2);const back=fade(.1,-.7,n[2])*.35+fade(.2,1,n[1])*.12;const d=mix(1.05,.42,clamp(back+m*.75+.10));for(let i=0;i<3;i++)o.c[i]*=d*(1+v*.30);
    const vein=1-Math.abs(fbm(x*5+9,y*5,z*5,2))*16;if(vein>0&&z>-.1){o.c[0]*=1-vein*.30;o.c[1]*=1-vein*.18;}o.gloss=clamp(o.gloss+v*.14+m*.08);};
  const horn=s=>strand(bez(hd(s*.115,.225,.075),hd(s*.19,.36,.13),hd(s*.27,.46,.05),hd(s*.215,.63,.07),7),[.062,.060,.054,.047,.039,.030,.020,.008],{bone:B.head,col:0xcdb98e,gloss:.55,k:.01});
  const curveTooth=(x,up,len,r)=>{const a=x/.118,z=.262-x*x*3.6,y0=up?-.076+a*a*-.010:-.176+a*a*.012;return cap(hd(x,y0,z-.012),hd(x*.98,y0+(up?-len:len),z+.006),r,r*.25,{bone:B.head,col:0xe4d6b0,gloss:.65,k:.002});};
  const teeth=[-.075,-.045,-.015,.015,.045,.075].flatMap(x=>[curveTooth(x,1,.030,.0155),curveTooth(x,0,.026,.0145)]);
  teeth.push(...both(s=>[...strand(bez(hd(s*.098,-.170,.235),hd(s*.108,-.12,.275),hd(s*.112,-.075,.275),hd(s*.106,-.020,.262),4),[.024,.022,.017,.011,.004],{bone:B.head,col:0xe9dcb8,gloss:.65,k:.006}),...strand(bez(hd(s*.078,-.075,.25),hd(s*.082,-.11,.268),hd(s*.080,-.13,.262),hd(s*.076,-.155,.252),3),[.019,.016,.010,.003],{bone:B.head,col:0xe9dcb8,gloss:.65,k:.006})]));
  const tongue=[ell(hd(0,-.160,.175),[.070,.018,.075],[-.15,0,0],{bone:B.head,col:0x8c2a2c,gloss:.8})];
  const eyes=both(s=>[ell(hd(s*.090,.036,.192),.034,0,{bone:B.head,col:0xf2b52c,gloss:.9,glow:.75})]);
  const eyePaint=(p,n,o)=>{const s=p[0]>0?1:-1,x=p[0]-H[0]-s*.088,y=p[1]-H[1]-.036,z=p[2]-H[2]-.192,r=Math.hypot(x,y);if(z>0){if(r<.0085){o.c=[.005,.003,.002];o.glow=0;o.gloss=1;}else if(r<.019){const t=fade(.0085,.019,r);o.c=[mix(1,.75,t),mix(.55,.18,t),mix(.05,.01,t)];o.glow=.85;}else{o.c=[.55,.36,.12];o.glow=.30;}}};
  // 髪: 額の生え際から後ろへ逆立つ房。頬と顎のひげも同じ房で作る
  const hair=[];const HR=0x2a1512;
  for(let i=0;i<74;i++){const u=i/74,a=(hash(i)*2-1)*2.75,e=mix(.18,1.15,hash(i+50)),front=Math.cos(a)>.25;if(front&&e<.72)continue;const R=.245,sx=Math.sin(a)*Math.cos(e)*R,sy=.05+Math.sin(e)*R*1.02,sz=-.05+Math.cos(a)*Math.cos(e)*R*(front?.9:1),L=mix(.24,.46,hash(i+9))*(front?.8:1),dx=Math.sin(a)*Math.cos(e),dy=Math.sin(e),dz=Math.cos(a)*Math.cos(e);
    const c1=hd(sx+dx*L*.35,sy+dy*L*.4,sz+dz*L*.25-.02),c2=hd(sx+dx*L*.6,sy+dy*L*.5+.05,sz+dz*L*.3-L*.35),c3=hd(sx+dx*L*.72+(hash(i+3)-.5)*.1,sy+dy*L*.5+mix(-.12,.16,hash(i+7)),sz+dz*L*.2-L*.75);
    hair.push(...strand(bez(hd(sx*.93,sy*.95,sz),c1,c2,c3,4),[.052,.050,.040,.024,.005],{bone:B.head,col:i%4?HR:0x4a1c14,gloss:.5,k:.012,flexFrom:.02,flexTo:.5}));}
  const beard=[];for(let i=0;i<34;i++){const a=mix(-1.5,1.5,(i+.5)/34),low=Math.abs(a)<.75,L=mix(.12,.20,hash(i+77))*(low?1.15:1),x=Math.sin(a)*.20,z=Math.cos(a)*.165+.035,y=low?-.245+Math.abs(a)*.03:-.16+(Math.abs(a)-.75)*.16;
    beard.push(...strand(bez(hd(x*.95,y,z*.95),hd(x*1.15,y-.03,z*1.15),hd(x*1.35,y-L*.6,z*1.2),hd(x*1.45+(hash(i)-.5)*.05,y-L,z*1.05+.02),3),[.030,.028,.018,.004],{bone:B.head,col:i%3?HR:0x4a1c14,gloss:.45,k:.010,flexFrom:.02,flexTo:.4}));}
  for(const s of [1,-1])for(let i=0;i<5;i++)beard.push(...strand(bez(hd(s*(.05+i*.022),.110+i*.012,.262-i*.017),hd(s*(.07+i*.025),.145+i*.012,.272-i*.017),hd(s*(.10+i*.028),.170+i*.014,.25-i*.02),hd(s*(.13+i*.032),.20+i*.012,.215-i*.02),3),[.018,.018,.013,.004],{bone:B.head,col:HR,gloss:.4,k:.01}));
  // 腰布: 虎皮を巻き、ふちは不ぞろい
  const cloth=fn((x,y,z)=>{const a=Math.atan2(x,z),t=clamp((1.24-y)/.52),rx=mix(.375,.475,t)+.018*Math.sin(a*9+t*2)*t+.012*Math.sin(a*4+1),rz=mix(.305,.375,t)+.018*Math.sin(a*9+t*2)*t,r=Math.hypot(x/rx,(z-.01)/rz),d=(r-1)*Math.min(rx,rz),low=.70+.055*Math.sin(a*5+.7)+.035*Math.sin(a*11);return Math.max(Math.abs(d)-.020,y-1.25,(low-y)*.8);},[0,.97,0],.60,{bone:0,col:0xc58a33,gloss:.12,flex:0});
  const clothPaint=(p,n,o)=>{const [x,y,z]=p,a=Math.atan2(x,z),w=fbm(x*6,y*6,z*6,2),s=Math.sin(y*46+w*9+Math.sin(a*3)*2.2),g=fade(.35,.75,s+fbm(a*2.2,y*9,3,2)*1.4);const f=noise(a*60,y*22,1)*.12;o.c=hex(0xc58a33).map((v,i)=>mix(v,[.035,.018,.010][i],g)*(1+f)*mix(.72,1,fade(.66,.95,y)));if(n[0]*x+n[2]*z<0)o.c=o.c.map(v=>v*.3);o.flex=fade(1.0,.65,y)*.35;};
  const legsBone=(x,y,z)=>0;
  const rope=[];for(let i=0;i<46;i++){const a=i/46*Math.PI*2,b=(i+1)/46*Math.PI*2,q=t=>[Math.sin(t)*.395,1.235-.02*Math.cos(t),Math.cos(t)*.325+.012];rope.push(cap(q(a),q(b),.036,.036,{bone:0,col:0x8a6a3e,gloss:.15,k:.008}));}
  rope.push(ell([.05,1.20,.35],[.060,.055,.045],0,{bone:0,col:0x8a6a3e,k:.01}),...strand([[.05,1.18,.37],[.09,1.06,.40],[.07,.94,.415]],[.026,.024,.030],{bone:0,col:0x8a6a3e,k:.01,flex:.3}),...strand([[.03,1.18,.37],[-.02,1.08,.40],[-.03,.98,.41]],[.026,.024,.030],{bone:0,col:0x8a6a3e,k:.01,flex:.3}));
  const ropePaint=(p,n,o)=>{const a=Math.atan2(p[0],p[2]),t=Math.sin(a*52+p[1]*70);o.c=o.c.map(v=>v*mix(.45,1.1,fade(-.8,.6,t)));};
  // 腕輪・足輪(鉄)
  const ring=(c,R,r,e,bone)=>[torus(c,R,r,e,{bone,col:0x4c4a49,gloss:.75,k:.004})];
  const aim=(a,b)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);d.forEach((v,i)=>d[i]=v/l);return [Math.atan2(-d[1],Math.hypot(d[2],0)||1e-6),0,0].length&&d;};
  const band=(a,b,t,R,w,bone)=>{const d=aim(a,b),c=[0,1,2].map(i=>mix(a[i],b[i],t));return fn((x,y,z)=>{const q=[x-c[0],y-c[1],z-c[2]],h=q[0]*d[0]+q[1]*d[1]+q[2]*d[2],r=Math.hypot(q[0]-d[0]*h,q[1]-d[1]*h,q[2]-d[2]*h),u=Math.abs(h)-w,v=Math.abs(r-R-.006*Math.cos(h/w*7))-.014;return Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0)-.005;},c,R+w+.02,{bone,col:0x55504c,gloss:.72,k:.003});};
  const iron=[band(el[-1],wr[-1],.72,.103,.075,B.fL),band(el[1],wr[1],.74,.103,.065,B.fR),band([-.33,.62,.09],[-.36,.15,-.02],.80,.108,.045,B.sL),band([.33,.62,.09],[.36,.15,-.02],.80,.108,.045,B.sR)];
  // 金棒: 八角、先太り、環と鋲
  const c0=[.60,1.46,.66],c1=[.72,2.78,-.36],cd=[0,1,2].map(i=>c1[i]-c0[i]),cl=Math.hypot(...cd),D=cd.map(v=>v/cl),U=(()=>{const u=[D[1],-D[0],0],l=Math.hypot(...u);return u.map(v=>v/l);})(),V=[D[1]*U[2]-D[2]*U[1],D[2]*U[0]-D[0]*U[2],D[0]*U[1]-D[1]*U[0]];
  const rad=t=>t<.36?.036:mix(.052,.098,fade(.36,.95,t)),onClub=(t,a,r)=>[0,1,2].map(i=>c0[i]+cd[i]*t+(U[i]*Math.cos(a)+V[i]*Math.sin(a))*r);
  const club=[fn((x,y,z)=>{const q=[x-c0[0],y-c0[1],z-c0[2]],h=q[0]*D[0]+q[1]*D[1]+q[2]*D[2],t=clamp(h/cl),u=q[0]*U[0]+q[1]*U[1]+q[2]*U[2],v=q[0]*V[0]+q[1]*V[1]+q[2]*V[2],a=Math.atan2(v,u),r=Math.hypot(u,v),seg=Math.PI/4,b=((a%seg)+seg)%seg-seg/2,oct=t<.36?r:r*Math.cos(b);return Math.max((oct-rad(t))*.9,-h,h-cl);},[.66,2.12,.15],cl/2+.12,{bone:B.fR,col:0x46433f,gloss:.62,k:.01}),torus(c0,.045,.014,[0,1.2,0],{bone:B.fR,col:0x5a544c,gloss:.7,k:.006})];
  for(const t of [.37,.99])for(let i=0;i<14;i++)club.push(cap(onClub(t,i/14*6.2832,rad(t+.02)+.006),onClub(t,(i+1)/14*6.2832,rad(t+.02)+.006),.018,.018,{bone:B.fR,col:0x6a6258,gloss:.75,k:.004}));
  for(let row=0;row<7;row++)for(let j=0;j<8;j++){if((j+row)%2)continue;const t=.44+row*.082,a=(j+.5)*Math.PI/4,r=rad(t);club.push(cap(onClub(t,a,r-.01),onClub(t,a,r+.042),.024,.003,{bone:B.fR,col:0x8b8378,gloss:.8,k:.006}));}
  const ironPaint=(p,n,o)=>{const m=fbm(p[0]*14,p[1]*14,p[2]*14,3),r=fade(.05,.35,m);o.c=[mix(o.c[0],.12,r*.6),mix(o.c[1],.045,r*.6),mix(o.c[2],.018,r*.6)].map(v=>v*(1+m*.5));o.gloss=clamp(o.gloss-r*.35);};
  const nails=[];const nl=(a,b,r,bone)=>nails.push(cap(a,b,r,r*.2,{bone,col:0x2a211a,gloss:.7,k:.002}));
  for(const s of [1,-1])for(const i of [-1,0,1])nl([s*.40+i*.082,.062,.335],[s*.405+i*.090,.030,.405],.030,s>0?B.sR:B.sL);
  for(let i=0;i<4;i++)nl([-.845,.655,.08+i*.052],[-.800,.585,.095+i*.052],.022,B.fL);nl([-.785,.725,.24],[-.81,.655,.25],.022,B.fL);
  for(let i=0;i<4;i++)nl([.53,1.72+i*.054,.52-i*.026],[.50,1.715+i*.054,.475-i*.026],.022,B.fR);
  const hornPaint=(p,n,o)=>{const y=p[1]-H[1],s=Math.sin(y*150+Math.sin(p[0]*30));o.c=o.c.map((v,i)=>v*mix(.28,1,fade(.22,.50,y))*(1-.22*fade(.2,.9,s)*(1-fade(.45,.6,y))));};
  const hairPaint=(p,n,o)=>{const s=noise(p[0]*70,p[1]*18,p[2]*70);o.c=o.c.map(v=>v*(1+.45*s));};
  return {shade:.05,bones:[['hip',-1,[0,1.12,0]],['chest',0,[0,1.42,-.04]],['head',1,[0,2.20,.08]],['aL',1,sh(-1)],['fL',3,el[-1]],['aR',1,sh(1)],['fR',5,el[1]],['tL',0,[-.20,1.08,0]],['sL',7,[-.33,.63,.09]],['tR',0,[.20,1.08,0]],['sR',9,[.33,.63,.09]]],
    pieces:[
      {vox:.016,k:.055,add:[...body,...arm(1),...arm(-1),...leg(1),...leg(-1),...hand(1),...hand(-1)],paint:skinPaint,tris:[6400,1000],disp:(x,y,z)=>.0022*fbm(x*26,y*26,z*26,2),boneBlend:.04},
      {vox:.0075,k:.03,add:headAdd,cut:headCut,paint:skinPaint,tris:[4600,520],colorBlend:.004},
      {vox:.0065,k:.002,add:[...teeth],tris:[900,90]},{vox:.012,add:tongue,tris:[80,0]},{vox:.005,k:.001,add:eyes,paint:eyePaint,tris:[420,80]},
      {vox:.009,k:.01,add:[...horn(1),...horn(-1)],paint:hornPaint,tris:[700,160],noShade:true},
      {vox:.011,k:.012,add:hair,paint:hairPaint,tris:[4200,520]},{vox:.009,k:.01,add:beard,paint:hairPaint,tris:[2400,240]},
      {vox:.011,k:.01,add:[cloth],paint:clothPaint,tris:[3000,260],colW:1.6},{vox:.011,k:.008,add:rope,paint:ropePaint,tris:[1100,140]},
      {vox:.010,add:iron,paint:ironPaint,tris:[900,120]},{vox:.010,k:.006,add:club,paint:ironPaint,tris:[2200,320]},{vox:.007,k:.002,add:nails,tris:[500,0],noShade:true}]};
};
