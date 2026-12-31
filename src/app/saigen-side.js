/* 「古文の再現」を広い画面で見る時は、本文を右側の縦の枠へ寄せ、場面の中心を残りの広さの真ん中へ置く。
   カメラの位置と向きは場面ごとの設定のまま、写す範囲だけを横へずらす(setViewOffset)。 */
var SAIGEN_SIDE=(()=>{
  let on=false,shift=0,key="";
  const wide=()=>APP.mode==="saigen"&&innerWidth>=1000&&innerHeight>=560&&innerWidth/innerHeight>=1.3;
  function layout(){ // 切り替わったら真を返す
    const w=wide();if(w===on)return false;
    on=w;document.body.classList.toggle("sg-side",on);
    if(APP.saigen&&typeof fitSaigenHonbun==="function")fitSaigenHonbun();
    return true;
  }
  function update(dt){
    const changed=layout();
    if(!on&&!shift){if(key){camera.clearViewOffset();key="";}return;}
    const cap=document.querySelector("#saigenHud .sg-stage-cap"),view=$("saigenHud").classList.contains("sg-view");
    const want=on&&!view&&cap?(innerWidth-cap.getBoundingClientRect().left)/2:0;
    // 場面の始めと終わりは一度に、「絵を見る」の切り替えはなめらかに
    shift=!on?0:(changed||REDUCED_MOTION())?want:shift+(want-shift)*Math.min(1,(dt||.016)*7);if(Math.abs(want-shift)<.5)shift=want;
    const k=innerWidth+"x"+innerHeight+":"+shift.toFixed(1);if(k===key)return;key=k;
    if(shift){ // 見える幅が狭くなる分だけ、わずかに引いて写す
      const W=innerWidth,H=innerHeight,z=1+.1*Math.min(1,shift/(W*.15));camera.setViewOffset(W,H,W/2-(W/2-shift)*z,(1-z)*H/2,W*z,H*z);
    }else{camera.clearViewOffset();key="";}
  }
  const REDUCED_MOTION=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches);
  // 下の枠を避けて主役を上へ寄せる量。右の枠なら、わずかでよい
  function frameUp(f){layout();return on?f*.15:f;}
  return {update,frameUp,layout,get on(){return on;},get shift(){return shift;}};
})();
