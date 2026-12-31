/* ============================================================
   再現モード「大鏡 菅原道真の左遷」（左大臣時平）
   ------------------------------------------------------------
   ■ 構成(紙芝居形式)
     - 本文は19場。各場(beat)は1〜2枚の絵(shots)で、絵の中ではカメラがゆっくり寄る/引くだけ。
       「次へ」で残りの絵→次の場へ進む(徒然草・枕草子の再現と同じ進め方)。
     - 舞台は寝殿造りの屋敷(原点)から遠く離れた「ゾーン」に組む(カメラの far=800 の外)。
         dairi    … 内裏(清涼殿に見立てた殿舎)。醍醐天皇は母屋の御簾の内、左右の大臣は廂に控える
         kobai    … 紅梅殿(道真の邸)。南庭に白梅。宣命の使い・子との別れ・「東風吹かば」・文を書く
         yamazaki … 山崎(淀川のほとり)。出家の草庵・川舟・しがらみ
         akashi   … 播磨国 明石の駅家(瓦葺・丹塗りの柱)と明石の海・淡路の島影
     - 人物は徒然草・枕草子と同じ彫刻の人物(TSURE_FIGURES: 頭と手を SDF で彫った写実の人物)。
       冠・梅・川舟・しがらみ・駅家は src/app/okagami-figures.js(OKAGAMI_FIGURES)。殿舎・空・地形・木は
       徒然草/枕草子の素材(TSURE_AN / TSURE_NATURE / TSURE_TREES / TSURE_FLORA)を流用する。
       無い/失敗した場合は簡易形状で代替し、場の進行は止めない。
   ■ 本文は高校教科書所収の本文(「菅原道真の左遷」)に拠る。考証は docs/plans/OKAGAMI_SAIGEN_PLAN.md。
   ============================================================ */
const SAIGEN_OKAGAMI=(()=>{
  if(typeof SAIGEN_SCENES==="undefined"||typeof SAIGEN_PROP_BUILDERS==="undefined"||typeof THREE==="undefined")return null;
  const SCENE_ID="okagami_michizane";
  const ZONES={dairi:[2400,0,0],kobai:[0,0,2400],yamazaki:[-2400,0,0],akashi:[0,0,-2400]};
  const V=(a)=>new THREE.Vector3(a[0],a[1],a[2]);
  const clamp01=(v)=>Math.max(0,Math.min(1,v));
  const ease=(u)=>{u=clamp01(u);return u*u*(3-2*u);};
  const lerp=(a,b,u)=>a+(b-a)*u;
  const MODS=()=>({
    FIG:(typeof OKAGAMI_FIGURES!=="undefined")?OKAGAMI_FIGURES:null,
    AN:(typeof TSURE_AN!=="undefined")?TSURE_AN:null,
    NAT:(typeof TSURE_NATURE!=="undefined")?TSURE_NATURE:null,
    FLO:(typeof TSURE_FLORA!=="undefined")?TSURE_FLORA:null,
    TRE:(typeof TSURE_TREES!=="undefined")?TSURE_TREES:null
  });
  function qualityKey(){
    try{if(window.LOW_POWER&&window.LOW_POWER.active)return "low";
      const lv=(typeof QUALITY!=="undefined"&&QUALITY&&QUALITY.level!=null)?QUALITY.level:0;
      if(lv>=2)return "low";if(lv===1||(typeof IS_TOUCH!=="undefined"&&IS_TOUCH))return "medium";}catch(e){}
    return "high";
  }
  const down=(q)=>q==="high"?"medium":"low";

  /* ---------- 簡易代替 ---------- */
  const _fallbackMats=[];
  function fbMat(color,opts){const m=new THREE.MeshStandardMaterial(Object.assign({color,roughness:.85},opts||{}));_fallbackMats.push(m);return m;}
  function fbBox(w,h,d,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),fbMat(color));m.castShadow=true;m.receiveShadow=true;return m;}
  function fbGroup(label){const g=new THREE.Group();g.name="okagami-fallback-"+label;g.userData.fallback=true;g.userData.dispose=()=>{g.traverse(o=>{if(o.geometry)o.geometry.dispose();});};return g;}
  function safeMake(label,fn,fallback){
    try{const g=fn();if(g)return g;}catch(e){console.error("[okagami] "+label+" build failed:",e);}
    try{return fallback?fallback():fbGroup(label);}catch(e){return fbGroup(label);}
  }
  function fbFigure(color,h){const g=fbGroup("figure");const b=fbBox(.5,h*.55,.4,color);b.position.y=h*.28;g.add(b);
    const hd=new THREE.Mesh(new THREE.SphereGeometry(.12,16,12),fbMat(0xe3c39c));hd.position.y=h*.62;g.add(hd);
    g.userData.setPose=()=>{};g.userData.labelY=h*.8;g.userData.bubbleY=h*.7;return g;}

  /* ---------- 状態 ---------- */
  const S={
    active:false,stage:null,quality:"high",zones:{},zoneUpdaters:{},actors:{},assets:{},fig:{},
    sky:null,beat:-1,shots:[],shotIdx:0,shotT:0,curZone:null,
    light:null,lightFrom:null,lightTo:null,lightU:1,lightDur:0,
    saved:null,loops:{},once:[],fovFrom:50,fovTo:50,
    shadowHalf:30,shadowCenter:new THREE.Vector3(),
    tmpV:new THREE.Vector3(),tmpV2:new THREE.Vector3()
  };

  /* ============================================================
     光(徒然草と同じ形。自然モジュールが無い時だけ内蔵表を使う)
  ============================================================ */
  const BUILTIN_LIGHT={
    springDay:{sun:{color:0xfff2e0,intensity:1.2,dir:[.45,.6,.6]},hemi:{sky:0xc8dcef,ground:0x6f7550,intensity:.56},ambient:{color:0xf6efe8,intensity:.18},fog:{color:0xe2e6ec,density:.007},exposure:1.05,horizon:0xe6e8ee},
    winterDay:{sun:{color:0xf4f2f0,intensity:1.0,dir:[.5,.45,.6]},hemi:{sky:0xcfd8e6,ground:0x8a8a8a,intensity:.6},ambient:{color:0xe6eaf2,intensity:.2},fog:{color:0xdfe4ea,density:.010},exposure:1.04,horizon:0xe4e8ee},
    autumnDawnMist:{sun:{color:0xffc896,intensity:1.05,dir:[.82,.16,.3]},hemi:{sky:0xc9c6d8,ground:0x6a5c48,intensity:.5},ambient:{color:0xb6b4cc,intensity:.16},fog:{color:0xe7d6c8,density:.010},exposure:1.0,horizon:0xf2cdb0},
    earlySummerDusk:{sun:{color:0xffa04a,intensity:1.0,dir:[-.9,.12,.4]},hemi:{sky:0xd9a68a,ground:0x4c4030,intensity:.38},ambient:{color:0xc49478,intensity:.14},fog:{color:0xe0a878,density:.008},exposure:1.0,horizon:0xf3b06e},
    nightMoon:{sun:{color:0x9fb4e8,intensity:.32,dir:[-.35,.62,.55]},hemi:{sky:0x3a4a78,ground:0x141820,intensity:.16},ambient:{color:0x7f90c0,intensity:.07},fog:{color:0x111a2e,density:.008},exposure:1.0,horizon:0x1d2a4a}
  };
  BUILTIN_LIGHT.akiYuhi=BUILTIN_LIGHT.earlySummerDusk;BUILTIN_LIGHT.fuyuHiru=BUILTIN_LIGHT.winterDay;BUILTIN_LIGHT.fuyuShimoAsa=BUILTIN_LIGHT.winterDay;BUILTIN_LIGHT.predawnBlue=BUILTIN_LIGHT.nightMoon;
  function cloneDeep(o){if(Array.isArray(o))return o.map(cloneDeep);
    if(o&&typeof o==="object"){if(o.isVector3||o.isColor)return o.clone();const r={};Object.keys(o).forEach(k=>{r[k]=cloneDeep(o[k]);});return r;}return o;}
  const arr3=(d)=>Array.isArray(d)?d.slice(0,3):(d&&d.isVector3?[d.x,d.y,d.z]:[0,1,0]);
  function presetState(name,over){
    const NAT=MODS().NAT;let st;
    if(NAT&&NAT.SKY_PRESETS&&NAT.SKY_PRESETS[name])st=cloneDeep(NAT.SKY_PRESETS[name]);
    else{const b=BUILTIN_LIGHT[name]||BUILTIN_LIGHT.springDay;
      st={horizon:b.horizon,sunDir:b.sun.dir.slice(),sunLight:{color:b.sun.color,intensity:b.sun.intensity,dir:b.sun.dir.slice()},
        hemi:Object.assign({},b.hemi),ambient:Object.assign({},b.ambient),fog:Object.assign({},b.fog),exposure:b.exposure,rim:{color:0xd8e4ff,intensity:.12}};}
    if(!st.sunLight)st.sunLight={color:0xffffff,intensity:1,dir:arr3(st.sunDir)};
    if(!st.sunDir)st.sunDir=arr3(st.sunLight.dir);
    if(!st.fog)st.fog={color:0xdfe4ea,density:.008};if(!st.hemi)st.hemi={sky:0xc8d4e4,ground:0x6a6458,intensity:.5};if(!st.ambient)st.ambient={color:0xffffff,intensity:.15};
    if(over){
      if(over.sun){if(over.sun.color!=null)st.sunLight.color=over.sun.color;if(over.sun.intensity!=null)st.sunLight.intensity=over.sun.intensity;
        if(over.sun.dir){const d=V(arr3(over.sun.dir)).normalize();st.sunLight.dir=[d.x,d.y,d.z];st.sunDir=[d.x,d.y,d.z];}}
      ["hemi","ambient","fog","rim"].forEach(k=>{if(over[k])st[k]=Object.assign({},st[k]||{},over[k]);});
      if(over.exposure!=null)st.exposure=over.exposure;
    }
    return st;
  }
  const COLOR_KEY=/^(color|sky|ground|near|far|light|glow|horizon|zenith)$/;
  const _mc1=new THREE.Color(),_mc2=new THREE.Color();
  function mixState(a,b,u,key){
    if(typeof a==="number"&&typeof b==="number"){if(key&&COLOR_KEY.test(key))return _mc1.setHex(a).lerp(_mc2.setHex(b),u).getHex();return lerp(a,b,u);}
    if(Array.isArray(a)&&Array.isArray(b))return a.map((v,i)=>lerp(v,b[i]!==undefined?b[i]:v,u));
    if(a&&b&&typeof a==="object"&&typeof b==="object"){const o={};new Set([...Object.keys(a),...Object.keys(b)]).forEach(k=>{o[k]=(k in a&&k in b)?mixState(a[k],b[k],u,k):(k in a?a[k]:b[k]);});return o;}
    return u<.5?a:b;
  }
  function blendState(a,b,u){
    const NAT=MODS().NAT;
    if(NAT&&typeof NAT.blendPresets==="function"){try{const o=NAT.blendPresets(a,b,u);
      ["sunLight","rim"].forEach(k=>{if(o[k]&&o[k].dir){const d=V(o[k].dir).normalize();o[k].dir=[d.x,d.y,d.z];}});return o;}catch(e){}}
    const o=mixState(a,b,u);if(o.sunDir){const d=V(o.sunDir).normalize();o.sunDir=[d.x,d.y,d.z];}return o;
  }
  function setLight(state,dur){S.lightDirty=true;
    if(!dur||!S.light){S.light=state;S.lightFrom=null;S.lightTo=null;S.lightU=1;return;}
    S.lightFrom=S.light;S.lightTo=state;S.lightU=0;S.lightDur=dur;}

  /* ============================================================
     ゾーンの組み立て
  ============================================================ */
  function zoneGroup(name){const g=new THREE.Group();g.name="okagami-zone-"+name;const o=ZONES[name];g.position.set(o[0],o[1],o[2]);
    g.visible=false;S.stage.add(g);S.zones[name]=g;S.zoneUpdaters[name]=[];return g;}
  function track(zone,obj){if(obj&&obj.userData&&typeof obj.userData.update==="function"&&S.zoneUpdaters[zone])S.zoneUpdaters[zone].push(obj);return obj;}
  function own(obj){if(obj)(S.assets.list||(S.assets.list=[])).push(obj);return obj;}

  function buildSky(){
    const NAT=MODS().NAT;
    S.sky=safeMake("sky",()=>NAT&&NAT.makeSky?NAT.makeSky({radius:700,quality:S.quality}):null,()=>{
      const m=new THREE.Mesh(new THREE.SphereGeometry(700,32,16),new THREE.MeshBasicMaterial({color:0x9fb8d8,side:THREE.BackSide,fog:false,depthWrite:false}));
      m.renderOrder=-10;m.frustumCulled=false;m.userData.setState=(st)=>{if(st&&typeof st.horizon==="number")m.material.color.setHex(st.horizon);else if(st&&st.fog)m.material.color.setHex(st.fog.color);};
      m.userData.update=(dt,t,cam)=>{if(cam)m.position.copy(cam.position);};m.userData.dispose=()=>{m.geometry.dispose();m.material.dispose();};return m;});
    S.sky.name="okagami-sky";S.sky.visible=false;S.stage.add(S.sky);own(S.sky);
  }
  // 白砂(南庭)
  function makeSand(w,d){
    const c=document.createElement("canvas");c.width=256;c.height=256;const x=c.getContext("2d");
    x.fillStyle="#d8d3c6";x.fillRect(0,0,256,256);let s=17;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    for(let i=0;i<9000;i++){const v=196+Math.floor(r()*52);x.fillStyle="rgba("+v+","+(v-3)+","+(v-12)+",.45)";x.fillRect(r()*256,r()*256,1.4,1.4);}
    for(let y=0;y<256;y+=7){x.strokeStyle="rgba(120,112,98,.14)";x.beginPath();x.moveTo(0,y);x.lineTo(256,y+1);x.stroke();}
    const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(w/4,d/4);
    const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.96,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const geo=new THREE.PlaneGeometry(w,d);geo.rotateX(-Math.PI/2);const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;
    m.userData.dispose=()=>{geo.dispose();mat.dispose();tex.dispose();};return m;
  }
  // 母屋の御簾(帝の座の前)。半透明の簾と帽額
  function makeInnerMisu(w,h){
    const c=document.createElement("canvas");c.width=128;c.height=256;const x=c.getContext("2d");
    x.clearRect(0,0,128,256);for(let y=0;y<256;y+=3){x.fillStyle="rgba(150,128,82,.55)";x.fillRect(0,y,128,1.6);}
    for(let k=0;k<4;k++){x.fillStyle="rgba(70,48,30,.7)";x.fillRect(0,40+k*60,128,2);}
    const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;tex.wrapS=THREE.RepeatWrapping;tex.repeat.set(w/1.2,1);
    const mat=new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.8});
    const geo=new THREE.PlaneGeometry(w,h);const m=new THREE.Mesh(geo,mat);m.renderOrder=2;
    const g=new THREE.Group();g.add(m);m.position.y=h/2;
    const bandM=new THREE.MeshStandardMaterial({color:0x7a2a2e,roughness:.7});const bandG=new THREE.BoxGeometry(w+.1,.16,.03);const band=new THREE.Mesh(bandG,bandM);band.position.y=h+.04;g.add(band);
    g.userData.dispose=()=>{geo.dispose();mat.dispose();tex.dispose();bandM.dispose();bandG.dispose();};return g;
  }
  function makeTatami(w,d,ungen){
    const g=new THREE.Group();const geo=new THREE.BoxGeometry(w,.08,d),m1=new THREE.MeshStandardMaterial({color:0xb8a874,roughness:.9}),m2=new THREE.MeshStandardMaterial({color:ungen?0x8a3a5a:0x2c2c2c,roughness:.8});
    const t=new THREE.Mesh(geo,m1);t.position.y=.04;t.receiveShadow=true;g.add(t);
    const eg=new THREE.BoxGeometry(w+.02,.085,.08);[-1,1].forEach(s=>{const e=new THREE.Mesh(eg,m2);e.position.set(0,.04,s*(d/2-.03));g.add(e);});
    g.userData.dispose=()=>{geo.dispose();eg.dispose();m1.dispose();m2.dispose();};return g;
  }
  function addTrees(zone,list,hAt){const M=MODS(),q=S.quality;
    list.forEach((p,i)=>{const t=safeMake(zone+"-tree",()=>M.TRE&&M.TRE.makePine?M.TRE.makePine({height:p[2],lean:p[3]||.15,seed:p[4]||(500+i),quality:p[5]||"low"}):null,()=>{const g=fbGroup("pine");const b=fbBox(.3,p[2],.3,0x3a3a2a);b.position.y=p[2]/2;g.add(b);return g;});
      t.position.set(p[0],hAt(p[0],p[1]),p[1]);t.rotation.y=i*1.3;if(t.userData&&t.userData.setSeason)try{t.userData.setSeason("winter");}catch(e){}
      S.zones[zone].add(own(track(zone,t)));});}
  function densha(zone,label,bays){const M=MODS(),q=S.quality;
    const den=safeMake(label,()=>M.AN&&M.AN.makeDensha?M.AN.makeDensha({bays,quality:q,kizahashi:true}):null,()=>{
      const g=fbGroup("densha"),W=bays*3;const fl=fbBox(W+.4,.12,12.4,0x8a7458);fl.position.set(-1.35-W/2,1.2,-7.35);g.add(fl);
      const rf=fbBox(W+4.6,.5,15.2,0x4a3a30);rf.position.set(-1.35-W/2,4.6,-7.35);g.add(rf);
      for(let i=0;i<=bays;i++){const p=fbBox(.3,3.2,.3,0x9a8466);p.position.set(-1.35-i*3,2.8,-1.35);g.add(p);}return g;});
    S.zones[zone].add(own(track(zone,den)));
    try{if(den.userData.setSeason)den.userData.setSeason("spring");if(den.userData.setShitomi)den.userData.setShitomi(1);if(den.userData.setMisu)den.userData.setMisu(.62);}catch(e){}
    return den;}
  function flatH(x,z){return .04*Math.sin(x*.21)*Math.cos(z*.17)+.03*Math.sin(x*.07+z*.05);}
  function hMiyako(x,z){let h=flatH(x,z);const out=Math.max(0,x-15)+Math.max(0,z-27)+Math.max(0,-29-x)+Math.max(0,-21-z);if(out>0)h+=Math.min(1.4,out*.03);
    if(x>-24&&x<10&&z>-16&&z<12)h*=.2;return h;}
  const TSUIJI=[[14,-20],[14,26],[-28,26],[-28,-20],[14,-20]];
  function cityGround(zone,label,season){const M=MODS(),q=S.quality,z=S.zones[zone];
    const terrain=safeMake(label+"-terrain",()=>M.NAT&&M.NAT.makeTerrain?M.NAT.makeTerrain({size:260,segments:q==="low"?70:q==="medium"?110:150,heightAt:hMiyako,quality:q,soilPatches:.1}):null,
      ()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(260,260),fbMat(0x6a6a48));m.rotation.x=-Math.PI/2;m.receiveShadow=true;const g=fbGroup("terrain");g.add(m);return g;});
    try{if(terrain.userData.setSeason)terrain.userData.setSeason(season||"winter");}catch(e){}
    z.add(own(terrain));
    const sand=makeSand(20,10);sand.position.set(-6,.015,5.2);z.add(own(sand));
    const ts=safeMake(label+"-tsuiji",()=>M.AN&&M.AN.makeTsuiji?M.AN.makeTsuiji({points:TSUIJI,quality:down(q)}):null,()=>fbGroup("tsuiji"));z.add(own(track(zone,ts)));
    const ridges=safeMake(label+"-ridges",()=>M.NAT&&M.NAT.makeKyotoRidges?M.NAT.makeKyotoRidges({center:[0,0],sides:["east","west","north"],quality:q}):
      (M.NAT&&M.NAT.makeHills?M.NAT.makeHills({center:[0,0],quality:q,ridges:[{distance:520,height:62,arcStart:.65,arcEnd:2.45,color:0x6f7f8c,seed:401,roughness:.45,forest:true},{distance:620,height:78,arcStart:3.95,arcEnd:5.6,color:0x7d8b9a,seed:405,roughness:.5,forest:true}]}):null),()=>fbGroup("ridges"));
    z.add(own(track(zone,ridges)));S.assets[zone+"Hills"]=ridges;
    addTrees(zone,[[10,-14,8],[-24,-12,9],[11,18,7.5],[-25,20,8.5],[20,30,9],[-34,30,9.5],[30,-10,10],[-40,0,10]],hMiyako);
  }

  /* --- 内裏(清涼殿に見立てる): 5間の殿舎。帝は母屋中央の御簾の内、左大臣は東(帝の左)、右大臣は西 --- */
  const DAIRI={mikado:[-8.85,1.2,-5.7],misuZ:-4.38,tokihira:[-7.35,1.2,-2.85],michizane:[-10.35,1.2,-2.85],desk:[-13.35,1.2,-2.9],hoou:[-4.35,1.2,-2.95],sunoko:[-2.6,1.14,-.65]};
  function buildDairi(){
    zoneGroup("dairi");cityGround("dairi","dairi","spring");
    S.assets.dairiDen=densha("dairi","dairi-densha",5);
    const z=S.zones.dairi;
    const tat=makeTatami(1.9,1.0,true);tat.position.set(DAIRI.mikado[0],1.2,DAIRI.mikado[2]);z.add(own(tat));
    const misu=makeInnerMisu(2.8,2.2);misu.position.set(DAIRI.mikado[0],1.22,DAIRI.misuZ);z.add(own(misu));
    [DAIRI.tokihira,DAIRI.michizane].forEach(p=>{const t=makeTatami(1.3,.9,false);t.position.set(p[0],1.2,p[2]);z.add(own(t));});
    // 呉竹の台(清涼殿の東庭の目印)
    const M=MODS();const bam=safeMake("dairi-bamboo",()=>M.TRE&&M.TRE.makeBambooGrove?M.TRE.makeBambooGrove({width:2.4,depth:1.2,height:5.5,seed:81,quality:"low"}):null,()=>fbGroup("bamboo"));
    bam.position.set(2.8,0,3.6);z.add(own(track("dairi",bam)));
    const desk=safeMake("dairi-desk",()=>M.AN&&M.AN.makeFuzukue?M.AN.makeFuzukue({quality:S.quality}):null,()=>{const g=fbGroup("desk");const b=fbBox(.75,.04,.36,0x5a3e28);b.position.y=.31;g.add(b);return g;});
    desk.position.set(DAIRI.desk[0],1.2,DAIRI.desk[2]+.5);z.add(own(track("dairi",desk)));S.assets.dairiDesk=desk;
    S.assets.dairiLamp=lampAt("dairi",[DAIRI.mikado[0]+.9,1.2,DAIRI.mikado[2]-.6]);
    S.assets.dairiLamp2=lampAt("dairi",[DAIRI.hoou[0]+.7,1.2,DAIRI.hoou[2]-.3]);
  }
  function lampAt(zone,p){const M=MODS();
    const l=safeMake(zone+"-lamp",()=>M.AN&&M.AN.makeToudai?M.AN.makeToudai({quality:S.quality}):null,()=>{const g=fbGroup("lamp");const b=fbBox(.05,.8,.05,0x111111);b.position.y=.4;g.add(b);const f=new THREE.Object3D();f.position.y=.86;g.add(f);g.userData.flame=f;return g;});
    l.position.set(p[0],p[1],p[2]);l.visible=false;S.zones[zone].add(own(track(zone,l)));return l;}

  /* --- 紅梅殿(道真の邸): 3間の殿舎、南庭に白梅 --- */
  const KOBAI={sunoko:[-5.85,1.14,-.62],hisashi:[-5.85,1.2,-2.75],ume:[-2.3,0,3.6],shisha:[-5.85,0,3.7],son1:[-7.5,0,3.1],son2:[-4.2,0,3.1],childL:[-6.38,1.14,-.3],childR:[-5.32,1.14,-.28]};
  function buildKobai(){
    zoneGroup("kobai");cityGround("kobai","kobai");
    S.assets.kobaiDen=densha("kobai","kobai-densha",3);
    const M=MODS(),z=S.zones.kobai;
    const ume=safeMake("ume",()=>M.FIG&&M.FIG.makeUme?M.FIG.makeUme({height:3.8,seed:11,quality:S.quality,bloom:"shiro"}):null,()=>{const g=fbGroup("ume");const b=fbBox(.2,2.4,.2,0x3a3028);b.position.y=1.2;g.add(b);const c=fbBox(2.2,1.2,2.2,0xf2eeee);c.position.y=2.6;g.add(c);return g;});
    ume.position.set(KOBAI.ume[0],hMiyako(KOBAI.ume[0],KOBAI.ume[2]),KOBAI.ume[2]);ume.rotation.y=.8;z.add(own(track("kobai",ume)));S.assets.ume=ume;
    const ume2=safeMake("ume2",()=>M.FIG&&M.FIG.makeUme?M.FIG.makeUme({height:2.8,seed:23,quality:down(S.quality),bloom:"kobai",petals:false}):null,()=>fbGroup("ume2"));
    ume2.position.set(-11.5,0,5.6);ume2.rotation.y=2.1;z.add(own(track("kobai",ume2)));
    const desk=safeMake("kobai-desk",()=>M.AN&&M.AN.makeFuzukue?M.AN.makeFuzukue({quality:S.quality}):null,()=>{const g=fbGroup("desk");const b=fbBox(.75,.04,.36,0x5a3e28);b.position.y=.31;g.add(b);return g;});
    desk.position.set(KOBAI.hisashi[0],1.2,KOBAI.hisashi[2]+.5);desk.visible=false;z.add(own(track("kobai",desk)));S.assets.kobaiDesk=desk;
    S.assets.kobaiLamp=lampAt("kobai",[KOBAI.hisashi[0]+.75,1.2,KOBAI.hisashi[2]-.3]);
  }

  /* --- 山崎: 北岸に草庵、南に淀川 --- */
  const RIVER_Z=24,RIVER_Y=-.55;
  function hYama(x,z){let h=.18*Math.sin(x*.13)*Math.cos(z*.11)+.1*Math.sin(x*.05+z*.07);
    if(z<-14)h+=Math.pow((-z-14)*.09,1.4);
    const d=Math.abs(z-RIVER_Z);if(d<26)h=lerp(h,-1.4,ease(clamp01((26-d)/9)));
    const w=Math.max(0,1-Math.hypot(Math.max(0,Math.abs(x)-3.2),Math.max(0,Math.abs(z)-3.2))/2.4);h=h+(0.05-h)*w;return h;}
  function buildYamazaki(){
    const z=zoneGroup("yamazaki"),M=MODS(),q=S.quality;
    const terrain=safeMake("yama-terrain",()=>M.NAT&&M.NAT.makeTerrain?M.NAT.makeTerrain({size:300,segments:q==="low"?80:q==="medium"?120:170,heightAt:hYama,quality:q}):null,
      ()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(300,300),fbMat(0x5f6a40));m.rotation.x=-Math.PI/2;const g=fbGroup("terrain");g.add(m);return g;});
    try{if(terrain.userData.setSeason)terrain.userData.setSeason("winter");}catch(e){}
    z.add(own(terrain));
    const water=safeMake("yama-river",()=>M.FIG&&M.FIG.makeWater?M.FIG.makeWater({width:640,depth:44,seg:q==="low"?60:110,color:0x35505a,amp:.04}):null,()=>{const g=fbGroup("river");const m=new THREE.Mesh(new THREE.PlaneGeometry(640,44),fbMat(0x35505a,{roughness:.2}));m.rotation.x=-Math.PI/2;g.add(m);return g;});
    water.position.set(0,RIVER_Y,RIVER_Z);z.add(own(track("yamazaki",water)));
    const hut=safeMake("yama-hut",()=>M.AN&&M.AN.makeAn?M.AN.makeAn({quality:q}):null,()=>{const g=fbGroup("hut");const f=fbBox(3.2,.5,3.4,0x7a6a52);f.position.y=.25;g.add(f);const r=fbBox(4.6,.3,4.6,0x5a4e40);r.position.y=2.8;g.add(r);g.userData.anchors={};return g;});
    hut.position.set(0,.05,0);z.add(own(track("yamazaki",hut)));S.assets.hut=hut;
    try{if(hut.userData.setSeason)hut.userData.setSeason("winter");}catch(e){}
    const A=(hut.userData&&hut.userData.anchors)||{};const a=A.seat;S.assets.hutSeat=a&&a.position?{pos:a.position.clone().add(hut.position),rotY:a.rotation?a.rotation.y:0}:{pos:V([0,.61,1.2]),rotY:0};
    const boat=safeMake("boat",()=>M.FIG&&M.FIG.makeKawabune?M.FIG.makeKawabune({length:6.4}):null,()=>{const g=fbGroup("boat");const b=fbBox(6.4,.4,1.5,0x6a5238);b.position.y=.2;g.add(b);g.userData.deckY=.12;return g;});
    boat.position.set(30,RIVER_Y,RIVER_Z-4);boat.rotation.y=Math.PI;z.add(own(track("yamazaki",boat)));S.assets.boat=boat;
    const sg=safeMake("shigarami",()=>M.FIG&&M.FIG.makeShigarami?M.FIG.makeShigarami({length:5.5}):null,()=>fbGroup("shigarami"));
    sg.position.set(-8,RIVER_Y,RIVER_Z-15.5);sg.rotation.y=.15;z.add(own(sg));S.assets.shigarami=sg;
    const hills=safeMake("yama-hills",()=>M.NAT&&M.NAT.makeHills?M.NAT.makeHills({center:[0,0],quality:q,ridges:[
      {distance:240,height:70,arcStart:-2.2,arcEnd:-.9,color:0x5e6c72,seed:611,roughness:.55,forest:true},   // 天王山
      {distance:300,height:48,arcStart:-.9,arcEnd:.9,color:0x7b8a96,seed:613,roughness:.5,forest:true},
      {distance:330,height:58,arcStart:1.0,arcEnd:2.6,color:0x6e7e8a,seed:617,roughness:.5,forest:true}]}):null,()=>fbGroup("hills"));
    z.add(own(track("yamazaki",hills)));S.assets.yamazakiHills=hills;
    // 遠ざかる都の木立(「君が住む宿の梢」)
    addTrees("yamazaki",[[150,-6,14,.05,701],[164,2,16,.08,702],[178,-10,13,.05,703],[196,0,15,.1,704],[212,-8,14,.05,705],[230,-2,16,.06,706],
      [-6,-6,8,.3,707,down(q)],[7,-7,7,.25,708],[-14,-3,9,.2,709],[22,-12,9],[-28,-14,10],[40,-16,9],[-45,-12,9.5],[60,-10,10],[90,-12,11],[120,-8,12]],hYama);
  }

  /* --- 明石の駅: 駅家と明石の海、淡路の島影 --- */
  const SHORE_Z=13,SEA_Y=-.5;
  function hAkashi(x,z){let h=.12*Math.sin(x*.11)*Math.cos(z*.09)+.08*Math.sin(x*.04+z*.06);
    if(z>SHORE_Z-6)h=lerp(h,-1.3,ease(clamp01((z-(SHORE_Z-6))/10)));
    if(z<-12)h+=Math.pow((-z-12)*.07,1.3);
    if(Math.abs(x)<8&&z>-8&&z<6)h*=.15;return h;}
  function buildAkashi(){
    const z=zoneGroup("akashi"),M=MODS(),q=S.quality;
    const terrain=safeMake("akashi-terrain",()=>M.NAT&&M.NAT.makeTerrain?M.NAT.makeTerrain({size:300,segments:q==="low"?80:q==="medium"?120:160,heightAt:hAkashi,quality:q}):null,
      ()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(300,300),fbMat(0x7a7356));m.rotation.x=-Math.PI/2;const g=fbGroup("terrain");g.add(m);return g;});
    try{if(terrain.userData.setSeason)terrain.userData.setSeason("winter");}catch(e){}
    z.add(own(terrain));
    const sea=safeMake("akashi-sea",()=>M.FIG&&M.FIG.makeWater?M.FIG.makeWater({width:900,depth:640,seg:q==="low"?50:90,color:0x2d4f63,amp:.07,scale:.6}):null,()=>{const g=fbGroup("sea");const m=new THREE.Mesh(new THREE.PlaneGeometry(900,640),fbMat(0x2d4f63,{roughness:.2}));m.rotation.x=-Math.PI/2;g.add(m);return g;});
    sea.position.set(0,SEA_Y,SHORE_Z+320);z.add(own(track("akashi",sea)));S.assets.sea=sea;
    const ek=safeMake("ekika",()=>M.FIG&&M.FIG.makeEkika?M.FIG.makeEkika():null,()=>{const g=fbGroup("ekika");const f=fbBox(7.8,.6,5.2,0x8a7458);f.position.set(0,.3,-2.6);g.add(f);const r=fbBox(10,.4,8,0x4e4f55);r.position.set(0,3.6,-2.6);g.add(r);
      g.userData.anchors={seat:[-1.3,.66,.5],standGarden:[1.6,.24,2.3]};return g;});
    ek.position.set(0,0,0);z.add(own(ek));S.assets.ekika=ek;
    const hills=safeMake("awaji",()=>M.NAT&&M.NAT.makeHills?M.NAT.makeHills({center:[0,0],quality:q,ridges:[
      {distance:430,height:52,arcStart:-.75,arcEnd:.55,color:0x7d8ea0,seed:821,roughness:.45,forest:true},       // 淡路島
      {distance:260,height:44,arcStart:2.0,arcEnd:4.2,color:0x66767e,seed:823,roughness:.5,forest:true}]}):null,()=>fbGroup("hills")); // 背後の丘
    hills.rotation.y=Math.PI;z.add(own(track("akashi",hills)));S.assets.akashiHills=hills;
    addTrees("akashi",[[-9,6,6.5,.45,801],[10,7,7,.5,802],[-20,9,6,.6,803],[24,8,6.5,.55,804],[-34,7,7,.4,805],[38,6,6,.5,806],[-14,-10,8],[14,-12,8.5],[-26,-16,9],[30,-18,9]],hAkashi);
  }

  /* --- 人物(徒然草・枕草子と同じ彫刻の人物 TSURE_FIGURES。姿勢は作る時に決まるので、姿勢ごとに一体ずつ作る) ---
     roujin(hold)= 床に座る貴人(束帯・直衣は袍の色と冠で表す)  roujin(walk)= 立ち姿  kenko = 僧形(出家ののちの道真・宇多法皇)
     mago = 幼い子(held は膝の上、play は立ち姿)。冠は OKAGAMI_FIGURES.makeKanmuri を頭に載せる */
  const YOUNG={seed:37,age:30,thin:.1,smile:0,scalp:"hair",hairC:0x1c1814,beard:"none",whiskers:0,skin:0xc49a74,skinRed:0xb87c62,
    wrinkles:.15,spots:0,browHairs:200,brow:0x2a2420,browDrop:.008,nose:1,jaw:1,browK:1,hood:1,earL:1,neckR:1,gazePitch:.02,eyeTilt:0,
    eyeOpenU:.0052,eyeOpenL:.0032};
  const young=(o)=>Object.assign({},YOUNG,o);
  // 道真(五十七、八)。天神像(束帯天神像)に倣い、八の字の口髭・細く尖った長い顎鬚・内が下がり外へ上がる太い眉の、
  // 引き締まった厳しい顔。髪と髭は黒(わずかに白を混ぜる)
  const MICHI_HEAD={seed:51,age:56,thin:.2,taper:.12,faceW:.93,hairC:0x2a2420,beard:"tenjin",beardLen:.15,eboshi:false,wrinkles:.7,spots:2,smile:-.35,
    brow:0x1c1816,browHairs:320,browDrop:.002,jaw:1.04,nose:1.05,browK:1.05,hood:1.05};
  // 袍の色(位袍)と表袴。k = 袍/狩衣、s = 袴
  const PAL={
    // 道真の袍は天神像の通例に合わせて黒(輪無唐草をかすかに)
    kuro:{k:{ground:"#17151a",fig:"#24212a",fig2:"#2c2833",r:.15,alpha:.4,seed:50},s:{ground:"#e9e4d8",fig:"#f2eee4",fig2:"#f6f2ea",r:.12,px:256,alpha:.35,seed:52}},
    asamurasaki:{k:{ground:"#6a4c86",fig:"#7a5c94",fig2:"#8a6ca2",r:.15,alpha:.35,seed:51},s:{ground:"#e9e4d8",fig:"#f2eee4",fig2:"#f6f2ea",r:.12,px:256,alpha:.35,seed:52}},
    fukamurasaki:{k:{ground:"#3a2448",fig:"#4a3058",fig2:"#56386a",r:.15,alpha:.35,seed:53},s:{ground:"#e9e4d8",fig:"#f2eee4",fig2:"#f6f2ea",r:.12,px:256,alpha:.35,seed:54}},
    noshi:{k:{ground:"#ece7dc",fig:"#f6f2ea",fig2:"#e2dccd",r:.16,alpha:.55,seed:55},s:{ground:"#9e2c2a",fig:"#b03a34",fig2:"#a8342e",r:.12,px:256,alpha:.3,seed:56}},
    hi:{k:{ground:"#a3402c",fig:"#b4513a",fig2:"#c0603e",r:.15,alpha:.3,seed:57},s:{ground:"#e9e4d8",fig:"#f2eee4",fig2:"#f6f2ea",r:.12,px:256,alpha:.35,seed:58}},
    moegi:{k:{ground:"#56683a",fig:"#66784a",fig2:"#748656",r:.14,alpha:.35,seed:59},s:{ground:"#d9d2c2",fig:"#e6e0d2",fig2:"#efeadf",r:.12,px:256,alpha:.3,seed:60}},
    hanada:{k:{ground:"#3e5a78",fig:"#4c6a88",fig2:"#5a7896",r:.14,alpha:.35,seed:61},s:{ground:"#d9d2c2",fig:"#e6e0d2",fig2:"#efeadf",r:.12,px:256,alpha:.3,seed:62}},
    asa:{k:{ground:"#b8ac8c",fig:"#c2b696",fig2:"#ccc0a0",r:.13,alpha:.25,seed:63},s:{ground:"#9c8f70",fig:"#a69a7a",fig2:"#b0a484",r:.12,px:256,alpha:.25,seed:64}},
    kachi:{k:{ground:"#6e5c44",fig:"#786650",fig2:"#82705a",r:.13,alpha:.25,seed:65},s:{ground:"#8e8064",fig:"#988a6e",fig2:"#a29478",r:.12,px:256,alpha:.25,seed:66}}
  };
  /* 人物ごとの描き分け(「鴻門の会」の CAST に倣う): body=[横幅(胴の太さ), 背丈] の倍率、neck=[うつむき, 首の向き] の癖、
     head=顔(骨格 cran/jaw/faceW/taper、頬 cheekFat、鼻 nose、眉 browK、目 eyeOpenU/eyeTilt、髭 beard、肌 skin)、
     kyo=束帯の下襲の裾、tachi=飾太刀。頭は背丈ほどには大きさを変えない(体だけ伸び縮みさせて頭を戻す) */
  // 時平(二十八、九)。『大鏡』に「御かたちすぐれ」とある若い左大臣。背が高く細身、面長で鼻筋が通り、
  // 眉が濃くつり気味の目、細い口髭。顎を少し上げた自信のある構え
  const TOKI_HEAD=young({seed:53,age:24,eboshi:false,thin:0,wrinkles:0,nlfAmt:.25,creaseAmt:.35,underEyeAmt:.3,hairC:0x110e0c,brow:0x110e0c,browHairs:300,browDrop:-.002,jaw:1.05,nose:1.08,browK:1.06,
    cran:[.98,1.03,1.0],faceW:.9,taper:.16,cheekFat:.6,eyeTilt:.08,eyeOpenU:.0062,eyeOpenL:.0036,smile:.3,beard:"hige",beardLen:.022,skin:0xd6ae8c,skinRed:0xc89078});
  /* 目の調整(全員共通、「鴻門の会」の虞・張良の目元に倣う)。彫刻の人物の既定の目は、上瞼が黒目の上端に届かず下瞼が黒目の下を
     深く隠すため、黒目の上に白目が出て「見開いて睨む」目になった。人の目は上瞼が黒目の上を少し覆い、下瞼は黒目の下端に沿う。
     そこで瞼の開きを上下ほぼ等しく(黒目の中心と瞼の中心をそろえる)、眼球と目の幅を少し大きく、黒目を深い焦茶に、
     上の睫毛の線を濃くして目の輪郭を締め、白目は落ち着いた色に。眉は目に近づけ、毛の筆致に柔らかな弧を重ねる。
     視線(gazePitch: 瞼も追従する)は人物ごとに FIGS の eye で前へ戻す(瞼の開きは上書きしない) */
  const EYE={eyeOpenU:.0052,eyeOpenL:.0048,eyeW:.0155,eyeR:.0126,irisR:.2,pupilR:.058,iris:[56,36,26],sclera:[222,214,202],catchlight:true,lash:1.6,lashL:.18,
    hood:.9,underEyeAmt:.35,lidAmt:.7,browY:-.0035,softBrow:.5,browAmt:.7,browW:.9};
  /* 子ども(虞の柔らかな顔立ちに倣って可愛らしく): 大人の骨格を縮めた顔は口と頬のまわりに塊が残って不気味だったので、
     大きく滑らかな塊だけで作る幼い顔(babyFace: 丸い顔・低くふっくらした頬・小さな顎と口・柔らかな眉骨)にし、
     小さな鼻(鼻まわりの溝も縮める alarK)、顔から飛び出さない大きさの黒目がちな目と濃い睫毛、毛穴を抑えた肌。
     表情は泣き顔にせず、少し伏せた目と穏やかな口元で父を慕う寂しさを表す */
  const KID_EYE={irisR:.23,pupilR:.062,iris:[52,33,23],sclera:[220,212,202],catchlight:true,lash:1.6,eyeR:.0132,eyeW:.017,eyeOpenU:.0072,eyeOpenL:.0056,eyeApY:0};
  const KID_FACE={babyFace:.95,cheekFat:0,cran:[1.06,1.14,1.08],kidWarp:.86,faceCurve:12,nose:.58,alarK:.62,nlfAmt:0,mouthW:.0165,
    lipU:.0046,lipL:.006,lipUvol:.0018,lipLvol:.0026,smile:.8,gazePitch:.1,browY:.002,poreAmt:.2,skin:0xeebc98,skinRed:0xe69c86,blushC:0xe48a7a};
  /* 大人の骨格(全員共通の土台、人物ごとの head で上書き): 彫刻の顔は正面が一枚の平らな面で、斜めから見ると円筒に貼った面のようだった。
     目尻の外から耳へ顔を回り込ませ(faceCurve: 人物キットに追加)、下顎角を少し狭め、
     頬のこけと法令線を弱め、唇に厚みを持たせる。頬骨の段差(目の下の細い頬の塊の稜線と、頬骨と下顎角の間のくぼみ)は、
     頬の塊を小さく(cheekK)、頬骨を控えめに(zygK)、そのくぼみを埋めて(cheekFill: 人物キットに追加)輪郭をなだらかにする。
     顔の型は全員同じにせず人物ごとに付ける(全員を細長くすると見分けがつかない):
       面長(道真・時平・駅長: taper で顎へ絞り faceW を狭める)、丸顔(帝・次男・法皇: kidWarp で下顔を短く、chinK で顎を小さく)、
       がっしり(使者・船頭: 顔幅を少し広く、絞りを弱く。頬の肉・下顎角・顎を強く張ると口の横に肉が垂れた台形の不自然な顔になる)、
       卵形(長男: その中間) */
  const FACE={faceCurve:50,ramK:.8,zygK:.85,cheekK:.6,cheekFill:1.3,nlfAmt:.6,lipU:.0046,lipL:.0058,lipUvol:.0018,lipLvol:.0024};
  const FIGS={
    michizane:{eye:{gazePitch:.08},make:"roujin",pose:"hold",head:MICHI_HEAD,pal:PAL.kuro,kan:{},shakuSit:true,kyo:{color:0x221d24,edge:0x7a2e30},proxy:"michizane",labelY:1.5},
    tokihira:{eye:{gazePitch:.03},make:"roujin",pose:"hold",head:TOKI_HEAD,pal:PAL.fukamurasaki,kan:{},shakuSit:true,body:[.96,1.05],neck:[-.05,0],kyo:{color:0x2e1d38,edge:0x8a2f45,len:1.9},proxy:"tokihira",labelY:1.5},
    // 醍醐天皇(十七)。小柄で頬のふくらみが残る若い顔、髭は無い。白の御引直衣に紅の長袴
    mikado:{eye:{gazePitch:.03},make:"roujin",pose:"hold",head:young({seed:57,age:17,eboshi:false,thin:0,wrinkles:0,skin:0xdcb498,skinRed:0xd09480,cheekFat:.8,jaw:.9,nose:.92,browK:.82,
      cran:[1.02,.96,1.0],kidWarp:.88,faceW:1.03,taper:.04,chinK:.85,eyeOpenU:.0058,smile:.1,browHairs:170,brow:0x2a221c}),pal:PAL.noshi,kan:{},body:[.92,.94],proxy:"mikado",labelY:1.45},
    tokihiraStand:{eye:{gazePitch:.03},make:"roujin",pose:"walk",head:TOKI_HEAD,pal:PAL.fukamurasaki,kan:{},prop:"shaku",body:[.95,1.07],neck:[-.06,0],kyo:{color:0x2e1d38,edge:0x8a2f45,len:2.2},tachi:true,proxy:"tokihira",labelY:2.1},
    // 宣命の使い(四十代の官人)。小太りで丸顔、太い眉と口髭・あご髭、赤ら顔
    shisha:{eye:{gazePitch:.08},make:"roujin",pose:"walk",head:young({seed:61,age:44,eboshi:false,thin:0,cheekFat:.7,faceW:1.0,taper:.06,ramK:.85,jaw:1.04,nose:1.1,browK:1.22,wrinkles:.45,
      beard:"hige",beardLen:.045,browHairs:330,skin:0xc48e6a,skinRed:0xba7660}),pal:PAL.hi,kan:{},prop:"senmyo",body:[1.15,.97],kyo:{color:0x3a1a16,edge:0xa0402c,len:1.5},proxy:"shisha",labelY:2.0,low:true},
    // 男君たち: 兄は角ばった顎に薄い口髭、弟は細面のまだ若い顔
    son1:{eye:{gazePitch:.05},make:"roujin",pose:"walk",head:young({seed:63,age:27,eboshi:true,eboH:.25,jaw:1.08,nose:1.06,browK:1.08,cran:[1.0,1.0,1.02],beard:"hige",beardLen:.012,thin:.2,taper:.09,faceW:.97,kidWarp:.95}),pal:PAL.moegi,prop:"none",body:[1.02,1.03],proxy:"son",labelY:2.05,low:true},
    son2:{eye:{gazePitch:.06},make:"roujin",pose:"walk",head:young({seed:67,age:18,eboshi:true,eboH:.23,thin:0,cheekFat:.8,jaw:.9,nose:.95,browK:.86,taper:.06,kidWarp:.89,chinK:.85,eyeOpenU:.0056,smile:-.3}),pal:PAL.hanada,prop:"none",body:[.92,.96],neck:[.1,0],proxy:"son2",labelY:1.95,low:true},
    // 幼い女君・男君: 父との別れを慕う寂しげな顔(少し伏せた目・穏やかな口元。泣き顔のへの字口は不気味に見えたので避ける)。頭はやや小さめ。
    // 男君は父の脇に座り込んで寄り添う(手の雛人形は外す)
    girl:{make:"mago",pose:"held",sex:"girl",head:KID_FACE,headK:.9,proxy:"child2",labelY:.95},
    boy:{make:"mago",pose:"held",sex:"boy",head:Object.assign({},KID_FACE,{seed:43,gazePitch:.14,skin:0xe6b48e,babyFace:.98}),headK:.9,noDoll:true,
      pal:{up:{ground:"#5c7a36",fig:"#e6ecd2",fig2:"#f0e6bc",r:.15,seed:9},lo:{ground:"#3c4a68",fig:"#56658a",fig2:"#4a5878",r:.12,alpha:.3,seed:13}},proxy:"child",labelY:.95},
    // 宇多法皇(三十四)。兼好と見分けがつくよう、髭の無いふっくらした若い顔に香染の法衣
    hoou:{eye:{gazePitch:.14},make:"kenko",pose:"read",head:{seed:71,age:34,thin:0,jaw:1.1,faceW:1.07,cheekFat:1.1,kidWarp:.89,taper:.03,chinK:.9,cran:[1.02,.97,1.0],smile:.3,beard:"none",stubAmt:.1,robe:0x9a7442,robeBand:0x6a4e2a,wrinkles:.15,spots:0},proxy:"hoou",labelY:1.35},
    // 出家ののちの道真: 道真の顔のまま、剃った頭を頭巾で包む(渡唐天神像に倣う)。法衣は鈍色
    monkKneel:{eye:{gazePitch:.2},make:"kenko",pose:"kneel",head:Object.assign({},MICHI_HEAD,{scalp:"stubble",stubAmt:.12,robe:0x4d4a46,robeBand:0x34312e}),zukin:true,proxy:"michizane",labelY:1.25},
    monkGaze:{eye:{gazePitch:.04},make:"kenko",pose:"gaze",head:Object.assign({},MICHI_HEAD,{scalp:"stubble",stubAmt:.12,robe:0x4d4a46,robeBand:0x34312e}),zukin:true,proxy:"michizane",labelY:1.35},
    // 明石の駅長: 白髪・白い短いあご髭の老人。背が縮み、首を前へ落とした姿
    ekichou:{eye:{gazePitch:.08,underEyeAmt:.25},make:"roujin",pose:"walk",head:{seed:29,age:70,eboshi:true,eboH:.22,beard:"long",beardLen:.06,hairC:0xcac4ba,brow:0xb8b1a6,thin:.35,taper:.12,faceW:.93,wrinkles:1,spots:4,smile:-.6,nose:1.12,browK:1.15},
      pal:PAL.asa,prop:"none",body:[1.0,.92],neck:[.16,0],proxy:"ekichou",labelY:1.9},
    // 船頭: 日に焼けたがっしりした男。幅の広い顔と鼻、無精髭
    sendou:{eye:{gazePitch:.04},make:"roujin",pose:"walk",head:young({seed:73,age:45,eboshi:true,eboH:.17,skin:0x9c6a48,skinRed:0x94604a,beard:"stubble",stubAmt:.6,whiskers:220,faceW:1.04,taper:.03,ramK:.92,kidWarp:.96,chinK:1.05,jaw:1.08,nose:1.2,
      cheekFat:.5,browK:1.2,wrinkles:.6,thin:.15}),pal:PAL.kachi,prop:"none",body:[1.13,.95],proxy:null,labelY:1.9,low:true}
  };
  const PROXIES=["michizane","tokihira","mikado","hoou","shisha","son","son2","child","child2","ekichou"];
  // 手に持たせる小道具(徒然草の老人の扇と同じ付け方: 握りが原点、+Y へ伸びる)
  function handProp(kind){
    const mats=[],geos=[];const mk=(geo,color,rough)=>{const m=new THREE.MeshStandardMaterial({color,roughness:rough||.6});mats.push(m);geos.push(geo);const me=new THREE.Mesh(geo,m);me.castShadow=true;return me;};
    const g=new THREE.Group();
    if(kind==="shaku"){const geo=new THREE.BoxGeometry(.058,.34,.009);geo.translate(0,.10,0);g.add(mk(geo,0xcbb488,.55));}  // 笏(木製)
    else if(kind==="senmyo"){const geo=new THREE.CylinderGeometry(.017,.017,.30,14);geo.translate(0,.08,0);g.add(mk(geo,0xe8dca8,.8)); // 宣命(黄紙の巻物)
      const ax=new THREE.CylinderGeometry(.006,.006,.33,8);ax.translate(0,.08,0);g.add(mk(ax,0x5a3a22,.5));}
    g.userData.dispose=()=>{geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());};return g;}
  function buildFig(key){
    const c=FIGS[key],M=MODS(),TF=(typeof TSURE_FIGURES!=="undefined")?TSURE_FIGURES:null;
    const q=c.low?down(S.quality):S.quality;
    const hp=Object.assign({},c.make==="mago"?{}:FACE,c.head||{},c.make==="mago"?KID_EYE:EYE,c.eye||{});
    const f=safeMake("fig-"+key,()=>{if(!TF)return null;
      if(c.make==="roujin")return TF.makeRoujin({pose:c.pose,quality:q,headParams:hp,palette:c.pal,fan:!!(c.prop&&c.prop!=="none"),variant:"okagami"});
      if(c.make==="kenko")return TF.makeKenko({pose:c.pose,quality:q,headParams:hp});
      if(c.make==="mago")return TF.makeMago({pose:c.pose,sex:c.sex,quality:q,headParams:hp,palette:c.pal});
      return null;},()=>fbFigure(0x6a4c86,c.pose==="walk"?1.6:1.0));
    const ud=f.userData;
    // 冠
    if(c.kan&&M.FIG&&M.FIG.makeKanmuri&&ud.head&&ud.head.children[0]){try{const k=M.FIG.makeKanmuri(c.kan);ud.head.children[0].add(k);own(k);}catch(e){console.error("[okagami] kanmuri:",e);}}
    // 出家ののちの道真の頭巾
    if(c.zukin&&M.FIG&&M.FIG.makeZukin&&ud.head&&ud.head.children[0]){try{const z=M.FIG.makeZukin();ud.head.children[0].add(z);own(z);}catch(e){console.error("[okagami] zukin:",e);}}
    // 座った束帯の人物は笏を両手で膝の上に立てて持つ(天神像の姿)
    if(c.shakuSit&&c.make==="roujin"){const sk=handProp("shaku");sk.position.set(.004,.205,.30);sk.rotation.set(-.32,0,0);f.add(sk);own(sk);ud.shaku=sk;}
    // 扇を笏・宣命に持ち替える
    if(ud.anchors&&ud.anchors.fan&&c.prop&&c.prop!=="none"){const fan=ud.anchors.fan;fan.visible=false;
      const pr=handProp(c.prop);pr.position.copy(fan.position);pr.quaternion.copy(fan.quaternion);fan.parent.add(pr);own(pr);}
    // 束帯の下襲の裾と飾太刀
    if(c.kyo&&M.FIG&&M.FIG.makeKyo){try{const k=M.FIG.makeKyo(Object.assign({seated:c.pose==="hold"},c.kyo));f.add(k);own(k);}catch(e){console.error("[okagami] kyo:",e);}}
    if(c.tachi&&M.FIG&&M.FIG.makeTachi){try{const t=M.FIG.makeTachi();t.position.set(.22,.86,.12);t.rotation.set(-.38,.12,0);
      f.add(t);own(t);}catch(e){console.error("[okagami] tachi:",e);}}
    // 体格: 体を横幅 bx・背丈 by に伸び縮みさせ、頭は背丈ほど変えない
    if(c.body){const bx=c.body[0],by=c.body[1],hk=1+(by-1)*.3;f.scale.set(bx,by,bx*(1+(bx-1)*.5));
      if(ud.head)ud.head.scale.set(hk/bx,hk/by,hk/f.scale.z);}
    // 子の毬杖と毬は別れの場には置かない
    if(c.make==="mago"&&ud.anchors){if(ud.anchors.mallet)ud.anchors.mallet.visible=false;if(ud.anchors.ball)ud.anchors.ball.visible=false;if(c.noDoll&&ud.anchors.doll)ud.anchors.doll.visible=false;}
    if(c.headK&&ud.head)ud.head.scale.multiplyScalar(c.headK);
    f.visible=false;ud.saigenCustom=true;ud.hideLabel=true;ud.neck=c.neck||null;ud.labelY=c.labelY;ud.bubbleY=c.labelY-.3;
    S.stage.add(own(f));S.fig[key]=f;
  }
  function hideFigs(){Object.keys(S.fig).forEach(k=>{const f=S.fig[k];f.visible=false;f.userData.tilt=null;if(f.userData.shaku)f.userData.shaku.visible=true;});
    const g=S.fig.girl;if(g&&g.parent!==S.stage&&S.stage)S.stage.add(g);}
  // 人物を出す: zone ローカル座標 pos、向き yaw(+Zが正面)。label=true で名札を出す。tilt=[うつむき, 首の向き](ラジアン)
  function show(key,zone,pos,yaw,label,parent,tilt){
    const f=S.fig[key];if(!f)return null;const par=parent||S.zones[zone];if(!par)return null;
    if(f.parent!==par)par.add(f);f.position.set(pos[0],pos[1],pos[2]);f.rotation.set(0,yaw||0,0);
    f.userData.tilt=tilt||null;f.visible=true;
    const px=FIGS[key]&&FIGS[key].proxy;if(px){S.labelFig[px]=f;f.userData.hideLabel=!label;}
    return f;}
  // 幼い女君を道真の膝に抱かせる(徒然草の孫と同じ置き方)
  function seatGirl(){const m=S.fig.michizane,g=S.fig.girl;if(!m||!g)return;const lap=m.userData.lapAnchor||m;
    if(m.userData.shaku)m.userData.shaku.visible=false;
    lap.add(g);g.position.set(.075,-.035,.03);g.rotation.set(0,-.18,0);g.visible=true;S.labelFig.child2=g;g.userData.hideLabel=false;}
  const _tq=new THREE.Quaternion(),_te=new THREE.Euler();
  function applyTilt(f){const t=f.userData.tilt,n=f.userData.neck,h=f.userData.head;if((!t&&!n)||!h)return;_te.set((t?t[0]:0)+(n?n[0]:0),(t?t[1]:0)+(n?n[1]:0),0);_tq.setFromEuler(_te);h.quaternion.multiply(_tq);}
  const faceTo=(from,to)=>Math.atan2(to[0]-from[0],to[2]-from[2]);
  // v = 下ろす量(0=巻き上げ、1=床まで)。殿舎の setMisu は逆(1=巻き上げ)なので反転して渡す
  function setMisu(den,v){try{if(den&&den.userData.setMisu)den.userData.setMisu(1-v);}catch(e){}}
  function setNight(den,v){try{if(den&&den.userData.setNight)den.userData.setNight(v);}catch(e){}}
  function lampOn(lamp,on){if(!lamp)return;lamp.visible=!!on;try{if(lamp.userData.setLit)lamp.userData.setLit(!!on);}catch(e){}}

  /* ============================================================
     段階的な組み立て(徒然草と同じ: いま見る場の素材を先に、残りは読んでいる間に一件ずつ)
  ============================================================ */
  const JOB_DEFS={sky:buildSky,dairi:buildDairi,kobai:buildKobai,yamazaki:buildYamazaki,akashi:buildAkashi};
  Object.keys(FIGS).forEach(k=>{JOB_DEFS["f:"+k]=()=>buildFig(k);});
  const JOB_ORDER=["sky","dairi","f:michizane","f:tokihira","f:mikado","f:tokihiraStand","kobai","f:shisha","f:son1","f:son2","f:girl","f:boy",
    "f:hoou","yamazaki","f:monkKneel","f:monkGaze","f:sendou","akashi","f:ekichou"];
  const COURT=["sky","dairi","f:michizane","f:tokihira","f:mikado"];
  const BEAT_JOBS=[COURT,COURT,COURT,["sky","dairi","f:michizane"],["sky","dairi","f:tokihiraStand"],
    ["sky","kobai","f:michizane","f:shisha"],["sky","kobai","f:michizane","f:son1","f:son2"],["sky","kobai","f:michizane","f:girl","f:boy"],["sky","dairi","f:tokihira","f:mikado"],
    ["sky","kobai","f:michizane"],["sky","kobai","f:michizane"],["sky","kobai","f:michizane"],
    ["sky","dairi","yamazaki","f:hoou"],["sky","yamazaki","f:monkKneel"],["sky","yamazaki","f:monkGaze","f:sendou"],["sky","yamazaki","f:monkGaze","f:sendou"],
    ["sky","akashi","f:monkGaze","f:ekichou"],["sky","akashi","f:monkGaze","f:ekichou"],["sky","akashi","f:monkGaze","f:ekichou"]];
  function runJob(name){
    if(!S.active||S.done[name])return;S.done[name]=true;
    const before=new Set(Object.keys(S.zones)),beforeF=new Set(Object.keys(S.fig));const t0=performance.now();
    try{JOB_DEFS[name]();}catch(e){console.error("[okagami] job "+name+":",e);}
    try{const zs=Object.keys(S.zones).filter(k=>!before.has(k));
      const vis={};Object.keys(S.zones).forEach(k=>{vis[k]=S.zones[k].visible;S.zones[k].visible=zs.indexOf(k)>=0||vis[k];});
      const sv=S.sky?S.sky.visible:false;if(S.sky)S.sky.visible=true;
      const nf=Object.keys(S.fig).filter(k=>!beforeF.has(k)).map(k=>S.fig[k]);nf.forEach(f=>{f.visible=true;});
      const added=S.stage&&!S.stage.parent;if(added)scene.add(S.stage);if(S.stage)S.stage.visible=true;
      if(renderer&&renderer.compile)renderer.compile(scene,camera);
      if(added)scene.remove(S.stage);
      Object.keys(S.zones).forEach(k=>{S.zones[k].visible=vis[k];});if(S.sky)S.sky.visible=sv;nf.forEach(f=>{f.visible=false;});
    }catch(e){}
    S.jobMs[name]=Math.round(performance.now()-t0);
  }
  function ensureBeat(i){(BEAT_JOBS[i]||[]).forEach(runJob);}
  function pumpJobs(){
    if(!S.active||S.pumpTimer)return;
    S.pumpTimer=setTimeout(()=>{S.pumpTimer=null;if(!S.active)return;
      const next=JOB_ORDER.find(n=>!S.done[n]);if(!next)return;
      if(!cameraAtRest()||document.hidden||S.pendingBeat){pumpJobs();return;}
      runJob(next);pumpJobs();},700);
  }
  function cameraAtRest(){const n=S.shots.length;if(!n)return false;const sh=S.shots[S.shotIdx];return S.shotIdx>=n-1&&!!sh&&S.shotT>=(sh.dur||8)+.8;}

  /* ============================================================
     絵(各場の shots)。cam/to は zone ローカル座標
  ============================================================ */
  const FL=1.2,HEADS=.79,HEADST=1.43;   // 床・座った頭の高さ・立った頭の高さ(床から)
  const D=DAIRI,K=KOBAI;
  function dairiBase(night){const den=S.assets.dairiDen;setNight(den,night||0);setMisu(den,0);
    if(S.assets.dairiDesk)S.assets.dairiDesk.visible=false;lampOn(S.assets.dairiLamp,false);lampOn(S.assets.dairiLamp2,false);}
  function kobaiBase(night,misu){const den=S.assets.kobaiDen;setNight(den,night||0);setMisu(den,misu==null?0:misu);
    if(S.assets.kobaiDesk)S.assets.kobaiDesk.visible=false;lampOn(S.assets.kobaiLamp,false);
    const u=S.assets.ume;if(u&&u.userData.setWind)u.userData.setWind(.4);if(u&&u.userData.setPetals)u.userData.setPetals(true);}
  // 座った人物(roujin hold)は膝の子を見下ろす首の角度なので、tilt で前を向かせる
  const UP=[-.34,0],LEVEL=[-.22,0],BOW=[.18,0];
  function court(bow){dairiBase(0);
    show("mikado","dairi",D.mikado,0,true,null,UP);
    show("tokihira","dairi",D.tokihira,Math.PI,true,null,bow?BOW:LEVEL);
    show("michizane","dairi",D.michizane,Math.PI,true,null,bow?BOW:LEVEL);}
  const boatPos=(t)=>[30-Math.min(t,30)*.45,RIVER_Y,RIVER_Z-4];
  function boatCrew(){const b=S.assets.boat;if(!b)return;const dy=(b.userData&&b.userData.deckY)||.12;
    // 道真は苫の後ろ(艫)に座って都の方を振り返り、船頭は舳先で棹をさす(舟は Y 軸で半回転して -X へ下る)
    show("monkGaze","yamazaki",[-2.45,dy,0],-Math.PI/2,true,b,[-.12,0]);
    show("sendou","yamazaki",[2.0,dy,.2],Math.PI/2,false,b,[.1,0]);}
  const SEA_SUN={preset:"akiYuhi",over:{sun:{dir:[-.55,.12,.82]}}};
  const BEAT_SHOTS=[
    /* 1 醍醐の帝の御時、左大臣・右大臣 */
    [{zone:"dairi",light:"springDay",fov:44,cam:{pos:[9,2.8,17],look:[-8.85,2.6,-2]},to:{pos:[6.5,2.5,13.5],look:[-8.85,2.4,-2.5]},dur:8,shadow:{center:[-6,0,-3],half:22},
      enter(){court();setMisu(S.assets.dairiDen,.25);}},
     {zone:"dairi",light:"springDay",fade:"black",fov:48,cam:{pos:[-5.4,FL+1.55,-.9],look:[-8.85,FL+.7,-3.7]},to:{pos:[-5.8,FL+1.5,-1.1],look:[-8.85,FL+.7,-3.7]},dur:10,shadow:{center:[-8,1,-3],half:10},lamp:{zone:"dairi",lamp:"dairiLamp",intensity:.8},
      enter(){court();lampOn(S.assets.dairiLamp,true);}}],
    /* 2 帝いと若く、左右の大臣に世の政を */
    [{zone:"dairi",light:"springDay",fov:44,cam:{pos:[-8.85,FL+2.0,-.55],look:[-8.85,FL+.75,-4.6]},to:{pos:[-8.85,FL+1.9,-.85],look:[-8.85,FL+.75,-4.6]},dur:11,shadow:{center:[-8.8,1,-4],half:8},lamp:{zone:"dairi",lamp:"dairiLamp",intensity:1.3},
      enter(){court(true);lampOn(S.assets.dairiLamp,true);}}],
    /* 3 左大臣二十八九・右大臣五十七八 */
    [{zone:"dairi",light:"springDay",fov:30,frameUp:.5,cam:{pos:[-7.12,FL+.77,-4.5],look:[-7.35,FL+.75,-2.85]},to:{pos:[-7.18,FL+.77,-4.3],look:[-7.35,FL+.75,-2.85]},dur:6,shadow:{center:[-8.8,1,-3],half:6},lamp:{zone:"dairi",lamp:"dairiLamp",intensity:1.2},
      enter(){court();lampOn(S.assets.dairiLamp,true);S.labelFig.michizane=null;["tokihira","michizane"].forEach(k=>{if(S.fig[k])S.fig[k].userData.tilt=UP;});}},
     {zone:"dairi",light:"springDay",fade:"black",fov:30,frameUp:.5,cam:{pos:[-10.58,FL+.77,-4.5],look:[-10.35,FL+.75,-2.85]},to:{pos:[-10.52,FL+.77,-4.3],look:[-10.35,FL+.75,-2.85]},dur:8,shadow:{center:[-8.8,1,-3],half:6},lamp:{zone:"dairi",lamp:"dairiLamp",intensity:1.2},
      enter(){S.labelFig.tokihira=null;S.labelFig.michizane=S.fig.michizane||null;}}],
    /* 4 右大臣は才世にすぐれ */
    [{zone:"dairi",light:{preset:"springDay",over:{sun:{dir:[.3,.5,.8]}}},fov:42,cam:{pos:[-12.0,FL+1.45,-1.1],look:[-13.35,FL+.55,-2.6]},to:{pos:[-12.3,FL+1.4,-1.3],look:[-13.35,FL+.55,-2.6]},dur:11,shadow:{center:[-13,1,-2.5],half:6},
      enter(){dairiBase(0);show("michizane","dairi",D.desk,0,true,null,[.12,0]);const d=S.assets.dairiDesk;if(d){d.visible=true;if(d.userData.setWritten)d.userData.setWritten(.7);}}}],
    /* 5 左大臣やすからず思したるほどに */
    [{zone:"dairi",light:"akiYuhi",fov:40,cam:{pos:[-.2,2.05,2.5],look:[-2.6,1.14+1.25,-.65]},to:{pos:[-.45,2.05,2.15],look:[-2.6,1.14+1.25,-.65]},dur:10,shadow:{center:[-2,1,0],half:10},
      enter(){dairiBase(.2);setMisu(S.assets.dairiDen,.62);show("tokihiraStand","dairi",D.sunoko,2.4,true,null,[.08,0]);}}],
    /* 6 昌泰四年正月二十五日、大宰権帥になして流されたまふ */
    [{zone:"kobai",light:"fuyuHiru",fov:44,cam:{pos:[-.2,2.6,8.4],look:[-5.85,1.2,1.6]},to:{pos:[-.8,2.5,7.6],look:[-5.85,1.2,1.6]},dur:7,shadow:{center:[-4,0,2],half:16},
      enter(){kobaiBase(0,0);show("shisha","kobai",K.shisha,Math.PI,true,null,[.2,0]);show("michizane","kobai",K.sunoko,0,true,null,[.3,0]);if(typeof saigenSe==="function")saigenSe("gong");}},
     {zone:"kobai",light:"fuyuHiru",fade:"black",fov:40,cam:{pos:[-4.7,2.7,6.6],look:[-5.85,1.55,-.3]},to:{pos:[-4.9,2.65,6.0],look:[-5.85,1.55,-.3]},dur:10,shadow:{center:[-5.8,1,1.5],half:8}}],
    /* 7 子どもあまた、男君たちも方々に流され */
    [{zone:"kobai",light:"fuyuHiru",fov:44,cam:{pos:[-5.85,2.8,9.6],look:[-5.85,1.55,.4]},to:{pos:[-5.85,2.7,8.6],look:[-5.85,1.55,.4]},dur:8,shadow:{center:[-5.8,0,2],half:12},
      enter(){kobaiBase(0,0);show("michizane","kobai",K.sunoko,0,true,null,LEVEL);show("son1","kobai",K.son1,Math.PI-.15,true,null,[.32,0]);show("son2","kobai",K.son2,Math.PI+.15,false,null,[.36,0]);}},
     {zone:"kobai",light:"fuyuHiru",fade:"black",fov:40,frameUp:.22,cam:{pos:[-5.25,2.35,-1.5],look:[-5.85,1.4,3.1]},to:{pos:[-5.3,2.3,-1.15],look:[-5.85,1.4,3.1]},dur:10,shadow:{center:[-5.8,0,2],half:8},
      enter(){S.labelFig.son2=S.fig.son2||null;if(S.fig.son2)S.fig.son2.userData.hideLabel=false;}}],
    /* 8 幼き男君・女君、慕ひ泣きて。「小さきはあへなむ」 */
    [{zone:"kobai",light:"fuyuHiru",fov:38,frameUp:.42,cam:{pos:[-5.35,2.2,2.0],look:[-6.0,1.62,-.5]},to:{pos:[-5.45,2.12,1.55],look:[-6.02,1.62,-.5]},dur:11,shadow:{center:[-5.9,1,-.5],half:4},
      enter(){kobaiBase(0,0);show("michizane","kobai",K.sunoko,0,true,null,[.05,0]);seatGirl();
        show("boy","kobai",[-6.32,1.14,-.42],.55,true,null,[.1,-.25]);}}],
    /* 9 帝の御おきて、きはめてあやにく */
    [{zone:"dairi",light:{preset:"fuyuHiru",over:{exposure:.92}},fov:44,cam:{pos:[-6.4,FL+1.75,-1.1],look:[-8.7,FL+.7,-4.6]},to:{pos:[-6.7,FL+1.7,-1.4],look:[-8.7,FL+.7,-4.6]},dur:10,shadow:{center:[-8.8,1,-4],half:8},lamp:{zone:"dairi",lamp:"dairiLamp",intensity:1.4},
      enter(){dairiBase(0);lampOn(S.assets.dairiLamp,true);show("mikado","dairi",D.mikado,0,true,null,LEVEL);show("tokihira","dairi",[-8.2,FL,-3.4],Math.PI,true,null,UP);}}],
    /* 10 御前の梅の花を御覧じて */
    [{zone:"kobai",light:{preset:"fuyuShimoAsa",over:{sun:{dir:[.6,.45,.55]}}},fov:46,cam:{pos:[-9.4,2.5,5.0],look:[-4.1,1.9,1.4]},to:{pos:[-9.0,2.45,4.5],look:[-4.1,1.9,1.4]},dur:8,shadow:{center:[-3,0,3],half:12},
      enter(){kobaiBase(0,0);show("michizane","kobai",K.sunoko,faceTo(K.sunoko,K.ume),true,null,[-.5,0]);if(S.assets.ume&&S.assets.ume.userData.setWind)S.assets.ume.userData.setWind(.5);playOnce("makura_uguisu.mp3",.3,1.5);}},
     {zone:"kobai",light:{preset:"fuyuShimoAsa",over:{sun:{dir:[.6,.45,.55]}}},fade:"white",fov:42,frameUp:0,cam:{pos:[-4.5,1.2,2.0],look:[-2.5,2.4,3.7]},to:{pos:[-4.3,1.25,2.25],look:[-2.5,2.4,3.7]},dur:9,shadow:{center:[-2.3,2,3.6],half:4}}],
    /* 11 東風吹かば(和歌) */
    [{zone:"kobai",light:{preset:"fuyuShimoAsa",over:{sun:{dir:[.75,.4,.4]}}},fov:44,cam:{pos:[-8.4,1.75,4.1],look:[-4.9,2.0,.5]},to:{pos:[-8.0,1.78,3.6],look:[-4.9,2.0,.5]},dur:14,shadow:{center:[-3,0,3],half:14},
      enter(){kobaiBase(0,0);show("michizane","kobai",K.sunoko,faceTo(K.sunoko,K.ume),true,null,[-.5,0]);const u=S.assets.ume;if(u&&u.userData.setWind)u.userData.setWind(1.4);}}],
    /* 12 亭子の帝に聞こえさせたまふ(文を書く) */
    [{zone:"kobai",light:{preset:"nightMoon",over:{hemi:{intensity:.12},ambient:{intensity:.05}}},fov:42,cam:{pos:[-4.5,FL+1.5,-.85],look:[-5.85,FL+.5,-2.6]},to:{pos:[-4.7,FL+1.45,-1.05],look:[-5.85,FL+.5,-2.6]},dur:10,shadow:{center:[-5.8,1,-2.5],half:4},lamp:{zone:"kobai",lamp:"kobaiLamp",intensity:1.4,distance:4,decay:2},
      enter(){kobaiBase(.6,0);lampOn(S.assets.kobaiLamp,true);show("michizane","kobai",K.hisashi,0,true,null,[.12,0]);const d=S.assets.kobaiDesk;if(d){d.visible=true;if(d.userData.setWritten)d.userData.setWritten(.5);}}}],
    /* 13 流れゆく我は水屑と(和歌): 文を読む法皇 → しがらみ */
    [{zone:"dairi",light:{preset:"nightMoon",over:{hemi:{intensity:.12},ambient:{intensity:.05}}},fov:42,cam:{pos:[-3.0,FL+1.5,-1.0],look:[-4.35,FL+.55,-2.95]},to:{pos:[-3.2,FL+1.45,-1.2],look:[-4.35,FL+.55,-2.95]},dur:8,shadow:{center:[-4.3,1,-3],half:4},lamp:{zone:"dairi",lamp:"dairiLamp2",intensity:1.4,distance:4,decay:2},
      enter(){dairiBase(.6);lampOn(S.assets.dairiLamp2,true);show("hoou","dairi",D.hoou,0,true);}},
     {zone:"yamazaki",light:{preset:"autumnDawnMist",over:{sun:{dir:[.4,.3,.85]}}},fade:"black",fov:38,cam:{pos:[-6.0,1.5,RIVER_Z-21.5],look:[-8,RIVER_Y,RIVER_Z-15.5]},to:{pos:[-6.4,1.45,RIVER_Z-21.0],look:[-8,RIVER_Y,RIVER_Z-15.5]},dur:10,shadow:{center:[-8,0,RIVER_Z-15],half:8},
      enter(){S.labelFig={};}}],
    /* 14 山崎にて出家 */
    [{zone:"yamazaki",light:"fuyuHiru",fov:40,camFn(){const s=S.assets.hutSeat.pos;return {cam:{pos:[s.x+2.3,s.y+.85,s.z+4.0],look:[s.x,s.y+.6,s.z]},to:{pos:[s.x+1.9,s.y+.8,s.z+3.3],look:[s.x,s.y+.6,s.z]}};},dur:11,shadow:{center:[0,0,1],half:8},
      enter(){const s=S.assets.hutSeat;show("monkKneel","yamazaki",[s.pos.x,s.pos.y-.06,s.pos.z],s.rotY||0,true);playOnce("kane_bonsho.mp3",.42,.8);}}],
    /* 15 都遠くなるままに */
    [{zone:"yamazaki",light:{preset:"autumnDawnMist",over:{sun:{dir:[.5,.25,.8]}}},fov:40,cam:{pos:[34,1.4,RIVER_Z-10],look:[28.6,RIVER_Y+.6,RIVER_Z-4]},to:{pos:[33,1.35,RIVER_Z-9.5],look:[24.6,RIVER_Y+.6,RIVER_Z-4]},dur:12,shadow:{center:[22,0,RIVER_Z-4],half:10},
      enter(){S.boatT=4;boatCrew();},tick(ctx,u,t){S.boatT=4+t;}}],
    /* 16 君が住む宿の梢を(和歌): 舟から都の方を振り返る */
    [{zone:"yamazaki",light:{preset:"autumnDawnMist",over:{fog:{density:.012}}},lightTo:{preset:"autumnDawnMist",over:{fog:{density:.03}},dur:10,delay:2},
      fov:40,frameUp:.4,camFn(){const p=boatPos(S.boatT||16);return {cam:{pos:[p[0]+5.4,.95,p[2]+1.5],look:[p[0]+2.4,.45,p[2]]},to:{pos:[p[0]+5.0,.9,p[2]+1.3],look:[p[0]+2.4,.45,p[2]]}};},dur:14,shadow:{center:[18,0,RIVER_Z-4],half:10},
      enter(){S.boatT=Math.max(S.boatT||0,16);boatCrew();}}],
    /* 17 播磨の国、明石の駅に御宿り */
    [{zone:"akashi",light:SEA_SUN,fov:46,cam:{pos:[-14,4.2,-7],look:[6,1.0,26]},to:{pos:[-12,3.8,-5],look:[6,1.0,26]},dur:9,shadow:{center:[0,0,2],half:18},
      enter(){showAkashi(0,.05);}},
     {zone:"akashi",light:SEA_SUN,fade:"black",fov:42,cam:{pos:[9,2.0,9.5],look:[-.5,1.6,-1]},to:{pos:[7.8,1.9,8.2],look:[-.5,1.6,-1]},dur:9,shadow:{center:[0,0,0],half:10}}],
    /* 18 駅の長のいみじく思へる気色 */
    [{zone:"akashi",light:SEA_SUN,fov:42,frameUp:.22,cam:{pos:[-1.9,2.1,6.6],look:[.2,1.3,1.4]},to:{pos:[-1.7,2.05,6.0],look:[.2,1.3,1.4]},dur:11,shadow:{center:[0,0,1],half:6},
      enter(){showAkashi(.05,.42);}}],
    /* 19 駅長莫驚時変改 一栄一落是春秋(漢詩) */
    [{zone:"akashi",light:SEA_SUN,fov:34,frameUp:.35,camFn(){const s=akashiSeat();return {cam:{pos:[s[0]+.9,s[1]+.9,s[2]+2.1],look:[s[0],s[1]+.7,s[2]]},to:{pos:[s[0]+.75,s[1]+.88,s[2]+1.8],look:[s[0],s[1]+.7,s[2]]}};},dur:8,shadow:{center:[-1,1,.5],half:4},
      enter(){showAkashi(-.12,.42);}},
     {zone:"akashi",light:SEA_SUN,fade:"black",fov:40,cam:{pos:[1.5,1.7,9],look:[-60,10,320]},to:{pos:[1.5,1.6,10],look:[-60,8,320]},dur:12,shadow:{center:[0,0,8],half:12}}]
  ];
  function akashiSeat(){const a=S.assets.ekika&&S.assets.ekika.userData.anchors;return (a&&a.seat)||[-1.3,.66,.5];}
  function showAkashi(pM,pE){const A=(S.assets.ekika&&S.assets.ekika.userData.anchors)||{};const seat=A.seat||[-1.3,.66,.5],st=A.standGarden||[1.6,.24,2.3];
    show("monkGaze","akashi",[seat[0],seat[1]-.05,seat[2]],faceTo(seat,st)-.2,true,null,[pM,0]);show("ekichou","akashi",st,faceTo(st,seat),true,null,[pE,0]);}

  /* ============================================================
     音(既存の実録音)
  ============================================================ */
  const BEAT_AUDIO=[
    {"makura_kaze.mp3":.05},{"makura_kaze.mp3":.04},{},{"makura_kaze.mp3":.04},{"night_wind2.mp3":.1},
    {"night_wind2.mp3":.14},{"night_wind2.mp3":.12},{"night_wind2.mp3":.08},{},
    {"makura_kaze.mp3":.08},{"makura_kaze.mp3":.16},{"night_wind2.mp3":.06},
    {"makura_water.mp3":.14},{"spring_water_on_Mt2.mp3":.08,"night_wind2.mp3":.06},{"makura_water.mp3":.24},{"makura_water.mp3":.18,"night_wind2.mp3":.06},
    {"makura_kaze.mp3":.12},{"makura_kaze.mp3":.1},{"makura_kaze.mp3":.08}
  ];
  function audioOn(){try{return (typeof APP_SE==="undefined"||APP_SE)&&!(typeof SFX!=="undefined"&&SFX._muted)&&!document.hidden;}catch(e){return true;}}
  function mediaFor(file){if(typeof SFX==="undefined")return null;let m=SFX.media&&SFX.media[file];if(!m&&SFX._ensure)m=SFX._ensure(file,true);return m||null;}
  function setLoops(map){const want=map||{};
    Object.keys(S.loops).forEach(f=>{if(!(f in want))S.loops[f].target=0;});
    Object.keys(want).forEach(f=>{let L=S.loops[f];
      if(!L){const m=mediaFor(f);if(!m)return;let el;try{el=m.cloneNode(true);}catch(e){return;}el.loop=true;el.volume=0;S.loops[f]=L={el,vol:0,target:0,playing:false};}
      L.target=want[f];});}
  function playOnce(file,vol,delay){
    const fire=()=>{if(!S.active||!audioOn())return;const m=mediaFor(file);if(!m)return;
      try{const el=m.cloneNode(true);el.volume=Math.max(0,Math.min(1,vol));el.play().catch(()=>{});S.once.push(el);
        el.onended=()=>{const i=S.once.indexOf(el);if(i>=0)S.once.splice(i,1);try{el.removeAttribute("src");el.load();}catch(e){}};}catch(e){}};
    if(delay){const id=setTimeout(fire,delay*1000);(S.timers||(S.timers=[])).push(id);}else fire();}
  function updateAudio(dt){const on=audioOn();
    Object.keys(S.loops).forEach(f=>{const L=S.loops[f];const tgt=on?L.target:0;L.vol+=(tgt-L.vol)*Math.min(1,dt*1.6);if(Math.abs(L.vol-tgt)<.002)L.vol=tgt;
      try{L.el.volume=Math.max(0,Math.min(1,L.vol));}catch(e){}
      if(L.vol>.001&&!L.playing){L.playing=true;try{L.el.play().catch(()=>{L.playing=false;});}catch(e){L.playing=false;}}
      else if(L.vol<=.001&&L.playing&&tgt===0){L.playing=false;try{L.el.pause();}catch(e){}}});
    if(!on)S.once.forEach(el=>{try{el.pause();}catch(e){}});}
  function stopAudio(){Object.keys(S.loops).forEach(f=>{const L=S.loops[f];try{L.el.pause();L.el.removeAttribute("src");L.el.load();}catch(e){}});S.loops={};
    S.once.forEach(el=>{try{el.pause();el.removeAttribute("src");el.load();}catch(e){}});S.once=[];(S.timers||[]).forEach(id=>clearTimeout(id));S.timers=[];}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)Object.values(S.loops).forEach(L=>{try{L.el.pause();}catch(e){}L.playing=false;});});

  /* ============================================================
     絵の進行
  ============================================================ */
  function zoneWorld(zone,p){const o=ZONES[zone]||[0,0,0];return new THREE.Vector3(o[0]+p[0],o[1]+p[1],o[2]+p[2]);}
  function setCamera(pos,look,frameUp,fovDeg){
    if(typeof SAIGEN_SIDE!=="undefined"&&SAIGEN_SIDE)frameUp=SAIGEN_SIDE.frameUp(frameUp);
    player.pos.copy(pos);
    const dx=look.x-pos.x,dy=look.y-pos.y,dz=look.z-pos.z,len=Math.hypot(dx,dy,dz)||1;
    player.yaw=Math.atan2(-dx,-dz);
    let pitch=Math.asin(Math.max(-1,Math.min(1,dy/len)));
    if(frameUp){const half=((fovDeg||50)*Math.PI/180)/2;pitch-=Math.atan(frameUp*Math.tan(half));}
    player.pitch=Math.max(-1.45,Math.min(1.45,pitch));
  }
  const frameUpOf=(sh)=>sh.frameUp!=null?sh.frameUp:.45;
  function shotCam(sh){const f=sh.cam,t=sh.to||sh.cam;
    return {from:{pos:zoneWorld(sh.zone,f.pos),look:zoneWorld(sh.zone,f.look)},to:{pos:zoneWorld(sh.zone,t.pos),look:zoneWorld(sh.zone,t.look)},fov:sh.fov};}
  function activateZone(zone){Object.keys(S.zones).forEach(k=>{S.zones[k].visible=(k===zone);});S.curZone=zone;if(S.sky)S.sky.visible=true;}
  function startShot(i,first){
    const sh=S.shots[i];if(!sh)return;
    S.shotIdx=i;S.shotT=0;
    if(sh.fade&&!first&&typeof saigenFade==="function")saigenFade(sh.fade);
    activateZone(sh.zone);
    if(sh.enter)try{sh.enter({S});}catch(e){console.error("[okagami] shot enter:",e);}
    if(sh.camFn){try{const cf=sh.camFn();sh.cam=cf.cam;sh.to=cf.to;}catch(e){console.error("[okagami] camFn:",e);}}
    if(!sh.cam)sh.cam={pos:[0,2,10],look:[0,1,0]};
    const c=shotCam(sh);S.camPath=c;
    S.fovFrom=sh.fov||c.fov||50;S.fovTo=sh.fovTo||S.fovFrom;
    if(sh.light){const L=typeof sh.light==="string"?presetState(sh.light):presetState(sh.light.preset,sh.light.over);setLight(L,0);}
    S.lightTo2=sh.lightTo||null;
    if(sh.shadow){S.shadowHalf=sh.shadow.half||20;S.shadowCenter.copy(zoneWorld(sh.zone,sh.shadow.center||[0,0,0]));}
    S.lampCfg=sh.lamp||null;
    setCamera(c.from.pos,c.from.look,frameUpOf(sh),S.fovFrom);
    if(typeof camera!=="undefined"&&camera){camera.fov=S.fovFrom;camera.near=.1;camera.updateProjectionMatrix();}
    if(typeof snapSaigenCamera==="function")snapSaigenCamera();
    if(typeof updateSaigenNextLabel==="function")updateSaigenNextLabel();
  }
  function hasMoreShots(){return !!(S.active&&!S.pendingBeat&&S.shots&&S.shotIdx<S.shots.length-1);}
  function nextShot(){if(!hasMoreShots())return false;startShot(S.shotIdx+1,false);return true;}
  function tickShot(dt){
    const sh=S.shots[S.shotIdx];if(!sh)return;
    S.shotT+=dt;
    const u=ease(S.shotT/Math.max(.1,sh.dur||8)),c=S.camPath;
    if(c){const pos=S.tmpV.copy(c.from.pos).lerp(c.to.pos,u),look=S.tmpV2.copy(c.from.look).lerp(c.to.look,u);setCamera(pos,look,frameUpOf(sh),lerp(S.fovFrom,S.fovTo,u));}
    if(typeof camera!=="undefined"&&camera&&S.fovTo!==S.fovFrom){camera.fov=lerp(S.fovFrom,S.fovTo,u);camera.updateProjectionMatrix();}
    if(S.lightTo2&&S.shotT>=(S.lightTo2.delay||0)){const L=S.lightTo2;setLight(presetState(L.preset,L.over),L.dur||4);S.lightTo2=null;}
    if(sh.tick)try{sh.tick({S},u,S.shotT);}catch(e){console.error("[okagami] shot tick:",e);}
    if(S.shotT>=(sh.dur||8)&&S.shotIdx<S.shots.length-1)startShot(S.shotIdx+1,false);
  }

  /* ============================================================
     本体から呼ばれる口
  ============================================================ */
  function onBeat(b,sc,st){
    if(!S.active)return;
    const i=(APP.saigen&&APP.saigen.i!=null)?APP.saigen.i:0;
    S.beat=i;
    const missing=(BEAT_JOBS[i]||[]).filter(n=>!S.done[n]);
    if(missing.length&&S.started&&!S.syncBuild){
      S.shots=[];S.labelFig={};S.pendingBeat={i};showPrep(true);
      const go=()=>{const pb=S.pendingBeat;if(!S.active||!pb||pb.i!==i)return;S.pendingBeat=null;setupBeat(b,i);showPrep(false);};
      requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(go,0)));
      return;
    }
    S.pendingBeat=null;showPrep(false);setupBeat(b,i);
  }
  function showPrep(on){
    let el=document.getElementById("sgPrep");
    if(!el){if(!on)return;el=document.createElement("div");el.id="sgPrep";el.setAttribute("aria-live","polite");el.innerHTML="<span>絵を整えています…</span>";document.body.appendChild(el);}
    el.classList.toggle("show",!!on);
  }
  function setupBeat(b,i){
    S.shots=BEAT_SHOTS[i]||[];
    ensureBeat(i);
    S.labelFig={};hideFigs();
    if(i!==14&&i!==15)S.boatT=0;
    startShot(0,true);
    setLoops(BEAT_AUDIO[i]||{});
    // 漢詩は本体の和歌の大表示(「和歌」の見出し)を使わず、「漢詩」の見出しで出す
    if(b.kanshi&&typeof ukCut==="function"){const lines=b.kanshi.lines||[];
      const html=lines.map(s=>'<span class="sg-waka-line">'+String(s).replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]))+"</span>").join("");
      setTimeout(()=>{if(S.active&&APP.saigen&&APP.saigen.i===i)ukCut({eyebrow:"漢　詩",bigHtml:html,sub:(b.kanshi.author?"― "+b.kanshi.author+" ―":""),vertical:true,dur:5200,cls:"left saigen-waka-cut"});},30);}
    S.started=true;
    pumpJobs();
  }
  function update(dt,t){
    if(!S.active)return;
    tickShot(dt);
    if(S.lightTo){S.lightU=Math.min(1,S.lightU+dt/Math.max(.1,S.lightDur));S.light=blendState(S.lightFrom,S.lightTo,ease(S.lightU));S.lightDirty=true;
      if(S.lightU>=1){S.light=S.lightTo;S.lightTo=null;S.lightFrom=null;}}
    const L=S.light;
    if(S.sky&&S.sky.visible&&L){if(S.lightDirty&&S.sky.userData.setState)S.sky.userData.setState(L);if(S.sky.userData.update)S.sky.userData.update(dt,t,camera);}
    if(L&&S.lightDirty){applyTints(L);S.lightDirty=false;}
    // 川舟は場の時間で下る
    if(S.curZone==="yamazaki"&&S.assets.boat){const p=boatPos(S.boatT||0);S.assets.boat.position.set(p[0],p[1],p[2]);}
    const ups=S.zoneUpdaters[S.curZone]||[];
    const sunDir=L&&L.sunDir?V(L.sunDir).normalize():null,sunC=L&&L.sunLight?L.sunLight.color:0xffffff,sunI=L&&L.sunLight?L.sunLight.intensity:1;
    for(let k=0;k<ups.length;k++){const o=ups[k];if(!o.visible)continue;
      try{if(sunDir&&o.userData.setSun)o.userData.setSun(sunDir,sunC,sunI);o.userData.update(dt,t,camera);}catch(e){if(!o.userData._warned){o.userData._warned=true;console.error("[okagami] asset update:",e);}}}
    Object.values(S.fig).forEach(f=>{if(f.visible&&f.userData.update)try{f.userData.update(dt,t);applyTilt(f);}catch(e){}});
    syncLabelProxies();
    updateAudio(dt);
  }
  function syncLabelProxies(){
    if(!S.proxy)return;
    Object.keys(S.proxy).forEach(k=>{const o=S.proxy[k],f=S.labelFig&&S.labelFig[k];
      let vis=!!f;for(let p=f;vis&&p;p=p.parent){if(p.visible===false)vis=false;if(p===S.stage)break;}
      o.visible=vis;if(!vis){o.userData.hideLabel=true;return;}
      f.getWorldPosition(o.position);o.userData.labelY=f.userData.labelY||1.3;o.userData.bubbleY=f.userData.bubbleY||1.1;o.userData.hideLabel=!!f.userData.hideLabel;});
  }
  function applyTints(L){
    const sd=L.sunDir;
    if(L.hills)[S.assets.dairiHills,S.assets.kobaiHills,S.assets.yamazakiHills,S.assets.akashiHills].forEach(o=>{if(o&&o.userData&&o.userData.setTint)try{o.userData.setTint(Object.assign({sunDir:sd},L.hills));}catch(e){}});
  }
  function envHook(dt){
    if(!S.active)return;
    const L=S.light;
    if(S.lampCfg){const lamp=S.assets[S.lampCfg.lamp];
      if(lamp){const f=lamp.userData&&lamp.userData.flame;const o=f||lamp;o.updateMatrixWorld(true);interiorLight.position.setFromMatrixPosition(o.matrixWorld);interiorLight.position.y+=.05;}
      const fl=(lamp&&lamp.userData&&lamp.userData.flicker!=null)?lamp.userData.flicker:1;
      interiorLight.color.setHex(0xffa858);interiorLight.distance=S.lampCfg.distance||7;interiorLight.decay=S.lampCfg.decay||1.6;interiorLight.intensity=(S.lampCfg.intensity||1)*(.85+.15*fl);
    }else interiorLight.intensity=0;
    if(!L)return;
    if(typeof cloudDome!=="undefined"&&cloudDome)cloudDome.visible=false;
    if(typeof sunMesh!=="undefined"&&sunMesh)sunMesh.visible=false;
    if(typeof moonMesh!=="undefined"&&moonMesh)moonMesh.visible=false;
    if(typeof moonHalo!=="undefined"&&moonHalo)moonHalo.visible=false;
    if(typeof moonPhaseShadow!=="undefined"&&moonPhaseShadow)moonPhaseShadow.visible=false;
    if(!S.bg)S.bg=new THREE.Color();
    S.bg.setHex(L.fog.color);scene.background=S.bg;
    if(scene.fog){scene.fog.color.setHex(L.fog.color);scene.fog.density=L.fog.density;}
    const SL=L.sunLight||{color:0xffffff,intensity:1,dir:[0,1,0]};
    sun.color.setHex(SL.color);sun.intensity=SL.intensity;
    const d=V(arr3(SL.dir)).normalize();
    sun.target.position.copy(S.shadowCenter);sun.target.updateMatrixWorld();
    sun.position.copy(S.shadowCenter).addScaledVector(d,Math.max(40,S.shadowHalf*2.2));
    const scm=sun.shadow.camera,hh=S.shadowHalf;
    if(scm.left!==-hh||scm.top!==hh){scm.left=-hh;scm.right=hh;scm.top=hh;scm.bottom=-hh;scm.near=.5;scm.far=Math.max(120,hh*5);scm.updateProjectionMatrix();}
    hemi.color.setHex(L.hemi.sky);hemi.groundColor.setHex(L.hemi.ground);hemi.intensity=L.hemi.intensity;
    ambient.color.setHex(L.ambient.color);ambient.intensity=L.ambient.intensity;
    moon.intensity=0;
    rim.color.setHex(L.rim?L.rim.color:0xd8e4ff);rim.intensity=L.rim?L.rim.intensity:.12;
    const rd=(L.rim&&L.rim.dir)?V(arr3(L.rim.dir)).normalize():d.clone().multiplyScalar(-1).setY(.6).normalize();
    rim.position.copy(S.shadowCenter).addScaledVector(rd,60);if(rim.target){rim.target.position.copy(S.shadowCenter);rim.target.updateMatrixWorld();}
    renderer.toneMappingExposure=L.exposure;
    if(typeof rainFall!=="undefined"&&rainFall&&rainFall.userData){rainFall.userData.rainSeason=false;rainFall.userData.rainOn=false;rainFall.visible=false;}
  }

  /* ---------- 退避と復元 ---------- */
  function saveGlobals(){
    S.saved={hemiSky:hemi.color.getHex(),hemiGround:hemi.groundColor.getHex(),sunTarget:sun.target.position.clone(),
      shadow:{l:sun.shadow.camera.left,r:sun.shadow.camera.right,t:sun.shadow.camera.top,b:sun.shadow.camera.bottom,n:sun.shadow.camera.near,f:sun.shadow.camera.far},
      il:{pos:interiorLight.position.clone(),color:interiorLight.color.getHex(),distance:interiorLight.distance,decay:interiorLight.decay},
      rimTarget:rim.target?rim.target.position.clone():null,camNear:camera.near,camFov:camera.fov};
  }
  function restoreGlobals(){
    const s=S.saved;if(!s)return;
    hemi.color.setHex(s.hemiSky);hemi.groundColor.setHex(s.hemiGround);
    sun.target.position.copy(s.sunTarget);sun.target.updateMatrixWorld();
    const c=sun.shadow.camera;c.left=s.shadow.l;c.right=s.shadow.r;c.top=s.shadow.t;c.bottom=s.shadow.b;c.near=s.shadow.n;c.far=s.shadow.f;c.updateProjectionMatrix();
    interiorLight.position.copy(s.il.pos);interiorLight.color.setHex(s.il.color);interiorLight.distance=s.il.distance;interiorLight.decay=s.il.decay;
    if(rim.target&&s.rimTarget){rim.target.position.copy(s.rimTarget);rim.target.updateMatrixWorld();}
    camera.near=s.camNear;camera.fov=62;camera.updateProjectionMatrix();
    if(typeof cloudDome!=="undefined"&&cloudDome)cloudDome.visible=true;
    S.saved=null;
  }
  function dispose(){
    if(!S.active&&!S.stage)return;
    S.active=false;
    if(S.pumpTimer){clearTimeout(S.pumpTimer);S.pumpTimer=null;}
    S.done={};S.proxy=null;S.labelFig={};S.started=false;S.pendingBeat=null;
    {const el=document.getElementById("sgPrep");if(el&&el.parentNode)el.parentNode.removeChild(el);}
    stopAudio();restoreGlobals();
    (S.assets.list||[]).forEach(o=>{try{if(o&&o.userData&&typeof o.userData.dispose==="function")o.userData.dispose();}catch(e){console.error("[okagami] dispose:",e);}});
    _fallbackMats.forEach(m=>{try{m.dispose();}catch(e){}});_fallbackMats.length=0;
    S.assets={};S.fig={};S.zones={};S.zoneUpdaters={};S.actors={};S.sky=null;S.stage=null;S.shots=[];S.light=null;S.lightTo=null;S.lampCfg=null;
    if(window.SAIGEN_ENV_HOOK===envHook)window.SAIGEN_ENV_HOOK=null;
  }
  function build(stage){
    dispose();
    S.stage=stage;S.active=true;S.quality=qualityKey();S.assets={};S.fig={};S.actors={};S.done={};S.jobMs={};S.started=false;S.pendingBeat=null;S.boatT=0;
    saveGlobals();
    S.proxy={};S.labelFig={};
    PROXIES.forEach(k=>{const o=new THREE.Object3D();o.name="okagami-label-"+k;
      o.userData={saigenCustom:true,label:"",cname:"",labelY:0,bubbleY:0,hideLabel:true};o.visible=false;stage.add(o);S.proxy[k]=o;S.actors[k]=o;});
    // 名札の文字(代理点ごとに固定。出家の前後で道真の名札は同じ代理点を使う)
    const NAMES={michizane:"菅原道真",tokihira:"藤原時平（左大臣）",mikado:"醍醐天皇",hoou:"亭子の帝（宇多法皇）",shisha:"宣命の使い",son:"男君たち",son2:"男君",child:"幼い男君",child2:"幼い女君",ekichou:"明石の駅長"};
    Object.keys(NAMES).forEach(k=>{if(S.proxy[k]){S.proxy[k].userData.label=NAMES[k];S.proxy[k].userData.cname=NAMES[k];}});
    setLight(presetState("springDay"),0);
    window.SAIGEN_ENV_HOOK=envHook;
    return {actors:S.actors,onBeat,update,dispose,okagami:true};
  }
  SAIGEN_PROP_BUILDERS.okagami=build;
  if(typeof SAIGEN_CHARS!=="undefined"){
    SAIGEN_CHARS.michizane=SAIGEN_CHARS.michizane||{name:"菅原道真",role:"kikoshi",palette:[0x2a2630,0x4a4452,0xd9c98f],scale:1,prop:"shaku"};
  }

  /* ============================================================
     本文(19場)。本文は高校教科書「菅原道真の左遷」(『大鏡』左大臣時平)に拠る
  ============================================================ */
  const BEATS=[
    {time:"day",season:"spring",fade:"black",
     honbun:"醍醐の帝の御時、この大臣、左大臣の位にて、年いと若くておはします。菅原の大臣、右大臣の位にておはします。",
     yaku:"醍醐天皇の御代に、この大臣（藤原時平）は、左大臣の位で、年がたいそう若くていらっしゃる。菅原の大臣（道真）は、右大臣の位でいらっしゃる。",
     note:"この大臣＝藤原時平（この列伝の主）／おはします＝「あり」の尊敬語。いらっしゃる／左大臣が上位、右大臣が次位"},
    {time:"day",season:"spring",fade:"black",
     honbun:"その折、帝御年いと若くおはします。左右の大臣に世の政を行ふべきよし宣旨下さしめたまへりしに、",
     yaku:"その頃、帝はお年がたいそうお若くていらっしゃる。（そこで）左右の大臣に天下の政治を執り行うようにという旨の宣旨をお下しになったが、",
     note:"よし＝旨、趣旨／宣旨（せんじ）＝天皇の命令を伝える文書／下さしめたまへ＝「しめ」「たまへ」の二重の尊敬（最高敬語）"},
    {time:"day",season:"spring",fade:"black",
     honbun:"その折、左大臣御年二十八九ばかりなり。右大臣の御年五十七八にやおはしましけむ。",
     yaku:"その時、左大臣はお年が二十八、九歳ぐらいである。右大臣のお年は五十七、八歳でいらっしゃっただろうか。",
     note:"ばかり＝〜ぐらい（程度）／にや＝「にやあらむ」の略。〜であろうか（係り結びは「けむ」で連体形）"},
    {time:"day",season:"spring",fade:"white",
     honbun:"ともに世の政をせしめたまひしあひだ、右大臣は才世にすぐれめでたくおはしまし、御心おきても、ことのほかにかしこくおはします。",
     yaku:"ともに天下の政治をなさっていた間、右大臣は学才が世に抜きんでてすばらしくいらっしゃり、ご思慮も、格別にすぐれていらっしゃる。",
     note:"才（ざえ）＝漢学の学問・教養／心おきて＝心の持ち方、思慮／ことのほかに＝格別に"},
    {time:"dusk",season:"spring",fade:"black",
     honbun:"左大臣は御年も若く、才もことのほかに劣りたまへるにより、右大臣の御おぼえことのほかにおはしましたるに、左大臣やすからず思したるほどに、",
     yaku:"左大臣はお年も若く、学才も格段に劣っていらっしゃったので、右大臣への（帝の）ご信任が格別でいらっしゃったところ、左大臣が心穏やかでなくお思いになっていたうちに、",
     note:"おぼえ＝（帝の）寵愛・信任／やすからず＝心穏やかでない／思す＝「思ふ」の尊敬語"},
    {time:"day",season:"winter",fade:"black",
     honbun:"さるべきにやおはしけむ、右大臣の御ためによからぬこと出で来て、昌泰四年正月二十五日、大宰権帥になしたてまつりて、流されたまふ。",
     yaku:"そうなるはずの（前世からの）宿縁でいらっしゃったのだろうか、右大臣の御身にとって良くないことが起こって、昌泰四年（九〇一年）正月二十五日に、大宰権帥に任じ申し上げて、（右大臣は）流されなさる。",
     note:"さるべきにや＝そうなるはずの因縁であったのだろうか（挿入句）／大宰権帥（だざいのごんのそち）＝大宰府の長官の権官。実際は流罪の名目／たてまつる＝謙譲（道真への敬意）"},
    {time:"day",season:"winter",fade:"black",
     honbun:"この大臣、子どもあまたおはせしに、女君たちは婿取り、男君たちは皆、ほどほどにつけて位どもおはせしを、それも皆方々に流されたまひてかなしきに、",
     yaku:"この大臣（道真）は、お子さまがたくさんいらっしゃったが、姫君たちは婿を迎え、男君たちは皆、それぞれ年齢や才能に応じて官位をお持ちだったのを、その方々も皆あちこちに流されなさって悲しいうえに、",
     note:"婿取り＝婿を迎えて結婚する（当時は婿が妻の家に通う）／ほどほどにつけて＝それぞれの身分・年齢に応じて"},
    {time:"day",season:"winter",fade:"black",
     honbun:"幼くおはしける男君・女君たち慕ひ泣きておはしければ、「小さきはあへなむ。」と、おほやけも許させたまひしぞかし。",
     yaku:"幼くていらっしゃった男君や女君たちが（父君を）慕って泣いていらっしゃったので、「小さい子は（連れて行っても）差し支えなかろう。」と、朝廷もお許しになったのだよ。",
     note:"あへなむ＝「敢ふ」＋「な（強意）」＋「む（推量）」。かまわないだろう／おほやけ＝朝廷、帝／ぞかし＝念押し（語り手世継の口ぶり）"},
    {time:"day",season:"winter",fade:"black",
     honbun:"帝の御おきて、きはめてあやにくにおはしませば、この御子どもを、同じ方につかはさざりけり。",
     yaku:"帝のご処置は、きわめて厳しくいらっしゃったので、このお子たちを（父君と）同じ方面にはお遣わしにならなかった。",
     note:"おきて＝処置、取り決め／あやにくなり＝意地が悪い、容赦がない／つかはさ＝「遣はす」。行かせる"},
    {time:"day",season:"spring",fade:"white",
     honbun:"かたがたにいとかなしく思し召して、御前の梅の花を御覧じて、",
     yaku:"（道真は）あれこれとたいそう悲しくお思いになって、お庭先の梅の花を御覧になって、",
     note:"かたがたに＝あれこれと、いろいろに／思し召す＝「思ふ」の最高敬語／御覧ず＝「見る」の尊敬語"},
    {time:"day",season:"spring",fade:"black",speaker:"michizane",
     honbun:"東風吹かばにほひおこせよ梅の花あるじなしとて春を忘るな",
     waka:{lines:["東風吹かばにほひおこせよ梅の花","あるじなしとて春を忘るな"],author:"菅原道真（大鏡）"},
     yaku:"東風が吹いたなら、（その風に託して大宰府まで）香りを送ってよこせよ、梅の花よ。主人がいないからといって、春を忘れるなよ。",
     note:"東風（こち）＝春に東から吹く風。京から西の筑紫へ向かって吹く／おこせよ＝送ってよこせ（命令）／忘るな＝「な」は禁止。『拾遺和歌集』では結句「春な忘れそ」"},
    {time:"night",season:"spring",fade:"black",
     honbun:"また、亭子の帝に聞こえさせたまふ、",
     yaku:"また、亭子の帝（宇多法皇）に申し上げなさる（歌）、",
     note:"亭子の帝＝宇多上皇（法皇）。道真を重く用いた。御所の亭子院にちなむ呼び名／聞こえさせたまふ＝「言ふ」の謙譲（法皇へ）＋尊敬（道真へ）"},
    {time:"night",season:"spring",fade:"black",speaker:"michizane",
     honbun:"流れゆく我は水屑となりはてぬ君しがらみとなりてとどめよ",
     waka:{lines:["流れゆく我は水屑となりはてぬ","君しがらみとなりてとどめよ"],author:"菅原道真（大鏡）"},
     yaku:"流されてゆく私は（川の）水屑となり果ててしまった。わが君よ、しがらみとなって（私を）せき止めてください。",
     note:"水屑（みくづ）＝水中のごみ。流罪の身のたとえ／しがらみ＝川の流れをせき止めるため、杭に柴や竹を絡ませたもの／「流れ」「水屑」「しがらみ」「とどめ」は縁語"},
    {time:"day",season:"winter",fade:"black",
     honbun:"なきことにより、かく罪せられたまふを、かしこく思し嘆きて、やがて山崎にて出家せしめたまひて、",
     yaku:"無実の罪によって、このように罰せられなさったのを、ひどくお嘆きになって、そのまま山崎で出家なさって、",
     note:"なきこと＝事実無根のこと、無実の罪／かしこく＝ひどく、たいそう／やがて＝そのまま、すぐに／山崎＝京の南西、淀川沿いの地。都から西国へ下る道の出口"},
    {time:"dawn",season:"winter",fade:"black",
     honbun:"都遠くなるままに、あはれに心細く思されて、",
     yaku:"都が遠くなるにつれて、しみじみと心細くお思いになって、",
     note:"ままに＝〜するにつれて／思さ＝「思す」の未然形。「れ」は自発（自然と思われて）"},
    {time:"dawn",season:"winter",fade:"black",speaker:"michizane",
     honbun:"君が住む宿の梢をゆくゆくも隠るるまでもかへり見しはや",
     waka:{lines:["君が住む宿の梢をゆくゆくも","隠るるまでもかへり見しはや"],author:"菅原道真（大鏡）"},
     yaku:"あなたが住む家の木々の梢を、（都を離れて）行きながらも、（それが）隠れて見えなくなるまで、振り返って見たことだよ。",
     note:"君＝都に残した妻（または宇多法皇）とされる／ゆくゆく＝行きながら／しはや＝過去「き」の連体形＋詠嘆の終助詞「はや」"},
    {time:"dusk",season:"winter",fade:"black",
     honbun:"また、播磨の国におはしまし着きて、明石の駅といふ所に御宿りせしめたまひて、",
     yaku:"また、播磨の国にお着きになって、明石の駅という所にお泊まりになって、",
     note:"播磨の国＝今の兵庫県南西部／駅（むまや）＝官道に置かれた宿駅。馬を備え、公の旅人が泊まった"},
    {time:"dusk",season:"winter",fade:"black",
     honbun:"駅の長のいみじく思へる気色を御覧じて、作らしめたまふ詩、いとかなし。",
     yaku:"駅の長が（道真の境遇を）ひどく嘆き悲しんでいる様子を御覧になって、お作りになった詩は、たいそう悲しい。",
     note:"駅の長＝駅長（うまやのおさ）。駅家の管理者／いみじく思へる＝ひどく（悲しく）思っている／気色＝様子"},
    {time:"dusk",season:"winter",fade:"black",speaker:"michizane",
     honbun:"駅長莫驚時変改　一栄一落是春秋",
     kanshi:{lines:["駅長莫驚時変改","一栄一落是春秋"],author:"菅原道真（大鏡）"},
     yaku:"駅長よ、驚くことはない、時勢が移り変わるのを。一度栄え一度衰えるのは、春に花が咲き秋に葉が散るのと同じ、世の常なのだ。",
     note:"書き下し＝駅長驚くこと莫かれ時の変改するを　一栄一落是れ春秋／莫（なか）れ＝禁止／春秋＝春の栄えと秋の衰え。人の世の盛衰のたとえ"}
  ];
  if(!SAIGEN_SCENES.some(s=>s.id===SCENE_ID)){
    SAIGEN_SCENES.push({id:SCENE_ID,work:"大鏡",title:"菅原道真の左遷",author:"左大臣時平",unit:"場",
      env:"okagami",buildProps:"okagami",quietBg:true,quietUi:true,cast:[],beats:BEATS,hasMoreShots,nextShot});
  }
  return {S,ZONES,BEAT_SHOTS,BEATS,presetState};
})();
