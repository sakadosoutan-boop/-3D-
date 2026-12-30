/* 室内の光: 庭に面した縁から奥へ行くほど、空と地面から回り込む光を弱める。
   元の環境光は壁も天井も一様に照らし、室内の奥行きが見えなかった。灯台・篝火・日差しの直接の光には手を付けない。
   位置だけで決まるので、描く回数も光源も増えない。?indoor=0 で停止。 */
var ESTATE_INDOOR=(()=>{
  const off={update(){},apply(){},patched:0,active:false,uniform:{value:0}};
  if(APP.map==="kamakura"||/[?&]indoor=0/.test(location.search))return off;
  // 中心x・中心z・幅の半分・奥行の半分、天井までの高さ、奥でも残す明るさ。寝殿は廂の柱筋、対屋は壁の線を縁とする。
  const HALLS=[[SH.cx,SH.cz,SH.sw/2,SH.sd/2,4.9,.34],[TAI.e.x,TAI.e.z,9.5,6.5,4.1,.42],[TAI.w.x,TAI.w.z,9.5,6.5,4.1,.42],[TAI.n.x,TAI.n.z,10.5,6,4.1,.42]];
  const f=v=>Number(v).toFixed(3),U={uEstateIndoor:{value:1}};
  const HEAD="uniform float uEstateIndoor;\nfloat estateIndoor(vec3 p,vec3 n){\n"+HALLS.map(([x,z,w,d,h,k])=>
    `{vec2 q=p.xz-vec2(${f(x)},${f(z)});vec2 e=vec2(${f(w)},${f(d)})-abs(q);float m=min(e.x,e.y);if(m>-.05&&p.y>.9&&p.y<${f(h)}){
      vec2 o=e.x<e.y?vec2(sign(q.x),0.0):vec2(0.0,sign(q.y));m=max(m,0.0);
      float deep=1.0-exp(-m*.34),face=dot(n.xz,o),k=mix(1.04,${f(k)},deep);
      k*=mix(1.0,1.0+face*.20,smoothstep(0.0,.8,m));               // 庭を向いた面は明るく、背を向けた面は暗く
      k*=1.0-max(0.0,-n.y)*mix(.25,.42,deep);                       // 天井には床の照り返しだけが届く
      return mix(1.0,k,smoothstep(-.05,.25,m)*uEstateIndoor);}}`).join("\n")+"\nreturn 1.0;}\n";
  const APPLY="#include <aomap_fragment>\n{float eK=estateIndoor(cameraPosition-vViewPosition*mat3(viewMatrix),normal*mat3(viewMatrix));reflectedLight.indirectDiffuse*=eK;reflectedLight.indirectSpecular*=eK*eK;}\n";
  const done=new WeakSet();let patched=0;
  // soft: 人物は顔が沈まないよう、暗さを半分だけ受ける。
  function patch(m,soft){
    if(!m||!m.isMeshStandardMaterial||done.has(m))return;done.add(m);
    const old=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.onBeforeCompile=function(s,r){old.call(m,s,r);if(!s.fragmentShader.includes("#include <aomap_fragment>"))return;
      s.uniforms.uEstateIndoor=U.uEstateIndoor;s.fragmentShader=HEAD+s.fragmentShader.replace("#include <aomap_fragment>",soft===true?APPLY.replace("reflectedLight","eK=mix(eK,1.0,.55);reflectedLight"):APPLY);};
    m.customProgramCacheKey=()=>key+"|estate-indoor"+(soft===true?"-soft":"");m.needsUpdate=true;patched++;
  }
  const near=new THREE.Box3(),halls=HALLS.map(([x,z,w,d,h])=>new THREE.Box3(new THREE.Vector3(x-w,.9,z-d),new THREE.Vector3(x+w,h,z+d)));
  // 殿舎にかかる物の素材だけを対象にする。素材は庭と共用でも、位置で決まるので庭の見えは変わらない。
  function apply(root){
    root.updateWorldMatrix(true,true);
    root.traverse(o=>{if(!o.isMesh||!o.material)return;
      if(!o.isInstancedMesh){near.setFromObject(o);if(!halls.some(h=>h.intersectsBox(near)))return;}
      (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>patch(m));});
  }
  apply(scene);
  const home=interiorLight.position.clone();
  const special=()=>APP.mode==="saigen"||APP.mode==="taiji"||!!APP.storyTokoyoSky;
  return {apply,patch,halls:HALLS,uniform:U.uEstateIndoor,get patched(){return patched;},active:true,
    // 寝殿の補助光は部屋の中央から壁を照らしていた。昼と朝夕は庭側の廂へ移し、夜は弱めて灯台の光を立たせる。
    update(){const on=!special();U.uEstateIndoor.value=on?1:0;const night=APP.time==="night";
      interiorLight.position.set(home.x,on&&!night?3.0:home.y,on&&!night?SH.cz+SH.sd/2+1.5:home.z);if(on)interiorLight.intensity*=night?.5:.7;}};
})();
