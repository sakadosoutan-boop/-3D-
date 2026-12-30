/* 散策の樹と草(src/app/estate-trees.js): 樹の入れ替え・季節・遠近の軽量化・元の樹への復帰・図鑑の当たり判定を守るか。 */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'}),errors=[],passed=[];
  try{
    const page=await browser.newPage({viewport:{width:480,height:300}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/THREE\.WebGLProgram|VALIDATE_STATUS|ERROR: 0:/.test(m.text()))errors.push(m.text().slice(0,400));});
    await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};localStorage.setItem('shinden3d-onboard-v1','1');});
    await page.goto(pathToFileURL(path.resolve('寝殿造り3D探訪_統合版.html')).href+'?adaptive=0&eco=off',{waitUntil:'load',timeout:120000});
    await page.waitForFunction(()=>typeof ESTATE_TREES!=='undefined'&&typeof KENKO_HERMITAGE!=='undefined',null,{timeout:60000});
    const swap=await page.evaluate(()=>{
      enterMode('walk');hideModeBrief(true);AUTO_TIME._paused=true;GFX.setPreset('high');applySeason('spring');setTime('day');
      const E=ESTATE_TREES,out={starts:E.built===0||E.built<E.list.length};
      const first=E.list.find(e=>!e.tree);out.oldFirst=!first||first.old.every(o=>o.layers.test(camera.layers));
      E.update(.05,0);const n=E.built;out.gradual=n<=1+E.list.length&&n<E.list.length;
      E.buildAll();E.update(.05,0);
      out.all=E.list.every(e=>e.tree&&e.shown&&e.tree.visible&&e.old.every(o=>!o.layers.test(camera.layers)));
      out.once=new Set(E.list.map(e=>e.root)).size===E.list.length;out.kinds=['pine','maple','cherry','ume'].every(k=>E.list.some(e=>e.kind===k));
      window.tick=(k=1)=>{for(let i=0;i<k;i++){window.__SHINDEN_BENCH_PAUSE=false;clock.oldTime=performance.now()-60;__lastFrameMs=0;animate(performance.now());window.__SHINDEN_BENCH_PAUSE=true;}};
      return out;
    });
    assert.ok(Object.values(swap).every(Boolean),JSON.stringify(swap));passed.push('trees are built one at a time and replace the old ones only when ready');
    const season=await page.evaluate(()=>{
      const E=ESTATE_TREES,at=k=>E.list.find(e=>e.kind===k),u=e=>e.tree.userData.uniforms,out={};
      const ids=()=>E.list.map(e=>e.tree.children.map(c=>c.geometry.id+':'+c.material.id).join()).join();const before=ids();
      E.update(.05,0);out.bloom=u(at('cherry'))['B.uPresence'].value>.5&&at('cherry').root.visible;
      applySeason('autumn');E.update(.05,0);const c=u(at('maple'))['L.uC1'].value;out.red=c.r>c.g*2;out.noCherry=!at('cherry').root.visible;
      applySeason('winter');E.update(.05,0);out.bare=u(at('maple'))['L.uPresence'].value===0;out.snow=u(at('pine'))['S.uAmount'].value===1;
      applySeason('spring');E.update(.05,0);out.back=u(at('cherry'))['B.uPresence'].value>.5&&u(at('maple'))['L.uPresence'].value===1;out.same=before===ids();return out;
    });
    assert.ok(Object.values(season).every(Boolean),JSON.stringify(season));passed.push('blossom, red leaves, bare branches and snow follow the season without new geometry');
    const detail=await page.evaluate(()=>{
      const E=ESTATE_TREES,e=E.list.find(e=>e.kind==='maple'),p=e.root.getWorldPosition(new THREE.Vector3()),out={};
      camera.position.set(p.x+4,2,p.z);E.update(.05,0);const near=e.cut[0].mesh.count,wood=Math.min(e.wood.geometry.index.count,e.wood.geometry.drawRange.count);
      camera.position.set(p.x+90,2,p.z);E.update(.05,0);const far=e.cut[0].mesh.count,wood2=e.wood.geometry.drawRange.count;
      out.near=near===e.cut[0].full;out.far=far<near*.25&&far>0;out.wood=wood2<wood*.6&&wood2>0;out.larger=e.cut[0].uniform.value>e.cut[0].scale*1.3;
      camera.position.set(0,2.6,31);E.update(.05,0);const total=E.count();out.budget=total<450000||total;return out;
    });
    assert.ok(Object.values(detail).every(Boolean),JSON.stringify(detail));assert.equal(detail.budget,true,"triangles "+detail.budget);passed.push('far trees draw a fraction of the leaves and twigs, within the triangle budget');
    const rest=await page.evaluate(()=>{
      const E=ESTATE_TREES,old=on=>E.list.every(e=>e.shown!==on&&e.tree.visible!==on&&e.old.every(o=>o.layers.test(camera.layers)===on)),out={};
      GFX.setPreset('low');E.update(.05,0);out.low=old(true);GFX.setPreset('high');E.update(.05,0);out.high=old(false);
      LOW_POWER.set(true,{persist:false,silent:true});E.update(.05,0);out.eco=old(true);LOW_POWER.set(false,{persist:false,silent:true});E.update(.05,0);out.back=old(false);
      const e=E.list.find(e=>e.kind==='maple'),p=e.root.getWorldPosition(new THREE.Vector3());scene.updateMatrixWorld(true);
      raycaster.set(new THREE.Vector3(p.x+6,1,p.z),new THREE.Vector3(-1,0,0));out.pick=raycaster.intersectObjects(e.old,false).length>0;
      const R=E.grass.reeds;out.reeds=R.geometry.boundingSphere.radius>10&&R.geometry.attributes.color.count>40;
      applySeason('autumn');tick(2);out.susuki=E.grass.susuki.parent===SEASONAL.susuki&&SEASONAL.susuki.visible;return out;
    });
    assert.ok(Object.values(rest).every(Boolean),JSON.stringify(rest));passed.push('low quality and eco restore the old trees; trees stay selectable; grass is drawn as blades');
    assert.deepEqual(errors,[]);console.log(JSON.stringify({status:'ok',passed},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
