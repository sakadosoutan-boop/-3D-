/* 雪女: 白い小袖と袿を重ね、足もとは雪煙に消える。顔は GENJI_HEADS の頭を載せる(src/app/yokai-forms.js)。 */
module.exports=K=>{
  const {ell,cap,strand,bez,both,fn,fade,mix,fbm,noise,hash,hex,clamp}=K;
  const lerpT=(t,v)=>{for(let i=1;i<t.length;i++)if(v<=t[i][0]||i===t.length-1){const a=t[i-1],b=t[i],q=clamp((v-a[0])/(b[0]-a[0])),e=q*q*(3-2*q);return a.slice(1).map((u,j)=>mix(u,b[j+1],mix(q,e,.5)));}};
  // 高さ: [幅, 奥行き, 前後のずれ]
  const T=[[-.02,.46,.44,-.10],[.20,.375,.35,-.065],[.55,.275,.245,-.02],[.90,.205,.165,.0],[1.08,.190,.140,.005],[1.24,.195,.122,.0],[1.33,.155,.098,-.005],[1.395,.085,.075,-.005],[1.45,.050,.050,0]];
  const WH=0xc3cfdf,folds=(a,y)=>{const k=fade(1.05,.15,y);return k*(.020*Math.sin(a*7+Math.sin(y*3)*1.2)+.012*Math.sin(a*13+y*4+1)+.006*Math.sin(a*23+2));};
  const robe=(grow,low,o)=>fn((x,y,z)=>{const [w,d,c]=lerpT(T,y),a=Math.atan2(x,z-c),r=Math.hypot(x/(w+grow),(z-c)/(d+grow));return Math.max((r-1)*Math.min(w,d)*.92-folds(a,y),low-y,y-1.44)*.8;},[0,.70,-.03],.92,o);
  const body=[robe(0,-.02,{bone:0,col:WH,gloss:.35,k:.03})];
  const sleeve=both(s=>{const S=[s*.150,1.285,-.005],E=[s*.275,1.045,.030],W=[s*.215,1.005,.225];return [cap(S,E,.080,.085,{bone:0,col:WH,gloss:.35,k:.05}),cap(E,W,.070,.052,{bone:0,col:WH,gloss:.35,k:.05}),
    // 垂れる袂
    fn((x,y,z)=>{const t=clamp((1.03-y)/.56),cx=s*mix(.262,.300,t),cz=mix(.120,.085,t),h=mix(.110,.150,t),f=.010*Math.sin(z*34+y*5)*t+.006*Math.sin(z*61+1)*t;const u=Math.abs(x-cx-f*1.2)-mix(.050,.026,t),v=Math.abs(z-cz)-h,w=Math.max(.46+.03*Math.sin(z*9)-y,y-1.05);return Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-.014;},[s*.28,.76,.10],.40,{bone:0,col:WH,gloss:.35,flex:0,k:.05})];});
  const paint=(p,n,o)=>{const [x,y,z]=p,a=Math.atan2(x,z),m=fbm(x*4,y*3,z*4,3);let c=hex(0xc9d5e4).map((v,i)=>mix(v,hex(0x8fb0d6)[i],fade(1.0,.0,y)*.62+Math.max(0,m)*.2));
    // 雪の文(六つ花)を散らす
    const u=a*5.2,v=y*9.5,iu=Math.floor(u),iv=Math.floor(v),fx=u-iu-.5+(hash(iu*7+iv*13)-.5)*.4,fy=v-iv-.5+(hash(iu*3+iv*29)-.5)*.4,r=Math.hypot(fx,fy),an=Math.atan2(fy,fx),fl=fade(.30,.26,r/(.72+.28*Math.abs(Math.cos(an*3))));if(hash(iu*17+iv*5)>.45&&y<1.1)c=c.map((q,i)=>mix(q,[.80,.90,1][i],fl*.65));
    const sl=Math.abs(x)>.2&&y<1.0;if(sl){const e=fade(.52,.47,y);c=c.map((q,i)=>mix(q,hex(0x6d8fc4)[i],e*.7));o.flex=fade(.98,.48,y)*.55;}else o.flex=fade(.7,.0,y)*.5;
    if(z>-.02&&y>1.09){const t=Math.pow(clamp((1.445-y)/.36),1/1.5),e=mix(3.1,-.17,Math.pow(t,.62)),q=fade(.02,.10,e-Math.abs(Math.atan2(x,z+.005)));c=c.map((v,i)=>mix(v,hex(0xcdd6e2)[i]*mix(1,.62,fade(.16,.0,e-Math.abs(a))),q));}
    o.c=c;o.glow=.16;o.fade=fade(-.01,.40,y+m*.22+.03*Math.sin(a*9));};
  // 襟: 三枚の重ね
  const collar=[];[[0,0xf3f7fb],[1,0xa9c3e2],[2,0xe9f0f8]].forEach(([i,c])=>both(s=>{const g=i*.013;collar.push(...strand(Array.from({length:15},(_,j)=>{const t=j/14,y=mix(1.445,1.085,Math.pow(t,1.5))-g*1.5*(.3+t),a=s*mix(3.1,s>0?-.34:.02,Math.pow(t,.62)),[w,d,c]=lerpT(T,y),q=.004+(2-i)*.0035+(t<.3?.004:0);return [Math.sin(a)*(w+q),y,c+Math.cos(a)*(d+q)];}),Array(15).fill(.0135),{bone:0,col:c,gloss:.4,glow:.08,k:.004}));return [];}));
  const sash=[fn((x,y,z)=>{const [w,d,c]=lerpT(T,y),r=Math.hypot(x/(w+.012),(z-c)/(d+.012));return Math.max(Math.abs((r-1)*d)-.010,Math.abs(y-1.065)-.040)*.85-.003*Math.sin(y*180);},[0,1.065,0],.24,{bone:0,col:0x7f9dc8,gloss:.5,k:.004})];
  // 手: 袖口から力なく垂れる
  const SKN=0xdfe6ee,hand=both(s=>{const W=[s*.208,1.000,.262];return [ell([W[0],W[1]-.018,W[2]+.018],[.017,.036,.028],[.5,0,0],{bone:0,col:SKN,gloss:.5,k:.012}),...[0,1,2,3].flatMap(i=>{const b=[W[0]+s*(.003-i*.001),W[1]-.040,W[2]+.012+i*.0125],m=[b[0],b[1]-.032,b[2]+.010],e=[b[0]-s*.004,b[1]-.064+Math.abs(i-1.4)*.006,b[2]+.006];return [cap(b,m,.0072,.0064,{bone:0,col:SKN,gloss:.5,k:.005}),cap(m,e,.0064,.0045,{bone:0,col:SKN,gloss:.5,k:.004})];})];});
  // 髪: 背に長く、肩先に細い房
  const HR=0x151a26,back=[fn((x,y,z)=>{const t=clamp((1.70-y)/1.42),w=mix(.098,.165,fade(0,.35,t))*mix(1,.72,fade(.55,1,t)),zc=mix(-.045,-.150,fade(.02,.30,t))-.17*fade(.35,1,t),q=mix(.050,.034,t),g=.0045*Math.sin(x*150+Math.sin(y*6)*1.4)+.0035*Math.sin(x*310+y*3),e=y-(.30+.05*Math.sin(x*40)+.02*Math.sin(x*97));return Math.max(Math.hypot(x/w,(z-zc)/q)*q-q-g,-e*.7,y-1.70)*.8;},[0,.98,-.13],.80,{bone:0,col:HR,gloss:.86,k:.02})];
  const locks=both(s=>[0,1,2,3].flatMap(i=>strand(bez([s*(.082-i*.004),1.665-i*.01,.040-i*.022],[s*(.112+i*.004),1.50,.045-i*.012],[s*(.118+i*.012),1.34,.130-i*.02],[s*(.100+i*.020),1.02-i*.09+hash(i+s)*.05,.165-i*.012],10),[.010,.012,.013,.013,.013,.012,.011,.010,.008,.006,.002],{bone:0,col:HR,gloss:.86,k:.006,flexFrom:.0,flexTo:.42})));
  const hairPaint=(p,n,o)=>{const s=noise(p[0]*160,p[1]*5,p[2]*60);o.c=o.c.map((v,i)=>v*(1+.6*s)+[.004,.008,.018][i]*fade(.5,1,s));if(p[2]<-.05)o.flex=fade(1.1,.3,p[1])*.42;o.fade=fade(.26,.55,p[1]+s*.05);};
  return {shade:.04,pieces:[{vox:.0105,k:.04,add:[...body,...sleeve],paint,tris:[7200,900],colW:.35},{vox:.0055,k:.004,add:collar,tris:[1500,200]},{vox:.007,add:sash,tris:[600,90]},{vox:.0038,k:.005,add:hand,tris:[1100,90]},
    {vox:.0085,k:.02,add:back,paint:hairPaint,tris:[2200,300]},{vox:.0052,k:.006,add:locks,paint:hairPaint,tris:[1800,220]}]};
};
