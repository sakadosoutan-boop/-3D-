/* 音の卓: 全体・環境音・音楽・効果音の四本の音量と、音源ごとの大きさのそろえ、合成音の音割れ防止。
   <audio> は .volume に書かれた値を「演出上の音量」として覚え、実際の音量へは卓の分を掛けて渡す。
   呼び出し側は今までどおり .volume を読み書きすればよい。WebAudio の音は MIXER.out(ctx,種別) へつなぐ。 */
const MIXER=(()=>{
  const KEYS=["all","env","music","se"],KEY="shinden3d-prefs-v1";
  const level={all:100,env:100,music:100,se:100};
  try{const o=JSON.parse(localStorage.getItem(KEY)||"{}");for(const k of KEYS){const v=o&&o["vol_"+k];if(Number.isFinite(v))level[k]=Math.max(0,Math.min(100,v));}}catch(_){}
  // 耳で聞いた増え方が目盛りに近くなるよう、下の方をなだらかにする。
  const curve=v=>Math.pow(v/100,1.7),gain=k=>curve(level.all)*curve(level[k]||0);
  const MUSIC=/^(悠久の伎楽|九尾狐戦|提灯・河童戦|人魂・大鬼戦|雪女戦|koto|biwa|shou|ryuteki)\./;
  const ENV=/^(makura_|spring_water|night_wind|summer_mountains|takibi|semi_|ani_ge_|mejiro|hototogisu|kakkou|frogs|suzumushi|matumsuhi|koorogi|kari|higurashi|tsuru|カモメ)/;
  // 実測の大きさ(LUFS)をもとにした増減(dB)。大きすぎる笙・火炎を下げ、小さすぎる筆・鳥を上げる。
  const TRIM={"shou.mp3":-6,"カモメの鳴き声-効果音.mp3":-4,"火炎魔法1.mp3":-4,"九尾狐戦.mp3":-3,"提灯・河童戦.mp3":-2,"回復魔法1.mp3":-3,"雷魔法2.mp3":-3,
    "frogs2.mp3":-2,"ani_ge_uguisu01.mp3":-4,"hototogisu.mp3":-3,"ani_ge_kirigirisui01.mp3":-3,"刀剣・斬る07.mp3":-2,"koto.mp3":-2,"mejiro.mp3":5,"tsuru.mp3":5,"sei_ge_choku_kaku01.mp3":6,"sei_ge_spen_kaku02.mp3":6};
  const nameOf=el=>{try{return decodeURIComponent((el.getAttribute("src")||"").split("?")[0].split("/").pop());}catch(_){return "";}};
  const kindOf=name=>MUSIC.test(name)?"music":ENV.test(name)?"env":"se";
  const trimOf=name=>TRIM[name]?Math.pow(10,TRIM[name]/20):1;

  const P=typeof HTMLMediaElement!=="undefined"&&HTMLMediaElement.prototype;
  const vol=P&&Object.getOwnPropertyDescriptor(P,"volume"),mut=P&&Object.getOwnPropertyDescriptor(P,"muted");
  const live=new Set(),info=new WeakMap();
  const slot=el=>{let s=info.get(el);if(!s)info.set(el,s={v:1,m:mut.get.call(el),routed:false});return s;};
  function apply(el){
    const s=slot(el),name=nameOf(el),g=s.routed?1:gain(kindOf(name));
    vol.set.call(el,Math.max(0,Math.min(1,s.v*g*trimOf(name))));
    mut.set.call(el,s.m||g<=0); // iPhone・iPad は .volume を変えられないので、0 の時だけは確実に消す
  }
  const ready=!!(vol&&vol.set&&mut&&mut.set);
  if(ready){
    Object.defineProperty(P,"volume",{configurable:true,enumerable:true,get(){return slot(this).v;},set(v){v=Number(v);if(!Number.isFinite(v))throw new TypeError("volume");if(v<0||v>1)throw new DOMException("volume","IndexSizeError");slot(this).v=v;apply(this);}});
    Object.defineProperty(P,"muted",{configurable:true,enumerable:true,get(){return slot(this).m;},set(v){slot(this).m=!!v;apply(this);}});
    const play=P.play;P.play=function(){apply(this);live.add(this);return play.call(this);};
    for(const C of [window.AudioContext,window.webkitAudioContext]){
      const proto=C&&C.prototype,make=proto&&proto.createMediaElementSource;if(!make||make.mixer)continue;
      // 卓の分は出口側で掛かるので、要素の側では掛けない。
      const wrapped=function(el){const node=make.call(this,el);slot(el).routed=true;apply(el);return node;};wrapped.mixer=true;proto.createMediaElementSource=wrapped;
    }
  }
  // iPhone・iPad では、書いた音量がそのまま 1 で返る。
  let fixedVolume=false;try{const a=new Audio();if(ready){vol.set.call(a,.5);fixedVolume=vol.get.call(a)!==.5;}}catch(_){}
  // 出口: 種別ごとの音量 → 全部をまとめて頭打ち(-3dB付近から強く抑える) → 端末へ
  const desks=new Map();
  function desk(ctx){
    let d=desks.get(ctx);if(d)return d;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-4;limiter.knee.value=3;limiter.ratio.value=20;limiter.attack.value=.003;limiter.release.value=.18;limiter.connect(ctx.destination);
    d={limiter,bus:{}};for(const k of ["env","music","se"]){const g=ctx.createGain();g.gain.value=gain(k);g.connect(limiter);d.bus[k]=g;}
    desks.set(ctx,d);return d;
  }
  const out=(ctx,kind)=>desk(ctx).bus[kind]||desk(ctx).bus.se;
  function refresh(){
    for(const el of live){if(!el.getAttribute("src")||el.ended){live.delete(el);continue;}apply(el);}
    for(const [ctx,d] of desks)for(const k in d.bus)d.bus[k].gain.setTargetAtTime(gain(k),ctx.currentTime,.05);
  }
  function set(k,v){
    if(!KEYS.includes(k))return;level[k]=Math.max(0,Math.min(100,Math.round(Number(v)||0)));
    if(typeof PREFS!=="undefined")PREFS.set("vol_"+k,level[k]);refresh();
  }
  setInterval(()=>{for(const el of live)if(!el.getAttribute("src")||el.ended||el.paused)live.delete(el);},15000);
  return {KEYS,level,gain,set,out,refresh,kindOf,TRIM,ready,fixedVolume,actual:el=>vol.get.call(el),limiter:ctx=>desk(ctx).limiter};
})();

/* 散策中の風・雨・水・衣ずれ。「古文の再現」のために用意した録音を、池・軒・室内で使い分ける。 */
const WALK_SOUND=(()=>{
  const FILE={rain:"makura_ame.mp3",wind:"makura_kaze.mp3",pond:"makura_water.mp3"},SILK="makura_kinuzure.mp3";
  const loops={},want={rain:0,wind:0,pond:0};let silkAt=0,silkNear=false,paused=false,last=0;
  const QUIET=new Set(["title","saigen","ikaiSuika","kaiawase","kemari","utakai"]);
  function loop(k){
    let l=loops[k];if(l)return l;
    const m=SFX.media[FILE[k]]||SFX._ensure(FILE[k],true);if(!m)return null;
    const el=m.cloneNode(true);el.loop=true;el.volume=0;return loops[k]={el,v:0,on:false};
  }
  function drop(k){const l=loops[k];if(!l)return;delete loops[k];try{l.el.pause();l.el.removeAttribute("src");l.el.load();}catch(_){}}
  const stop=()=>{for(const k of Object.keys(loops))drop(k);};
  const pondGap=(x,z)=>{let d=Infinity;if(APP.map!=="kamakura"&&typeof pondCircles!=="undefined")for(const c of pondCircles)d=Math.min(d,Math.hypot(x-c[0],z-c[1])-c[2]);return d;};
  // 縁(簀子・渡り)は軒の真下。奥の母屋に入るほど、雨も風も遠くなる。
  function place(x,z){
    const s=_footstepSurface(x,z);if(!s.indoor)return "open";
    if(APP.map==="kamakura")return "room";
    for(const [cx,cz,w,d] of (typeof ESTATE_INDOOR!=="undefined"&&ESTATE_INDOOR.halls)||[])if(Math.min(w-Math.abs(x-cx),d-Math.abs(z-cz))>.6)return "room";
    return "eaves";
  }
  function silk(now,x,y,z){
    if(typeof ESTATE_FIGURES==="undefined"||!ESTATE_FIGURES.list)return;
    let d=Infinity;const at=silk.v||(silk.v=new THREE.Vector3());
    for(const e of ESTATE_FIGURES.list){if(!e.root||!e.root.visible)continue;e.root.getWorldPosition(at);d=Math.min(d,Math.hypot(at.x-x,at.z-z)+Math.abs(at.y-y)*.3);}
    const near=d<3.4;if(near&&!silkNear)silkAt=Math.max(silkAt,now+700);silkNear=near;
    if(!near||now<silkAt)return;silkAt=now+13000+Math.random()*15000;
    const m=SFX.media[SILK]||SFX._ensure(SILK,true);if(!m)return;
    try{const el=m.cloneNode(true);el.volume=.34*(1-d/5);el.muted=SFX._muted;el.play().catch(()=>{});el.onended=()=>{el.onended=null;el.removeAttribute("src");el.load();};}catch(_){}
  }
  function update(x,y,z){
    const now=performance.now(),dt=Math.min(.4,(now-last)/1000);last=now;
    if(QUIET.has(APP.mode)||SFX._ed5ChaosOn||!SFX.ctx){stop();return;}
    const where=place(x,z),rain=typeof rainFall!=="undefined"&&rainFall&&rainFall.visible,snow=typeof snowFall!=="undefined"&&snowFall&&snowFall.visible;
    want.rain=rain?(where==="open"?.46:where==="eaves"?.62:.24):0;
    want.wind=(SFX._curBed==="nightWind"?0:where==="open"?.13:where==="eaves"?.2:.05)*(snow?.5:1)*(rain?.5:1);
    want.pond=SFX._curBed==="water"||APP.season==="winter"?0:.34*Math.max(0,1-Math.max(0,pondGap(x,z))/14)*(where==="room"?.25:1);
    if(APP.mode==="taiji")want.wind=want.pond=0; // 戦いの音を邪魔しない
    for(const k in want){
      const l=want[k]>.01||loops[k]?loop(k):null;if(!l)continue;
      l.v+=(want[k]-l.v)*(1-Math.exp(-dt*1.6));
      if(want[k]<=.01&&l.v<.01){drop(k);continue;}
      l.el.volume=Math.max(0,Math.min(1,l.v));if(l.el.muted!==SFX._muted)l.el.muted=SFX._muted;
      if(!l.on&&!paused&&!SFX._muted){l.on=true;l.el.play().catch(()=>{l.on=false;});}
    }
    if(!paused&&!SFX._muted)silk(now,x,y,z);
  }
  return {update,stop,place,want,loops,setPaused(p){paused=!!p;for(const l of Object.values(loops)){if(p){l.el.pause();l.on=false;}}}};
})();
