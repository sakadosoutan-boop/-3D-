#!/usr/bin/env node
"use strict";
/* 散策の空(src/app/estate-sky.js)の回帰検証。空の種類の偏り、天気・モードの切替、影の範囲、画面の重なりを確かめる。 */
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const page_=pathToFileURL(path.join(__dirname,"..","寝殿造り3D探訪_統合版.html")).href;

(async()=>{
  const browser=await chromium.launch();const errors=[];
  async function open(options,query="?adaptive=0&bloom=0"){
    const context=await browser.newContext(options),page=await context.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error"&&/shader|THREE\.WebGLProgram/i.test(m.text()))errors.push(m.text().slice(0,300));});
    await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};localStorage.setItem("shinden3d-onboard-v1","1");});
    await page.goto(page_+query,{waitUntil:"domcontentloaded",timeout:120000});
    await page.waitForFunction(()=>typeof KENKO_HERMITAGE!=="undefined"&&typeof LOW_POWER!=="undefined",null,{timeout:120000});
    await page.evaluate(()=>{AUTO_TIME._paused=true;window.frame=(n=1)=>{for(let i=0;i<n;i++){window.__SHINDEN_BENCH_PAUSE=false;clock.oldTime=performance.now()-70;__lastFrameMs=0;animate(performance.now());window.__SHINDEN_BENCH_PAUSE=true;}};});
    return page;
  }
  try{
    const page=await open({viewport:{width:480,height:270}});
    const table=await page.evaluate(()=>{
      const all=Object.values(ESTATE_SKY.variants).flatMap(s=>Object.entries(s).flatMap(([time,list])=>list.map(v=>({v,time}))));
      const scaled=all.filter(({v,time})=>ESTATE_SKY.compose(v,time).scales>0).map(({v})=>v.name);
      return {scaled,total:all.length,slots:Object.values(ESTATE_SKY.variants).every(s=>["dawn","day","dusk","night"].every(t=>s[t].length>=2)),
        first:Object.values(ESTATE_SKY.variants).every(s=>Object.entries(s).every(([t,l])=>!ESTATE_SKY.compose(l[0],t).scales)),
        finite:all.every(({v,time})=>{const p=ESTATE_SKY.compose(v,time);return [...p.sunDir,...p.zenith,...p.cloudColor,p.streakAz].every(Number.isFinite);})};
    });
    assert.deepEqual(table.scaled,["うろこ雲"],"うろこ雲は一つの空だけに置く");
    assert(table.total>=30&&table.slots&&table.first&&table.finite,JSON.stringify(table));

    const walk=await page.evaluate(()=>{
      enterMode("walk");applySeason("spring");setTime("day");frame(2);const first=ESTATE_SKY.current,dome=cloudDome.visible;
      const old=VISUAL_FINISH.batches.filter(m=>m.userData.finishBatch==="distant-hills").some(m=>m.visible);
      const near=sun.shadow.camera.right;APP.view="ov";frame(1);const wide=sun.shadow.camera.right,target=sun.target.position.length();APP.view="fp";frame(1);
      applySeason("autumn");frame(1);const fading=ESTATE_SKY.fading;frame(60);
      const settled=!ESTATE_SKY.fading,autumn=ESTATE_SKY.current,maple=VISUAL_EXPERIENCE.progress;
      rainFall.userData.rainSeason=true;rainFall.userData.rainOn=true;rainFall.userData.rainTimer=99;frame(60);const wet=ESTATE_SKY.current,wetSun=sun.intensity;
      rainFall.userData.rainOn=false;rainFall.userData.rainTimer=99;frame(60);
      return {first,dome,old,near,wide,target,fading,settled,autumn,maple,wet,dim:wetSun<sun.intensity*.6,visible:ESTATE_SKY.sky.visible&&ESTATE_SKY.ridges.visible,back:ESTATE_SKY.current};
    });
    assert.equal(walk.first,"春霞");assert(!walk.dome&&!walk.old&&walk.visible);
    assert.equal(walk.near,42);assert.equal(walk.wide,90);assert.equal(walk.target,0);
    assert(walk.fading&&walk.settled);assert.equal(walk.autumn,"秋晴れ");assert(walk.maple>.7,"秋は紅葉の盛りから始まる");
    assert.equal(walk.wet,"雨空");assert(walk.dim&&walk.back==="秋晴れ");

    const modes=await page.evaluate(()=>{
      const state=()=>({sky:ESTATE_SKY.sky.visible,ridges:ESTATE_SKY.ridges.visible,range:sun.shadow.camera.right,target:sun.target.position.length()});
      enterMode("taiji");frame(1);const taiji=state();enterMode("walk");frame(1);const walk=state();
      LOW_POWER.set(true,{persist:false,silent:true});frame(1);const eco=state();LOW_POWER.set(false,{persist:false,silent:true});frame(1);const normal=state();
      return {taiji,walk,eco,normal};
    });
    for(const k of ["taiji","eco"])assert(!modes[k].sky&&!modes[k].ridges&&modes[k].range===90&&modes[k].target===0,k+JSON.stringify(modes[k]));
    for(const k of ["walk","normal"])assert(modes[k].sky&&modes[k].ridges&&modes[k].range===42,k+JSON.stringify(modes[k]));
    const quit=await page.evaluate(()=>{
      enterMode("taiji");hideModeBrief(true);document.getElementById("loadingScreen").classList.remove("show");document.getElementById("loadingScreen").style.display="none";frame(1);const a=document.getElementById("tjQuit").getBoundingClientRect(),b=document.getElementById("erStats").getBoundingClientRect();
      return {hit:document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)?.id,apart:a.left>b.right};
    });
    assert(quit.hit==="tjQuit"&&quit.apart,JSON.stringify(quit));
    await page.context().close();

    const phone=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const layout=await phone.evaluate(()=>{
      enterMode("walk");hideModeBrief(true);frame(1);SELECTED_WORLD.update(1);toast("本日の任務達成: 邸内で一つ発見",60000);
      const t=document.getElementById("toast").getBoundingClientRect(),h=document.getElementById("selectedWorldOpen").getBoundingClientRect();
      openCodex();const s=document.querySelector(".codex-scroll"),pad=parseFloat(getComputedStyle(s).paddingLeft);
      return {gap:h.top-t.bottom,shown:h.height>0,pad};
    });
    assert(layout.shown&&layout.gap>=4,JSON.stringify(layout));assert(layout.pad>=24,"図鑑の本文が左右の軸に隠れない");
    await phone.context().close();

    const kamakura=await open({viewport:{width:480,height:270}},"?map=kamakura&adaptive=0&bloom=0");
    const other=await kamakura.evaluate(()=>{enterMode("walk");frame(2);return {sub:document.querySelector("#title .t-sub").textContent,sky:ESTATE_SKY.sky.visible,ridges:ESTATE_SKY.ridges};});
    assert(/鎌倉武士/.test(other.sub)&&other.sky&&other.ridges===null,JSON.stringify(other));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({status:"ok",skies:table.total,walk,layout}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
