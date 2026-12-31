/* 提灯お化け: 破れた紙が口になり、舌を垂らす。提灯そのものが後世の道具なので、姿は江戸の絵の型を借りたゲームの演出。 */
module.exports=K=>{
  const {ell,cap,strand,bez,torus,fn,fade,mix,fbm,noise,hex,clamp}=K;
  const R=y=>.285*Math.sqrt(Math.max(.0,1-Math.pow(Math.abs(y)/.56,2.6))),RIB=.0335;
  // 口: 正面が横に裂け、上下の紙がぎざぎざに残る
  const up=a=>.015-.05*Math.pow(Math.abs(a)/1.05,2)+.010*Math.sin(a*23)+.010*Math.abs(((a*3.1+10)%1)-.5),low=a=>-.205+.150*Math.pow(Math.abs(a)/1.05,2.2)+.012*Math.sin(a*19+1);
  const mouth=(x,y,z)=>{const a=Math.atan2(x,z);if(z<-.02)return .2;return Math.max(y-up(a),low(a)-y,(Math.abs(a)-1.05)*.28);};
  const lip=(x,y)=>0;
  const skin=fn((x,y,z)=>{const r=Math.hypot(x,z),rib=.0075*Math.pow(Math.abs(Math.cos(y/RIB*Math.PI/1)),.7),a=Math.atan2(x,z),m=mouth(x,y,z),curl=.020*fade(.055,0,Math.abs(m))*(z>0?1:0);return Math.max(Math.abs(r-R(y)+.0075-rib-curl)-.0105,Math.abs(y)-.425,-m)*.72;},[0,0,0],.55,{bone:0,col:0xd9b67a,gloss:.35,glow:.55});
  const paint=(p,n,o)=>{const [x,y,z]=p,r=Math.hypot(x,z),a=Math.atan2(x,z),inside=(n[0]*x+n[2]*z)<0,rib=Math.abs(Math.cos(y/RIB*Math.PI)),m=fbm(x*9+3,y*9,z*9,3),st=fade(.06,.34,m);
    let c=hex(0xc89a58);c=c.map((v,i)=>v*mix([.30,.18,.10][i],1,fade(.05,.55,rib)));c=c.map((v,i)=>mix(v,hex(0x7a4a22)[i],st*.55+fade(.24,.42,Math.abs(y))*.45));o.glow=mix(.12,.58,fade(.42,.05,Math.abs(y+.05)))*(1-st*.35);
    // 裂け目のふちは焦げる
    const d=mouth(x,y,z),e=z>0?fade(.030,.002,d):0;c=c.map((v,i)=>mix(v,[.05,.018,.010][i],e*.85));o.glow*=1-e*.7;
    if(inside){const q=fade(.40,.0,Math.abs(y+.05));c=[mix(.20,.85,q),mix(.035,.24,q),mix(.008,.03,q)];o.glow=.85;}
    if(!inside){ // 隈取りと、一つ目の縁
      const ex=a*.29,ey=y-.205,q=Math.hypot(ex/.150,ey/.118),ring=fade(.10,.0,Math.abs(q-1))*(z>0?1:0);c=c.map((v,i)=>mix(v,[.035,.012,.010][i],ring*.92));o.glow*=1-ring*.8;
      const brow=fade(.022,.010,Math.abs(ey-.128-.035*Math.cos(ex*9)+Math.abs(ex)*.10))*fade(.19,.15,Math.abs(ex))*(z>0?1:0);c=c.map((v,i)=>mix(v,[.03,.012,.010][i],brow*.9));o.glow*=1-brow*.8;
      for(const s of [1,-1]){const ch=fade(.052,.030,Math.hypot(ex-s*.215,(ey+.165)*1.0));c=c.map((v,i)=>mix(v,hex(0xb03a22)[i],ch*.55));}}
    o.c=c;};
  const EY=[0,.205,.232],eye=[ell(EY,[.128,.098,.070],[-.10,0,0],{bone:0,col:0xf4ead2,gloss:.95,glow:.35})];
  const eyePaint=(p,n,o)=>{const x=p[0]-EY[0]-.004,y=p[1]-EY[1]+.010,r=Math.hypot(x,y);if(p[2]<EY[2])return;if(r<.022){o.c=[.006,.004,.004];o.glow=0;}else if(r<.052){const t=fade(.022,.052,r),k=.75+.25*Math.sin(Math.atan2(y,x)*26);o.c=[mix(.95,.42,t)*k,mix(.52,.10,t)*k,.03];o.glow=.55;}else{const v=fade(.55,.9,Math.abs(noise(x*60+Math.atan2(y,x)*3,y*60,2)))*fade(.05,.12,r);o.c=[.86,.72*(1-v*.8),.56*(1-v*.8)];o.glow=.22;}if(Math.hypot(x-.018,y-.024)<.009){o.c=[1,1,1];o.glow=.9;}o.gloss=1;};
  const lid=[fn((x,y,z)=>{const q=Math.hypot(x/.140,(y-EY[1])/.110,(z-EY[2])/.083);return Math.max(Math.abs(q-1)*.083-.007,EY[1]+.030+Math.abs(x)*.12-x*x*2-y,EY[2]-.02-z);},[EY[0],EY[1]+.05,EY[2]],.17,{bone:0,col:0x8e5a2c,gloss:.3,glow:.25,k:.004})];
  // 歯は裂けた骨(竹ひご)、舌は長く垂れて先が反る
  const teeth=[];for(let i=-4;i<=4;i++){const a=i*.215,r=R(-.02)-.004,y=up(a);teeth.push(cap([Math.sin(a)*r,y+.012,Math.cos(a)*r],[Math.sin(a)*(r+.006),y-(i%2?.040:.058),Math.cos(a)*(r+.006)],.0135,.002,{bone:0,col:0xe8dcb4,gloss:.6,glow:.12,k:.002}));if(Math.abs(i)<4){const b=a+.1,r2=R(low(b));teeth.push(cap([Math.sin(b)*r2,low(b)-.010,Math.cos(b)*r2],[Math.sin(b)*(r2+.004),low(b)+.038,Math.cos(b)*(r2+.004)],.0125,.002,{bone:0,col:0xe8dcb4,gloss:.6,glow:.12,k:.002}));}}
  const path=bez([0,-.10,.02],[0,-.02,.36],[.02,-.30,.40],[.03,-.56,.33],9),path2=bez([.03,-.56,.33],[.035,-.68,.29],[.00,-.76,.33],[-.03,-.735,.40],6).slice(1),T=[...path,...path2],W=[.085,.088,.088,.086,.084,.080,.076,.072,.068,.064,.058,.052,.045,.036,.026,.014];
  const tongue=[];for(let i=0;i<T.length-1;i++)for(const s of [-1,-.5,0,.5,1]){const w=.62;tongue.push(cap([T[i][0]+s*W[i]*w,T[i][1],T[i][2]+Math.abs(s)*.012],[T[i+1][0]+s*W[i+1]*w,T[i+1][1],T[i+1][2]+Math.abs(s)*.012],W[i]*.36,W[i+1]*.36,{bone:0,col:0xa62a2c,gloss:.92,glow:.10,flex:fade(4,15,i),k:.022}));}
  const tonguePaint=(p,n,o)=>{const g=fade(.012,.0,Math.abs(p[0]-.02)),b=noise(p[0]*120,p[1]*120,p[2]*120);o.c=[mix(o.c[0],.16,g*.7)*(1+b*.2),mix(o.c[1],.012,g*.7)*(1+b*.2),mix(o.c[2],.016,g*.7)*(1+b*.2)];};
  const LQ=0x1c1210,rim=(y,r,h)=>fn((x,q,z)=>{const e=Math.hypot(x,z);return Math.max(Math.abs(e-r)-.018,Math.abs(q-y)-h)-.006;},[0,y,0],r+h+.03,{bone:0,col:LQ,gloss:.85,k:.004});
  const lacquer=[rim(.435,.170,.030),rim(.415,.182,.008),rim(-.435,.150,.030),rim(-.415,.166,.008),fn((x,y,z)=>Math.max(Math.hypot(x,z)-.15,Math.abs(y+.452)-.008),[0,-.452,0],.17,{bone:0,col:LQ,gloss:.8}),
    ...(()=>{const q=[];for(let i=0;i<14;i++){const f=t=>[Math.cos(t)*.165,.45+Math.sin(t)*.165,0];q.push(cap(f(i/14*Math.PI),f((i+1)/14*Math.PI),.0085,.0085,{bone:0,col:0x2a2420,gloss:.8,k:.003}));}return q;})(),torus([0,.635,0],.026,.007,0,{bone:0,col:0x7a6238,gloss:.8,k:.003})];
  const lacPaint=(p,n,o)=>{const y=Math.abs(p[1]);if(y>.4&&y<.47&&Math.abs(y-.437)<.007&&Math.hypot(p[0],p[2])>.14){o.c=hex(0x9a7a38);}};
  const tag=[...strand(bez([.15,-.46,.05],[.16,-.52,.06],[.15,-.60,.05],[.17,-.68,.07],5),[.006,.006,.006,.006,.006,.006],{bone:0,col:0x8a2a20,k:.003,flexFrom:.1,flexTo:.6}),...[-1,0,1].map(i=>cap([.17,-.67,.07],[.17+i*.016,-.80,.07+i*.004],.010,.013,{bone:0,col:0x8a2a20,gloss:.2,flex:.7,k:.006}))];
  return {shade:.03,pieces:[
    {vox:.0062,add:[skin],paint,tris:[8200,1100],colW:.9},{vox:.006,k:.002,add:eye,paint:eyePaint,tris:[700,140],colW:1,noShade:true},{vox:.006,k:.004,add:lid,tris:[400,60]},{vox:.0055,k:.002,add:teeth,tris:[700,90]},
    {vox:.008,k:.022,add:tongue,paint:tonguePaint,tris:[1100,200]},{vox:.0065,k:.004,add:lacquer,paint:lacPaint,tris:[1700,220]},{vox:.005,k:.004,add:tag,tris:[300,0],noShade:true}]};
};
