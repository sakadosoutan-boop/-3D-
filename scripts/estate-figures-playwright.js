/* 散策の人物の差し替え・室内の光・木地の高欄を確かめる。 */
const assert=require('node:assert'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve(__dirname,'..','寝殿造り3D探訪_統合版.html')).href;
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL});
  const open=async(q,opt={})=>{const page=await browser.newPage({viewport:{width:480,height:300},...opt});page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));
    await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};});
    await page.goto(url+q);await page.waitForFunction(()=>typeof ESTATE_FIGURES!=='undefined'&&typeof LOW_POWER!=='undefined',null,{timeout:90000});await page.evaluate(()=>ESTATE_FIGURES.ready);return page;};
  const stand=page=>page.evaluate(()=>{ // 主人の前に立つ
    enterMode('walk');GFX.setPreset('high');const e=ESTATE_FIGURES.list.find(e=>e.name==='aruji'),w=e.root.getWorldPosition(new THREE.Vector3());
    camera.position.set(w.x+.6,w.y+1.5,w.z+2);camera.lookAt(w.x,w.y+1.3,w.z);camera.updateMatrixWorld();scene.updateMatrixWorld();
    for(let i=0;i<120;i++)ESTATE_FIGURES.update(.03,i*.03);
    return {shown:e.shown,ms:ESTATE_FIGURES.lastBuildMs,built:ESTATE_FIGURES.built,count:ESTATE_FIGURES.list.filter(e=>e.shown).length};});
  let page=await open('');
  const base=await page.evaluate(()=>{
    const c=TSURE_FIGURES._dev.GEO_CACHE,keys=[...c.keys()].length,out={parts:c.baked.size,names:ESTATE_FIGURES.list.map(e=>e.name),bad:[]};
    for(const n of Object.keys(ESTATE_FIGURES.SPECS)){const f=ESTATE_FIGURES.make(n);let tri=0;f.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;tri+=(g.index?g.index.count:g.attributes.position.count)/3;for(const v of g.attributes.position.array)if(!Number.isFinite(v)){out.bad.push(n);break;}});if(tri<8000||tri>45000)out.bad.push(n+':'+tri);f.userData.dispose();}
    out.extra=[...c.keys()].length-keys;return out;});
  assert.deepEqual(base.bad,[]);assert.equal(base.extra,0,'収めた形にない部品をその場で計算している。scripts/bake-estate-figures.js を実行する');
  assert.equal(base.names.length,18);for(const n of['hime','fan','gaze','kikoshi','aruji','carry','keishi','zuishin','toneri','genan'])assert(base.names.includes(n));
  const near=await stand(page);assert(near.shown);assert(near.count<=4&&near.built<=8,JSON.stringify(near));
  const pick=await page.evaluate(()=>{const e=ESTATE_FIGURES.list.find(e=>e.name==='aruji');
    const hidden=e.old.every(o=>o.layers.mask===1<<9),r=new THREE.Raycaster();r.layers.enable(9);const w=e.root.getWorldPosition(new THREE.Vector3());r.set(new THREE.Vector3(w.x,w.y+1,w.z+3),new THREE.Vector3(0,0,-1));
    const hit=r.intersectObject(e.root,true).length;camera.position.set(0,2,60);camera.updateMatrixWorld();ESTATE_FIGURES.update(.03,9);const far=!e.shown&&e.old.every(o=>o.layers.mask===1);
    return {hidden,hit,far};});
  assert(pick.hidden&&pick.hit>0&&pick.far,JSON.stringify(pick));
  // 顔: 役のある人は一人ずつ違い、人形のままの人にも同じ割り当ての顔が付く
  const faces=await page.evaluate(()=>{const f=ESTATE_FIGURES.list.map(e=>e.face);GENJI_HEADS.update(.1,50);const d=GENJI_HEADS.dolls,own=ESTATE_FIGURES.list.every(e=>{let id=null;e.root.traverse(o=>{if(o.userData.genjiDoll)id=o.userData.genjiDoll.id;});return id===e.face;});
    const kid=d.find(e=>e.id==='ichinomiya'),w=kid.pivot.getWorldPosition(new THREE.Vector3()),see=(z,t)=>{camera.position.set(w.x,w.y,w.z+z);camera.updateMatrixWorld();for(let i=0;i<30;i++)GENJI_HEADS.update(.3,t+i*.3);return kid.state;};
    const near=see(1.5,60),hid=kid.old.every(o=>o.layers.mask===1<<9),mid=see(15,80),far=see(90,100),back=kid.old.every(o=>o.layers.mask===1);
    return {n:f.length,u:new Set(f).size,missing:f.filter(x=>!GENJI_HEADS.has(x)),dolls:d.length,own,near,hid,mid,far,back};});
  assert.equal(faces.u,faces.n,'同じ顔の人がいる');assert.deepEqual(faces.missing,[]);assert(faces.own&&faces.dolls>=30,JSON.stringify(faces));assert.deepEqual([faces.near,faces.hid,faces.mid,faces.far,faces.back],[2,true,1,0,true],JSON.stringify(faces));
  await stand(page);
  assert.equal(await page.evaluate(()=>{const s=ESTATE_FIGURES;const q=Object.getOwnPropertyDescriptor(QUALITY,'level');GFX.setPreset('low');s.update(.03,10);return s.list.filter(e=>e.shown).length;}),0,'画質「低」では元の人物');
  const light=await page.evaluate(()=>{GFX.setPreset('high');setTime('day');ESTATE_INDOOR.update();const on=ESTATE_INDOOR.uniform.value,m=APP.mode;APP.mode='saigen';ESTATE_INDOOR.update();const off=ESTATE_INDOOR.uniform.value;APP.mode=m;ESTATE_INDOOR.update();
    let shu=0,wood=0;world.traverse(o=>{if(o.isInstancedMesh&&/kouran/.test(o.userData.hallDetail||''))o.material===MAT.kouranDark?wood++:shu++;});return {on,off,patched:ESTATE_INDOOR.patched,shu,wood,same:MAT.kouran===MAT.shu};});
  assert.deepEqual([light.on,light.off,light.shu,light.same],[1,0,0,false]);assert(light.patched>100&&light.wood>=2);
  const glsl=await page.evaluate(()=>{const e=console.error,out=[];console.error=(...a)=>out.push(a.join(' ').slice(0,300));renderer.render(scene,camera);console.error=e;return out;});
  assert.deepEqual(glsl,[]);assert.deepEqual(page.errors,[]);await page.close();
  page=await open('?figures=0&faces=0&indoor=0&kouran=shu');const o=await stand(page);
  assert.equal(o.count,0);assert(await page.evaluate(()=>!GENJI_HEADS.active&&!GENJI_HEADS.dolls.length));assert(await page.evaluate(()=>!ESTATE_INDOOR.active&&MAT.kouran===MAT.shu));assert.deepEqual(page.errors,[]);await page.close();
  await browser.close();console.log(JSON.stringify({ok:true,parts:base.parts,buildMs:Math.round(near.ms),patched:light.patched}));
})().catch(e=>{console.error(e);process.exit(1);});
