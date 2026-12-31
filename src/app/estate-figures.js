/* 散策の人物: 姫君・女房・北の方・主人・貴公子・命婦・乳母を、近づいた時だけ彫刻の人物(TSURE_FIGURES)に替える。
   形は scripts/bake-estate-figures.js で前もって作って軽くし、ESTATE_FIGURE_DATA に収める(その場で彫ると一体に1秒以上かかるため)。
   元の人物はレイヤー9に隠して残し、当たり判定・歩行・見回しをそのまま使う。画質「低」以下・省電力では元の人物に戻す。?figures=0 で停止。
   装束: 仕える女房は唐衣と裳を着けた姿、邸の女主人である姫君と北の方は袿姿にする。 */
var ESTATE_FIGURES=(()=>{
  const off={update(){},ready:Promise.resolve(false),active:false,list:[]};
  if(APP.map==="kamakura"||typeof TSURE_FIGURES==="undefined")return off;
  const HIDDEN=9,NONE=/[?&]figures=0/.test(location.search),eco=()=>!!window.LOW_POWER?.active;
  const SPECS={
    hime:{make:"makeNyobo",o:{pose:"gaze",attire:"uchiki",looseHair:true}},
    gaze:{make:"makeNyobo",o:{pose:"gaze",attire:"karaginu"}},
    fan:{make:"makeNyobo",o:{pose:"fan",attire:"karaginu"}},
    carry:{make:"makeNyobo",o:{pose:"carry",attire:"uchiki"}},
    aruji:{make:"makeRoujin",o:{pose:"walk",variant:"estate",fan:true,headParams:{skin:0xd9ad8a,skinRed:0xc08a70},
      palette:{k:{ground:"#5c2f42",fig:"#7a4a5a",fig2:"#a88a60",r:.16,alpha:.45,seed:71},s:{ground:"#5b4a74",fig:"#6c5a86",fig2:"#7a6894",r:.13,px:256,alpha:.35,seed:72}}}},
    kikoshi:{make:"makeRoujin",o:{pose:"walk",variant:"estate",fan:true,headParams:{skin:0xe2b99c,skinRed:0xcc947c},
      palette:{k:{ground:"#e6e2d6",fig:"#cfd6d2",fig2:"#dcd8c8",r:.17,alpha:.6,seed:73},s:{ground:"#5a4a7c",fig:"#7a6a9c",fig2:"#8a7cac",r:.14,px:256,alpha:.5,seed:74}}}}
  };
  // 家司・随身・舎人・下男: 主人と同じ狩衣の形を使い、色を変える(形は増えない)
  const plain=(k,k2,s,s2,seed)=>({make:"makeRoujin",o:{pose:"walk",variant:"estate",fan:false,headParams:{skin:0xcf9f7a,skinRed:0xb87c62},
    palette:{k:{ground:k,fig:k2,fig2:k2,r:.14,alpha:.3,seed},s:{ground:s,fig:s2,fig2:s2,r:.12,px:256,alpha:.3,seed:seed+1}}}});
  Object.assign(SPECS,{keishi:plain("#33483a","#4a6250","#8b7a5a","#9c8c6c",81),zuishin:plain("#28344a","#3b4a66","#d9d2c2","#e6e0d2",83),toneri:plain("#6a5636","#7d6846","#cfc6b2","#ddd5c4",85),genan:plain("#4a4238","#5c5347","#8a7a5e","#998a6e",87)});
  const QUALITY_KEY="medium";
  const cache=()=>TSURE_FIGURES._dev.GEO_CACHE;
  // 顔は GENJI_HEADS の頭を載せる(face: 人物の名)。形を焼く時は、頭のない空の群を渡す。
  const NOHEAD=()=>({group:new THREE.Group(),setBlink(){}});
  function make(name,extra,face){
    const s=SPECS[name],c=cache();c.use(true);extra=Object.assign({head:face?GENJI_HEADS.make(face):NOHEAD()},extra||{});
    try{const f=TSURE_FIGURES[s.make](Object.assign({quality:QUALITY_KEY},s.o,extra));if(face)balance(f,s.make==="makeRoujin",face);return f;}finally{c.use(false);}
  }
  /* 頭と体の釣り合い。頭は GENJI_HEADS の原寸だと装束に対して小さいので、首の付け根を軸に大きくし、首が長く見えないよう少し沈める。 */
  const HEAD_SIZE={koui:1.27};
  function balance(f,man,face){const h=f.userData.head.children[0],k=HEAD_SIZE[face]||(man?1.19:1.2);h.position.multiplyScalar(k);h.position.y-=man?.020:.022;h.scale.multiplyScalar(k);}
  /* 肩: 収めた形は肩先が顎の高さまで張っているので、開く時に肩先を下げて撫で肩にし、二の腕の幅も詰める。手首から下は動かさない。
     y は首の付け根からの高さで見る(立ち姿も座り姿も、肩と手首の高さの差はほぼ同じ)。 */
  const NECK={gaze:.694,fan:.695,carry:1.361,roujin:1.379},ease=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  function slope(key,pos){
    if(/\|(h[LR]|f[LR])\|/.test(key))return;const man=/^roujin/.test(key),drop=man?.066:.078,neck=man?NECK.roujin:NECK[(/nyobo\|(\w+)/.exec(key)||[])[1]];if(!neck||!pos)return;
    for(let i=0;i<pos.length;i+=3){const r=pos[i+1]-neck,a=Math.abs(pos[i]),up=ease(-.40,-.10,r)*ease(.03,-.03,r);if(!up)continue;
      pos[i]*=1-.13*up*ease(.05,.16,a);pos[i+1]-=drop*up*ease(.055,.19,a);}
  }

  /* 収めた形を開く。圧縮を解けない古い環境では、元の人物のまま動かす。 */
  const TYPES={f32:Float32Array,u16:Uint16Array,u32:Uint32Array,i16:Int16Array,i8:Int8Array,u8:Uint8Array};
  async function unpack(){
    if(NONE||!await GENJI_HEADS.ready||typeof ESTATE_FIGURE_DATA!=="string"||!ESTATE_FIGURE_DATA||typeof DecompressionStream==="undefined")return false;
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
      slope(part.key,out.pos);cache().baked.set(part.key,out);
    }
    return true;
  }

  /* ---- 置き換える人物 ---- */
  const list=[];
  const add=(root,name,o)=>{if(root)list.push(Object.assign({root,name,figure:root.children[0],old:[],holder:null,shown:false,used:0,y:0,scale:1},o||{}));};
  const faces=["nyobo","kata2","kata","otona","kata1","amagimi","kokiden"];const nyobo=["momiji","unohana","matsugasane","yukinoshita","nadeshiko","sakura","momiji"];let k=0;
  people.forEach(p=>{
    const root=p.g,id=root.userData.iid||Object.keys(interactables).find(i=>["himegimi","nyobo","kikoshi"].includes(i)&&interactables[i].roots.includes(root));
    if(id==="himegimi")add(root,"hime",{face:"koui",kasane:"sakura",y:.03,scale:1.1});
    else if(id==="nyobo"){add(root,k%2?"gaze":"fan",{face:faces[k%faces.length],kasane:nyobo[k%nyobo.length],scale:1.1});k++;}
    else if(id==="kikoshi")add(root,"kikoshi",{face:"genji"});
  });
  const house=id=>householdPeople.find(r=>r.userData.householdId===id);
  add(house("aruji"),"aruji",{face:"mikado",scale:1.02});
  add(house("kita_no_kata"),"carry",{face:"fujitsubo",kasane:"yukinoshita",carry:"box"});
  add(house("menoto"),"carry",{face:"shonagon",kasane:"unohana",carry:"tray"});
  add(house("myobu"),"carry",{face:"myobu",kasane:"matsugasane",carry:"box"});
  add(house("gejo"),"carry",{face:"haha",kasane:"matsugasane",carry:"tray"});
  add(house("keishi"),"keishi",{face:"kandachime1",hold:"scroll"});
  add(house("zuishin"),"zuishin",{face:"kandachime0",scale:1.06});
  add(house("toneri"),"toneri",{face:"koremitsu",hold:"whip"});
  add(house("genan"),"genan",{face:"kandachime2",hold:"broom",scale:.98});
  list.forEach(e=>{e.root.traverse(o=>{if(o.isMesh&&!o.userData.keepProp)e.old.push(o);});e.root.userData.faceId=e.face;});

  function load(kind){ // 捧げ持つ物: 折敷か、蒔絵の文箱
    const g=new THREE.Group();
    if(kind==="tray"){const m=M({color:0x8a5a34,roughness:.7});g.add(box(.34,.016,.26,m,0,.01,0,false));[[0,.13,.34,.012],[0,-.13,.34,.012],[.17,0,.012,.26],[-.17,0,.012,.26]].forEach(([x,z,w,d])=>g.add(box(w,.03,d,m,x,.028,z,false)));
      [-.07,.07].forEach(x=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.042,.026,.04,14),MAT.kin);c.position.set(x,.04,0);c.material=M({color:0xe9e2d2,roughness:.5});g.add(c);});}
    else{g.add(box(.27,.075,.19,MAT.black,0,.042,0,false),box(.278,.016,.198,MAT.kin,0,.066,0,false),box(.282,.030,.202,MAT.black,0,.088,0,false));}
    g.position.y=kind==="tray"?.095:.035;g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
  }
  function held(kind){ // 右手に握る物: 巻物・鞭・箒。棒の向きは扇と同じ
    const g=new THREE.Group(),wood=M({color:0x7d5836,roughness:.8});
    if(kind==="scroll"){g.add(cyl(.017,.017,.26,M({color:0xe7d9ba,roughness:.86}),0,.04,0,10),cyl(.009,.009,.30,wood,0,.04,0,8));}
    else if(kind==="whip")g.add(cyl(.006,.009,.62,wood,0,.20,0,7));
    else{g.add(cyl(.011,.013,1.10,wood,0,-.24,0,8));const b=new THREE.Mesh(new THREE.CylinderGeometry(.03,.12,.34,10),M({color:0x86683c,roughness:.96}));b.position.y=-.90;b.scale.z=.45;g.add(b);}
    g.position.set(-.006,.050,-.012);g.rotation.set(0,0,Math.PI/2+.15);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
  }
  let built=0,spent=0;
  function build(e){
    const t0=performance.now(),f=make(e.name,{kasane:e.kasane,seed:built*7+3},e.face);
    e.holder=new THREE.Group();e.holder.name="estate-figure-"+e.name;e.holder.userData.noAutoShadow=true;
    f.position.y=e.y;f.scale.setScalar(e.scale);e.fig=f;e.holder.add(f);
    if(e.carry&&f.userData.anchors.carry)f.userData.anchors.carry.add(load(e.carry));
    if(e.hold&&f.userData.anchors.hand)f.userData.anchors.hand.add(held(e.hold));
    e.holder.traverse(o=>{o.raycast=()=>{};if(o.isMesh)o.userData.noAutoShadow=true;});
    e.root.add(e.holder);if(typeof ESTATE_INDOOR!=="undefined")e.holder.traverse(o=>{if(o.isMesh)ESTATE_INDOOR.patch(o.material,true);});e.holder.visible=false;built++;spent=performance.now()-t0;return e;
  }
  function drop(e){show(e,false);e.root.remove(e.holder);e.holder.traverse(o=>{if(o.isMesh&&!o.material.userData.uni&&o.geometry)o.geometry.dispose();});e.fig.userData.dispose();e.holder=e.fig=null;built--;}
  function show(e,on){
    if(e.shown===on)return;e.shown=on;e.holder.visible=on;
    GENJI_HEADS.cover(e.root,on);e.old.forEach(o=>o.layers.set(on?HIDDEN:0));if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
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
