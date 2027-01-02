/* 装束の仕立て: 布を一枚ずつ「面」として裁ち、衿の重なり・広い袖・裾の層・裳のひだ・狩衣の開いた脇を形にする。
   同じ型紙から細かい網目(近景)と粗い網目(遠景)を起こすので、近づいても遠ざかっても姿が変わらない。
   向き: +Z が正面、+X が本人の左。長さはメートル。層の番号は色の表(PAL)の行で、色の組は形を作り直さずに替えられる。 */
var ESTATE_ROBES=(()=>{
  const PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,st=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t);};
  const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)*2-1;};
  const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len:a=>Math.hypot(a[0],a[1],a[2]),
    nrm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];},cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]};
  // 点の列をなめらかに結ぶ
  const curve=(p,t)=>{const m=p.length-1,k=Math.min(m-1,Math.max(0,Math.floor(t*m))),u=t*m-k,a=p[Math.max(0,k-1)],b=p[k],c=p[k+1],d=p[Math.min(m,k+2)];
    return b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(3*b[j]-a[j]-3*c[j]+d[j])*u*u*u));};
  const table=(rows,x)=>{let i=0;while(i<rows.length-2&&x>rows[i+1][0])i++;const a=rows[i],b=rows[i+1],t=cl((x-a[0])/(b[0]-a[0])),p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)];
    return a.slice(1).map((v,j)=>{const w=b[j+1],h=b[0]-a[0],m0=(w-p[j+1])/((b[0]-p[0])||1)*h,m1=(q[j+1]-v)/((q[0]-a[0])||1)*h,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*v+(t3-2*t2+t)*m0+(3*t2-2*t3)*w+(t3-t2)*m1;});};

  /* ---- 布の入れ物 ---- */
  function bolt(fine){
    const P=[],U=[],L=[],C=[],N=[],I=[];let n=0;
    // f(u,v)->[x,y,z]。o: layer, loop(uで輪になる), shade(u,v), lip(端の折り返し: "v1","v0","u0","u1" の組), uv(柄の倍率)
    function sheet(nu,nv,f,o){
      nu=Math.max(o.loop?6:o.minU||1,Math.round(nu*(fine?1:.42)));nv=Math.max(o.minV||1,Math.round(nv*(fine?1:.42)));
      const g=[],w=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)g.push(f(i/nu,j/nv));
      const at=(i,j)=>g[j*w+i],nr=[];
      const du=(i,j)=>o.loop?V.sub(at((i+1)%nu,j),at((i+nu-1)%nu,j)):V.sub(at(Math.min(nu,i+1),j),at(Math.max(0,i-1),j));
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){let a=du(i,j),b=V.sub(at(i,Math.min(nv,j+1)),at(i,Math.max(0,j-1)));let q=V.cross(a,b);if(V.len(q)<1e-10)q=V.cross(du(i,Math.min(nv,Math.max(0,j+(j?-1:1)))),b);nr.push(V.nrm(q));}
      let lu=0,lv=0;const jm=nv>>1,im=nu>>1;for(let i=0;i<nu;i++)lu+=V.len(V.sub(at(i+1,jm),at(i,jm)));for(let j=0;j<nv;j++)lv+=V.len(V.sub(at(im,j+1),at(im,j)));
      const base=n,k=o.uv||1,put=(p,q,u,v,s)=>{P.push(...p);N.push(...q);U.push(u*lu*k+(o.shift||0),v*lv*k);L.push(typeof o.layer==="function"?o.layer(u,v):o.layer);C.push(s);n++;};
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=at(i,j),q=nr[j*w+i];let s=o.shade?o.shade(i/nu,j/nv,p):1;
        // しわの谷を暗く、山を明るく
        const l=o.loop?at((i+nu-1)%nu,j):at(Math.max(0,i-1),j),r=o.loop?at((i+1)%nu,j):at(Math.min(nu,i+1),j);
        if(o.loop||(i&&i<nu)){const m=[(l[0]+r[0])/2-p[0],(l[1]+r[1])/2-p[1],(l[2]+r[2])/2-p[2]],e=V.len(V.sub(r,l))||1;s*=1-(o.fold==null?1.6:o.fold)*cl((m[0]*q[0]+m[1]*q[1]+m[2]*q[2])/e*(o.out||1),-.10,.24);}
        put(p,q,i/nu,j/nv,s);}
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*w+i,b=a+1,c=a+w,d=c+1;I.push(a,b,d,a,d,c);}
      // 端を内へ折り、布の厚みを見せる
      for(const side of o.lip||[]){const T=o.thick||.007,h=side[0]==="v",edge=side[1]==="1",m=h?nu:nv,s0=n;
        for(let i=0;i<=m;i++){const a=h?[i,edge?nv:0]:[edge?nu:0,i],p=at(...a),q=nr[a[1]*w+a[0]],s=C[base+a[1]*w+a[0]],inw=V.nrm(V.sub(h?at(i,edge?nv-1:1):at(edge?nu-1:1,i),p)),O=o.out||1;
          const outw=V.nrm(V.add(V.nrm(V.add([0,0,0],inw,-1)),q,-.4*O));
          P.push(...p);N.push(...outw);U.push(U[(base+a[1]*w+a[0])*2],U[(base+a[1]*w+a[0])*2+1]);L.push(o.lipLayer==null?L[base+a[1]*w+a[0]]:o.lipLayer);C.push(s*1.05);n++;
          P.push(...V.add(V.add(p,o.lipTo?V.nrm(V.sub(o.lipTo,p)):q,o.lipTo?T:-T*O),inw,T*.6));N.push(...outw);U.push(0,0);L.push(o.lipLayer==null?L[base+a[1]*w+a[0]]:o.lipLayer);C.push(s*.72);n++;}
        for(let i=0;i<m;i++){const a=s0+i*2;I.push(a,a+2,a+3,a,a+3,a+1);}}
    }
    const geometry=()=>{
      for(let t=0;t<I.length;t+=3){const [a,b,c]=[I[t],I[t+1],I[t+2]],x=i=>[P[i*3],P[i*3+1],P[i*3+2]],q=V.cross(V.sub(x(b),x(a)),V.sub(x(c),x(a)));if(q[0]*N[a*3]+q[1]*N[a*3+1]+q[2]*N[a*3+2]<0){I[t+1]=c;I[t+2]=b;}}
      const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));
      g.setAttribute("aCloth",new THREE.Float32BufferAttribute(L.flatMap((l,i)=>[l,C[i]]),2));g.setIndex(n>65535?new THREE.Uint32BufferAttribute(I,1):new THREE.Uint16BufferAttribute(I,1));g.computeBoundingSphere();return g;};
    return {sheet,geometry,fine,get tris(){return I.length/3;}};
  }

  /* ---- 体の面: 高さ y と向き a(0=正面、+=本人の左) から、布の乗る点を返す ---- */
  function trunk(rows,o={}){ // rows: [y, 半幅, 前の奥行, 後の奥行, 中心z]
    const f=(a,y,lift=0)=>{const [w,df,db,c]=table(rows,y),s=Math.sin(a),k=Math.cos(a),e=2.35,d=k>0?df:db,r=1/Math.pow(Math.pow(Math.abs(s)/(w+lift),e)+Math.pow(Math.abs(k)/(d+lift),e),1/e);return [s*r,y,c+k*r];};
    f.n=(a,y)=>{const h=.02,p=f(a+h,y),q=f(a-h,y),u=f(a,y+h*.3),v=f(a,y-h*.3);let m=V.nrm(V.cross(V.sub(p,q),V.sub(u,v)));const c=f(a,y);if(m[0]*Math.sin(a)+m[2]*Math.cos(a)<0)m=m.map(x=>-x);return m;};
    return f;
  }
  /* 衿: 首の後ろから肩を越えて前で打ち合う帯。左前身頃を上にする(右前)。 */
  function collars(B,T,o){
    const {neck,cross,low,layers,width}=o;
    const path=(s,t)=>{const k=[[PI,neck],[2.45,neck-.002],[1.75,neck-.010],[1.12,neck-.032],[.52,mix(neck,cross,.56)],[0,cross],[-.24,mix(cross,low,.40)],[o.lowA==null?-.30:o.lowA,low]];const q=curve(k,t);return [q[0]*s,q[1]];};
    // 一枚ずつ打ち合わせて着るので、内の衣の衿は打ち合わせより下では外の衣に隠れる。相手側のいちばん外の衿の下へ入った所で切る
    const edge=y=>{let lo=0,hi=.72;for(let k=0;k<14;k++){const m=(lo+hi)/2;path(1,m)[1]>y?lo=m:hi=m;}return path(1,lo)[0];};
    layers.forEach((lay,i)=>{for(const s of [-1,1]){
      const over=s>0?(i?.0008:.0016):0,off=i*o.step,lift=(layers.length-i)*.0021+over+.002;
      const at=(t,v)=>{const [a,y]=path(s,t),[a2,y2]=path(s,Math.min(1,t+.02)),[a1,y1]=path(s,Math.max(0,t-.02)),p=T(a,y),n=T.n(a,y),d=V.nrm(V.sub(T(a2,y2),T(a1,y1)));let b=V.nrm(V.cross(n,d));if(s>0)b=b.map(x=>-x);
          const spread=mix(.32,1,st(.22,.58,t)),q=(off+(i?-.006:-width)*v+(i?o.step:0)*(1-v))*spread+(i?0:.004);
          return V.add(V.add(p,b,q),n,lift*mix(1.6,1,st(.2,.5,t))+(i?0:.003*Math.sin(PI*v)));};
      let end=i?.70:s>0?1:.80;if(i)for(let t=.3;t<.70;t+=.004){const p=at(t,1);if(p[1]<=cross+.012||Math.atan2(p[0],p[2]+.03)*s<-edge(p[1])-(s>0?.10:.20)){end=t;break;}}
      B.sheet(30,i?1:3,(u,v)=>at(u*end,v),
        {layer:lay,shade:(u,v)=>i?mix(1.04,.80,v):mix(1.02,.94,v),fold:0,minU:14,out:1,uv:1});}});
  }
  /* 袖: 腕の線から布が真下へ垂れる袋。口には下の衣の袖口が層になって見える。
     arm: 肩→肘→手首の点。drop(t): 垂れの長さ。floor(x,z): 布が乗る高さ */
  function sleeve(B,s,o){
    const arm=o.arm,ext=o.ext==null?.035:o.ext,last=V.nrm(V.sub(arm[arm.length-1],arm[arm.length-2])),pts=[...arm,V.add(arm[arm.length-1],[last[0],last[1]*.3,last[2]],ext)];
    const top=t=>curve(pts,t),half=t=>table(o.half,t)[0]+(o.grow||0),drop=t=>table(o.drop,t)[0];
    const ring=(t,q,inset=0,seed=0)=>{ // q: 0 上 → .5 下 → 1 上
      const c=top(t),d=V.sub(top(Math.min(1,t+.03)),top(Math.max(0,t-.03)));let n=V.nrm([d[2],0,-d[0]]);if(n[0]*s<0&&t<.5)n=n.map(x=>-x);if(t>=.5){const d5=V.sub(top(.53),top(.47)),n5=V.nrm([d5[2],0,-d5[0]]),k=n5[0]*s<0?-1:1;if(n[0]*n5[0]*k+n[2]*n5[2]*k<0)n=n.map(x=>-x);}
      const side=q<.5?1:-1,z=1-Math.abs(q*2-1),h0=half(t),h=h0*h0/(h0+inset),D=drop(t)-inset*2,v=st(0,1,z)*.35+z*.65; // z: 0 上 → 1 下
      const wide=h*(Math.sin(Math.min(1,z*3.2)*PI/2))*mix(1,o.thin||.42,st(.35,1,z))*(z>.93?Math.sqrt(cl((1-z)/.07)):1);
      const depth=v*D,ph=t*(o.waves||13)+(o.seed||0)*2.1+noise(t*3+s,z*2+(o.seed||0))*1.5,am=(o.fold||.012)*st(.10,.55,z)*st(0,.12,t+.02);
      let x=side*wide+am*Math.sin(ph)+.5*am*Math.sin(ph*2.3+z*2)+(o.flare||0)*st(.2,1,z)*(o.flareAt?o.flareAt(t):1);
      const p=[c[0]+n[0]*x,c[1]+h*.55*Math.cos(Math.min(1,z*3.2)*PI/2)-h*.2-depth,c[2]+n[2]*x];
      if(o.floor){const f=o.floor(p[0],p[2])+.010+(o.lay||0)-inset*.6;if(p[1]<f){const e=f-p[1];p[1]=f+.006*Math.sin(ph*1.4+z*9)+side*.004;const w=mix(.34,.22,st(.6,1,t))*(o.spread||1);p[0]+=n[0]*e*w;p[2]+=n[2]*e*w;}}
      return p;};
    const t0=o.from||0,t1=o.to||1;
    const heart=new Map(),core=t=>{if(!heart.has(t)){const m=[0,0,0];for(let i=0;i<12;i++)ring(t,(i+.5)/12).forEach((x,j)=>m[j]+=x/12);heart.set(t,m);}return heart.get(t);};
    B.sheet(o.nq||34,o.nt||26,(q,v)=>ring(mix(t0,t1,v),q),{layer:o.layer,loop:true,lip:["v1"],lipTo:core(t1),thick:o.lipLayer==null?.007:.003,out:-s*(o.out||1),shade:(q,v,p)=>mix(.80,1,st(0,.2,Math.abs(q-.5)))*mix(.82,1,st(0,.22,v))*(o.dim||1),lipLayer:o.lipLayer});
    // 下の衣の袖口は、同じ口を中心へ少しずつ縮めた輪。奥は暗く閉じる
    const dir=t1<1?V.nrm(V.sub(top(t1),top(t1-.05))):last,lays=o.under||[];
    const mouth=(t,q,k,e)=>{const p=ring(t,q),o2=ring(t,1-q),m=core(t),cx=(p[0]+o2[0])/2,cz=(p[2]+o2[2])/2,w=Math.hypot(p[0]-cx,p[2]-cz),f=k>=1?1:Math.min(.85,k*.060/(w+1e-5)+k*.3);return [mix(p[0],cx,f)+dir[0]*e,mix(p[1],m[1],k*.6)+dir[1]*e,mix(p[2],cz,f)+dir[2]*e];}; // 左右の壁の中ほどへ寄せる
    lays.forEach((lay,i)=>{const e=(i+1)*o.step;B.sheet(o.nq||34,3,(q,v)=>mouth(t1-.04*(1-v),q,.07+.032*(i+1),e*v),{layer:lay,loop:true,out:-s,minV:1,lip:B.fine?["v1"]:[],thick:.004,lipTo:V.add(core(t1),dir,e),shade:(q,v)=>mix(.5,1,v)*mix(.86,1,Math.abs(q-.5)*2),fold:.6});});
    if(t1===1)B.sheet(o.nq||34,3,(q,v)=>mouth(t1-.14*v,q,mix(.10+.032*lays.length,v>.9?1:.34,v),lays.length*o.step*(1-v)),{layer:lays.length?lays[lays.length-1]:o.layer,loop:true,minV:2,shade:(q,v)=>mix(.62,.26,v),fold:0});
    return {end:t=>ring(1,t),ring,last};
  }
  const strap=(B,pts,w,layer,o={})=>B.sheet(o.n||22,1,(u,v)=>{const p=curve(pts,u),d=V.nrm(V.sub(curve(pts,Math.min(1,u+.02)),curve(pts,Math.max(0,u-.02)))),n=o.up?o.up(p,u):[0,1,0],b=V.nrm(V.cross(d,n)),W=typeof w==="function"?w(u):w;return V.add(p,b,(v-.5)*W);},{layer,fold:0,minU:o.min||6,shade:o.shade,lip:o.lip});
  const knob=(B,c,r,layer,o={})=>{const [a,b,d]=Array.isArray(r)?r:[r,r,r];B.sheet(o.nu||12,o.nv||8,(u,v)=>{const f=u*2*PI,e=(v-.5)*PI;let p=[Math.cos(e)*Math.sin(f)*a,Math.sin(e)*b,Math.cos(e)*Math.cos(f)*d];if(o.m)p=o.m(p);return V.add(c,p);},{layer,loop:true,fold:0,minV:4,shade:o.shade});};

  /* ---- 座った姿の裾: 腰から床へ広がる布 ---- */
  function lapField(o){ // 膝と腿の盛り上がり。高さだけの場
    const caps=o.caps;return (x,z)=>{let s=0;for(const c of caps){const dx=c.b[0]-c.a[0],dz=c.b[2]-c.a[2],l=dx*dx+dz*dz||1e-6,t=cl(((x-c.a[0])*dx+(z-c.a[2])*dz)/l),ex=x-c.a[0]-dx*t,ez=z-c.a[2]-dz*t,h=(mix(c.a[1],c.b[1],t)+c.r)/Math.pow(1+(ex*ex+ez*ez)/(c.w*c.w),1.5);s+=Math.pow(h,5);}return Math.pow(s,.2);};
  }
  function skirts(B,H,o){ // layers: 外から内へ
    const {rx,front,back,cz,layers,step}=o,L=layers.length;
    const R=(a,i)=>{const s=Math.sin(a),k=Math.cos(a),d=k>0?front:back,w=1+.030*Math.sin(a*7+o.seed)+.022*noise(a*2.6+o.seed,3.1);return w/Math.sqrt(s*s/(rx*rx)+k*k/(d*d))+i*step;};
    const place=(a,r,i)=>{const q=R(a,i),x=Math.sin(a)*q*r,z=cz+Math.cos(a)*q*r,out=st(.42,.95,r);
      const f=o.fold*st(.18,.7,r)*(Math.sin(a*13+noise(a*2.3,r*1.6+o.seed)*2.4)+.45*Math.sin(a*27+noise(a*4,r*3)*3))*(1-.45*st(.9,1,r));
      return [x,Math.max(H(x,z),0)*(1-.0*out)+(L-i)*.0042+.004+Math.max(0,f+o.fold*.6)*mix(1,.65,out),z];};
    const gap=(r,i)=>Math.max(.004,(o.open||0)*(.10+1.05*r*r)+.012-i*step*.85);
    const span=(u,r,i)=>{if(!o.open)return u*2*PI;const q=R(.1,i)*r+.001,e=Math.asin(cl(gap(r,i)/q,0,.95));return e+u*(2*PI-2*e);};
    const pt=(u,r,i)=>place(span(u,r,i),r,i);
    B.sheet(o.nu||96,o.nr||22,(u,v)=>pt(u,mix(o.r0||.16,1,Math.pow(v,.9)),0),{layer:layers[0],lip:o.open?["v1","u0","u1"]:["v1"],loop:!o.open,out:-1,shade:(u,v,p)=>mix(.62,1,st(0,.34,v))});
    for(let i=1;i<L;i++){const d=(u,v)=>mix(.55,1.03,st(0,.7,v));
      B.sheet(o.nu||96,1,(u,v)=>pt(u,mix(1-step*1.7/(rx+i*step),1,v),i),{layer:layers[i],loop:!o.open,shade:d,lip:B.fine?["v1"]:[],thick:.004,out:-1,fold:.5});
      if(o.open)for(const e of [0,1])B.sheet(3,22,(u,v)=>{const r=mix(o.r0||.16,1,Math.pow(v,.9)),w=st(.16,.44,r)*Math.min(.06,step*1.7/(2*PI*front*Math.max(.3,r)));return pt(e?1-u*w:u*w,r,i);},{layer:layers[i],shade:(u,v)=>mix(1.03,.6,u),fold:0,minV:7,out:e?1:-1,lip:B.fine?["u0"]:[],thick:.004});}
    return {pt,R};
  }
  const under=(B,H,o)=>B.sheet(26,14,(u,v)=>{const a=(u-.5)*o.arc,r=mix(.12,1,v)*o.r,x=Math.sin(a)*r,z=o.cz+Math.cos(a)*r;return [x,Math.max(.004,H(x,z)-.004+.007*Math.sin(x*70+noise(x*9,z*6)*2)*st(.1,.4,v)),z];},{layer:o.layer,out:-1,shade:(u,v)=>mix(.6,1,v)});

  /* ---- 髪: 背を伝って床へ引く垂髪。束の筋と先細り ---- */
  function hairBolt(fine,pts,o){
    const B=bolt(fine),nr=(u)=>{const d=V.sub(curve(pts,Math.min(1,u+.03)),curve(pts,Math.max(0,u-.03)));return V.nrm([0,-d[2]*-1*-1,d[1]*-1]);};
    const lock=(dx,k,len,sd)=>B.sheet(16,34,(u,v)=>{const t=v*len,p=curve(pts,t),d=V.nrm(V.sub(curve(pts,Math.min(1,t+.02)),curve(pts,Math.max(0,t-.02)))),n=V.nrm([0,-d[2],d[1]]),up=n[2]>0&&Math.abs(d[1])>.5?n.map(x=>-x):n[1]<0?n.map(x=>-x):n,a=u*2*PI;
        const W=o.width(t)*k*(1-.72*st(.70,1,v)),TH=o.thick(t)*(1-.90*st(.55,1,v)),wob=.010*Math.sin(t*9+sd)*st(.45,1,t);
        const x=Math.cos(a)*W+dx*o.width(t)*(1+.5*st(.6,1,t))+wob,y=Math.sin(a)*TH+(Math.sin(a)>0?.0016*Math.sin(u*70+sd)+.0010*Math.sin(u*151+sd):0);return [p[0]+x,p[1]+up[1]*(y+TH*.9),p[2]+up[2]*(y+TH*.9)];},
      {layer:0,loop:true,fold:1.2,out:-1,minV:12,shade:(u,v)=>1});
    lock(0,1,.96,0);lock(-.52,.46,1,2.1);lock(.50,.50,.985,4.4);
    const g=B.geometry(),uv=g.attributes.uv,c=g.attributes.aCloth,col=new Float32Array(uv.count*3);let m=0;for(let i=0;i<uv.count;i++)m=Math.max(m,uv.getY(i));
    for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getX(i)*2.2,1-uv.getY(i)/m*.98);const s=cl(c.getY(i),.45,1.15);col[i*3]=col[i*3+1]=col[i*3+2]=s;}g.setAttribute("color",new THREE.BufferAttribute(col,3));g.deleteAttribute("aCloth");return g;
  }

  return {bolt,trunk,collars,sleeve,skirts,lapField,under,strap,knob,hairBolt,curve,table,noise,mix,st,cl,V,PI};
})();
