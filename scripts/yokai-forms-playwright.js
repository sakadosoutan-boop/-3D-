/* 夜の物の怪の姿(src/app/yokai-forms.js)の検査: 置き換わること、当たりと会敵が元のままであること、片付け、止める指定。 */
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.join(path.resolve(__dirname,'..'),'寝殿造り3D探訪_統合版.html')).href;
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL}),errors=[];
  const open=async q=>{const page=await browser.newPage({viewport:{width:640,height:400}});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGLProgram/i.test(m.text()))errors.push(m.text().slice(0,400));});
    await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};localStorage.setItem('shinden3d-onboard-v1','1');});
    await page.goto(url+'?adaptive=0&eco=off'+q);await page.evaluate(async()=>{await YOKAI_FORMS.ready;window.tick=(n=1)=>{for(let i=0;i<n;i++){window.__SHINDEN_BENCH_PAUSE=false;clock.oldTime=performance.now()-60;__lastFrameMs=0;animate(performance.now());window.__SHINDEN_BENCH_PAUSE=true;}};});return page;};
  try{
    const page=await open('');
    const walk=await page.evaluate(()=>{
      enterMode('walk');hideModeBrief(true);applySeason('winter');setTime('night');tick(30);const out={active:YOKAI_FORMS.active,all:YOKAI_FORMS.list.length===creatures.oni.length+creatures.yokai.length+creatures.shiki.length};
      const all=[...creatures.oni,...creatures.yokai,...creatures.shiki].map(e=>e.g);
      out.oldHidden=all.every(g=>g.children.filter(c=>c!==g.userData.yokaiForm.holder).every(c=>{let ok=true;c.traverse(o=>{if(o.isMesh&&o.layers.mask&1)ok=false;});return ok;}));
      out.shown=all.every(g=>g.visible&&g.userData.yokaiForm.holder.children.some(m=>m.isMesh&&m.visible));
      const rc=new THREE.Raycaster();out.hits=all.every(g=>{g.updateMatrixWorld(true);const m=g.userData.yokaiForm.form.lods[0],c=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());rc.set(c.clone().add(new THREE.Vector3(0,.05,9)),new THREE.Vector3(0,0,-1));const h=rc.intersectObjects(rayTargets,false).find(h=>h.object===m);return !!h&&Object.keys(interactables).includes(h.object.userData.iid);});
      const o=YOKAI_FORMS.list[0],b=o.form.bones,a=[];for(const t of [0,1.1])o.pose(o,t),a.push(b.tR.rotation.x);out.walks=Math.abs(a[0]-a[1])>.05;
      const near=new THREE.Object3D(),p=o.g.getWorldPosition(new THREE.Vector3());near.position.copy(p).add(new THREE.Vector3(3,1,0));YOKAI_FORMS.update(near,1,1);const l0=o.form.lod;near.position.x+=60;YOKAI_FORMS.update(near,1,1);out.lod=l0===0&&o.form.lod===1&&o.form.lods[1].visible&&!o.form.lods[0].visible;
      setTime('day');tick(40);out.dayHidden=all.every(g=>!g.visible);return out;
    });
    assert.ok(Object.values(walk).every(Boolean),JSON.stringify(walk));console.log('ok 庭の物の怪: 置き換え・当たり・歩み・遠近の切り替え・昼は隠れる');
    const hunt=await page.evaluate(()=>{
      enterMode('taiji');hideModeBrief(true);tick(3);const K=APP.taiji,sp=K.spirits[0],out={count:YOKAI_FORMS.spirits.length===K.spirits.length,kinds:K.spirits.every(s=>s.g.children.some(c=>c.name===(s.g.userData.spiritType==='strong'?'yokai-form-hannya':'yokai-form-onryo')))};
      const rc=new THREE.Raycaster(),c=sp.g.getWorldPosition(new THREE.Vector3());sp.g.updateMatrixWorld(true);rc.set(c.clone().add(new THREE.Vector3(0,0,6)),new THREE.Vector3(0,0,-1));out.arrowHits=rc.intersectObjects(K.spirits.map(s=>s.g.userData.inner),false).some(h=>h.object===sp.g.userData.inner);
      const cam=new THREE.Object3D();cam.position.copy(c).add(new THREE.Vector3(2,0,0));sp.g.userData.inner.material.opacity=1;YOKAI_FORMS.update(cam,1,1);out.flash=sp.g.userData.yokaiForm.mesh.userData.hit.value===1;
      const geo=sp.g.userData.yokaiForm.geos[0];let lost=0;geo.addEventListener('dispose',()=>lost++);taijiQuit();tick(1);out.released=YOKAI_FORMS.spirits.length===0;out.shared=lost===0;return out;
    });
    assert.ok(Object.values(hunt).every(Boolean),JSON.stringify(hunt));console.log('ok 退治の怨霊: 種類ごとの姿・当たりの玉は元のまま・ひるみの光・片付け');await page.close();
    const off=await open('&yokai=0'),plain=await off.evaluate(()=>({off:!YOKAI_FORMS.active,old:creatures.oni[0].g.children.every(c=>c.layers.mask&1)}));
    assert.ok(Object.values(plain).every(Boolean),JSON.stringify(plain));console.log('ok ?yokai=0 で元の姿に戻る');
    assert.equal(errors.length,0,errors.join('\n'));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
