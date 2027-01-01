/* 散策の人物: 姫君・女房・主人・家来・門番・童を、装束を仕立てた姿(ESTATE_WEAR)と人物ごとの顔(GENJI_HEADS)に替える。
   遠景も近景も同じ型紙から起こした形で、近い数人だけ網目を細かくする。元の人物はレイヤー9に隠して残し、当たり判定・歩行・見回しをそのまま使う。
   形は人数ぶんではなく種類ぶんだけ作る。?figures=0 で元の人物に戻る。
   装束: 仕える女房は唐衣と裳を着けた姿、邸の女主人である姫君と北の方は袿姿にする。 */
var ESTATE_FIGURES=(()=>{
  const off={update(){},ready:Promise.resolve(false),active:false,list:[]};
  if(APP.map==="kamakura"||typeof TSURE_FIGURES==="undefined"||typeof ESTATE_WEAR==="undefined")return off;
  const HIDDEN=9,NONE=/[?&]figures=0/.test(location.search),eco=()=>!!window.LOW_POWER?.active;
  /* 手の形を開く。圧縮を解けない古い環境では、元の人物のまま動かす。 */
  const TYPES={f32:Float32Array,u16:Uint16Array,u32:Uint32Array,i16:Int16Array,i8:Int8Array,u8:Uint8Array};
  async function unpack(){
    if(NONE||!await GENJI_HEADS.ready||typeof ESTATE_HANDS_DATA!=="string"||!ESTATE_HANDS_DATA||typeof DecompressionStream==="undefined")return false;
    const raw=atob(ESTATE_HANDS_DATA),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const n=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),base=4+n+(4-n%4)%4;
    const parts=[];for(const part of head){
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
      parts.push([part.key,out]);
    }
    ESTATE_WEAR.openHands(parts);return true;
  }

  /* ---- 置き換える人物 ---- */
  const list=[],known=new Set();
  const add=(root,name,o)=>{if(!root||known.has(root))return;known.add(root);const e=Object.assign({root,name,figure:root.children[0],old:[],holder:null,far:null,near:null,shown:false,close:false,used:0,scale:1,last:null,move:0,phase:0},o||{});
    const keep=new Set();(e.keep||[]).forEach(k=>k?.traverse(m=>keep.add(m)));root.traverse(m=>{if(m.isMesh&&!keep.has(m))e.old.push(m);});root.userData.faceId=e.face;list.push(e);};
  const faces=["nyobo","kata2","kata","otona","kata1","amagimi","kokiden"];const nyobo=["momiji","unohana","matsugasane","yukinoshita","nadeshiko","koubai","momiji"];let k=0;
  people.forEach(p=>{
    const root=p.g,id=root.userData.iid||Object.keys(interactables).find(i=>["himegimi","nyobo","kikoshi"].includes(i)&&interactables[i].roots.includes(root));
    if(id==="himegimi")add(root,"hime",{face:"koui",kasane:"koubai",scale:1.08});
    else if(id==="nyobo"){add(root,k%2?"gaze":"fan",{face:faces[k%faces.length],kasane:nyobo[k%nyobo.length],scale:1.08});k++;}
    else if(id==="kikoshi")add(root,"kikoshi",{face:"genji",scale:1.04});
  });
  const house=id=>householdPeople.find(r=>r.userData.householdId===id);
  add(house("aruji"),"aruji",{face:"mikado",scale:1.02});
  add(house("kita_no_kata"),"carry",{face:"fujitsubo",kasane:"yukinoshita",carry:"box"});
  add(house("kodomo_e"),"carry",{face:"warawabe",kasane:"nadeshiko",scale:.68,headK:1.34});
  add(house("kodomo_w"),"warabe",{face:"ichinomiya",scale:.66,headK:1.34});
  add(house("menoto"),"carry",{face:"shonagon",kasane:"unohana",carry:"tray"});
  add(house("myobu"),"carry",{face:"myobu",kasane:"matsugasane",carry:"box"});
  add(house("gejo"),"gejo",{face:"haha",carry:"tray",scale:.97});
  add(house("keishi"),"keishi",{face:"kandachime1"});
  add(house("zuishin"),"zuishin",{face:"kandachime0",hold:"bow",scale:1.05});
  add(house("toneri"),"toneri",{face:"koremitsu",hold:"pole"});
  add(house("genan"),"genan",{face:"kandachime2",hold:"broom",scale:.98});
  /* 門番・庭の童・垣間見に出てくる人: 顔の割り当ては GENJI_HEADS のまま、姿だけを替える */
  const spare=["koubai","nadeshiko","yukinoshita","unohana"];let sp=0;
  function strangers(){
    if(typeof DOLL_HEADS==="undefined")return;
    for(const g of DOLL_HEADS){
      let own=false;for(let p=g;p;p=p.parent)if(known.has(p)){own=true;break;}if(own)continue;
      const d=g.userData.headGroup?.userData.genjiDoll;if(!d)continue;const kind=g.userData.headKind;
      if(kind==="guard")add(g,"zuishin",{face:d.id,hold:"bow",pal:sp++%2?"zuishin":"monban",scale:1.02});
      else if(kind==="child")add(g,/^warawabe/.test(d.id)?"carry":"warabe",{face:d.id,kasane:"momiji",scale:.68,headK:1.34});
      else if(kind==="nyobo")add(g,"carry",{face:d.id,kasane:spare[sp++%spare.length]});
      const e=list[list.length-1];if(e.root===g){e.figure=g;e.bare=true;e.scale/=g.scale.x||1;}
    }
  }

  /* 再現場面・歌合・来客など、場面ごとに現れて消える人。色は場面の設定から起こし、首の動きは元の人物に合わせる */
  let rigs=-1;
  function visitors(){
    if(typeof HEIAN_EXPRESSIONS==="undefined"||!GENJI_HEADS.active)return;
    for(let i=list.length-1;i>=0;i--){const e=list[i];if(!e.rig)continue;let p=e.root;while(p.parent)p=p.parent;if(p===scene)continue;
      if(e.near)built--;e.mat?.dispose();list.splice(i,1);known.delete(e.root);}
    for(const r of HEIAN_EXPRESSIONS){
      const g=r.g,w=g.userData.wear;if(!w||known.has(g))continue;
      let own=false,top=g;for(let p=g.parent;p;p=p.parent){top=p;if(known.has(p)){own=true;break;}}if(own||top!==scene)continue;
      if(!r.head.userData.genjiDoll)GENJI_HEADS.adopt(r);const d=r.head.userData.genjiDoll;if(!d)continue;
      const man=w.role==="kikoshi",hunt=!!g.userData.saigenStandingBuilt,name=man?(hunt?"saburai":r.standing?"aruji":"kikoshi"):r.standing?"carry":w.role==="himegimi"?"hime":w.prop==="fan"?"fan":"gaze";
      add(g,name,{rig:r,bare:true,figure:g,face:d.id,colors:[hunt?"hunt":man?"man":r.standing?"himegimi":w.role,w.palette],scale:man?1.04:1.08,flat:g.scale.y/(g.scale.x||1)});
    }
    rigs=HEIAN_EXPRESSIONS.length;
  }
  const sei=typeof creatures!=="undefined"&&creatures.seimei?.g;
  if(sei){const u=sei.userData;add(sei,"seimei",{face:"genji",bare:true,figure:sei,scale:1.06,keep:[u.star,u.fan]});}

  let built=0,spent=0;
  const dress=(e,fine)=>{const f=ESTATE_WEAR.make(e.name,{fine,face:e.face,kasane:e.kasane,pal:e.pal,colors:e.colors,carry:e.carry,hold:e.hold,headK:e.headK,mat:e.mat});e.mat=f.userData.mat;f.scale.setScalar(e.scale);if(e.flat)f.scale.y/=e.flat;return f;};
  /* 座っている人の裾は薄いので、床板や畳の厚みのぶん沈むと縁が隠れる。足元の床を調べ、その高さに載せる(10cmを越える物は家具とみなす) */
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),foot=new THREE.Vector3();
  function floor(e,standing){
    const people=new Set(list.map(x=>x.root)),solid=[];scene.updateMatrixWorld();e.root.getWorldPosition(foot);const fx=foot.x,fy=foot.y,fz=foot.z;
    (function walk(o){if(!o.visible||people.has(o))return;if(o.isMesh&&o.layers.mask&1&&!o.material.transparent)solid.push(o);o.children.forEach(walk);})(scene);
    let top=0;const rs=standing?[0]:[0,.28];for(const r of rs)for(let k=0;k<(r?6:1);k++){const a=k*Math.PI/3;ray.set(foot.set(fx+Math.sin(a)*r,fy+.101,fz+Math.cos(a)*r),down);ray.far=.13;const h=ray.intersectObjects(solid,false)[0];if(h)top=Math.max(top,h.point.y-fy);}
    return top>0?(top+(standing?0:.004))/(e.root.getWorldScale(foot).y||1):0;
  }
  function build(e,fine){
    const t0=performance.now();
    if(!e.holder){e.holder=new THREE.Group();e.holder.name="estate-figure-"+e.name;e.holder.userData.noAutoShadow=true;e.holder.visible=false;e.root.add(e.holder);}if(e.lift==null)e.lift=floor(e,e.root.userData.standing||!/^(hime|gaze|fan|kikoshi)$/.test(e.name));
    const f=dress(e,fine);f.position.y=e.lift||0;e[fine?"near":"far"]=f;f.visible=false;e.holder.add(f);if(e.root===sei&&sei.userData.fan){const w=ESTATE_WEAR.grip(e.name);sei.userData.fan.position.set((w[0]+.012)*e.scale,(w[1]-.03)*e.scale,(w[2]+.085)*e.scale);}if(typeof ESTATE_INDOOR!=="undefined")ESTATE_INDOOR.patch(e.mat,true);
    if(fine){built++;f.userData.blinkAt=2+Math.random()*4;}spent=performance.now()-t0;return f;
  }
  function drop(e){e.holder.remove(e.near);e.near=null;e.close=false;built--;}
  function show(e,on){
    if(e.shown===on)return;e.shown=on;e.holder.visible=on;
    GENJI_HEADS.cover(e.root,on);e.old.forEach(o=>o.layers.set(on?HIDDEN:0));if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
  }
  const seen=e=>{for(let o=e.root;o;o=o.parent)if(!o.visible)return false;return true;};
  const wanted=()=>state.active=state.loaded&&!NONE;
  const REACH=IS_TOUCH?9:15,MOST=IS_TOUCH?2:4,KEEP=IS_TOUCH?4:8;
  const at=new THREE.Vector3(),state={active:false,loaded:false,list,dress,get built(){return built;},get lastBuildMs(){return spent;}};
  let wait=0,scan=0;
  state.ready=unpack().then(ok=>{state.loaded=ok;return ok;}).catch(err=>{console.warn("人物の形を開けないため、元の人物で表示します",err);return false;});
  state.update=(dt,t)=>{
    if(!wanted()){for(const e of list)if(e.shown)show(e,false);return;}
    if(--scan<=0||(typeof HEIAN_EXPRESSIONS!=="undefined"&&HEIAN_EXPRESSIONS.length!==rigs)){scan=90;visitors();strangers();}
    const lite=eco()||QUALITY.level>=2,reach=lite?0:QUALITY.level===1?REACH*.8:REACH;let one=false;
    for(const e of list){e.root.getWorldPosition(at);e.d=seen(e)?at.distanceTo(camera.position):Infinity;}
    for(const e of [...list].sort((a,b)=>a.d-b.d)){ // 見えている人から、一コマに一人ずつ着せ替える
      if(e.d===Infinity)continue;if(!e.far){if(one)continue;build(e,false);one=true;}show(e,true);
    }
    const near=list.filter(e=>e.d<reach*(e.close?1.2:1)).sort((a,b)=>a.d*(a.close?.85:1)-b.d*(b.close?.85:1)).slice(0,MOST),next=near.find(e=>!e.near);
    if(next&&!one&&--wait<=0){
      if(built>=KEEP){const old=list.filter(e=>e.near&&!near.includes(e)).sort((a,b)=>a.used-b.used)[0];if(old)drop(old);}
      build(next,true);wait=6;
    }
    const still=typeof REDUCED_MOTION!=="undefined"&&REDUCED_MOTION;
    for(const e of list){
      if(!e.shown||e.d===Infinity)continue;
      e.close=!!e.near&&near.includes(e);if(e.near)e.near.visible=e.close;e.far.visible=!e.close;if(e.close)e.used=t;
      // 元の人物の揺れと見回しに合わせる
      if(!e.bare)e.holder.rotation.set(0,e.figure.rotation.y,e.figure.rotation.z*.5);
      e.root.getWorldPosition(at);const u=e.mat.userData.uni;
      if(e.last&&dt>0){const v=Math.hypot(at.x-e.last[0],at.z-e.last[1])/dt;e.move+=((v>.02&&v<4?1:0)-e.move)*Math.min(1,dt*4);e.phase+=Math.min(v,1.5)*dt*4.2;}e.last=[at.x,at.z];
      const f=e.close?e.near:e.far,ud=f.userData;u.uWalk.value.set(still?0:e.move*(ud.standing?1:0),e.phase,.9,ud.stride);
      if(still||e.d>30){u.uBreath.value=0;continue;}
      u.uBreath.value=.0022*Math.sin(t*1.25+e.phase);if(ud.standing)u.uBY.value.set(1,1.3);
      f.position.y=(e.lift||0)+e.move*.010*Math.abs(Math.sin(e.phase));
      if(!e.close)continue;
      // 近くに来た人へ、首だけを少し向ける。ときどき瞬きをする
      let a=0,p=0;if(e.rig){a=e.rig.head.rotation.y;p=e.rig.head.rotation.x/.6;}else if(e.d<7){const flat=Math.hypot(camera.position.x-at.x,camera.position.z-at.z),up=Math.atan2(camera.position.y-at.y-(ud.standing?1.45:.75)*e.scale,flat);a=Math.atan2(camera.position.x-at.x,camera.position.z-at.z)-e.root.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));a=Math.abs(a)<1.5?Math.max(-.42,Math.min(.42,a)):0;p=-Math.max(-.16,Math.min(.24,up));}
      const g=ud.pivot.rotation,q=Math.min(1,dt*3);g.y+=(a+Math.sin(t*.23+e.phase)*.02-g.y)*q;g.x+=(p*.6+Math.sin(t*.37)*.008-g.x)*q;
      if(ud.head&&t>ud.blinkAt){const b=(t-ud.blinkAt)/.18;ud.head.setBlink(b<1?Math.sin(b*Math.PI):0);if(b>=1)ud.blinkAt=t+3+Math.random()*3.5;}
    }
  };
  return state;
})();
