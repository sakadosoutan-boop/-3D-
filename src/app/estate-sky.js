/* 邸を歩くときの空。再現モードの空(TSURE_NATURE.makeSky)と京の山並みを、季節・時刻・天気ごとに描き分ける。
   同じ季節と時刻でも訪れるたびに雲の姿が替わる。うろこ雲は「秋の昼」の四つの空のうち一つだけに置く。
   使わない場面(再現・退治・常世・省電力・?clouds=0)では隠れ、従来の空へ戻る。追加の描画パスは無い。 */
var ESTATE_SKY=(()=>{
  const off={update(){},choose(){return null;},setVariant(){return false;},active:false,variants:{},rain:{},get current(){return null;}};
  if(typeof TSURE_NATURE==="undefined"||!TSURE_NATURE.makeSky)return off;
  const P=TSURE_NATURE.SKY_PRESETS,FADE=3.2,HEIAN=APP.map!=="kamakura";
  const dirOf=(az,el)=>{const a=az*Math.PI/180,e=el*Math.PI/180;return [Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)];};
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l);};
  const NONE={cloudCover:0,cirrus:0,scales:0,streaks:0,overcast:0,puffs:0};
  /* light: 日ざしの強さ(雲が厚いほど弱い)。from: 雲の色だけを借りる元の空。dim: 全体の明るさ */
  const V=(name,base,layers,opt={})=>({name,base,layers,...opt});
  const HANA={from:"fuyuHiru"};
  const variants={
    spring:{
      dawn:[V("春はあけぼの","akebonoRise",{streaks:.85}),V("霞のあさ","akebonoRise",{cirrus:.3,haze:.8},{light:.9})],
      day:[V("春霞","springDay",{cirrus:.16,haze:.85}),V("綿雲","springDay",{puffs:.62,puffSize:.8,puffTall:.8,puffSeed:3,haze:.5}),V("花曇り","springDay",{overcast:.72,haze:.8},{...HANA,light:.62})],
      dusk:[V("霞む夕","earlySummerDusk",{cirrus:.22,haze:.75}),V("横雲の夕","akiYuhi",{streaks:.8,streakEl:13,streakElRange:12,streakThick:.9,streakSpan:80,haze:.7})],
      night:[V("朧月","natsuTsukiyo",{cirrus:.35,moonHalo:1,stars:.12,haze:.75}),V("春の星月夜","nightMoon",{stars:.55,haze:.55})]},
    summer:{
      dawn:[V("夏のあさ","akebonoRise",{puffs:.4,puffSize:.7,puffTall:.7,streaks:.4}),V("晴れゆくあさ","akebonoRise",{cirrus:.15})],
      day:[V("夏雲","summerNoon",{puffs:.72,puffSize:1.25,puffTall:1.35,puffSeed:5}),V("青空","earlySummerDay",{puffs:.26,puffSize:.7,puffTall:.7,puffSeed:9}),V("薄雲","earlySummerDay",{overcast:.34,cirrus:.2},{from:"fuyuHiru",light:.86})],
      dusk:[V("夕焼け雲","earlySummerDusk",{puffs:.7,puffSize:1.15,puffTall:1.2,puffSeed:2}),V("夏の夕","earlySummerDusk",{cirrus:.3})],
      night:[V("月夜","natsuTsukiyo",{cirrus:.12}),V("星の多い夜","nightMoon",{stars:1,milkyWay:.45})]},
    autumn:{
      dawn:[V("朝霧","autumnDawnMist",{cirrus:.35}),V("晴れたあさ","fuyuShimoAsa",{cirrus:.2})],
      day:[V("秋晴れ","autumnDay",{cirrus:.05}),V("すじ雲","autumnDay",{cirrus:.45}),V("わた雲","autumnDay",{puffs:.55,puffSize:.75,puffTall:.65,puffSeed:7}),V("うろこ雲","autumnDay",{scales:.45})],
      dusk:[V("澄んだ夕焼け","akiYuhi",{cirrus:.3}),V("たなびく夕雲","akiYuhi",{streaks:.9,streakEl:11,streakElRange:10,streakThick:.8,streakSpan:75}),V("茜雲","autumnDuskToribe",{puffs:.55,puffSize:1,puffTall:.6,puffSeed:4,shafts:.1})],
      night:[V("名月","natsuTsukiyo",{stars:.4,haze:.35}),V("雲間の月","nightMoon",{puffs:.6,puffSize:1.1,puffTall:.6,puffSeed:3,stars:.5})]},
    winter:{
      dawn:[V("霜のあさ","fuyuShimoAsa",{cirrus:.1}),V("雪曇りのあさ","fuyuYukiAsa",{overcast:1},{light:.6})],
      day:[V("雪雲","fuyuHiru",{overcast:.85},{light:.68}),V("冬晴れ","winterDay",{cirrus:.1,haze:.4}),V("雲の切れ間","winterDay",{puffs:.85,puffSize:1.1,puffTall:.7,puffSeed:6},{light:.85})],
      dusk:[V("冬の夕","akiYuhi",{cirrus:.15,haze:.35}),V("雪雲の夕","akiYuhi",{puffs:.85,puffSize:1.2,puffTall:.7,puffSeed:8},{light:.85})],
      night:[V("冴えた星空","nightMoon",{stars:1,haze:.2}),V("薄雲の月","nightMoon",{cirrus:.4,stars:.4})]}
  };
  const rain={
    dawn:V("雨のあさ","fuyuYukiAsa",{overcast:1},{dim:.62,light:.4}),day:V("雨空","fuyuYukiAsa",{overcast:1},{dim:.66,light:.38}),
    dusk:V("雨の夕","fuyuYukiAsa",{overcast:1},{dim:.40,light:.35}),night:V("雨の夜","natsuAmeYoru",{overcast:1})};
  const tintHex=(hex,k)=>{const c=new THREE.Color(hex);return c.multiplyScalar(k).getHex();};
  function compose(v,time){
    const base=P[v.base],from=v.from?P[v.from]:base,p={...base,...NONE,...v.layers};
    p.cloudColor=from.cloudColor;p.cloudShade=from.cloudShade;
    p.light=v.light===undefined?1:v.light;p.fog={...base.fog};p.hills={...base.hills};
    if(time==="night"){p.sunDir=dirOf(255,-34);p.moonDir=MOON_SKY_DIRECTION.toArray();p.moonVisible=v===rain.night?0:.6;p.moonPhase=Math.acos(1-2*MOON_PHASE.frac)/(Math.PI*2);}
    else{p.sunDir=unit(TIMES[time].sunP);p.moonVisible=0;}
    p.cirrusWarp=.4;p.moonSize=.002; // 月の面は満ち欠けを持つ既存の月(moonMesh)が描く。空は光冠と雲の縁だけを受け持つ
    if(v.layers.streakAz===undefined)p.streakAz=Math.atan2(p.sunDir[0],-p.sunDir[2])*180/Math.PI;
    if(!(v.layers.streaks>0)&&time==="dusk")p.streakLit=[.9,.5,.4];
    if(time==="dusk"&&v.layers.streaks>0){p.streakLit=[1,.47,.22];p.streakShade=[.19,.15,.25];p.streakCount=6;}
    if(v.dim){for(const k of ["zenith","horizon","hazeColor","ground","cloudColor","cloudShade"])p[k]=p[k].map(n=>n*v.dim*v.dim);
      p.fog.color=tintHex(p.fog.color,v.dim);for(const k of ["near","far","light","glow"])p.hills[k]=tintHex(p.hills[k],v.dim);}
    p.hills.moonDir=p.moonDir;p.hills.moon=p.moonVisible;
    return p;
  }
  let sky=null,ridges=null,hills=null,slot="",variant=null,shown=null,from=null,target=null,fade=1,active=false,light=1,ridgeSeason="";
  const last={},moonDir=new THREE.Vector3(),fogColor=new THREE.Color();
  function choose(season=APP.season,time=APP.time){
    const list=(variants[season]||variants.spring)[time]||variants.spring.day,key=season+time;
    // 自動検証では常に先頭の空にして、撮り比べを再現できるようにする。
    let i=0;if(!navigator.webdriver){i=Math.floor(Math.random()*list.length);if(list.length>1&&i===last[key])i=(i+1)%list.length;}
    last[key]=i;return list[i];
  }
  function build(){
    const quality=IS_TOUCH?"low":"high";
    sky=TSURE_NATURE.makeSky({radius:700,quality});sky.name="estate-sky";sky.userData.noAutoShadow=true;world.add(sky);
    if(HEIAN){
      ridges=TSURE_NATURE.makeKyotoRidges({center:[0,0],sides:["east","west","north"],quality:IS_TOUCH?"low":"medium"});
      ridges.name="estate-kyoto-ridges";ridges.traverse(o=>{o.userData.noAutoShadow=true;o.castShadow=o.receiveShadow=false;});world.add(ridges);
      hills=(VISUAL_FINISH.batches||[]).filter(m=>m.userData.finishBatch==="distant-hills");
    }
  }
  function show(state){
    shown=state;sky.userData.setState(state);fogColor.setHex(state.fog.color);light=state.light;
    if(ridges)ridges.userData.setTint({...state.hills,sunDir:state.sunDir});
  }
  function begin(v){
    variant=v;target=compose(v,APP.time);
    if(!shown){fade=1;show(target);}else{from=shown;fade=0;}
  }
  function wanted(){
    return !CLOUDS_PARAM_OFF&&!window.LOW_POWER?.active&&!APP.storyTokoyoSky&&APP.mode!=="taiji"&&APP.mode!=="saigen";
  }
  /* 影の計算範囲(180m四方)を、歩くときだけ見ている側の84m四方へ絞る。影の解像度と負荷を変えずに輪郭がはっきりする。
     範囲は8m動くごとに影の画素の幅で刻んで移し、歩行中に影の縁がちらつかないようにする。俯瞰では元の範囲へ戻す。 */
  const HALF=42,WIDE=90,centre=new THREE.Vector3(1e6,0,0),aim=new THREE.Vector3(),ray=new THREE.Vector3(),side=new THREE.Vector3(),lift=new THREE.Vector3();
  let shadowHalf=WIDE;
  function shadowRange(half){
    if(shadowHalf===half&&sun.shadow.camera.right===half)return;
    shadowHalf=half;const c=sun.shadow.camera;c.left=c.bottom=-half;c.right=c.top=half;c.updateProjectionMatrix();centre.x=1e6;
  }
  function focusShadow(near){
    shadowRange(near?HALF:WIDE);
    if(!near)centre.set(0,0,0);
    else{
      camera.getWorldDirection(aim).setY(0);aim.normalize().multiplyScalar(20).add(camera.position).setY(0);
      if(aim.distanceTo(centre)>8){
        const texel=HALF*2/sun.shadow.mapSize.width;
        ray.copy(cur.sunP).normalize();side.set(0,1,0).cross(ray).normalize();lift.crossVectors(ray,side);
        const a=aim.dot(side),b=aim.dot(lift);
        centre.copy(aim).addScaledVector(side,Math.round(a/texel)*texel-a).addScaledVector(lift,Math.round(b/texel)*texel-b);
      }
    }
    sun.target.position.copy(centre);sun.target.updateMatrixWorld();sun.position.copy(cur.sunP).add(centre);
  }
  function update(dt,t){
    const on=wanted();
    if(on&&!sky)build();
    if(on!==active){
      active=on;if(sky)sky.visible=on;if(ridges)ridges.visible=on;
      if(!on){hills?.forEach(m=>{m.visible=VISUAL_FINISH.active;});shown=null;slot="";if(APP.mode!=="saigen")focusShadow(false);}
    }
    if(!on)return;
    const wet=!!rainFall.visible,key=APP.season+"/"+APP.time+(wet?"/rain":"");
    if(key!==slot){slot=key;begin(wet?rain[APP.time]:choose());}
    if(fade<1){fade=REDUCED_MOTION?1:Math.min(1,fade+dt/FADE);show(fade>=1?target:TSURE_NATURE.blendPresets(from,target,fade*fade*(3-2*fade)));}
    if(ridges&&ridgeSeason!==APP.season){ridgeSeason=APP.season;ridges.userData.setSeason(APP.season);}
    hills?.forEach(m=>{m.visible=false;});
    cloudDome.visible=false;sunMesh.visible=false; // 日の円盤と光は空の側で描く
    sky.userData.update(REDUCED_MOTION?0:dt,undefined,camera);
    if(moonMesh.visible)sky.userData.uniforms.uMoonDir.value.copy(moonDir.copy(moonMesh.position).sub(camera.position).normalize());
    // 霧と空の際をなじませ、曇りや雨では日ざしを弱めて空からの柔らかい光へ回す。
    if(scene.fog)scene.fog.color.copy(fogColor);
    focusShadow(APP.view!=="ov"&&APP.mode!=="title"); // 題字の画面では、再現モードの遠い舞台に残った視点を追わない
    sun.intensity=cur.sunI*light;hemi.intensity=cur.hemi*(1+(1-light)*.45);
  }
  return {update,choose,variants,rain,compose,
    setVariant(name){const v=[...Object.values(variants).flatMap(s=>Object.values(s).flat()),...Object.values(rain)].find(n=>n.name===name);
      if(!v||!sky)return false;slot=APP.season+"/"+APP.time+(rainFall.visible?"/rain":"");begin(v);fade=1;show(target);return true;},
    get active(){return active;},get current(){return variant?variant.name:null;},get state(){return shown;},get sky(){return sky;},get ridges(){return ridges;},get fading(){return fade<1;}};
})();
