/* ============================================================
   はじめの一手 — 説明の札を読ませる代わりに、触る所を光らせて一行ずつ手引きする。
   手引きは一度終えると出ない。「くわしく」で元の説明札を開ける。
   FIRST_MOVE.start(id,steps,opt)
     steps: [{text, spot?:()=>要素|要素の配列, done?:()=>真偽, ms?:表示時間}]
     opt:   {mode, more?:()=>くわしい説明を開く, end?:()=>終わりの処理}
============================================================ */
const FIRST_MOVE=(()=>{
  const KEY="shinden3d-firstmove-";let cur=null,timer=0,box=null,text=null,dots=null,more=null;const held=[];
  const seen=id=>{try{return localStorage.getItem(KEY+id)==="1";}catch(e){return false;}};
  const mark=id=>{try{localStorage.setItem(KEY+id,"1");}catch(e){}};
  function build(){
    if(box)return;box=document.createElement("div");box.id="firstMove";box.setAttribute("role","status");box.setAttribute("aria-live","polite");box.hidden=true;
    dots=document.createElement("span");dots.className="fm-dots";text=document.createElement("b");
    more=document.createElement("button");more.type="button";more.className="fm-more";more.textContent="くわしく";more.onclick=()=>{const f=cur&&cur.opt.more;if(cur&&!cur.opt.keep)stop(true);if(f)f();};
    const x=document.createElement("button");x.type="button";x.className="fm-x";x.textContent="×";x.setAttribute("aria-label","手引きを閉じる");x.onclick=()=>stop(true);
    box.append(dots,text,more,x);document.body.append(box);
  }
  const lit=new Set();
  function light(list){const next=new Set(list.filter(Boolean));for(const e of lit)if(!next.has(e)){e.classList.remove("fm-spot");lit.delete(e);}for(const e of next){if(!lit.has(e)||!e.classList.contains("fm-spot"))e.classList.add("fm-spot");lit.add(e);}}
  function show(i){
    cur.i=i;cur.at=performance.now();const s=cur.steps[i];text.textContent=typeof s.text==="function"?s.text():s.text;
    dots.textContent=cur.steps.map((_,k)=>k<i?"●":k===i?"◉":"○").join("");box.hidden=false;
    box.classList.remove("fm-in");void box.offsetWidth;box.classList.add("fm-in");
  }
  function tick(){
    if(!cur)return;if(APP.mode!==cur.mode){stop(false);return;}
    if(cur.opt.wait&&cur.opt.wait()){box.hidden=true;return;}
    if(box.hidden)show(Math.max(0,cur.i));
    const s=cur.steps[cur.i];let ok=false;
    try{const sp=s.spot?s.spot():null;light(sp?[].concat(sp):[]);ok=s.done?!!s.done():false;}catch(e){stop(false);return;}
    if(!ok&&performance.now()-cur.at>(s.ms||Infinity))ok=true;
    if(ok){if(cur.i+1<cur.steps.length)show(cur.i+1);else stop(true);}
  }
  function start(id,steps,opt={}){
    stop(false);build();cur={id,steps,opt,mode:opt.mode||APP.mode,i:-1,at:0};more.hidden=!opt.more;
    box.dataset.for=id;document.body.classList.add("first-move-on");cur.i=0;tick();timer=setInterval(tick,140);return true;
  }
  function stop(finished){
    if(!cur)return;const c=cur;cur=null;clearInterval(timer);light([]);if(box)box.hidden=true;document.body.classList.remove("first-move-on");
    if(finished){mark(c.id);if(c.opt.end)c.opt.end();}
    // 手引きのあいだ預かっていた知らせは、同じ場にいるときだけ順に出す
    const list=held.splice(0).filter(()=>APP.mode===c.mode);list.forEach((h,i)=>setTimeout(()=>{if(APP.mode===c.mode)toast(h[0],h[1]);},700+i*4600));
  }
  // 急がない知らせ: 手引きの最中なら終わるまで預かる
  function later(s,ms){if(cur)held.push([s,ms]);else toast(s,ms);}

  function walk(){
    if(seen("walk"))return false;let muted=false;try{muted=localStorage.getItem("shinden3d-modebrief-v1-walk")==="hide";}catch(e){}if(muted)return false;
    const yaw=player.yaw,x=player.pos.x,z=player.pos.z,kama=APP.map==="kamakura",turn=()=>Math.abs(Math.atan2(Math.sin(player.yaw-yaw),Math.cos(player.yaw-yaw)));
    return start("walk",[
      {text:"画面をドラッグして、見回してみましょう",done:()=>turn()>.3||Math.hypot(player.pos.x-x,player.pos.z-z)>2.5},
      {text:IS_TOUCH?"左下の丸を動かして、歩いてみましょう":"W・A・S・Dキーで、歩いてみましょう",spot:()=>IS_TOUCH?document.getElementById("joy"):null,done:()=>Math.hypot(player.pos.x-x,player.pos.z-z)>2},
      kama?{text:"堀・土塁・矢倉門など、守りの構えを探してみましょう",ms:6000}
          :{text:(IS_TOUCH?"気になる建物や道具をタップ":"気になる建物や道具をクリック")+"すると、図鑑に載ります",done:()=>document.getElementById("info")?.classList.contains("open")}
    ],{mode:"walk",wait:()=>!!(APP.gisshaCarry?.active||APP.tour?.active||APP.view==="ov"||document.querySelector("#onboardPanel.show"))});
  }
  return {start,stop,later,walk,seen,get active(){return cur?cur.id:null;},get step(){return cur?cur.i:-1;}};
})();
