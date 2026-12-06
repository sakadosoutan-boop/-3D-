/* ============================================================
   再現モード「大鏡 菅原道真の左遷」の人物・道具（OKAGAMI_FIGURES）
   ------------------------------------------------------------
   ■ 人物そのものは徒然草・枕草子と同じ彫刻の人物(TSURE_FIGURES: 頭・手・装束を SDF で彫った写実の人物。
     「鴻門の会」も同じキットを移植している)を使う。ここではそれに足りない物だけを作る。
       makeKanmuri({ryu,scale}) 冠(額・巾子・簪・纓)。人物の頭(userData.head の子)に載せる。正面 +Z
       makeZukin({color}) 出家ののちの道真の頭巾(渡唐天神像に倣う)。同じく頭に載せる
   ■ 道具・景物
       makeUme({height,seed,bloom:"shiro"|"kobai",quality}) 梅の木(花・蕾・東風に散る花びら)
       makeWater({width,depth,color,amp}) 川・海の水面(ゆるい波)
       makeKawabune({length}) 苫屋根の川舟 / makeShigarami({length}) しがらみと水屑
       makeEkika() 明石の駅家(丹塗りの柱・白壁・瓦葺) / makeScroll() 宣命の巻物
   依存: THREE(r128)のみ。失敗時は再現側(saigen-okagami.js)が簡易形状で代替する。
   ============================================================ */
const OKAGAMI_FIGURES=(()=>{
  if(typeof THREE==="undefined")return null;
  const T=THREE,PI=Math.PI;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const lerp=(a,b,u)=>a+(b-a)*u;
  function rng(seed){let s=((seed|0)*2654435761>>>0)||1;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
  function lin(hex){const c=new T.Color(hex);if(c.convertSRGBToLinear)c.convertSRGBToLinear();return c;}
  function M(x,y,z,rx,ry,rz,sx,sy,sz){
    if(sx==null)sx=1;if(sy==null)sy=sx;if(sz==null)sz=sx;
    return new T.Matrix4().compose(new T.Vector3(x||0,y||0,z||0),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),new T.Vector3(sx,sy,sz));
  }
  const hash3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};

  /* ---------- 頂点色つきの形をまとめる ---------- */
  class Builder{
    constructor(){this.p=[];this.n=[];this.c=[];}
    add(geo,col,mat,noise){
      let g=geo.clone();
      if(mat)g.applyMatrix4(mat);
      if(!g.attributes.normal)g.computeVertexNormals();
      if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}
      const P=g.attributes.position.array,N=g.attributes.normal.array;
      const fn=typeof col==="function"?col:null,base=fn?null:lin(col),v=new T.Vector3(),o=new T.Color();
      const sh=noise==null?.05:noise;
      for(let i=0;i<P.length;i+=3){
        this.p.push(P[i],P[i+1],P[i+2]);this.n.push(N[i],N[i+1],N[i+2]);
        if(fn){v.set(P[i],P[i+1],P[i+2]);fn(v,o);}else o.copy(base);
        const k=1-sh*(.5+.5*Math.sin(P[i]*41+P[i+1]*23+P[i+2]*37));
        this.c.push(o.r*k,o.g*k,o.b*k);
      }
      g.dispose();return this;
    }
    get empty(){return !this.p.length;}
    build(){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(this.n,3));
      g.setAttribute("color",new T.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g;}
  }
  function surf(nu,nv,fn){const pos=[],idx=[],o=[0,0,0];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){fn(i/nu,j/nv,o);pos.push(o[0],o[1],o[2]);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d);}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
  function ribbon(pts,ws,up,seg){
    const cur=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2])));
    const U=new T.Vector3(up[0],up[1],up[2]).normalize(),pos=[],idx=[];
    for(let i=0;i<=seg;i++){const t=i/seg,p=cur.getPoint(t),tg=cur.getTangent(t);const s=new T.Vector3().crossVectors(tg,U);if(s.lengthSq()<1e-8)s.set(1,0,0);s.normalize();
      const f=t*(ws.length-1),k=Math.min(ws.length-2,Math.floor(f)),w=lerp(ws[k],ws[k+1],f-k)/2;
      pos.push(p.x-s.x*w,p.y-s.y*w,p.z-s.z*w,p.x+s.x*w,p.y+s.y*w,p.z+s.z*w);
      if(i<seg){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
  const G={sph:new T.SphereGeometry(1,14,10),box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,12),cone:new T.ConeGeometry(1,1,12)};

  /* ============================================================
     梅の木(白梅/紅梅)。花は幹・枝にじかに付く。東風(東→西)に花びらが散る
  ============================================================ */
  function makeUme(opts){
    const o=Object.assign({height:3.6,seed:7,quality:"high",bloom:"shiro",petals:true,windDir:[-1,0,.15]},opts||{});
    const R=rng(o.seed),group=new T.Group();group.name="okagami-ume";
    const bark=new Builder(),twigs=[],res=[];
    const barkC=lin(0x3b3029),barkL=lin(0x6f6a55);
    const barkFn=(v,out)=>{const n=hash3(Math.floor(v.x*30),Math.floor(v.y*30),Math.floor(v.z*30));out.copy(barkC).lerp(barkL,n<.12?.55:n*.15);};
    function seg(a,b,r0,r1){const d=new T.Vector3().subVectors(b,a),L=d.length();if(L<1e-4)return;
      const g=new T.CylinderGeometry(r1,r0,L,7,2,true);g.translate(0,L/2,0);
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
      bark.add(g,barkFn,new T.Matrix4().compose(a,q,new T.Vector3(1,1,1)),.04);g.dispose();
      bark.add(G.sph,barkFn,M(b.x,b.y,b.z,0,0,0,r1,r1,r1),.04);}
    const sc=o.height/3.6;
    function grow(p,dir,len,r,depth){
      const n=depth===0?4:3;let c=p.clone();const d=dir.clone();
      for(let i=0;i<n;i++){
        d.add(new T.Vector3((R()-.5)*.8,(R()-.35)*.45,(R()-.5)*.8)).normalize();
        if(depth===0){d.y=Math.max(d.y,.55);d.normalize();}
        const L=len/n*(.8+R()*.4),nx=c.clone().addScaledVector(d,L),ra=r*(1-i/n*.45),rb=r*(1-(i+1)/n*.45);
        seg(c,nx,ra,rb);
        if(depth>=1)twigs.push([c.clone(),nx.clone(),depth]);
        if(depth<3&&(i>0||depth>0)&&R()<(depth===0?.95:.72)){
          const k=depth===0?2:1;for(let j=0;j<k;j++){const bd=d.clone().add(new T.Vector3((R()-.5)*1.7,R()*.55,(R()-.5)*1.7)).normalize();grow(nx,bd,len*(.52+R()*.16),rb*.62,depth+1);}}
        c=nx;}
      if(depth>=1&&R()<.7){const k=1+(R()<.5?1:0);for(let j=0;j<k;j++){const sd=new T.Vector3((R()-.5)*.35,1,(R()-.5)*.35).normalize();
        const e=c.clone().addScaledVector(sd,(.35+R()*.55)*sc);seg(c,e,.012*sc,.004*sc);twigs.push([c.clone(),e,4]);}}
    }
    grow(new T.Vector3(0,0,0),new T.Vector3(.18,1,.06).normalize(),o.height*.42,.15*sc,0);
    // 根元の張り
    for(let i=0;i<5;i++){const a=i/5*PI*2+R();bark.add(G.cone,barkFn,M(Math.cos(a)*.1*sc,.05*sc,Math.sin(a)*.1*sc,Math.sin(a)*.9,0,-Math.cos(a)*.9,.07*sc,.25*sc,.07*sc),.05);}
    const barkGeo=bark.build();res.push(barkGeo);
    const barkMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0});res.push(barkMat);
    const trunk=new T.Mesh(barkGeo,barkMat);trunk.castShadow=true;trunk.receiveShadow=true;group.add(trunk);
    // 花(5弁)と蕾
    const kobai=o.bloom==="kobai";
    const fb=new Builder(),pr=.011;
    for(let i=0;i<5;i++){const a=i/5*PI*2;const c=new T.CircleGeometry(pr,8);
      fb.add(c,(v,out)=>{const r=Math.hypot(v.x,v.z);out.copy(lin(kobai?0xd8557e:0xfbf7f3)).lerp(lin(kobai?0xb02a55:0xf3d2d6),clamp(1-r/.02,0,1)*.6);},
        M(Math.cos(a)*pr*1.05,.003+.002*Math.sin(a*3),Math.sin(a)*pr*1.05,-PI/2+.25,0,0,1,1,1),0);c.dispose();}
    for(let i=0;i<14;i++){const a=i/14*PI*2;fb.add(G.cyl,0xf0d070,M(Math.cos(a)*.006,.006,Math.sin(a)*.006,Math.cos(a)*.5,0,Math.sin(a)*.5,.0009,.012,.0009),0);}
    fb.add(G.sph,kobai?0x9a2a40:0xc9d48a,M(0,.003,0,0,0,0,.004,.003,.004),0);
    const flowerGeo=fb.build();res.push(flowerGeo);
    const nF=o.quality==="low"?320:o.quality==="medium"?620:1000;
    const fMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:0,side:T.DoubleSide,emissive:lin(kobai?0x3a0a18:0x2a2624),emissiveIntensity:.25});res.push(fMat);
    const flowers=new T.InstancedMesh(flowerGeo,fMat,nF);flowers.castShadow=false;flowers.name="ume-flowers";
    const budGeo=new T.SphereGeometry(.006,6,5);res.push(budGeo);
    const budMat=new T.MeshStandardMaterial({color:lin(kobai?0x8a1f3a:0xb04a5a),roughness:.6});res.push(budMat);
    const nB=Math.round(nF*.35),buds=new T.InstancedMesh(budGeo,budMat,nB);buds.name="ume-buds";
    const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s3=new T.Vector3(),p3=new T.Vector3();
    const tw=twigs.length?twigs:[[new T.Vector3(),new T.Vector3(0,o.height,0),1]];
    const tot=tw.reduce((s,t)=>s+t[0].distanceTo(t[1])*(t[2]>=3?1.4:1),0);
    function placeOnTwig(i,count,mesh,sMin,sMax){let acc=(i+.5)/count*tot;let k=0;
      for(;k<tw.length;k++){const L=tw[k][0].distanceTo(tw[k][1])*(tw[k][2]>=3?1.4:1);if(acc<=L)break;acc-=L;}
      const t=tw[Math.min(k,tw.length-1)];const u=R();p3.copy(t[0]).lerp(t[1],u);
      p3.x+=(R()-.5)*.03;p3.y+=(R()-.3)*.03;p3.z+=(R()-.5)*.03;
      e.set((R()-.5)*1.6,R()*PI*2,(R()-.5)*1.6);q.setFromEuler(e);const s=lerp(sMin,sMax,R())*sc*1.25;s3.set(s,s,s);
      m4.compose(p3,q,s3);mesh.setMatrixAt(i,m4);}
    for(let i=0;i<nF;i++)placeOnTwig(i,nF,flowers,.85,1.25);
    for(let i=0;i<nB;i++)placeOnTwig(i,nB,buds,.7,1.1);
    flowers.instanceMatrix.needsUpdate=true;buds.instanceMatrix.needsUpdate=true;
    const crown=new T.Group();crown.add(flowers);crown.add(buds);group.add(crown);
    // 散る花びら
    const nP=o.quality==="low"?40:90,pGeo=new T.CircleGeometry(.012*sc*1.2,6);res.push(pGeo);
    const pMat=new T.MeshStandardMaterial({color:lin(kobai?0xe06a8e:0xfaf3f2),roughness:.6,side:T.DoubleSide,emissive:lin(0x302826),emissiveIntensity:.3});res.push(pMat);
    const petals=new T.InstancedMesh(pGeo,pMat,nP);petals.name="ume-petals";petals.frustumCulled=false;group.add(petals);
    const PS=[];const box={x:3.2*sc,y:o.height*1.05,z:3.2*sc};
    for(let i=0;i<nP;i++)PS.push({x:(R()-.5)*box.x*2,y:R()*box.y,z:(R()-.5)*box.z*2,r:R()*6,s:.4+R()*.8,w:R()*6});
    let wind=.5,petalOn=!!o.petals;const wd=new T.Vector3(...o.windDir).normalize();petals.visible=petalOn;
    group.userData={flowerCount:nF,
      setWind(v){wind=v;},setPetals(on){petalOn=!!on;petals.visible=petalOn;},
      update(dt,t){dt=Math.min(.05,dt||.016);t=t||0;
        crown.rotation.z=.006*wind*Math.sin(t*1.3);crown.rotation.x=.004*wind*Math.sin(t*1.7+1);
        if(!petalOn)return;
        for(let i=0;i<nP;i++){const P=PS[i];
          P.x+=(wd.x*wind*.9+.15*Math.sin(t*.7+P.w))*dt*P.s;P.z+=(wd.z*wind*.9+.12*Math.cos(t*.6+P.w))*dt*P.s;P.y-=(.22+.1*Math.sin(t*2+P.w))*dt*P.s;P.r+=dt*3*P.s;
          if(P.y<.02||Math.abs(P.x)>box.x*1.6||Math.abs(P.z)>box.z*1.6){P.y=box.y*(.45+R()*.55);P.x=(R()-.5)*box.x*1.2+(-wd.x)*box.x*.5;P.z=(R()-.5)*box.z*1.2;}
          e.set(P.r,P.r*.7,P.r*.3);q.setFromEuler(e);p3.set(P.x,P.y,P.z);s3.set(1,1,1);m4.compose(p3,q,s3);petals.setMatrixAt(i,m4);}
        petals.instanceMatrix.needsUpdate=true;},
      dispose(){res.forEach(r=>{try{r.dispose();}catch(e){}});}};
    return group;
  }

  /* ============================================================
     水面(川・海)。頂点を少し揺らすだけの軽い波
  ============================================================ */
  function makeWater(opts){
    const o=Object.assign({width:200,depth:200,seg:64,color:0x2f4a58,amp:.05,scale:1,roughness:.22,opacity:1},opts||{});
    const g=new T.PlaneGeometry(o.width,o.depth,o.seg,Math.max(8,Math.round(o.seg*o.depth/o.width)));g.rotateX(-PI/2);
    const pos=g.attributes.position,base=pos.array.slice();
    const mat=new T.MeshStandardMaterial({color:lin(o.color),roughness:o.roughness,metalness:.15,transparent:o.opacity<1,opacity:o.opacity});
    const m=new T.Mesh(g,mat);m.receiveShadow=true;m.name="okagami-water";
    let acc=0,frame=0;
    m.userData={update(dt,t){acc=t!=null?t:acc+(dt||0);if((frame++)%2)return;const a=pos.array,k=o.scale;
        for(let i=0;i<a.length;i+=3){const x=base[i],z=base[i+2];a[i+1]=o.amp*(Math.sin(x*.35*k+acc*1.1)+.6*Math.sin(z*.55*k-acc*1.5)+.35*Math.sin((x+z)*1.3*k+acc*2.3));}
        pos.needsUpdate=true;g.computeVertexNormals();},
      setColor(hex){mat.color.copy(lin(hex));},
      dispose(){g.dispose();mat.dispose();}};
    return m;
  }

  /* ============================================================
     川舟(苫屋根)
  ============================================================ */
  function makeKawabune(opts){
    const o=Object.assign({length:6.4,width:1.5},opts||{});const L=o.length,W=o.width;
    const b=new Builder(),wood=0x6a5238,woodD=0x47372a;
    // 船体: 長さ方向(v)と断面(u)の面。船首(+X)は細く反り上がる
    const sec=u=>{const pts=[[-.5,1],[-.42,0],[.42,0],[.5,1]];const f=u*3,k=Math.min(2,Math.floor(f)),w=f-k;return [lerp(pts[k][0],pts[k+1][0],w),lerp(pts[k][1],pts[k+1][1],w)];};
    const hull=surf(12,24,(u,v,out)=>{const x=(v-.5)*L,s=v;const bow=Math.max(0,(s-.7)/.3),stern=Math.max(0,(.12-s)/.12);
      const wid=W*(1-Math.pow(bow,1.6)*.92)*(1-stern*.25),h=.42+bow*bow*.45+stern*.1,c=sec(u);out[0]=x;out[1]=c[1]*h+bow*bow*.25*(1-c[1]);out[2]=c[0]*wid;});
    b.add(hull,(v,out)=>out.copy(lin(v.y>.3?wood:woodD)),null,.06);hull.dispose();
    for(let i=0;i<4;i++)b.add(G.box,woodD,M(-L*.3+i*L*.2,.36,0,0,0,0,.08,.05,W*.9));                       // 梁
    b.add(G.box,0x7a6448,M(0,.1,0,0,0,0,L*.8,.03,W*.78));                                                  // 床板
    const roof=new T.CylinderGeometry(W*.52,W*.52,L*.3,12,1,true,-PI/2,PI);b.add(roof,0xa38a5a,M(-L*.18,.42,0,0,0,PI/2,1,1,1),.12);roof.dispose(); // 苫
    for(let i=0;i<7;i++)b.add(G.box,0x7e6a46,M(-L*.18-L*.14+i*L*.047,.42+W*.52,0,0,0,0,.02,.01,.06));
    const pole=new T.CylinderGeometry(.025,.03,4.2,6);b.add(pole,0x8a7452,M(L*.36,1.4,.3,0,0,.35,1,1,1));pole.dispose(); // 棹
    const g=b.build(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
    const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;const grp=new T.Group();grp.name="okagami-kawabune";grp.add(m);
    grp.userData={deckY:.12,update(dt,t){t=t||0;m.position.y=.04*Math.sin(t*1.1);m.rotation.z=.012*Math.sin(t*.8);m.rotation.x=.01*Math.sin(t*1.3+1);},
      dispose(){g.dispose();mat.dispose();}};
    return grp;
  }
  /* しがらみ(杭に柴を編みつけた堰)と、そこに掛かる水屑 */
  function makeShigarami(opts){
    const o=Object.assign({length:5,seed:5},opts||{});const R=rng(o.seed),b=new Builder(),n=Math.round(o.length/.45);
    for(let i=0;i<=n;i++){const x=-o.length/2+i*o.length/n;b.add(G.cyl,0x5a4630,M(x,.15,0,(R()-.5)*.1,0,(R()-.5)*.1,.035,1.0,.035));}
    for(let k=0;k<4;k++){const y=-.05+k*.11;const g=ribbon([[-o.length/2,y,.02],[-o.length/4,y+.02,-.03],[0,y,.03],[o.length/4,y+.02,-.03],[o.length/2,y,.02]],[.05,.05,.05,.05,.05],[0,0,1],16);b.add(g,0x6d5a3c,null,.1);g.dispose();}
    for(let i=0;i<38;i++){const x=(R()-.5)*o.length*.95,z=-.12-R()*.5;b.add(G.box,R()<.5?0x5c5a3a:0x7a5e3a,M(x,.06,z,0,R()*PI,0,.05+R()*.12,.012,.02+R()*.05),.1);}
    const g=b.build(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});const m=new T.Mesh(g,mat);m.castShadow=true;m.name="okagami-shigarami";
    m.userData={dispose(){g.dispose();mat.dispose();}};return m;
  }

  /* ============================================================
     明石の駅家(播磨の駅家は瓦葺・粉壁(白壁)・丹塗りの柱と伝わる)。3間×2間、南に縁
  ============================================================ */
  function makeEkika(opts){
    const o=Object.assign({bays:3,bay:2.6,depth:2,floorY:.62},opts||{});const B=o.bay,nx=o.bays,nz=o.depth,FL=o.floorY;
    const W=nx*B,D=nz*B,x0=-W/2,z0=-D,b=new Builder();const red=0xa8462e,white=0xece6d8,tile=0x4e4f55,wood=0x7a634a;
    // 基壇と床・縁
    b.add(G.box,0x8f877a,M(0,.12,z0/2+.3,0,0,0,W+2.2,.24,D+2.6),.06);
    b.add(G.box,wood,M(0,FL,z0/2,0,0,0,W+.2,.08,D+.2),.05);
    b.add(G.box,0x8a7254,M(0,FL-.02,.7,0,0,0,W+.4,.06,1.2),.05);
    for(let i=0;i<3;i++)b.add(G.box,0x7a6a58,M(0,.3+i*.12-.1,1.45+.28*(2-i),0,0,0,1.6,.1,.3));        // 階
    // 柱(丹塗り)
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=x0+i*B,z=z0+j*B;b.add(G.cyl,red,M(x,FL+1.4,z,0,0,0,.13,2.8,.13),.03);}
    // 白壁(北・東・西)、南は格子戸の柱間
    b.add(G.box,white,M(0,FL+1.3,z0+.02,0,0,0,W,2.5,.1),.03);
    [-1,1].forEach(s=>b.add(G.box,white,M(s*W/2,FL+1.3,z0/2,0,0,0,.1,2.5,D),.03));
    for(let i=0;i<nx;i++){const cx=x0+(i+.5)*B;if(i===1)continue;b.add(G.box,0x5a4636,M(cx,FL+1.5,-.04,0,0,0,B-.2,2.1,.05),.02);
      for(let k=0;k<9;k++)b.add(G.box,0x3b2e22,M(cx-B/2+.2+k*(B-.4)/8,FL+1.5,.0,0,0,0,.02,2.0,.03),0);}
    b.add(G.box,red,M(0,FL+2.75,0,0,0,0,W+.3,.16,.16));b.add(G.box,red,M(0,FL+2.75,z0,0,0,0,W+.3,.16,.16));
    // 瓦葺の寄棟(瓦の列を色で刻む)
    const yE=FL+2.9,yR=FL+4.4,ov=1.1,ex0=x0-ov,ex1=-x0+ov,ez0=z0-ov,ez1=ov,rz=(ez0+ez1)/2,rx0=ex0+(ez1-ez0)/2*.9,rx1=ex1-(ez1-ez0)/2*.9;
    const tileFn=(v,out)=>{const k=(Math.sin(v.x*11)>0?1:.82)*(Math.sin((v.y)*26)>.6?.8:1);out.copy(lin(tile)).multiplyScalar(k);};
    const quad=(a,b2,c,d)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([...a,...b2,...c,...a,...c,...d],3));return g;};
    const tri=(a,b2,c)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute([...a,...b2,...c],3));return g;};
    [quad([ex0,yE,ez1],[ex1,yE,ez1],[rx1,yR,rz],[rx0,yR,rz]),quad([ex1,yE,ez0],[ex0,yE,ez0],[rx0,yR,rz],[rx1,yR,rz]),
     tri([ex0,yE,ez0],[ex0,yE,ez1],[rx0,yR,rz]),tri([ex1,yE,ez1],[ex1,yE,ez0],[rx1,yR,rz])].forEach(g=>{b.add(g,tileFn,null,.03);g.dispose();});
    b.add(G.box,0x3c3d42,M((rx0+rx1)/2,yR+.1,rz,0,0,0,rx1-rx0+.4,.22,.3),.02);                                  // 棟
    [-1,1].forEach(s=>b.add(G.box,0x3c3d42,M(s*(rx1+.15),yR+.18,rz,0,0,0,.3,.36,.34)));                         // 鬼瓦
    b.add(G.box,0x3a2c20,M(0,yE-.06,ez1,0,0,0,ex1-ex0,.1,.08));b.add(G.box,0x3a2c20,M(0,yE-.06,ez0,0,0,0,ex1-ex0,.1,.08));
    const g=b.build(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;
    const grp=new T.Group();grp.name="okagami-ekika";grp.add(m);
    grp.userData={anchors:{seat:[-B*.5,FL+.04,.5],standGarden:[1.6,.24,2.3],inside:[0,FL+.04,z0/2]},floorY:FL,dispose(){g.dispose();mat.dispose();}};
    return grp;
  }
  /* 宣命・文などを置く小道具 */
  function makeScroll(opts){const o=Object.assign({open:true},opts||{});const b=new Builder();
    if(o.open){b.add(G.box,0xf3ecd9,M(0,0,0,0,0,0,.36,.004,.22));for(let i=0;i<6;i++)b.add(G.box,0x2a221c,M(-.13+i*.05,.004,0,0,0,0,.008,.002,.16),0);}
    else b.add(G.cyl,0xf3ecd9,M(0,.02,0,0,0,PI/2,.02,.3,.02));
    const g=b.build(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});const m=new T.Mesh(g,mat);m.userData={dispose(){g.dispose();mat.dispose();}};return m;}

  /* ============================================================
     冠(写実の人物 TSURE_FIGURES の頭に載せる)。頭ローカル座標(目≈y.025,z.085、頭頂≈y.135)
       ryu:true で天皇の立纓、既定は臣下の垂纓。黒漆の羅(透けのある薄物)を艶のある黒で表す
  ============================================================ */
  function makeKanmuri(opts){
    const o=Object.assign({ryu:false,scale:1},opts||{});
    const mat=new T.MeshStandardMaterial({color:0x111014,roughness:.38,metalness:.05,side:T.DoubleSide});
    const ra=new T.MeshStandardMaterial({color:0x17161a,roughness:.5,metalness:0,side:T.DoubleSide,transparent:true,opacity:.92});
    const geos=[],g=new T.Group();g.name="okagami-kanmuri";
    const add=(geo,m,pos,rot,scl)=>{geos.push(geo);const me=new T.Mesh(geo,m);me.position.set(...pos);if(rot)me.rotation.set(...rot);if(scl)me.scale.set(...scl);me.castShadow=true;g.add(me);return me;};
    // 額(ひたい): 頭頂の後ろ寄りを覆う低い楕円の椀(前は髪の生え際より上、後ろへ少し傾ける)。縁に細い磯
    const tb=-.2;
    const cap=new T.SphereGeometry(1,32,14,0,PI*2,0,PI*.5);
    add(cap,mat,[0,.094,-.032],[tb,0,0],[.079,.06,.088]);
    add(new T.TorusGeometry(1,.03,6,40),mat,[0,.095,-.032],[PI/2+tb,0,0],[.08,.09,.5]);
    // 巾子(こじ): 後ろに立つ髻を納める筒
    add(new T.CylinderGeometry(.021,.025,.08,20),mat,[0,.17,-.062],[tb,0,0]);
    add(new T.SphereGeometry(.021,16,8,0,PI*2,0,PI*.5),mat,[0,.209,-.07],[tb,0,0]);
    // 簪(かんざし)
    const km=new T.MeshStandardMaterial({color:0x2a2420,roughness:.4});geos.push(km);
    add(new T.CylinderGeometry(.003,.003,.17,8),km,[0,.165,-.06],[0,0,PI/2]);
    // 纓(えい): 羅の薄い帯。垂纓は背へ垂れ、立纓は上へ立って後ろへ反る
    const pts=o.ryu?[[0,.19,-.085],[0,.27,-.12],[0,.36,-.14],[0,.42,-.12]]:[[0,.19,-.085],[0,.18,-.145],[0,.07,-.18],[0,-.10,-.17],[0,-.24,-.155]];
    const rib=ribbon(pts,o.ryu?[.045,.05,.052,.045]:[.045,.052,.056,.056,.052],[0,0,-1],16);
    add(rib,ra,[0,0,0]);
    g.scale.setScalar(o.scale);
    g.userData={dispose(){geos.forEach(x=>{try{x.dispose();}catch(e){}});mat.dispose();ra.dispose();}};
    return g;
  }

  /* ============================================================
     頭巾(出家ののちの道真。渡唐天神像の頭巾に倣い、剃った頭を柔らかな布で包み、後ろへ垂らす)。頭ローカル座標
  ============================================================ */
  function makeZukin(opts){
    const o=Object.assign({color:0x1c1a19},opts||{});
    const mat=new T.MeshStandardMaterial({color:o.color,roughness:.9,metalness:0,side:T.DoubleSide});
    const geos=[],g=new T.Group();g.name="okagami-zukin";
    const add=(geo,pos,rot,scl)=>{geos.push(geo);const me=new T.Mesh(geo,mat);me.position.set(...pos);if(rot)me.rotation.set(...rot);if(scl)me.scale.set(...scl);me.castShadow=true;me.receiveShadow=true;g.add(me);return me;};
    // 前は髪の生え際(眉の上)、後ろは襟足まで覆う布の椀。上をやや後ろへ倒す
    add(new T.SphereGeometry(1,36,18,0,PI*2,0,PI*.58),[0,.05,-.012],[-.5,0,0],[.091,.087,.108]);
    // 後ろへ垂れる布
    add(ribbon([[0,.01,-.098],[0,-.05,-.116],[0,-.13,-.124],[0,-.20,-.118]],[.12,.13,.14,.14],[0,0,-1],10),[0,0,0]);
    g.userData={dispose(){geos.forEach(x=>{try{x.dispose();}catch(e){}});mat.dispose();}};
    return g;
  }

  return {makeZukin,makeKanmuri,makeUme,makeWater,makeKawabune,makeShigarami,makeEkika,makeScroll};
})();
