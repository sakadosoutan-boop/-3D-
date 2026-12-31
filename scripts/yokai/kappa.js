/* 河童: 汀にしゃがみ立つ子どもほどの背。頭の皿、くちばし、甲羅、水かき。江戸の絵の型を借りたゲームの演出。 */
module.exports=K=>{
  const {ell,cap,strand,bez,both,box,torus,fn,fade,mix,fbm,noise,hash,hex,clamp}=K;
  const SK=0x4a5c36,SK2=0x66733f,BE=0xa9a062,DK=0x2f4427,B={hip:0,chest:1,head:2,aL:3,fL:4,aR:5,fR:6};
  const sk=(bone,col=SK,k)=>({bone,col,gloss:.72,...(k?{k}:{})});
  const add=[
    ell([0,.43,-.01],[.185,.17,.165],0,sk(0)),ell([0,.60,.0],[.185,.19,.155],[.22,0,0],sk(1)),ell([0,.74,.045],[.135,.10,.115],0,sk(1)),cap([0,.76,.05],[0,.90,.115],.072,.068,sk(1)),
    ...both(s=>{const a=s>0?5:3,f=s>0?6:4,S=[s*.165,.755,.045],E=s>0?[.315,.60,.10]:[-.305,.55,.03],W=s>0?[.285,.675,.285]:[-.275,.36,.155];
      const pd=s>0?[-.10,.55,.83]:[0,-.86,.5],l=Math.hypot(...pd),D=pd.map(v=>v/l),X=s>0?[.95,.10,.02]:[.75,.1,.35],H=W.map((v,i)=>v+D[i]*.055);
      const fing=[-1.2,-.4,.4,1.2].map(q=>{const d=D.map((v,i)=>v+X[i]*q*.56),n=Math.hypot(...d);return d.map(v=>v/n);});
      return [ell(S,[.075,.070,.072],0,sk(a)),cap(S,E,.050,.043,sk(a)),ell(E,.045,0,sk(a)),cap(E,W,.045,.032,sk(f)),ell(E.map((v,i)=>mix(v,W[i],.3)),[.050,.050,.050],0,sk(f)),
        ell(H,[.052,.050,.040],0,sk(f,SK2,.02)),...fing.flatMap(d=>[cap(H,H.map((v,i)=>v+d[i]*.115),.019,.013,sk(f,SK2,.016)),ell(H.map((v,i)=>v+d[i]*.12),.016,0,sk(f,SK2,.01))]),
        // 水かき
        ...[0,1,2].map(i=>{const m=fing[i].map((v,q)=>(v+fing[i+1][q])*.5);return cap(H,H.map((v,q)=>v+m[q]*.088),.018,.007,sk(f,0x7e9148,.030));}),
        cap(H,H.map((v,i)=>v-X[i]*s*.055+D[i]*.045),.017,.012,sk(f,SK2,.014))];}),
    ...both(s=>{const Hp=[s*.105,.37,.0],Kn=[s*.225,.33,.145],An=[s*.165,.085,-.015],F=[s*.215,.035,.085];
      return [ell([s*.11,.36,.02],[.10,.105,.10],0,sk(0)),cap(Hp,Kn,.090,.058,sk(0)),ell(Kn,[.060,.058,.058],0,sk(0,SK2)),cap(Kn,An,.056,.034,sk(0)),ell([s*.20,.22,.055],[.052,.085,.052],[.6,0,0],sk(0)),cap(An,F,.036,.030,sk(0,SK2)),
        ...[-1,-.33,.33,1].flatMap(q=>{const d=[s*.30+q*.42,-.06,.92],l=Math.hypot(...d),T=F.map((v,i)=>v+d[i]/l*.15);T[1]=.018;return [cap(F,T,.022,.014,sk(0,SK2,.018)),ell(T,.018,0,sk(0,SK2,.01))];}),
        ...[-.66,0,.66].map(q=>{const d=[s*.30+q*.42,-.06,.92],l=Math.hypot(...d),T=F.map((v,i)=>v+d[i]/l*.10);T[1]=.014;return cap(F,T,.018,.008,sk(0,0x7e9148,.028));})];})
  ];
  const H=[0,1.0,.165],hd=(x,y,z)=>[x,H[1]+y,H[2]+z],h=(c=SK,k=.025,g=.74)=>({bone:2,col:c,gloss:g,k});
  add.push(ell(hd(0,.01,-.02),[.148,.128,.145],0,h()),ell(hd(0,-.055,.045),[.112,.075,.105],0,h(SK2,.04)),
    ...both(s=>[ell(hd(s*.076,.030,.092),[.052,.050,.046],0,h(SK2,.022)),cap(hd(s*.030,.062,.128),hd(s*.118,.080,.072),.017,.013,h(DK,.018)),ell(hd(s*.098,-.036,.070),[.042,.034,.042],0,h(SK2,.025)),
      ell(hd(s*.150,.0,-.015),[.020,.034,.028],0,h(SK,.02))]));
  const cut=[...both(s=>[ell(hd(s*.080,.028,.137),[.031,.024,.028],[0,s*.35,s*.10],{col:0x10140a,gloss:.8,k:.006,edge:.008})])];
  // くちばし: 上下に分かれ、少し開く
  const BK=0x9a7a34,beak=[fn((x,y,z)=>{const c=hd(0,-.038,.105),u=x-c[0],v=y-c[1],w=z-c[2],t=clamp(w/.175),W=mix(.090,.013,Math.pow(t,1.6)),T=mix(.050,.013,t)*(1-Math.pow(Math.min(1,Math.abs(u)/W),2)*.75),top=.004+T-.016*t*t-(t>.75?(t-.75)*.09:0),bot=-.006-(t>.8?(t-.8)*.13:0)+Math.pow(Math.abs(u)/.08,2)*.012;return Math.max(Math.abs(u)-W,v-top,bot-v,-w-.03,w-.177)*.7;},hd(0,-.038,.18),.16,{bone:2,col:BK,gloss:.8,k:.006}),
    fn((x,y,z)=>{const c=hd(0,-.062,.100),u=x-c[0],w=z-c[2],v=y-c[1]+w*.20,t=clamp(w/.150),W=mix(.080,.015,Math.pow(t,1.6)),top=.004+Math.pow(Math.abs(u)/.08,2)*.012,bot=-.022*(1-t*.6)*(1-Math.pow(Math.min(1,Math.abs(u)/W),2)*.8);return Math.max(Math.abs(u)-W,v-top,bot-v,-w-.03,w-.150)*.7;},hd(0,-.07,.17),.15,{bone:2,col:0x86682c,gloss:.8,k:.006})];
  const beakPaint=(p,n,o)=>{const t=clamp((p[2]-H[2]-.10)/.14),m=noise(p[0]*90,p[1]*90,p[2]*30);o.c=o.c.map((v,i)=>v*mix(.55,1.15,t)*(1+m*.18));for(const s of [1,-1]){const d=Math.hypot(p[0]-s*.018,p[1]-H[1]+.010,(p[2]-H[2]-.190)*.6);if(d<.0065)o.c=[.01,.008,.004];}};
  const mouth=[ell(hd(0,-.056,.115),[.068,.013,.100],[.12,0,0],{bone:2,col:0x6e2224,gloss:.8})];
  const eyes=both(s=>[ell(hd(s*.078,.028,.112),.028,0,{bone:2,col:0xe8c23c,gloss:1,glow:.55})]),eyePaint=(p,n,o)=>{const s=p[0]>0?1:-1,x=p[0]-s*.082,y=p[1]-H[1]-.027,r=Math.hypot(x*1.0,y*.62);if(r<.0068){o.c=[.004,.004,.003];o.glow=0;}else{const t=fade(.007,.022,Math.hypot(x,y));o.c=[mix(.95,.36,t),mix(.66,.24,t),mix(.09,.03,t)];o.glow=mix(.75,.25,t);}o.gloss=1;};
  // 皿と、濡れて垂れる髪
  const dish=[fn((x,y,z)=>{const c=hd(0,.136,-.010),v=y-c[1]+(z-c[2])*.30,r=Math.hypot(x,z-c[2]),e=.116+.004*Math.sin(Math.atan2(x,z-c[2])*8),a=Math.hypot(r-e,v-.010)-.0135,b=Math.max(Math.abs(v+.006-r*r*.9)-.008,r-e);return Math.min(a,b)*.9;},hd(0,.136,-.010),.16,{bone:2,col:0xb9ae86,gloss:.7,k:.004})];
  const water=[fn((x,y,z)=>{const c=hd(0,.143,-.010),v=y-c[1]+(z-c[2])*.30,r=Math.hypot(x,z-c[2]);return Math.max(Math.abs(v)-.005,r-.110);},hd(0,.143,-.010),.13,{bone:2,col:0x3f8ea0,gloss:1,glow:.22})];
  const hair=[];for(let i=0;i<46;i++){const a=i/46*6.2832+hash(i)*.08,front=Math.cos(a)>.55,L=(front?-.005:mix(.11,.19,hash(i+5))),x=Math.sin(a),z=Math.cos(a);
    hair.push(...strand(bez(hd(x*.088,.122,-.025+z*.088),hd(x*.140,.125,-.025+z*.138),hd(x*.172,.085-L*.3,-.02+z*.165),hd(x*(.172+hash(i+2)*.02),.075-L,-.02+z*(.168+hash(i+3)*.02)),4),[.012,.017,.017,.012,.003],{bone:2,col:i%5?0x14180f:0x2b3018,gloss:.85,k:.006,flexFrom:.02,flexTo:.45}));}
  // 甲羅: 六角の甲板。腹は段になった板
  const SC=[0,.60,-.115],up=.22;
  const loc=(x,y,z)=>{const v=y-SC[1],w=z-SC[2],c=Math.cos(up),s=Math.sin(up);return [x,v*c-w*s,v*s+w*c];};
  const cells=[];for(let r=-2;r<=2;r++)for(let q=-1;q<=1;q++)cells.push([(q+(r&1?.5:0))*.158,r*.112]);cells.push([-.237,.112],[-.237,-.112]);
  const cell=(u,v)=>{let a=1e9,b=1e9,k=0;cells.forEach(([x,y],i)=>{const d=Math.hypot(u-x,v-y);if(d<a){b=a;a=d;k=i;}else if(d<b)b=d;});return [a,b-a,k];};
  const shell=[fn((x,y,z)=>{const [u,v,w]=loc(x,y,z),e=Math.hypot(u/.222,v/.262),r=Math.hypot(u/.222,v/.262,w/.165),[a,g]=cell(u,v),rim=fade(.80,.90,e),bump=(1-rim)*(.012*fade(0,.035,g)-.010+.010*fade(.09,.0,a)-.0016*Math.sin(a*230));return Math.max((r-1)*.165-bump,w-.012);},SC,.30,{bone:1,col:0x4a3a22,gloss:.55,k:.01}),
    fn((x,y,z)=>{const [u,v,w]=loc(x,y,z),a=Math.atan2(u/.222,v/.262),r=Math.hypot(u/.222,v/.262),sc=.006*Math.cos(a*22);return Math.hypot((r-1)*.235-sc,(w-.006)*1.1)-.024;},SC,.32,{bone:1,col:0x6a5630,gloss:.55,k:.012})];
  const shellPaint=(p,n,o)=>{const [u,v]=loc(...p),[a,g,k]=cell(u,v),e=Math.hypot(u/.222,v/.262),m=fbm(p[0]*16,p[1]*16,p[2]*16,3);if(e<.86){const t=fade(.0,.022,g);o.c=hex(0x57431f).map((q,i)=>mix(hex(0x1c160c)[i],q*mix(1.35,.75,clamp(a/.09))*(1+m*.5),t));}else o.c=o.c.map(q=>q*(1+m*.5));const mo=fade(.10,.32,m+n[1]*.15);o.c=o.c.map((q,i)=>mix(q,hex(0x3f5526)[i],mo*.65));o.gloss=clamp(.62-mo*.3);};
  const belly=[fn((x,y,z)=>{const t=(y-.56)/.215,W=.118*Math.sqrt(Math.max(.02,1-t*t)),zc=.155+.022*Math.cos(t*1.5)-(t>0?t*t*.045:t*t*.04)-x*x*1.9,seg=.006*Math.abs(Math.sin((y-.35)*52)),d=Math.max(Math.abs(z-zc)-.018-seg,Math.abs(x)-W,Math.abs(y-.56)-.215);return d*.8;},[0,.56,.14],.26,{bone:1,col:BE,gloss:.55,k:.01})];
  const bellyPaint=(p,n,o)=>{const s=Math.abs(Math.sin((p[1]-.35)*52)),m=fbm(p[0]*20,p[1]*20,p[2]*20,2);o.c=o.c.map(v=>v*mix(.38,1,fade(.05,.45,s))*(1+m*.35)*mix(1,.55,fade(.07,.12,Math.abs(p[0]))));};
  const paint=(p,n,o)=>{const [x,y,z]=p,m=fbm(x*13,y*13,z*13,3),v=fbm(x*34,y*34,z*34,2),spot=fade(.12,.26,fbm(x*17+5,y*17,z*17,2));let t=clamp(fade(.2,-.7,n[2])*.35+m*.7+.1);o.c=o.c.map((c,i)=>mix(c*1.12,hex(DK)[i],t)*(1+v*.25));o.c=o.c.map((c,i)=>mix(c,hex(0x25361c)[i],spot*.6));o.gloss=clamp(.70+v*.3);};
  const nails=[];
  return {shade:.028,bones:[['hip',-1,[0,.40,0]],['chest',0,[0,.52,0]],['head',1,[0,.86,.09]],['aL',1,[-.165,.755,.045]],['fL',3,[-.305,.55,.03]],['aR',1,[.165,.755,.045]],['fR',5,[.315,.60,.10]]],
    pieces:[{vox:.0085,k:.035,add,cut,paint,tris:[6800,900],disp:(x,y,z)=>.0022*Math.max(0,noise(x*55,y*55,z*55)),boneBlend:.025},
      {vox:.0042,k:.006,add:beak,paint:beakPaint,tris:[900,110]},{vox:.006,add:mouth,tris:[80,0]},{vox:.004,k:.001,add:eyes,paint:eyePaint,tris:[420,80]},
      {vox:.0052,k:.004,add:dish,tris:[900,130]},{vox:.005,add:water,tris:[200,50]},{vox:.0055,k:.006,add:hair,tris:[2600,300]},
      {vox:.0065,k:.01,add:shell,paint:shellPaint,tris:[3000,330],colW:1},{vox:.0065,k:.01,add:belly,paint:bellyPaint,tris:[1100,140],colW:1}]};
};
