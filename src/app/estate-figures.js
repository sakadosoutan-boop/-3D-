/* 散策の人物: 姫君・女房・北の方・主人・貴公子・命婦・乳母を、近づいた時だけ彫刻の人物(TSURE_FIGURES)に替える。
   形は scripts/bake-estate-figures.js で前もって作って軽くし、ESTATE_FIGURE_DATA に収める(その場で彫ると一体に1秒以上かかるため)。
   元の人物はレイヤー9に隠して残し、当たり判定・歩行・見回しをそのまま使う。画質「低」以下・省電力では元の人物に戻す。?figures=0 で停止。
   装束: 仕える女房は唐衣と裳を着けた姿、邸の女主人である姫君と北の方は袿姿にする。 */
var ESTATE_FIGURES=(()=>{
  const off={update(){},ready:Promise.resolve(false),active:false,list:[]};
  if(APP.map==="kamakura"||typeof TSURE_FIGURES==="undefined")return off;
  const HIDDEN=9,NONE=/[?&]figures=0/.test(location.search),eco=()=>!!window.LOW_POWER?.active;
  const FACE={faceCurve:50,ramK:.8,zygK:.85,cheekK:.6,cheekFill:1.3,nlfAmt:.6,lipU:.0046,lipL:.0058,lipUvol:.0018,lipLvol:.0024,
    seed:37,thin:.1,smile:0,scalp:"hair",hairC:0x1c1814,beard:"none",whiskers:0,skin:0xc49a74,skinRed:0xb87c62,wrinkles:.15,spots:0,browHairs:200,brow:0x2a2420,
    browDrop:.008,nose:1,jaw:1,browK:1,hood:.9,earL:1,neckR:1,eyeTilt:0,eyeOpenU:.0052,eyeOpenL:.0048,eyeW:.0155,eyeR:.0126,irisR:.2,pupilR:.058,iris:[56,36,26],
    sclera:[222,214,202],catchlight:true,lash:1.6,lashL:.18,underEyeAmt:.35,lidAmt:.7,browY:-.0035,softBrow:.5,browAmt:.7,browW:.9,gazePitch:.04,eboshi:true};
  const SPECS={
    hime:{make:"makeNyobo",o:{pose:"gaze",attire:"uchiki",looseHair:true}},
    gaze:{make:"makeNyobo",o:{pose:"gaze",attire:"karaginu"}},
    fan:{make:"makeNyobo",o:{pose:"fan",attire:"karaginu"}},
    carry:{make:"makeNyobo",o:{pose:"carry",attire:"uchiki"}},
    aruji:{make:"makeRoujin",o:{pose:"walk",variant:"estate",fan:true,headParams:Object.assign({},FACE,{seed:61,age:44,eboH:.25,cheekFat:.7,taper:.06,ramK:.85,jaw:1.04,nose:1.08,browK:1.12,wrinkles:.4,beard:"hige",beardLen:.022}),
      palette:{k:{ground:"#5c2f42",fig:"#7a4a5a",fig2:"#a88a60",r:.16,alpha:.45,seed:71},s:{ground:"#5b4a74",fig:"#6c5a86",fig2:"#7a6894",r:.13,px:256,alpha:.35,seed:72}}}},
    kikoshi:{make:"makeRoujin",o:{pose:"walk",variant:"estate",fan:true,headParams:Object.assign({},FACE,{seed:67,age:20,eboH:.24,thin:0,cheekFat:.75,jaw:.92,nose:.97,browK:.88,taper:.07,kidWarp:.92,wrinkles:0,skin:0xd6ae8c,skinRed:0xc89078,hairC:0x110e0c,brow:0x110e0c}),
      palette:{k:{ground:"#e6e2d6",fig:"#cfd6d2",fig2:"#dcd8c8",r:.17,alpha:.6,seed:73},s:{ground:"#5a4a7c",fig:"#7a6a9c",fig2:"#8a7cac",r:.14,px:256,alpha:.5,seed:74}}}}
  };
  const QUALITY_KEY="medium";
  const cache=()=>TSURE_FIGURES._dev.GEO_CACHE;
  function make(name,extra){
    const s=SPECS[name],c=cache();c.use(true);
    try{return TSURE_FIGURES[s.make](Object.assign({quality:QUALITY_KEY},s.o,extra||{}));}finally{c.use(false);}
  }

  /* 収めた形を開く。圧縮を解けない古い環境では、元の人物のまま動かす。 */
  const TYPES={f32:Float32Array,u16:Uint16Array,u32:Uint32Array,i16:Int16Array,i8:Int8Array,u8:Uint8Array};
  async function unpack(){
    if(NONE||typeof ESTATE_FIGURE_DATA!=="string"||!ESTATE_FIGURE_DATA||typeof DecompressionStream==="undefined")return false;
    const raw=atob(ESTATE_FIGURE_DATA),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const n=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),base=4+n+(4-n%4)%4;
    for(const part of head){
      const out={n:part.n};
      for(const [k,a] of Object.entries(part.a)){
        const src=new TYPES[a.t](buf.slice(base+a.at,base+a.at+a.len));
        if(k==="idx"){let last=0;const idx=part.n>65535?new Uint32Array(src.length):new Uint16Array(src.length);for(let i=0;i<src.length;i++){last=(last+src[i])&0xffff;idx[i]=last;}out.idx=idx;continue;}
        // 値は成分ごとに並べ、隣との差で収めてある。
        const d=a.d,m=src.length/d,wide=a.same?3:d,dst=new Float32Array(m*wide),span=a.t==="u16"?65535:255,mask=span;
        for(let j=0;j<d;j++){let last=0;for(let i=0;i<m;i++){last=(last+src[j*m+i])&mask;let v=a.lo[j]+last/span*(a.hi[j]-a.lo[j]);if(a.sq)v*=v;if(a.same)dst[i*3]=dst[i*3+1]=dst[i*3+2]=v;else dst[i*d+j]=v;}}
        if(a.unit)for(let i=0;i<m;i++){const x=dst[i*3],y=dst[i*3+1],z=dst[i*3+2],l=Math.hypot(x,y,z)||1;dst[i*3]=x/l;dst[i*3+1]=y/l;dst[i*3+2]=z/l;}
        out[k]=dst;
      }
      for(const k of part.none||[])out[k]=null;
      cache().baked.set(part.key,out);
    }
    return true;
  }

  /* ---- 置き換える人物 ---- */
  const list=[];
  const add=(root,name,o)=>{if(root)list.push(Object.assign({root,name,figure:root.children[0],old:[],holder:null,shown:false,used:0,y:0,scale:1},o||{}));};
  const nyobo=["momiji","unohana","matsugasane","yukinoshita","nadeshiko","sakura","momiji"];let k=0;
  people.forEach(p=>{
    const root=p.g,id=root.userData.iid||Object.keys(interactables).find(i=>["himegimi","nyobo","kikoshi"].includes(i)&&interactables[i].roots.includes(root));
    if(id==="himegimi")add(root,"hime",{kasane:"sakura",y:.03,scale:1.1});
    else if(id==="nyobo"){add(root,k%2?"gaze":"fan",{kasane:nyobo[k%nyobo.length],scale:1.1});k++;}
    else if(id==="kikoshi")add(root,"kikoshi",{});
  });
  const house=id=>householdPeople.find(r=>r.userData.householdId===id);
  add(house("aruji"),"aruji",{scale:1.02});
  add(house("kita_no_kata"),"carry",{kasane:"yukinoshita",carry:"box"});
  add(house("menoto"),"carry",{kasane:"unohana",carry:"tray"});
  add(house("myobu"),"carry",{kasane:"matsugasane",carry:"box"});
  list.forEach(e=>e.root.traverse(o=>{if(o.isMesh)e.old.push(o);}));

  function load(kind){ // 捧げ持つ物: 折敷か、蒔絵の文箱
    const g=new THREE.Group();
    if(kind==="tray"){const m=M({color:0x8a5a34,roughness:.7});g.add(box(.34,.016,.26,m,0,.01,0,false));[[0,.13,.34,.012],[0,-.13,.34,.012],[.17,0,.012,.26],[-.17,0,.012,.26]].forEach(([x,z,w,d])=>g.add(box(w,.03,d,m,x,.028,z,false)));
      [-.07,.07].forEach(x=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.042,.026,.04,14),MAT.kin);c.position.set(x,.04,0);c.material=M({color:0xe9e2d2,roughness:.5});g.add(c);});}
    else{g.add(box(.27,.075,.19,MAT.black,0,.042,0,false),box(.278,.016,.198,MAT.kin,0,.066,0,false),box(.282,.030,.202,MAT.black,0,.088,0,false));}
    g.position.y=kind==="tray"?.095:.035;g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
  }
  let built=0,spent=0;
  function build(e){
    const t0=performance.now(),f=make(e.name,{kasane:e.kasane,seed:built*7+3});
    e.holder=new THREE.Group();e.holder.name="estate-figure-"+e.name;e.holder.userData.noAutoShadow=true;
    f.position.y=e.y;f.scale.setScalar(e.scale);e.fig=f;e.holder.add(f);
    if(e.carry&&f.userData.anchors.carry)f.userData.anchors.carry.add(load(e.carry));
    e.holder.traverse(o=>{o.raycast=()=>{};if(o.isMesh)o.userData.noAutoShadow=true;});
    e.root.add(e.holder);if(typeof ESTATE_INDOOR!=="undefined")e.holder.traverse(o=>{if(o.isMesh)ESTATE_INDOOR.patch(o.material,true);});e.holder.visible=false;built++;spent=performance.now()-t0;return e;
  }
  function drop(e){show(e,false);e.root.remove(e.holder);e.holder.traverse(o=>{if(o.isMesh&&!o.material.userData.uni&&o.geometry)o.geometry.dispose();});e.fig.userData.dispose();e.holder=e.fig=null;built--;}
  function show(e,on){
    if(e.shown===on)return;e.shown=on;e.holder.visible=on;
    e.old.forEach(o=>o.layers.set(on?HIDDEN:0));if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
  }
  const seen=e=>{for(let o=e.root;o;o=o.parent)if(!o.visible)return false;return true;};
  const wanted=()=>state.active=state.loaded&&!NONE&&!eco()&&QUALITY.level<3;
  const REACH=IS_TOUCH?9:15,MOST=IS_TOUCH?2:4,KEEP=IS_TOUCH?4:8;
  const at=new THREE.Vector3(),state={active:false,loaded:false,list,make,SPECS,get built(){return built;},get lastBuildMs(){return spent;}};
  let wait=0;
  state.ready=unpack().then(ok=>{state.loaded=ok;return ok;}).catch(err=>{console.warn("人物の形を開けないため、元の人物で表示します",err);return false;});
  state.update=(dt,t)=>{
    const on=wanted();
    if(!on){for(const e of list)if(e.shown)show(e,false);return;}
    const reach=QUALITY.level>=2?REACH*.6:QUALITY.level===1?REACH*.8:REACH;
    for(const e of list){e.root.getWorldPosition(at);e.d=seen(e)?at.distanceTo(camera.position):Infinity;}
    const near=list.filter(e=>e.d<reach*(e.shown?1.2:1)).sort((a,b)=>a.d*(a.shown?.85:1)-b.d*(b.shown?.85:1)).slice(0,MOST);
    const next=near.find(e=>!e.holder);
    if(next&&--wait<=0){
      if(built>=KEEP){const old=list.filter(e=>e.holder&&!near.includes(e)).sort((a,b)=>a.used-b.used)[0];if(old)drop(old);}
      build(next);wait=12;
    }
    const still=typeof REDUCED_MOTION!=="undefined"&&REDUCED_MOTION;
    for(const e of list){
      if(!e.holder)continue;
      show(e,near.includes(e));if(!e.shown)continue;e.used=t;
      // 元の人物の揺れと見回しに合わせる。
      e.holder.rotation.set(0,e.figure.rotation.y,e.figure.rotation.z*.5);
      const ud=e.fig.userData,walk=!!e.root.userData.walkReady&&!still;ud.walking=walk;if(walk)ud.walkSpeed=.35;
      if(ud.setGaze&&!still&&e.d<7){ // 近くに来た人へ、目と首だけを少し向ける
        e.root.getWorldPosition(at);const flat=Math.hypot(camera.position.x-at.x,camera.position.z-at.z),up=Math.atan2(camera.position.y-at.y-(e.name==="carry"?1.45:.75),flat);let a=Math.atan2(camera.position.x-at.x,camera.position.z-at.z)-e.root.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));
        ud.setGaze(Math.abs(a)<1.5?Math.max(-.5,Math.min(.5,a)):0,-Math.max(-.2,Math.min(.35,up)));
      }else if(ud.setGaze)ud.setGaze(0,0);
      if(!still&&ud.update)ud.update(dt,t);
    }
  };
  return state;
})();
