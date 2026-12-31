/* Owns the short demo, its input and independent lifecycle. No original-story save writes. */
var RG_DEMO=(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const state={phase:"intro",paused:false,clues:[],notebookAnswered:false,relaxed:false,rides:[],outcome:null};
  let replay,lastResult,fx,course,solo=false,countdown=0,openTime=0,prevHit=0,prevClean=0,noticeUntil=0;
  const signal=$("raceSignal"),split=$("raceSplit"),reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer,scene,camera,world,race,defense,sun,eraSeen=null,last=0,time=0,dialogueIndex=0,dialogueEnd=null;
  let modal=null,requiredNotebook=false,raf=0,disposed=false;
  const standards=[],displayState={podium:true,distance:41,direction:"outbound",finished:false};
  const keys=new Set(),pointers=new Map(),controls={throttle:0,brake:0,steer:0,jump:false,sprint:false};
  const panel=$("storyPanel"),hud=$("raceHUD"),rideControls=$("rideControls");
  function element(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
  function button(text,action,cls){const node=element("button",text,cls);node.type="button";node.addEventListener("click",action);return node;}
  function clearPanel(){panel.replaceChildren();panel.scrollTop=0;panel.hidden=false;}
  function objective(text){$("objective").textContent=text;}
  function riding(){return state.phase==="ride-out"||state.phase==="ride-back";}
  let tapSteer=0, tapTime=0;
  let cruise=false, stopping=false, drag=null;
  const runButton=rideControls.querySelector('[data-control="throttle"]');
  function setCruise(on){
    stopping=cruise&&!on;cruise=on;
    runButton.setAttribute("aria-pressed",String(on));
    runButton.textContent=on?"止まる":"走る";
  }
  function resetInput(){tapSteer=tapTime=0;drag=null;setCruise(false);stopping=false;keys.clear();pointers.clear();Object.assign(controls,{throttle:0,brake:0,steer:0,jump:false,sprint:false});document.querySelectorAll("[data-control]").forEach(b=>b.dataset.held="false");if(race)race.input(controls);}
  function syncInput(){
    const touch=new Set(pointers.values()),has=(name,...codes)=>touch.has(name)||codes.some(k=>keys.has(k));
    if(has("keyboard","KeyW","ArrowUp")||has("sprint","ShiftLeft","ShiftRight"))stopping=false;
    const manual=has("right","KeyD","ArrowRight")-has("left","KeyA","ArrowLeft");
    if(manual||drag)tapSteer=tapTime=0;
    Object.assign(controls,{throttle:cruise||has("keyboard","KeyW","ArrowUp")||has("sprint","ShiftLeft","ShiftRight")?1:0,brake:stopping||has("brake","KeyS","ArrowDown")?1:0,
      steer:drag?drag.value:manual||tapSteer,jump:has("jump","Space"),sprint:has("sprint","ShiftLeft","ShiftRight")});
    document.querySelectorAll("[data-control]").forEach(b=>{b.dataset.held=String(has(b.dataset.control));});
    if(!state.paused&&riding())race.input(controls);
  }
  function phase(name,text){resetInput();state.phase=name;document.body.dataset.phase=name;objective(text);const on=riding();
    countdown=0;signal.hidden=true;split.hidden=true;
    $("brand").textContent=solo?"霧の渡し":RG_SCRIPT.title;
    $("brand").previousElementSibling.textContent=solo?"鎌倉　騎馬競べ":"第2ストーリー・体験版";
    course.root.visible=fx.root.visible=on||name==="grid"||name==="finish"||name==="replay";
    for(const flag of standards)flag.visible=on;
    $("replayBar").hidden=name!=="replay";
    world.root.getObjectByName("distant-ridges").visible=!on;
    if(!on){fx.reset();camera.fov=55;camera.updateProjectionMatrix();}
    hud.hidden=!on;rideControls.hidden=!on;$("keyHelp").hidden=!on;panel.hidden=true;$("defenseHost").hidden=name!=="defense";}
  function setPaused(on){state.paused=!!on;if(on)fx.quiet();resetInput();if(race)race.pause(on);if(defense)defense.pause(on);$("pauseBtn").textContent=on?"停止中":"一時停止";}
  function showDialogue(lines,done){
    dialogueIndex=0;dialogueEnd=done;
    function draw(){
      clearPanel();const line=lines[dialogueIndex];
      panel.append(element("div",line.speaker||RG_SCRIPT.title,"speaker"),element("p",line.text));
      const actions=element("div",undefined,"actions");actions.append(button(dialogueIndex+1<lines.length?"次へ":"進む",()=>{if(++dialogueIndex<lines.length)draw();else{panel.hidden=true;const end=dialogueEnd;dialogueEnd=null;end();}},"primary"));panel.append(actions);
    }
    draw();
  }
  const saveKey="rg-story-v1";
  const stages={future:"館の調査",return:"帰りの騎乗",briefing:"門前の報告",defense:"館の防衛",ending:"結末"};
  let memory=null,storageFailed=false;
  function readSave(){
    if(storageFailed)return memory;
    try{
      const data=JSON.parse(localStorage.getItem(saveKey));
      if(!data||!Object.hasOwn(stages,data.stage)||typeof data.relaxed!=="boolean")return null;
      const {stage,rides,clues,battle,result}=data;
      if(!Array.isArray(rides)||rides.length!==(stage==="future"||stage==="return"?1:2))return null;
      if(!rides.every((r,i)=>r&&r.direction===(i?"return":"outbound")&&Number.isFinite(r.time)&&r.time>=0&&
        Number.isSafeInteger(r.collisions)&&r.collisions>=0&&[1,2].includes(r.rank)))return null;
      if(!Array.isArray(clues)||new Set(clues).size!==clues.length||!clues.every(id=>RG_SCRIPT.future.some(c=>c.id===id)))return null;
      if(stage!=="future"&&clues.length<2)return null;
      if(stage==="defense"&&![1,2,3].includes(battle?.round))return null;
      if(stage==="ending"&&!(result?.rescued===6&&result.total===6&&result.gateOpened===true&&
        result.learning?.mastered===3&&typeof result.reason==="string"))return null;
      return data;
    }catch{return null;}
  }
  function checkpoint(stage,battle=null,result=null){
    if(solo)return;
    const rides=state.rides.map(({direction,time,rank,collisions})=>({direction,time,rank,collisions}));
    memory={stage,rides,clues:state.clues.slice(),relaxed:state.relaxed,battle,result};
    try{localStorage.setItem(saveKey,JSON.stringify(memory));storageFailed=false;}
    catch{storageFailed=true;}
  }
  function locationLabel(save){
    if(save.stage==="future")return stages.future+"　"+save.clues.length+" / 3";
    if(save.stage==="defense")return stages.defense+"　第"+save.battle.round+"巡";
    return stages[save.stage];
  }
  function beginDefense(snapshot){
    phase("defense","本文を根拠に、配置・開門・退避を決める");
    world.show("defense");world.focusCamera(camera,"defense");defense.start(snapshot);
  }
  function resumeStory(save){
    state.rides=save.rides.slice();state.clues=save.clues.slice();
    state.relaxed=save.relaxed;state.notebookAnswered=save.stage!=="future";
    if(save.stage==="return")return startRide("return");
    if(save.stage==="defense")return beginDefense(save.battle);
    if(save.stage==="ending")return finish(save.result);
    visitEstate(save.stage);
  }
  function start(){
    solo=false;
    closeModals();race.stop();defense.stop();Object.assign(state,{phase:"intro",paused:false,clues:[],notebookAnswered:false,rides:[],outcome:null});
    phase("intro","霧の向こうへ、書状を届ける");world.setEra("past");world.show("estate");world.focusCamera(camera,"estate");
    clearPanel();panel.append(element("span","騎乗 × 調査 × 防衛指揮","tag"),element("h1",RG_SCRIPT.title),element("p",RG_SCRIPT.subtitle));
    panel.append(element("p","川向こうの館へ書状を届ける短編です。二度の騎乗と、報告を読んで兵を動かす三巡の防衛を体験します。","subtle"));
    const save=readSave();
    if(save){
      const resume=button("続きから　"+locationLabel(save),()=>resumeStory(save),"primary");
      resume.id="resumeStory";panel.append(resume);
      panel.append(element("p",(storageFailed?"この画面を閉じるまで有効":"このブラウザに保存済み")+"　／　"+(save.relaxed?"ゆっくり":"標準"),"subtle"));
    }
    const label=element("label",undefined,"setting"),check=document.createElement("input");check.type="checkbox";check.checked=state.relaxed;check.id="relaxed";check.addEventListener("change",()=>state.relaxed=check.checked);
    label.append(check,element("span","ゆっくり遊ぶ（伊都の速度と衝突の減速をやさしくする。物語と結末の条件は同じ）"));panel.append(label);
    const actions=element("div",undefined,"actions");actions.append(button("霧の道へ",()=>{phase("intro","川向こうから届いた文");showDialogue(save?[{speaker:"新しく始める",text:"往路を走り終えると、今の記録を上書きします。続きに戻るには、一時停止から表題へ戻ってください。"},...RG_SCRIPT.intro]:RG_SCRIPT.intro,()=>startRide("outbound"));},save?"":"primary"),button("騎馬レースだけ遊ぶ",()=>grid("outbound")));panel.append(actions);
    panel.append(element("p","約8〜12分。往路の到着から自動保存。騎乗は道の始め、防衛は各巡の始めから再開します。鎌倉期の武家の館を着想源とする創作で、人物・事件・書状は架空です。","subtle"));
  }
  function bestKey(dir){return "rg-best-v2-"+dir+(state.relaxed?"-easy":"-normal");}
  function best(dir){try{return Number(localStorage.getItem(bestKey(dir)))||0;}catch{return 0;}}
  function clockText(t){return Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0")+"."+String(Math.floor(t*100)%100).padStart(2,"0");}
  function grid(dir){
    closeModals();race.stop();defense.stop();solo=true;openTime=0;
    displayState.finished=false;phase("grid","");world.setEra("past");world.show("ride");
    race.start({direction:dir,relaxed:state.relaxed});race.pause(true);
    world.horse.position.copy(world.sampleRoute(41).position);world.horse.rotation.y=Math.PI;
    clearPanel();
    panel.append(element("span","鎌倉　／　騎馬競べ　　"+Math.round(world.routeLength)+" m","tag"),element("h1","霧の渡し"),element("p","伊都の後ろで風をよけ、丸太を越えて一気に抜こう。","lead"));
    const row=element("div",undefined,"actions"),swap=button(dir==="outbound"?"往路　館へ ⇄":"復路　川上へ ⇄",()=>grid(dir==="outbound"?"return":"outbound"));
    row.append(swap,button(state.relaxed?"難度　やさしい":"難度　標準",()=>{state.relaxed=!state.relaxed;grid(dir);}));
    const stats=element("p",best(dir)?"自己ベスト　"+clockText(best(dir)):"初走　／　記録なし","subtle");
    panel.append(row,stats,element("p","自動で発進・旋回。左右で移動、跳ぶで丸太越え。疾走は長押し。","subtle"));
    const actions=element("div",undefined,"actions");
    actions.append(button("出走する",()=>startRide(dir),"primary"),button("物語へ",start));panel.append(actions);
  }
  function finishCard(r,again=false){
    phase("finish","");clearPanel();world.show("ride");
    world.horse.position.copy(world.sampleRoute(41).position);world.horse.rotation.y=Math.PI;
    displayState.finished=true;
    const record=again?r.previous:best(r.direction),improved=!record||r.time<record;
    r.previous=record;lastResult=r;
    if(improved&&!again)try{localStorage.setItem(bestKey(r.direction),String(r.time));}catch{}
    panel.append(element("span",r.rank===1?"一着　／　伊都に勝利":"二着　／　伊都が先着","tag"),element("h1",clockText(r.time)),
      element("p",(improved?"自己ベスト更新！":"自己ベスト　"+clockText(record))+(record?"　前記録比 "+(r.time>=record?"+":"")+(r.time-record).toFixed(2)+" 秒":""),"lead"),
      element("p","華麗な回避 "+race.state.perfect+" 回　／　接触 "+r.collisions+" 回"),
      element("p",r.collisions?"丸太の手前で跳び、岩は左右にかわそう。":"伊都のすぐ後ろで風をよけ、馬の息を残して終盤へ。","subtle"));
    const actions=element("div",undefined,"actions");
    actions.append(button("もう一走",()=>startRide(r.direction),"primary"),button("コース選択",()=>grid(r.direction)),button("物語へ",start));
    if(replay.available)actions.insertBefore(button("走りを見返す",()=>{phase("replay","");replay.start();}),actions.children[1]);
    panel.append(actions);
  }
  function startRide(direction){
    if(direction==="return")checkpoint("return");
    replay.reset();fx.unlock();fx.reset();prevHit=prevClean=noticeUntil=0;
    phase(direction==="outbound"?"ride-out":"ride-back",direction==="outbound"?"伊都と霧の道を越え、川向こうの館へ":"同じ道を戻り、まだ灯のある館へ");
    world.show("ride");race.start({direction,relaxed:state.relaxed});resetInput();
    if(solo){countdown=3;rideControls.hidden=true;signal.hidden=false;signal.textContent="3";}
  }
  function onRideFinish(result){
    if(solo){replay.record(race.state);resetInput();race.stop();finishCard(result);return;}
    state.rides.push(result);resetInput();race.stop();
    visitEstate(result.direction==="outbound"?"future":"briefing");
  }
  function visitEstate(stage){
    checkpoint(stage);
    if(stage==="future"){
      phase("future","荒れた館で、見覚えのあるものを二つ以上探す");world.setEra("future");world.show("estate");world.focusCamera(camera,"estate");showClues();
    }else{
      phase("briefing","館の門を守るよう頼まれた");world.setEra("past");world.show("estate");world.focusCamera(camera,"estate");
      showDialogue(RG_SCRIPT.beforeDefense,()=>beginDefense());
    }
  }
  function showClues(selected){
    clearPanel();panel.append(element("span","川向こうの館","tag"),element("h2",selected?selected.title:"灯のない庭"));
    panel.append(element("p",selected?selected.text:"柱も井戸も、出発した館に似ている。けれど門は焼け、庭には人の姿がない。近づいて確かめよう。"));
    const options=element("div",undefined,"options");
    RG_SCRIPT.future.forEach(clue=>{const seen=state.clues.includes(clue.id);const b=button((seen?"✓ ":"")+clue.title,()=>{if(!state.clues.includes(clue.id)){state.clues.push(clue.id);checkpoint("future");}world.focusCamera(camera,clue.id);showClues(clue);},seen?"clueDone":"");b.dataset.clue=clue.id;options.append(b);});panel.append(options);
    panel.append(element("p","手掛かり "+state.clues.length+" / 3","subtle"));
    if(state.clues.length>=2){const b=button("二つの館を重ねて考える",()=>{phase("reveal","柱の節、井戸の欠け、同じ結び目");showDialogue(RG_SCRIPT.reveal,()=>openNotebook(true));},"primary");b.id="revealBtn";panel.append(b);}
  }
  function notebookContent(required){
    const body=$("notebookBody"),data=RG_SCRIPT.classics;body.replaceChildren();body.append(element("h2",data.title),element("p","このノートは時代を越えて作品を読むための学習欄です。登場人物が持つ書状とは分けて扱います。","subtle"),element("p",data.text,"original"));
    const source=element("a","原文の公開本文を読む");source.href=data.sourceUrl;source.target="_blank";source.rel="noopener noreferrer";body.append(source);
    (data.notes||[]).forEach((note,i)=>{const details=document.createElement("details"),title=typeof note==="string"?["語注","読みのヒント","現代語の説明"][i]||"読む手掛かり":note.title||note.label||"読む手掛かり";details.append(element("summary",title),element("p",typeof note==="string"?note:note.text||note.body||""));body.append(details);});
    body.append(element("h3",data.question));const choices=element("div",undefined,"options"),feedback=element("p","本文のどこに根拠があるか考えて、一つ選ぼう。","feedback");feedback.setAttribute("role","status");
    data.choices.forEach((choice,i)=>{const b=button(choice.text,()=>{state.notebookAnswered=true;feedback.textContent=choice.feedback;choices.querySelectorAll("button").forEach(n=>n.setAttribute("aria-pressed","false"));b.setAttribute("aria-pressed","true");if(required)$("notebookContinue").disabled=false;});b.dataset.choice=i;choices.append(b);});body.append(choices,feedback);
    if(required){const b=button("まだ灯のある館へ戻る",()=>{closeNotebook();startRide("return");},"primary");b.id="notebookContinue";b.disabled=!state.notebookAnswered;body.append(b);}
    body.append(element("p","原文は『徒然草』第七段。語注・訳・設問はこの体験版のための説明です。作者の考えを、あなた自身の生き方の正解として採点するものではありません。","subtle"));
  }
  function openNotebook(required){
    if(modal)return;requiredNotebook=!!required;modal="notebook";setPaused(true);$("closeNotebookBtn").hidden=requiredNotebook;notebookContent(requiredNotebook);$("notebookDialog").showModal();
  }
  function closeNotebook(){if(modal!=="notebook")return;$("notebookDialog").close();modal=null;requiredNotebook=false;setPaused(false);}
  function pauseMenu(){if(modal)return;modal="pause";setPaused(true);$("retryRideBtn").hidden=!riding();const saved=readSave();
    $("saveStatus").hidden=solo||!saved;
    if(saved)$("saveStatus").textContent=(storageFailed?"画面を閉じると記録は消えます。再開地点　":"保存済み　")+locationLabel(saved);
    $("pauseDialog").showModal();}
  function closePause(){if(modal!=="pause")return;$("pauseDialog").close();modal=null;setPaused(false);}
  function closeModals(){["pauseDialog","notebookDialog"].forEach(id=>{if($(id).open)$(id).close();});modal=null;requiredNotebook=false;setPaused(false);}
  function finish(outcome){
    if(!outcome.retryFinal)checkpoint("ending",null,outcome);
    state.outcome=outcome;if(!outcome.retryFinal)defense.stop();phase("ending",outcome.rescued===outcome.total?"灯は、次の朝へ":"次の一手を考える朝");
    world.setEra(outcome.rescued===outcome.total?"saved":"future");world.show("estate");world.focusCamera(camera,"ending");
    showDialogue(outcome.rescued===outcome.total?RG_SCRIPT.endingGood:RG_SCRIPT.endingOther,()=>{
      clearPanel();panel.append(element("span","体験版 おわり","tag"),element("h2",outcome.rescued===outcome.total?"二つの灯がともる":"まだ、変えられる朝"));
      const stats=element("div",undefined,"stats");stats.append(element("span","退避 "+outcome.rescued+" / "+outcome.total+" 人"),element("span",outcome.gateOpened?"開門を実行":"門の判断を振り返る"));panel.append(stats,element("p",outcome.reason||"報告を読み直し、違う配置も試してみよう。"));
      const learning=outcome.learning||{};panel.append(element("p","読みの記録："+(learning.mastered||0)+" / "+(learning.total||3)+"。語注や訳を開いた回数、読み直した回数で結末は変わりません。","subtle"));
      state.rides.forEach((ride,i)=>panel.append(element("p",(i===0?"往路":"復路")+" "+formatTime(ride.time)+" ／ 接触 "+ride.collisions+"回 ／ 伊都との競走 "+ride.rank+"着","subtle")));
      const actions=element("div",undefined,"actions");actions.append(button("もう一度遊ぶ",start,"primary"),button("原典を読み返す",()=>openNotebook(false)));if(outcome.retryFinal)actions.prepend(button("三巡目からやり直す",()=>{state.outcome=null;phase("defense","庭の二人を外へ出すには、どの言葉が手掛かりになるか");outcome.retryFinal();},"primary"));panel.append(actions);
      const link=element("a","武家屋敷の散策へ戻る");link.href="../寝殿造り3D探訪_統合版.html?map=kamakura";panel.append(link);
    });
  }
  function formatTime(seconds){const s=Math.floor(seconds);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
  function onHUD(data){$("speed").textContent=String(Math.round(data.speed*3.6));$("raceTime").textContent=formatTime(data.time);$("rivalGap").textContent=Math.abs(data.rivalGap)<1?"伊都と並走":data.rivalGap>0?"伊都より "+Math.round(data.rivalGap)+"m 前":"伊都まで "+Math.round(-data.rivalGap)+"m";$("distance").value=data.progress;$("stamina").value=data.stamina;$("raceHint").textContent=data.speed<.5&&!cruise?"走るを押すと出発。画面の左右をタップで移動":data.hint;}
  function resize(){if(!renderer)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
  const eye=new THREE.Vector3(),aim=new THREE.Vector3(),offsetView=new THREE.Vector3();
  function track(dt){
    const s=race.state,horse=world.horse,mode=state.phase;
    if(mode==="replay"){
      const step=dt*Number($("replaySpeed").value);
      if(!replay.play(step)){finishCard(lastResult,true);return;}
      $("replayTime").textContent=clockText(replay.elapsed);
      course.tick(step,time,replay.state);fx.tick(step,replay.state);return;
    }
    if(mode==="grid"||mode==="finish"){
      openTime+=dt;
      const gridView=mode==="grid",t=reduced?0:Math.sin(openTime*.32),narrow=camera.aspect<.85;
      const distance=narrow?9.4:5.5;
      eye.set(distance*(.91+t*.06),2.15+t*.36,distance*(.46-t*.18)).applyQuaternion(horse.quaternion).add(horse.position);
      aim.copy(horse.position);aim.y+=narrow?-.12:1.32;
      if(!narrow)aim.addScaledVector(offsetView.copy(aim).sub(eye).cross(camera.up).normalize(),-1.1);
      camera.position.copy(eye);camera.lookAt(aim);
      horse.userData.animate(dt,0,0,0,time);world.rival.visible=false;
      if(!gridView)world.horse.visible=true;
    }
    if(riding()){
      const speed=s.speed/15;
      if(!reduced){
        camera.fov+=((54+speed*5+(s.boost>0?2:0))-camera.fov)*(1-Math.exp(-dt*4));camera.updateProjectionMatrix();
        const stride=(horse.userData.stride||0)*Math.PI*2;
        camera.position.y+=Math.sin(stride)*.048*speed;
      }
      const rem=world.routeLength-s.distance;
      if(s.perfect>prevClean||s.collisions>prevHit){
        const hit=s.collisions>prevHit;
        split.textContent=hit?"接触　減速":"鮮やか！　×"+s.combo+"　加速";
        split.dataset.hit=String(hit);noticeUntil=s.time+1.05;
      }
      prevClean=s.perfect;prevHit=s.collisions;
      if(s.time>=noticeUntil){
        split.dataset.hit="false";
        split.textContent=rem<60?"残り "+Math.ceil(rem)+" m":s.draft>.45?"風よけ":s.boost>0?"加速中":"";
      }
      split.hidden=!split.textContent;
      if(!countdown&&s.time>.7)signal.hidden=true;
      if(solo&&!countdown&&s.time>0&&!cruise&&s.speed<.5)$("raceHint").textContent="「走る」で再発進";
      if(solo)$("raceTime").textContent=clockText(s.time);
      $("raceRank").textContent=(s.distance>=s.rivalDistance?"1":"2")+" / 2";
      $("toGo").textContent=Math.ceil(rem)+" m";
      $("pursuer").style.left=Math.min(100,100*s.rivalDistance/world.routeLength)+"%";
      $("leader").style.left=Math.min(100,100*s.distance/world.routeLength)+"%";
      if(countdown)$("raceHint").textContent="合図で自動発進。左右タップで移動";
    }
    if(course.root.visible)course.tick(dt,time,riding()?s:displayState);fx.tick(dt,s);
  }
  function modeKey(){return fx.root.visible?"track":"story";}
  function step(dt){
    if(disposed)return;dt=Math.min(.08,Math.max(0,dt));
    const era=world.root.userData.era;
    if(era+modeKey()!==eraSeen){eraSeen=era+modeKey();const color=era==="future"?0x9da9ae:era==="saved"?0xc6d0be:0xb5c3bc;scene.background.setHex(color);scene.fog.color.setHex(color);scene.fog.far=era==="future"?145:195;sun.color.setHex(era==="future"?0xd9e2df:0xffdf9f);sun.intensity=era==="future"?.65:1;
      if(fx.root.visible){scene.background.setHex(0x80bbdb).convertSRGBToLinear();scene.fog.color.setHex(0xe2dac1).convertSRGBToLinear();scene.fog.near=28;scene.fog.far=128;sun.intensity=1.15;}
      else scene.fog.near=65;}
    if(!state.paused){time+=dt;
    if(countdown>0){
      countdown=Math.max(0,countdown-dt);signal.textContent=countdown?String(Math.ceil(countdown)):"出走";
      if(!countdown){rideControls.hidden=false;setCruise(true);syncInput();}
    }
    if(!countdown&&riding()&&(race.state.time>0||controls.throttle)){
      race.frame(dt,time);if(solo&&riding())replay.record(race.state);
      if(tapTime>0&&(tapTime-=dt)<=0){tapSteer=0;syncInput();}
    }if(state.phase==="defense")defense.frame(dt,time);world.tick(dt,time);if(fx.root.visible)track(dt);}renderer.render(scene,camera);
  }
  function loop(now){if(disposed)return;step(last?Math.min((now-last)/1000,.05):0);last=now;raf=requestAnimationFrame(loop);}
  function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);resetInput();fx.dispose();course.dispose();race.dispose();defense.dispose();world.dispose();renderer.dispose();}
  function fatal(error){$("fatal").hidden=false;$("fatal").textContent="体験版を開始できませんでした。ページを再読み込みしてください。 "+error.message;console.error(error);}
  try{
    if(typeof THREE==="undefined"||THREE.REVISION!=="128")throw new Error("Three.js r128 が必要です");
    renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});renderer.outputEncoding=THREE.sRGBEncoding;renderer.setClearColor(0xa9b6b6);$("scene").append(renderer.domElement);
    scene=new THREE.Scene();scene.background=new THREE.Color(0xa9b6b6);scene.fog=new THREE.Fog(0xa9b6b6,65,195);
    camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.15,500);
    scene.add(new THREE.HemisphereLight(0xe6eee5,0x746646,1.1));sun=new THREE.DirectionalLight(0xffe2ac,.95);sun.position.set(-35,65,20);scene.add(sun);
    world=RG_WORLD.create(scene);
    const palette=new Set();
    world.root.traverse(o=>{if(o.material)palette.add(o.material);});
    palette.forEach(m=>m.color.convertSRGBToLinear());
    replay=RG_REPLAY.create(world,camera);course=RG_COURSE.create({world,scene});
    course.root.traverse(o=>{if(o.name==="starting standard")standards.push(o);});
    $("replayEnd").onclick=()=>finishCard(lastResult,true);fx=RG_TRACK_FX.create({world,scene,camera});
    race=RG_RACE.create({world,camera,onFinish:onRideFinish,onHUD});defense=RG_DEFENSE.create({host:$("defenseHost"),world,camera,onFinish:finish,onCheckpoint:snapshot=>checkpoint("defense",snapshot)});
    $("brand").textContent=RG_SCRIPT.title;document.title=RG_SCRIPT.title+" — 第2ストーリー体験版";
    $("audioToggle").onclick=()=>{$("audioToggle").textContent="蹄の音・風音　"+(fx.toggle()?"オン":"オフ");};
    $("pauseNotes").onclick=()=>{closePause();openNotebook(false);};
    $("pauseBtn").addEventListener("click",pauseMenu);$("resumeBtn").addEventListener("click",closePause);$("restartBtn").addEventListener("click",start);
    $("retryRideBtn").addEventListener("click",()=>{const direction=state.phase==="ride-out"?"outbound":"return";closePause();startRide(direction);});
    $("notebookBtn").addEventListener("click",()=>openNotebook(false));$("closeNotebookBtn").addEventListener("click",closeNotebook);
    $("pauseDialog").addEventListener("cancel",e=>{e.preventDefault();closePause();});$("notebookDialog").addEventListener("cancel",e=>{e.preventDefault();if(!requiredNotebook)closeNotebook();});
    document.querySelectorAll("[data-control]").forEach(b=>{
      b.addEventListener("pointerdown",e=>{if(!riding()||state.paused||countdown)return;fx.unlock();e.preventDefault();if(b===runButton)setCruise(!cruise);
        b.dataset.started=String(race.state.time);
        pointers.set(e.pointerId,b.dataset.control);b.setPointerCapture(e.pointerId);syncInput();});
      b.addEventListener("pointermove",e=>{
        if(!pointers.has(e.pointerId)||!b.closest(".steer"))return;
        const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest(".steer button");
        pointers.set(e.pointerId,dest?.dataset.control||"");syncInput();
      });
      const release=e=>{
        const dir=pointers.get(e.pointerId);
        if(!pointers.delete(e.pointerId))return;
        if(e.type==="pointerup"&&(dir==="left"||dir==="right")){
          tapTime=Math.max(0,.23-(race.state.time-Number(b.dataset.started)));
          tapSteer=tapTime?(dir==="right"?1:-1):0;
        }
        syncInput();
      };["pointerup","pointercancel","lostpointercapture"].forEach(type=>b.addEventListener(type,release));
    });
    runButton.addEventListener("click",e=>{if(e.detail===0&&riding()&&!state.paused){setCruise(!cruise);syncInput();}});
    const road=renderer.domElement;
    road.addEventListener("pointerdown",e=>{
      if(!riding()||state.paused||countdown||drag)return;
      drag={id:e.pointerId,x:e.clientX,value:0,moved:false};syncInput();road.setPointerCapture(e.pointerId);
    });
    road.addEventListener("pointermove",e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x;if(Math.abs(dx)>6)drag.moved=true;
      drag.value=Math.sign(dx)*Math.min(1,Math.max(0,Math.abs(dx)-5)/44);
      drag.x=e.clientX-Math.max(-49,Math.min(49,dx));syncInput();
    });
    for(const type of ["lostpointercapture","pointerup","pointercancel"])road.addEventListener(type,e=>{
      if(drag?.id===e.pointerId){
        if(type==="pointerup"&&!drag.moved&&race.state.speed>1){
          tapSteer=e.clientX<innerWidth/2?-1:1;tapTime=.28;
        }
        drag=null;syncInput();
      }
    });
    const gameKeys=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","ShiftLeft","ShiftRight"]);
    addEventListener("keydown",e=>{if(e.code==="Escape"){if(!modal){e.preventDefault();pauseMenu();}return;}if(!riding()||state.paused||countdown||!gameKeys.has(e.code))return;fx.unlock();e.preventDefault();if(e.code==="KeyS"||e.code==="ArrowDown")setCruise(false);keys.add(e.code);syncInput();});
    addEventListener("keyup",e=>{if(gameKeys.has(e.code)){keys.delete(e.code);syncInput();}});
    addEventListener("blur",()=>{resetInput();if(riding()||state.phase==="defense"||state.phase==="replay")pauseMenu();});document.addEventListener("visibilitychange",()=>{if(document.hidden&&(riding()||state.phase==="defense"||state.phase==="replay"))pauseMenu();});
    addEventListener("resize",resize);addEventListener("pagehide",e=>{if(e.persisted){resetInput();pauseMenu();}else dispose();});resize();if(new URLSearchParams(location.search).get("race")==="1")grid("outbound");else start();raf=requestAnimationFrame(loop);
  }catch(error){fatal(error);}
  return {state,start,pause:pauseMenu,step,get world(){return world;},get race(){return race;},get defense(){return defense;},get camera(){return camera;},get renderer(){return renderer;},dispose};
})();
