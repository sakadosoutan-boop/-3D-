/* 散策の光と水(src/app/estate-light.js): 水鏡・篝火・雨・接地の陰が、出る場面と止まる場面を守るか。 */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'}),errors=[],passed=[];
  try{
    const page=await browser.newPage({viewport:{width:640,height:400}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/THREE\.WebGLProgram|VALIDATE_STATUS|ERROR: 0:|池の映り込みを停止|Feedback loop/.test(m.text()))errors.push(m.text().slice(0,400));});
    await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};localStorage.setItem('shinden3d-onboard-v1','1');});
    await page.goto(pathToFileURL(path.resolve('寝殿造り3D探訪_統合版.html')).href+'?adaptive=0&eco=off&ibl=1',{waitUntil:'load',timeout:120000});
    await page.waitForFunction(()=>typeof ESTATE_LIGHT!=='undefined'&&typeof KENKO_HERMITAGE!=='undefined',null,{timeout:60000});
    await page.evaluate(()=>{
      enterMode('walk');hideModeBrief(true);AUTO_TIME._paused=true;GFX.setPreset('high');
      window.rainSet=on=>{Object.assign(rainFall.userData,{rainSeason:on,rainOn:on,rainTimer:999});rainFall.visible=on;};
      window.tick=(n=1)=>{for(let i=0;i<n;i++){window.__SHINDEN_BENCH_PAUSE=false;clock.oldTime=performance.now()-60;__lastFrameMs=0;animate(performance.now());window.__SHINDEN_BENCH_PAUSE=true;}};
      window.see=(p,t)=>{APP.view='fp';player.pos.set(...p);const d=new THREE.Vector3(...t).sub(player.pos);player.yaw=Math.atan2(-d.x,-d.z);player.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));};
    });
    const mirror=await page.evaluate(()=>{
      applySeason('spring');setTime('day');rainSet(false);see([-3,2.6,21],[-17,2.6,42]);tick(10);
      const out={on:ESTATE_LIGHT.mirror.on,share:ESTATE_LIGHT.mirror.share,wide:ESTATE_LIGHT.mirror.width};
      const {width:w,height:h}=ESTATE_LIGHT.mirror,px=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(ESTATE_LIGHT.mirrorTarget,0,0,w,h,px);
      let red=0,blue=0;for(let i=0;i<px.length;i+=16){if(px[i]>90&&px[i]>px[i+1]*1.8)red++;if(px[i+2]>px[i]&&px[i+2]>120)blue++;}
      out.bridge=red>200;out.sky=blue>2000;out.restored=renderer.getRenderTarget()===null&&scene.autoUpdate&&world.visible&&waterBirds.filter(b=>b.kind==='koi').every(b=>b.g.visible!==undefined);
      see([-10,1.7,13],[-10,1.7,2]);tick(10);const n=ESTATE_LIGHT.mirror.passes;tick(3);out.awayFree=ESTATE_LIGHT.mirror.passes===n&&!ESTATE_LIGHT.mirror.on;
      see([-3,2.6,21],[-17,2.6,42]);GFX.setPreset('medium');tick(10);out.medium=ESTATE_LIGHT.mirror.on&&ESTATE_LIGHT.mirror.width<out.wide;
      const m=ESTATE_LIGHT.mirror.passes;tick(4);out.skipsFrames=ESTATE_LIGHT.mirror.passes-m===2;
      GFX.setPreset('low');tick(2);out.low=!ESTATE_LIGHT.mirror.on;GFX.setPreset('high');
      LOW_POWER.set(true,{persist:false,silent:true});tick(2);out.eco=!ESTATE_LIGHT.mirror.on;LOW_POWER.set(false,{persist:false,silent:true});tick(2);out.back=ESTATE_LIGHT.mirror.on;return out;
    });
    assert.ok(Object.values(mirror).every(Boolean),JSON.stringify(mirror));passed.push('pond mirrors bridge and sky, costs nothing when the pond is out of view, and steps down by quality');
    const fire=await page.evaluate(()=>{
      setTime('night');tick(45);const lit=ESTATE_LIGHT.fireMeshes.length===3&&ESTATE_LIGHT.fireMeshes.every(m=>m.visible)&&ESTATE_LIGHT.fires.length===2;
      const old=gimmicks.kagaribi.every(s=>!s.flame.visible&&!s.flame2.visible),light=gimmicks.kagaribi.every(s=>s.light.intensity>1);
      setTime('day');tick(60);return {lit,old,light,out:ESTATE_LIGHT.fireMeshes.every(m=>!m.visible)};
    });
    assert.ok(Object.values(fire).every(Boolean),JSON.stringify(fire));passed.push('layered fire replaces the single flame at night and goes out by day');
    const rain=await page.evaluate(()=>{
      applySeason('autumn');rainSet(true);see([0,2.6,26],[0,4,0]);tick(3);const r=ESTATE_LIGHT.rain,batch=rainFall.userData.batch,out={shown:!!r&&r.visible&&!batch.visible,parts:r.children.length===3,state:rainFall.visible};
      const u=r.userData.hull,inside=(x,z)=>[0,1,2,3].every(i=>u.uHull.value[i*3]*x+u.uHull.value[i*3+1]*z<=u.uHull.value[i*3+2]);
      out.eaves=inside(0,0)&&!inside(0,20);see([35,3,-12],[35,3,0]);tick(25);out.moves=inside(35,-12)&&!inside(0,0);
      LOW_POWER.set(true,{persist:false,silent:true});tick(1);out.eco=!r.visible;LOW_POWER.set(false,{persist:false,silent:true});
      out.withEstate=r.parent.parent===world;rainSet(false);tick(1);out.dry=!r.visible;return out;
    });
    assert.ok(Object.values(rain).every(Boolean),JSON.stringify(rain));passed.push('visible rain follows the weather, stays out from under the nearest roof, and stops in eco');
    const rest=await page.evaluate(()=>{
      const p=ESTATE_LIGHT.shade,m=new THREE.Matrix4();let ok=true;for(let i=0;i<p.count;i++){p.getMatrixAt(i,m);const y=m.elements[13];if(!(y>=0&&y<2))ok=false;}
      tick(1);const metal=ESTATE_LIGHT.env.on&&!!MAT.kin.envMap&&!!MAT.black.envMap&&!MAT.sand.envMap;
      return {posts:p.count>100,ok,metal};
    });
    assert.ok(Object.values(rest).every(Boolean),JSON.stringify(rest));passed.push('contact shade sits on the ground; small devices reflect sky only on gold and lacquer');
    assert.deepEqual(errors,[]);console.log(JSON.stringify({status:'ok',passed},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
