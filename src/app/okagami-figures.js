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
       makeKawabune({length}) 苫屋形の川舟 / makeShigarami({length}) しがらみと水屑
       makeKyo({len,seated,color,edge}) 束帯の下襲の裾 / makeTachi() 飾太刀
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
  // 太さの変わる連続した管(枝)。pts と rad は同じ長さ。平行移動フレームで捩れずにつなぐ
  function tube(pts,rad,sides,rough){const pos=[],idx=[],n=pts.length;let nrm=null;
    for(let i=0;i<n;i++){const p=pts[i],tg=new T.Vector3().subVectors(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]).normalize();
      if(!nrm){nrm=Math.abs(tg.y)<.9?new T.Vector3(0,1,0).cross(tg).normalize():new T.Vector3(1,0,0).cross(tg).normalize();}
      else{nrm.sub(tg.clone().multiplyScalar(nrm.dot(tg))).normalize();}
      const bn=new T.Vector3().crossVectors(tg,nrm);
      for(let k=0;k<=sides;k++){const a=k/sides*PI*2,rr=rad[i]*(1+(rough||0)*(Math.sin(a*3+i*1.7)*.5+Math.sin(a*5+i*.9)*.3));
        pos.push(p.x+(nrm.x*Math.cos(a)+bn.x*Math.sin(a))*rr,p.y+(nrm.y*Math.cos(a)+bn.y*Math.sin(a))*rr,p.z+(nrm.z*Math.cos(a)+bn.z*Math.sin(a))*rr);}}
    for(let i=0;i<n-1;i++)for(let k=0;k<sides;k++){const a=i*(sides+1)+k,b2=a+1,c=a+sides+1,d=c+1;idx.push(a,b2,c,b2,d,c);}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
  /* 梅の木: 低い位置で二、三の太枝に分かれる捩れた幹、ジグザグに折れ曲がって横へ張る枝、
     その上側からまっすぐ上へ伸びる細い若枝(徒長枝)。花は若枝と短枝に一輪ずつ点々と付き、葉はまだ無い */
  function makeUme(opts){
    const o=Object.assign({height:3.6,seed:7,quality:"high",bloom:"shiro",petals:true,windDir:[-1,0,.15],lean:.22},opts||{});
    const R=rng(o.seed),group=new T.Group();group.name="okagami-ume";
    const bark=new Builder(),twigs=[],res=[],V=(x,y,z)=>new T.Vector3(x,y,z);
    const barkC=lin(0x2f2722),barkL=lin(0x5d574a),lich=lin(0x7d8466);
    const barkFn=(v,out)=>{const n=hash3(Math.floor(v.x*40),Math.floor(v.y*40),Math.floor(v.z*40)),m=hash3(Math.floor(v.x*9),Math.floor(v.y*9),Math.floor(v.z*9));
      out.copy(barkC).lerp(barkL,n*.3);if(m<.18&&v.y<o.height*.55)out.lerp(lich,.45);};
    const sc=o.height/3.6,hi=o.quality==="high",sides=hi?9:6;
    const perp=(d)=>{const a=Math.abs(d.y)<.9?V(0,1,0):V(1,0,0);return new T.Vector3().crossVectors(d,a).normalize();};
    const rot=(d,ang,ax)=>d.clone().applyAxisAngle(ax,ang).normalize();
    // depth 0=幹 1=太枝 2=枝 3=小枝 / whip=徒長枝
    function branch(p,dir,len,r0,depth){
      const nseg=depth===0?5:depth===1?6:depth===2?4:3,pts=[p.clone()],rad=[r0];let d=dir.clone(),c=p.clone();let side=R()<.5?1:-1;
      const endR=depth===0?r0*.62:depth===1?r0*.32:r0*.3;
      for(let i=1;i<=nseg;i++){
        // ジグザグ: 節ごとに左右交互に折れる
        const ax=perp(d);ax.applyAxisAngle(d,R()*PI*2);d=rot(d,side*(depth===0?.16:.30+R()*.22),ax);side=-side;
        if(depth===0){d.y=Math.max(d.y,.75);}
        else if(depth===1){d.y=lerp(d.y,.52,.35);}
        else{d.y=lerp(d.y,.18,.3);}
        d.normalize();
        const L=len/nseg*(.75+R()*.5);c=c.clone().addScaledVector(d,L);pts.push(c);rad.push(lerp(r0,endR,i/nseg));
        if(depth>=1)twigs.push([pts[i-1],c,depth,rad[i]]);
        // 子の枝
        if(depth<3&&i<nseg&&(depth>0||i>=2)){
          const kids=depth===0?(i===nseg-1?2:1):R()<.7?1:0;
          for(let j=0;j<kids;j++){const az=R()*PI*2;let cd=rot(d,(depth===0?.55:.65)+R()*.35,perp(d).applyAxisAngle(d,az));
            if(depth===0){cd.y=Math.min(cd.y,.75);}if(cd.y<-.1)cd.y=-.1;cd.normalize();
            branch(c,cd,len*(depth===0?.95:.55)*(.8+R()*.4),rad[i]*(depth===0?.72:.6),depth+1);}}
        // 徒長枝: 枝の上側からまっすぐ上へ
        if(depth>=1&&depth<=2&&R()<(depth===1?.32:.2)){const wd=V((R()-.5)*.5,1,(R()-.5)*.5).normalize(),wl=(.28+R()*.42)*sc;
          const wp=[c.clone()],wr=[Math.min(.0065*sc,rad[i]*.5)];let q=c.clone();for(let k=1;k<=4;k++){wd.x+=(R()-.5)*.12;wd.z+=(R()-.5)*.12;wd.normalize();q=q.clone().addScaledVector(wd,wl/4);wp.push(q);wr.push(wr[0]*(1-k/4*.75));twigs.push([wp[k-1],q,4,wr[k]]);}
          const tg=tube(wp,wr,5,0);bark.add(tg,0x4a3328,null,.05);tg.dispose();}
        // 短枝(花の付く短い枝)
        if(depth>=1){const ns=depth===1?2:3;for(let k=0;k<ns;k++){if(R()<.4)continue;const u=R();const sp=pts[i-1].clone().lerp(c,u);const sd=rot(d,.9+R()*.5,perp(d).applyAxisAngle(d,R()*PI*2));sd.y=Math.abs(sd.y)*.6+.2;sd.normalize();
          const e=sp.clone().addScaledVector(sd,(.04+R()*.08)*sc);const tg=tube([sp,e],[.006*sc,.003*sc],4,0);bark.add(tg,0x3e2e26,null,.05);tg.dispose();twigs.push([sp,e,5,.004]);}}
      }
      const g=tube(pts,rad,depth===0?sides+3:depth===1?sides:6,depth<=1?.12:.04);bark.add(g,barkFn,null,.05);g.dispose();
    }
    const lean=V(Math.sin(o.lean),Math.cos(o.lean),.08).normalize();
    branch(V(0,0,0),lean,o.height*.44,.13*sc,0);
    // 根元の張り
    for(let i=0;i<5;i++){const a=i/5*PI*2+R();const pts=[V(Math.cos(a)*.05*sc,.22*sc,Math.sin(a)*.05*sc),V(Math.cos(a)*.13*sc,.06*sc,Math.sin(a)*.13*sc),V(Math.cos(a)*.24*sc,-.02,Math.sin(a)*.24*sc)];
      const g=tube(pts,[.07*sc,.05*sc,.02*sc],6,.1);bark.add(g,barkFn,null,.05);g.dispose();}
    const barkGeo=bark.build();res.push(barkGeo);
    const barkMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0});res.push(barkMat);
    const trunk=new T.Mesh(barkGeo,barkMat);trunk.castShadow=true;trunk.receiveShadow=true;group.add(trunk);
    // 花(5弁)と蕾
    const kobai=o.bloom==="kobai";
    const fb=new Builder(),pr=.0062;
    // 一輪(径 約2.5cm): 丸い5弁を浅い椀に開き、細いしべを立てる
    for(let i=0;i<5;i++){const a=i/5*PI*2;const c=new T.CircleGeometry(pr,10);c.scale(1,1.08,1);
      fb.add(c,(v,out)=>{const r=Math.hypot(v.x,v.z);out.copy(lin(kobai?0xe0688e:0xfdfbf7)).lerp(lin(kobai?0xa8244e:0xeed8d4),clamp(1-r/.009,0,1)*.7);},
        M(Math.cos(a)*pr*1.0,.0016,Math.sin(a)*pr*1.0,0,-a+PI/2,0).multiply(M(0,0,0,-PI/2+.42,0,0)),0);c.dispose();}
    for(let i=0;i<16;i++){const a=i/16*PI*2,rr=.0028+.0012*(i%2);fb.add(G.cyl,kobai?0xf4d08a:0xf2d878,M(Math.cos(a)*rr,.0045,Math.sin(a)*rr,Math.cos(a)*.45,0,-Math.sin(a)*.45,.00045,.007,.00045),0);
      fb.add(G.sph,0xd8a830,M(Math.cos(a)*rr*1.6,.008,Math.sin(a)*rr*1.6,0,0,0,.0008,.0008,.0008),0);}
    fb.add(G.sph,kobai?0x8a2440:0x9aa868,M(0,.001,0,0,0,0,.0028,.0018,.0028),0);
    const flowerGeo=fb.build();res.push(flowerGeo);
    const nF=o.quality==="low"?900:o.quality==="medium"?1800:3200;
    const fMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:0,side:T.DoubleSide,emissive:lin(kobai?0x3a0a18:0x2c2a28),emissiveIntensity:.3});res.push(fMat);
    const flowers=new T.InstancedMesh(flowerGeo,fMat,nF);flowers.castShadow=false;flowers.name="ume-flowers";
    const budGeo=new T.SphereGeometry(.0042,7,5);budGeo.scale(1,1.25,1);res.push(budGeo);
    const budMat=new T.MeshStandardMaterial({color:lin(kobai?0x8a1f3a:0xc07a78),roughness:.6});res.push(budMat);
    const nB=Math.round(nF*.4),buds=new T.InstancedMesh(budGeo,budMat,nB);buds.name="ume-buds";
    const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s3=new T.Vector3(),p3=new T.Vector3(),Y=new T.Vector3(0,1,0);
    // 花は細い枝ほど多く(徒長枝・短枝に密に、太枝には付けない)
    const WT={2:.6,3:1.1,4:2.6,5:2.6};
    const tw=twigs.filter(t=>WT[t[2]]);if(!tw.length)tw.push([new T.Vector3(),new T.Vector3(0,o.height,0),3,.01]);
    const wl=tw.map(t=>t[0].distanceTo(t[1])*WT[t[2]]),tot=wl.reduce((a,b2)=>a+b2,0);
    function placeOnTwig(i,count,mesh,sMin,sMax){let acc=R()*tot,k=0;for(;k<tw.length-1;k++){if(acc<=wl[k])break;acc-=wl[k];}
      const t=tw[k];p3.copy(t[0]).lerp(t[1],R());const d=new T.Vector3().subVectors(t[1],t[0]).normalize();
      const n=perp(d).applyAxisAngle(d,R()*PI*2);n.y=n.y*.6+.35;n.normalize();          // 外・上向きに咲く
      p3.addScaledVector(n,(t[3]||.006)+.002);q.setFromUnitVectors(Y,n);
      const s=lerp(sMin,sMax,R());s3.set(s,s,s);m4.compose(p3,q,s3);mesh.setMatrixAt(i,m4);}
    for(let i=0;i<nF;i++)placeOnTwig(i,nF,flowers,.9,1.3);
    for(let i=0;i<nB;i++)placeOnTwig(i,nB,buds,.7,1.1);
    flowers.instanceMatrix.needsUpdate=true;buds.instanceMatrix.needsUpdate=true;
    const crown=new T.Group();crown.add(flowers);crown.add(buds);group.add(crown);
    // 散る花びら
    const nP=o.quality==="low"?40:90,pGeo=new T.CircleGeometry(.0065,7);res.push(pGeo);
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
     川舟(苫屋形の川舟)。中ほどに竹の骨で低くアーチを組み、菅(すげ)で編んだ苫を重ねて葺く。
     船首(+X)は細く反り上がる。原点=水面、deckY=床板の高さ
  ============================================================ */
  function matTex(){// 苫: 縦に細かな編み目、横に重ね葺きの段(段の下端が影になる)
    const c=document.createElement("canvas");c.width=c.height=256;const g=c.getContext("2d");const R=rng(91);
    g.fillStyle="#9c8558";g.fillRect(0,0,256,256);
    for(let x=0;x<256;x+=2){const k=R();g.fillStyle=`rgba(${k<.5?60:200},${k<.5?44:176},${k<.5?24:120},${.10+R()*.14})`;g.fillRect(x,0,1+(R()<.3?1:0),256);}
    for(let y=0;y<256;y+=6){g.fillStyle="rgba(50,36,20,.12)";g.fillRect(0,y,256,1);}
    for(let r=0;r<4;r++){const y0=r*64;const gr=g.createLinearGradient(0,y0,0,y0+64);gr.addColorStop(0,"rgba(20,12,6,.55)");gr.addColorStop(.06,"rgba(30,20,10,.30)");gr.addColorStop(.22,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(255,236,190,.12)");
      g.fillStyle=gr;g.fillRect(0,y0,256,64);}
    for(let i=0;i<260;i++){g.fillStyle=`rgba(40,30,18,${.15+R()*.2})`;g.fillRect(R()*256,R()*256,1,2+R()*6);}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(t.encoding!==undefined&&T.sRGBEncoding)t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}
  function makeKawabune(opts){
    const o=Object.assign({length:6.4,width:1.5},opts||{});const L=o.length,W=o.width;
    const b=new Builder(),wood=0x6e5638,woodD=0x45362a,woodL=0x8c7352;
    // 船体: 長さ方向(v)と断面(u)。平底で舷がやや開く。船首は細く高く、艫は四角く少し上がる
    const sec=u=>{const pts=[[-.5,1],[-.43,.08],[-.38,0],[.38,0],[.43,.08],[.5,1]];const f=u*5,k=Math.min(4,Math.floor(f)),w=f-k;return [lerp(pts[k][0],pts[k+1][0],w),lerp(pts[k][1],pts[k+1][1],w)];};
    const shape=v=>{const bow=Math.max(0,(v-.68)/.32),stern=Math.max(0,(.10-v)/.10);
      return{wid:W*(1-Math.pow(bow,1.7)*.93)*(1-stern*.18),h:.44+bow*bow*.5+stern*.08,lift:bow*bow*.30};};
    const hull=surf(14,32,(u,v,out)=>{const x=(v-.5)*L,S=shape(v),c=sec(u);out[0]=x;out[1]=c[1]*S.h+S.lift*(1-c[1]);out[2]=c[0]*S.wid;});
    b.add(hull,(v,out)=>{const k=.85+.15*Math.sin(v.y*48);out.copy(lin(v.y>.36?wood:woodD)).multiplyScalar(k);},null,.06);hull.dispose();
    // 舷(ふなべり)の縁木: 舷の上端に沿う太い材
    for(const sd of[-1,1]){const pts=[];for(let i=0;i<=24;i++){const v=i/24,S=shape(v);pts.push(new T.Vector3((v-.5)*L,S.h+.015,sd*S.wid*.5));}
      const tb=new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.038,6,false);b.add(tb,woodD,null,.05);tb.dispose();}
    // 艫の戸立(とだて)と舳の水押(みよし)
    {const S=shape(0);b.add(G.box,woodD,M(-L/2+.02,S.h*.55,0,0,0,0,.06,S.h*1.05,S.wid*.92),.05);}
    {const pts=[];for(let i=0;i<=8;i++){const v=.86+i/8*.14,S=shape(v);pts.push(new T.Vector3((v-.5)*L,S.lift*.5+(S.h)*i/8*.9,0));}
      const tb=new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.045,6,false);b.add(tb,woodD,null,.05);tb.dispose();}
    for(let i=0;i<5;i++){const x=-L*.36+i*L*.17,v=x/L+.5,S=shape(v);b.add(G.box,woodD,M(x,S.h-.04,0,0,0,0,.07,.06,S.wid*.95));}     // 梁(船梁)
    for(let i=0;i<7;i++)b.add(G.box,i%2?woodL:0x7e6646,M(-.1*L,.11,-W*.33+i*W*.11,0,0,0,L*.74,.025,W*.105),.08);      // 床板
    // 苫屋形: 竹の骨(弓なりの肋)と棟木、その上に苫を重ねる
    const x0=-L*.31,x1=L*.06,eave=.56,crown=1.22,hw=W*.5;
    const arch=(t)=>{const a=t*PI;return[Math.cos(a)*hw*1.02,eave+(crown-eave)*Math.pow(Math.sin(a),.8)];};       // t:0→1 で +Z 側→-Z 側
    const nR=5;for(let i=0;i<nR;i++){const x=lerp(x0+.06,x1-.06,i/(nR-1)),pts=[];for(let k=0;k<=16;k++){const a=arch(k/16);pts.push(new T.Vector3(x,a[1]-.035,a[0]*.97));}
      const tb=new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.018,5,false);b.add(tb,0x8a7a4a,null,.05);tb.dispose();
      for(const sd of[-1,1])b.add(G.cyl,0x8a7a4a,M(x,(eave+.36)/2,sd*hw*.99,0,0,0,.02,eave-.36,.02),.04);}               // 柱
    b.add(G.cyl,0x7a6a42,M((x0+x1)/2,crown-.02,0,0,0,PI/2,.024,x1-x0+.1,.024),.04);                                  // 棟木
    // 床に置いた荷(唐櫃と巻いた筵)
    b.add(G.box,0x3a2a20,M(x0+.55,.3,-.12,0,.08,0,.62,.36,.44),.05);b.add(G.box,0xb08a3a,M(x0+.55,.48,-.12,0,.08,0,.64,.02,.46),.02);
    b.add(G.cyl,0x9a865a,M(x0+1.35,.2,.3,PI/2,0,0,.1,.7,.1),.12);
    const pole=new T.CylinderGeometry(.022,.028,4.6,6);b.add(pole,0x9a8456,M(L*.33,1.55,.42,0,0,.32,1,1,1),.05);pole.dispose(); // 棹
    const g=b.build(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
    const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;
    // 苫(段ごとに少しずつ外へ重ね、裾は不揃いに垂れる)
    const rows=6,mt=matTex();
    const roofG=surf(72,20,(u,v,out)=>{const a=arch(u),row=(u<.5?u:1-u)*2*rows,f=row-Math.floor(row);const bulge=.016*(1-f)+.005*Math.sin(v*31+u*7);
      const nx=Math.cos(u*PI),ny=Math.sin(u*PI);out[0]=lerp(x0-.06,x1+.06,v)+(u<.03||u>.97?.02*Math.sin(v*40):0);out[1]=a[1]+ny*bulge-(u<.02||u>.98?.03:0);out[2]=a[0]+nx*bulge;});
    {const uv=roofG.attributes.uv||new T.BufferAttribute(new Float32Array(roofG.attributes.position.count*2),2);
      for(let j=0,i=0;j<=20;j++)for(let k=0;k<=72;k++,i++){const u=k/72,row=(u<.5?u:1-u)*2*rows;uv.setXY(i,(x1-x0)*2.2*j/20,row/4);}
      roofG.setAttribute("uv",uv);}
    const roofMat=new T.MeshStandardMaterial({map:mt,color:0xffffff,roughness:.96,side:T.DoubleSide});
    const roof=new T.Mesh(roofG,roofMat);roof.castShadow=true;roof.receiveShadow=true;roof.name="tomaya";
    const grp=new T.Group();grp.name="okagami-kawabune";const body=new T.Group();body.add(m,roof);grp.add(body);
    grp.userData={deckY:.12,update(dt,t){t=t||0;body.position.y=.04*Math.sin(t*1.1);body.rotation.z=.012*Math.sin(t*.8);body.rotation.x=.01*Math.sin(t*1.3+1);},
      dispose(){g.dispose();mat.dispose();roofG.dispose();roofMat.dispose();mt.dispose();}};
    return grp;
  }
  /* ============================================================
     束帯の下襲(したがさね)の裾(きょ)。腰の後ろから床へ垂れて後ろへ長く引く。人物の原点・正面+Z の座標
       seated:true は座った姿(腰の後ろから床へ広げる)。color=表、edge=縁にのぞく裏の色
  ============================================================ */
  function makeKyo(opts){
    const o=Object.assign({len:1.6,width:.34,seated:false,color:0x2a2030,edge:0x6a2a34,y0:null},opts||{});
    const P=o.seated?[[0,o.y0!=null?o.y0:.42,-.17],[0,.22,-.25],[0,.05,-.36],[0,.016,-.62],[0,.012,-o.len]]
                    :[[0,o.y0!=null?o.y0:.96,-.14],[0,.62,-.21],[0,.22,-.28],[0,.03,-.45],[0,.014,-.95],[0,.012,-o.len]];
    const cur=new T.CatmullRomCurve3(P.map(p=>new T.Vector3(p[0],p[1],p[2])));
    const base=lin(o.color),edge=lin(o.edge),tmp=new T.Color();
    const nV=40,nU=14,pos=[],col=[],idx=[];
    for(let j=0;j<=nV;j++){const v=j/nV,p=cur.getPoint(v),tg=cur.getTangent(v);const nrm=new T.Vector3(1,0,0).cross(tg).normalize();
      const flo=clamp((.12-p.y)/.1,0,1),w=o.width*(1+.25*flo*v);
      for(let i=0;i<=nU;i++){const u=i/nU,pl=Math.sin(u*PI*6)*(.004+.010*flo)+(i===0||i===nU?.006:0);
        pos.push((u-.5)*w,p.y+nrm.y*pl,p.z+nrm.z*pl);
        const sh=.82+.18*(.5+.5*Math.sin(u*PI*6+.8)),e=(i<=1||i>=nU-1)?1:0;tmp.copy(base).lerp(edge,e*.85).multiplyScalar(sh*(1-.25*(1-v)*(1-flo)));col.push(tmp.r,tmp.g,tmp.b);}}
    for(let j=0;j<nV;j++)for(let i=0;i<nU;i++){const a=j*(nU+1)+i,b2=a+1,c=a+nU+1,d=c+1;idx.push(a,c,b2,b2,c,d);}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide});
    const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;m.name="okagami-kyo";m.userData={dispose(){g.dispose();mat.dispose();}};return m;
  }
  /* 飾太刀(束帯で左の腰に佩く)。原点=鞘口、柄は +Z(前)へ、鞘は -Z(後ろ)へ。刃は下向きに反る */
  function makeTachi(opts){
    const o=Object.assign({len:.78,sheath:0x17120f,gold:0xc09a48},opts||{});const b=new Builder();
    const sp=[];for(let i=0;i<=10;i++){const t=i/10;sp.push(new T.Vector3(0,.05*Math.sin(t*PI*.9)-.02*t,-t*o.len));}
    const tb=new T.TubeGeometry(new T.CatmullRomCurve3(sp),24,.017,8,false);tb.scale(.75,1,1);b.add(tb,o.sheath,null,.04);tb.dispose();
    for(const t of[0,.12,.3,1])b.add(G.cyl,o.gold,M(0,.05*Math.sin(t*PI*.9)-.02*t,-t*o.len+(t===1?.01:0),PI/2,0,0,.016,t===1?.05:.022,.02),.02);       // 金具・鐺
    b.add(G.cyl,o.gold,M(0,0,.008,PI/2,0,0,.032,.012,.03),.02);                                                    // 鍔
    const hl=new T.CylinderGeometry(.015,.017,.2,8);hl.scale(.8,1,1);b.add(hl,0xe6dfcc,M(0,.012,.11,PI/2-.08,0,0),.05);hl.dispose(); // 柄(白鮫)
    b.add(G.sph,o.gold,M(0,.02,.215,0,0,0,.018,.016,.02),.02);                                                      // 冑金
    const g=b.build(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.25});const m=new T.Mesh(g,mat);m.castShadow=true;m.name="okagami-tachi";
    m.userData={dispose(){g.dispose();mat.dispose();}};return m;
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
    const mat=new T.MeshStandardMaterial({color:0x0b0a0c,roughness:.72,metalness:0,side:T.DoubleSide});
    const ra=new T.MeshStandardMaterial({color:0x0c0b0d,roughness:.7,metalness:0,side:T.DoubleSide});
    const hm=new T.MeshStandardMaterial({color:0x0c0a09,roughness:.42,metalness:0});
    const geos=[],g=new T.Group();g.name="okagami-kanmuri";
    const add=(geo,m,pos,rot,scl)=>{geos.push(geo);const me=new T.Mesh(geo,m);me.position.set(...pos);if(rot)me.rotation.set(...rot);if(scl)me.scale.set(...scl);me.castShadow=true;g.add(me);return me;};
    // 額(ひたい): 頭頂の後ろ寄りを覆う低い楕円の椀(前は髪の生え際より上、後ろへ少し傾ける)。縁に細い磯
    const tb=-.2;
    const cap=new T.SphereGeometry(1,32,14,0,PI*2,0,PI*.5);
    add(cap,mat,[0,.094,-.034],[tb,0,0],[.080,.05,.088]);
    add(new T.TorusGeometry(1,.03,6,40),mat,[0,.095,-.032],[PI/2+tb,0,0],[.08,.09,.5]);
    // 冠の下の髪: 額の生え際から後ろへ撫でつけて髻に結った黒髪(頭の丸みに沿う艶のある殻)
    if(o.hair!==false){add(new T.SphereGeometry(1,40,20,0,PI*2,0,PI*.56),hm,[0,.046,-.014],[-.86,0,0],[.0805,.088,.1005]);}
    // 巾子(こじ): 後ろに立つ髻を納める筒
    add(new T.CylinderGeometry(.019,.023,.075,20),mat,[0,.158,-.066],[tb,0,0]);
    add(new T.SphereGeometry(.019,16,8,0,PI*2,0,PI*.5),mat,[0,.195,-.073],[tb,0,0]);
    // 簪(かんざし)
    const km=new T.MeshStandardMaterial({color:0x2a2420,roughness:.4});geos.push(km);
    add(new T.CylinderGeometry(.003,.003,.17,8),km,[0,.155,-.064],[0,0,PI/2]);
    // 纓(えい): 羅の薄い帯。垂纓は背へ垂れ、立纓は上へ立って後ろへ反る
    const pts=o.ryu?[[0,.19,-.085],[0,.27,-.12],[0,.36,-.14],[0,.42,-.12]]:[[0,.18,-.088],[0,.17,-.145],[0,.07,-.18],[0,-.10,-.17],[0,-.24,-.155]];
    const rib=ribbon(pts,o.ryu?[.045,.05,.052,.045]:[.045,.052,.056,.056,.052],[0,0,-1],16);
    add(rib,ra,[0,0,0]);
    g.scale.setScalar(o.scale);
    g.userData={dispose(){geos.forEach(x=>{try{x.dispose();}catch(e){}});mat.dispose();ra.dispose();hm.dispose();}};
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

  return {makeKyo,makeTachi,makeZukin,makeKanmuri,makeUme,makeWater,makeKawabune,makeShigarami,makeEkika,makeScroll};
})();
