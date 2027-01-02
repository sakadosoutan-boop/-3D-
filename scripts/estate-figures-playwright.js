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
    return {shown:e.shown,close:e.close,ms:ESTATE_FIGURES.lastBuildMs,built:ESTATE_FIGURES.built,count:ESTATE_FIGURES.list.filter(e=>e.close).length};});
  let page=await open('');
  // 形: どの種類も近景・遠景の両方が作れ、値が壊れておらず、遠景は軽い
  const base=await page.evaluate(()=>{
    const out={names:ESTATE_FIGURES.list.map(e=>e.name),bad:[],tris:{}};
    for(const n of Object.keys(ESTATE_WEAR.KINDS))for(const fine of [true,false]){const f=ESTATE_WEAR.make(n,{fine});let cloth=0;f.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,a=g.attributes;for(const k in a)for(const v of a[k].array)if(!Number.isFinite(v)){out.bad.push(n+' '+k);break;}});
      cloth=f.userData.body.children[0].geometry.index.count/3;const b=f.userData.body.children[0].geometry.boundingBox||(f.userData.body.children[0].geometry.computeBoundingBox(),f.userData.body.children[0].geometry.boundingBox);
      out.tris[n+(fine?'':'-far')]=cloth;if(fine?cloth<5000||cloth>42000:cloth>9500)out.bad.push(n+':'+cloth);if(b.min.y<-.03||b.max.y>1.5)out.bad.push(n+' 高さ '+b.min.y+'〜'+b.max.y);f.userData.dispose();}
    out.shapes=ESTATE_WEAR.shapes.size;return out;});
  assert.deepEqual(base.bad,[]);assert.equal(base.shapes,Object.keys(base.tris).length);
  assert(base.names.length>=20);for(const n of['hime','fan','gaze','kikoshi','aruji','carry','keishi','zuishin','toneri','genan','gejo','warabe'])assert(base.names.includes(n),n);
  const near=await stand(page);assert(near.shown&&near.close);assert(near.count<=4&&near.built<=8,JSON.stringify(near));
  const pick=await page.evaluate(()=>{const e=ESTATE_FIGURES.list.find(e=>e.name==='aruji');
    const hidden=e.old.every(o=>o.layers.mask===1<<9),r=new THREE.Raycaster();r.layers.enable(9);const w=e.root.getWorldPosition(new THREE.Vector3());r.set(new THREE.Vector3(w.x,w.y+1,w.z+3),new THREE.Vector3(0,0,-1));
    const hit=r.intersectObject(e.root,true).length;camera.position.set(0,2,60);camera.updateMatrixWorld();ESTATE_FIGURES.update(.03,9);const far=e.shown&&!e.close&&e.far.visible&&!e.near.visible&&e.far.userData.mat===e.near.userData.mat;
    return {hidden,hit,far};});
  assert(pick.hidden&&pick.hit>0&&pick.far,JSON.stringify(pick));
  // 顔: 役のある人は一人ずつ違う。門番や童は人形の頭の割り当てを引き継ぐ
  const faces=await page.evaluate(()=>{for(let i=0;i<12;i++)GENJI_HEADS.update(.3,50+i);camera.position.set(0,2,0);camera.updateMatrixWorld();for(let i=0;i<240;i++)ESTATE_FIGURES.update(.03,60+i*.03);
    const l=ESTATE_FIGURES.list,named=l.filter(e=>!e.bare),f=named.map(e=>e.face),own=l.every(e=>{let id=null;e.root.traverse(o=>{if(o.userData.genjiDoll)id=o.userData.genjiDoll.id;});return e.name==='seimei'?!id:id===e.face;});
    const vis=e=>{for(let o=e.root;o;o=o.parent)if(!o.visible)return false;return true;};
    return {n:f.length,u:new Set(f).size,missing:l.map(e=>e.face).filter(x=>!GENJI_HEADS.has(x)),all:l.length,own,worn:l.filter(vis).every(e=>e.shown&&e.far),guard:l.filter(e=>e.bare&&e.name==='zuishin').length};});
  assert.equal(faces.u,faces.n,'同じ顔の人がいる');assert.deepEqual(faces.missing,[]);assert(faces.own&&faces.worn&&faces.all>=29&&faces.guard>=5,JSON.stringify(faces));
  await stand(page);
  assert.equal(await page.evaluate(()=>{const s=ESTATE_FIGURES;const q=Object.getOwnPropertyDescriptor(QUALITY,'level');GFX.setPreset('low');s.update(.03,10);return s.list.filter(e=>e.close).length;}),0,'画質「低」では遠景の網目');
  const light=await page.evaluate(()=>{GFX.setPreset('high');setTime('day');ESTATE_INDOOR.update();const on=ESTATE_INDOOR.uniform.value,m=APP.mode;APP.mode='saigen';ESTATE_INDOOR.update();const off=ESTATE_INDOOR.uniform.value;APP.mode=m;ESTATE_INDOOR.update();
    let shu=0,wood=0;world.traverse(o=>{if(o.isInstancedMesh&&/kouran/.test(o.userData.hallDetail||''))o.material===MAT.kouranDark?wood++:shu++;});return {on,off,patched:ESTATE_INDOOR.patched,shu,wood,same:MAT.kouran===MAT.shu};});
  assert.deepEqual([light.on,light.off,light.shu,light.same],[1,0,0,false]);assert(light.patched>100&&light.wood>=2);
  // 晴明: 装束を替えても五芒星と扇は残る。再現場面の人: 現れたら着替え、場面を閉じたら名簿から消える
  const guests=await page.evaluate(()=>{const s=ESTATE_FIGURES,step=n=>{for(let i=0;i<n;i++)s.update(.03,90+i*.03);},sm=creatures.seimei.g,u=sm.userData;sm.visible=true;step(40);
    const sei=s.list.find(e=>e.name==='seimei'),kept=sei.shown&&u.star.layers.mask===1&&u.fan.children.every(o=>o.layers.mask===1)&&sei.old.every(o=>o.layers.mask===1<<9);
    const before=s.list.length;buildSaigenStage(SAIGEN_SCENES.find(x=>x.id==='chomon_uta'));SAIGEN_STAGE.visible=true;step(40);
    const cast=s.list.filter(e=>e.rig&&SAIGEN_STAGE.children.includes(e.root)),names=cast.map(e=>e.name).sort().join(),dressed=cast.every(e=>e.shown&&e.old.every(o=>o.layers.mask===1<<9)),men=cast.filter(e=>/kikoshi|saburai/.test(e.name)).every(e=>/genji|kandachime|koremitsu/.test(e.face));
    disposeSaigenStage();step(95);return {kept,names,dressed,men,left:s.list.length-before};});
  assert.deepEqual(guests,{kept:true,names:'fan,fan,kikoshi,saburai',dressed:true,men:true,left:0});
  // 歌合: 人は敷物の上に座り、敷物の範囲の植え込みは座を出している間だけ片付く
  const seat=await page.evaluate(()=>{const c=UTAKAI_STAGE_CENTER,at=new THREE.Vector3(),m=new THREE.Matrix4();const inside=()=>{let n=0;SEASONAL.senzai.traverse(o=>{if(!o.isInstancedMesh)return;for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);at.setFromMatrixPosition(m);if(m.elements[0]||m.elements[5])if(Math.abs(at.x-c.x)<6.5&&Math.abs(at.z-c.z)<4.8)n++;}});return n;};
    const before=inside(),st=buildUtakaiStage();st.visible=true;const during=inside(),T=st.userData.teams,low=Math.min(...T.left.concat(T.right).map(f=>f.position.y))-groundH(c.x,c.z);st.visible=false;return {before,during,after:inside(),low};});
  assert(seat.before>0&&seat.during===0&&seat.after===seat.before&&seat.low>=.09,JSON.stringify(seat));
  // 襲: 五衣は五枚、裾の並びは出典どおり(雪の下は白二枚のあと紅梅が内へ淡くなる)
  const kasane=await page.evaluate(()=>{const L=c=>{const q=new THREE.Color(c);return .3*q.r+.59*q.g+.11*q.b;},K=ESTATE_WEAR.KASANE,y=K.yukinoshita.itsu.map(L);return {five:Object.values(K).every(k=>k.itsu.length===5&&k.uchiki.length===4),yuki:y[0]>.9&&y[1]>.9&&y[2]<y[3]&&y[3]<y[4]};});
  assert.deepEqual(kasane,{five:true,yuki:true});
  // 内の衣の衿は、打ち合わせ(高さ .475)より下では表着の上に出ない
  const stray=await page.evaluate(()=>{const g=ESTATE_WEAR.seatedLady(true,{pose:"lap",kara:1,seed:3}).B.geometry(),p=g.attributes.position,c=g.attributes.aCloth;let n=0,v=0;for(let i=0;i<p.count;i++){const l=Math.round(c.getX(i)),y=p.getY(i);if(l<1||l>7||Math.abs(p.getX(i))>.10||p.getZ(i)<.03||p.getZ(i)>.20)continue;if(y>.36&&y<.455)n++;else if(y>.48)v++;}return {below:n,collar:v>100};});
  assert.deepEqual(stray,{below:0,collar:true});
  const glsl=await page.evaluate(()=>{const e=console.error,out=[];console.error=(...a)=>out.push(a.join(' ').slice(0,300));renderer.render(scene,camera);console.error=e;return out;});
  assert.deepEqual(glsl,[]);assert.deepEqual(page.errors,[]);await page.close();
  page=await open('?figures=0&faces=0&indoor=0&kouran=shu');const o=await stand(page);
  assert.equal(o.count,0);assert(!o.shown);assert(await page.evaluate(()=>!GENJI_HEADS.active&&!GENJI_HEADS.dolls.length));assert(await page.evaluate(()=>!ESTATE_INDOOR.active&&MAT.kouran===MAT.shu));assert.deepEqual(page.errors,[]);await page.close();
  await browser.close();console.log(JSON.stringify({ok:true,tris:base.tris,buildMs:Math.round(near.ms),patched:light.patched}));
})().catch(e=>{console.error(e);process.exit(1);});
