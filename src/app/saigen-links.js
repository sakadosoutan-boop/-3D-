/* 図鑑の品 ↔「古文の再現」の場面 ↔ 邸の実物 を行き来する。
   本文にその語が出てくる場面だけを結ぶ([場面, 何番目の場か, 本文の言葉])。 */
var SAIGEN_LINKS=(()=>{
  const MAP={
    hotaru:[["makura_haru",4,"蛍の多く飛びちがひたる"]],karasu:[["makura_haru",8,"烏の寝どころへ行くとて"]],kari:[["makura_haru",9,"雁などの連ねたるが"],["chomon_uta",11,"初雁"]],
    hioke:[["makura_haru",14,"火桶の火も白き灰がちになりて"]],hajitomi:[["chomon_uta",2,"下格子に、人参れ"]],nyobo:[["chomon_uta",7,"候ひける女房たち"]],
    shinden:[["chomon_uta",1,"南殿に出でて"]]
  };
  const NEED={hotaru:["summer","night"],kari:["autumn","dusk"],hioke:["winter","dawn"]};
  const sceneOf=id=>SAIGEN_SCENES.find(s=>s.id===id),on=APP.map!=="kamakura";
  let back=null;
  function html(id){
    const l=on&&MAP[id]&&MAP[id].filter(r=>sceneOf(r[0]));if(!l||!l.length)return "";
    return `<div class="codex-related"><div class="codex-related-label">古文の再現で見る</div><div class="codex-related-chips">`+l.map(([s,b,w])=>
      `<button type="button" class="codex-chip" data-saigen="${s}" data-beat="${b}">『${sceneOf(s).work}』「${w}」</button>`).join("")+`</div></div>`;
  }
  function open(id,beat){
    const sc=sceneOf(id);if(!sc)return;
    back=APP.mode==="walk"?{x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw,pitch:player.pitch}:null;
    closeCodex();closeInfo();initAudio();enterMode("saigen");$("sgPicker").style.display="none";startSaigen(id);
    if(beat>0&&beat<sc.beats.length){APP.saigen.i=beat;renderSaigenBeat();}
    chip();
  }
  // 散策から来た時だけ、同じ場所へ戻る札を出す
  function chip(){let c=$("sgBackWalk");
    if(!c){c=document.createElement("button");c.id="sgBackWalk";c.type="button";c.className="sg-chip sg-menu-chip";c.textContent="散策へ戻る";c.onclick=()=>toWalk();$("sgMenu").parentNode.appendChild(c);}
    c.style.display=back?"":"none";}
  function toWalk(id){
    const b=back;back=null;chip();$("sgFinale").style.display="none";
    if(typeof setSaigenViewOnly==="function")setSaigenViewOnly(false);
    enterMode("walk");
    if(b){player.pos.set(b.x,b.y,b.z);player.yaw=b.yaw;player.pitch=b.pitch;}
    if(!id)return;
    const n=NEED[id];if(n){if(APP.season!==n[0])applySeason(n[0]);if(APP.time!==n[1])setTime(n[1]);}
    if(showBeacon(id)){guide=id;toast(`光の柱が「${ITEMS[id].n}」の場所です`,5000);}
  }
  let guide=null;
  function update(){ // 目当ての品に着いたら光の柱を消す
    if(!guide)return;
    if(APP.mode!=="walk"){guide=null;return;}
    if(Math.hypot(beacon.position.x-player.pos.x,beacon.position.z-player.pos.z)<3){beacon.visible=false;guide=null;}
  }
  // 終演の画面: その場面に出てきた物を邸で見る
  function finale(){
    let box=$("sgFinItems");
    if(!box){box=document.createElement("div");box.id="sgFinItems";$("sgFinale").querySelector(".sg-fin-btns").before(box);}
    box.textContent="";if(!on||!APP.saigen)return;
    const s=APP.saigen.scene.id,items=Object.keys(MAP).filter(k=>MAP[k].some(r=>r[0]===s)&&ITEMS[k]);if(!items.length)return;
    const p=document.createElement("p");p.textContent="本文に出てきた物を、邸で見る";box.appendChild(p);
    for(const k of items){const b=document.createElement("button");b.type="button";b.className="codex-chip";b.textContent=ITEMS[k].n;b.onclick=()=>toWalk(k);box.appendChild(b);}
  }
  for(const id of ["infoRelated","codexDetail"]){const e=$(id);if(e)e.addEventListener("click",ev=>{const b=ev.target.closest("[data-saigen]");if(b)open(b.dataset.saigen,+b.dataset.beat);});}
  return {MAP,html,open,toWalk,finale,update,forget(){back=null;chip();},get guiding(){return guide;}};
})();
