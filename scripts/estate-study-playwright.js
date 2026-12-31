/* 音の卓・見どころ・場面から問うクイズ・図鑑と再現の行き来・文字の大きさを確かめる。 */
const assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(__dirname,'..','寝殿造り3D探訪_統合版.html'),url=pathToFileURL(file).href;
(async()=>{
  // 端末の出口へ直接つなぐ音が残っていると、音量と音割れ防止を素通りする
  const direct=fs.readFileSync(file,'utf8').split('\n').filter((l,i)=>i>1000&&/\.connect\([\w.]*\.destination\)/.test(l)&&!/limiter\.connect\(ctx\.destination\)/.test(l));
  assert.deepEqual(direct.map(l=>l.trim().slice(0,120)),[]);
  for(const f of fs.readdirSync(path.join(__dirname,'../src/app')).filter(f=>f.endsWith('.css'))){
    const small=[...fs.readFileSync(path.join(__dirname,'../src/app',f),'utf8').matchAll(/font-size:\s*(?:calc\()?(\d+(?:\.\d+)?)px/g)].filter(m=>+m[1]<11);assert.equal(small.length,0,f+' に11px未満の文字: '+small.map(m=>m[0]));}
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL,args:['--autoplay-policy=no-user-gesture-required']});
  const open=async(q='')=>{const page=await browser.newPage({viewport:{width:480,height:620}});page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));
    await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};});
    await page.goto(url+q);await page.waitForFunction(()=>typeof KENKO_HERMITAGE!=='undefined'&&typeof LOW_POWER!=='undefined',null,{timeout:90000});return page;};
  let page=await open();
  const mix=await page.evaluate(()=>{
    const near=(a,b)=>Math.abs(a-b)<.005,out={kinds:['makura_ame.mp3','koto.mp3','弓矢を放つ.mp3','雪女戦.mp3'].map(MIXER.kindOf)};
    const el=new Audio();el.setAttribute('src','sounds/makura_ame.mp3');el.volume=.5;out.full=near(MIXER.actual(el),.5);
    MIXER.set('env',50);el.volume=el.volume;out.logical=el.volume===.5;out.half=near(MIXER.actual(el),.5*Math.pow(.5,1.7));
    MIXER.set('env',0);el.volume=.5;out.silent=MIXER.actual(el)===0&&el.muted===false;MIXER.set('env',100);
    let bad=false;try{el.volume=2;}catch(_){bad=true;}out.bad=bad;
    const c=new AudioContext(),bus=MIXER.out(c,'music');out.bus=bus!==MIXER.out(c,'se')&&bus===MIXER.out(c,'music');out.limit=MIXER.limiter(c).threshold.value;
    const s=new Audio();s.setAttribute('src','sounds/koto.mp3');MIXER.set('music',20);c.createMediaElementSource(s);s.volume=1;out.once=MIXER.actual(s)>.7;MIXER.set('music',100);
    document.getElementById('mix_se').value=35;document.getElementById('mix_se').dispatchEvent(new Event('input'));out.saved=PREFS.get('vol_se');MIXER.set('se',100);return out;});
  assert.deepEqual(mix.kinds,['env','music','se','music']);
  for(const k of['full','logical','half','silent','bad','bus','once'])assert(mix[k],k+JSON.stringify(mix));assert(mix.limit<0);assert.equal(mix.saved,35);
  const walk=await page.evaluate(async()=>{
    initAudio();enterMode('walk');applySeason('summer');setTime('day');const go=(x,z)=>{player.pos.set(x,groundH(x,z)+1.62,z);for(let i=0;i<4;i++)WALK_SOUND.update(player.pos.x,player.pos.y,player.pos.z);return {...WALK_SOUND.want};};
    const o={far:go(0,14),pond:go(-12,23.5)};rainFall.visible=true;o.open=go(0,14);o.eaves=go(0,7.4);o.room=go(0,0);o.places=[WALK_SOUND.place(0,14),WALK_SOUND.place(0,7.4),WALK_SOUND.place(0,0)];rainFall.visible=false;
    o.on=Object.keys(WALK_SOUND.loops).length;APP.mode='saigen';go(0,0);o.off=Object.keys(WALK_SOUND.loops).length;APP.mode='walk';return o;});
  assert.deepEqual(walk.places,['open','eaves','room']);assert(walk.pond.pond>walk.far.pond);assert.equal(walk.far.rain,0);assert(walk.eaves.rain>walk.open.rain&&walk.open.rain>walk.room.rain);assert(walk.on>0);assert.equal(walk.off,0);
  const sights=await page.evaluate(()=>{
    const S=ESTATE_SIGHTS,m=MOON_SKY_DIRECTION;AUTO_TIME._paused=true;APP.view='fp';let T=1e4;S.seen.clear();
    const look=(id,se,ti,x,z,lx,ly,lz,n=8)=>{if(APP.season!==se)applySeason(se);if(APP.time!==ti)setTime(ti);fireflies.visible=true;moonMesh.visible=true;
      player.pos.set(x,groundH(x,z)+1.62,z);camera.position.copy(player.pos);camera.lookAt(lx,ly,lz);camera.updateMatrixWorld();document.getElementById('sightCard').classList.remove('show');for(let i=0;i<n;i++)S.update(T+=.3);};
    look('momiji','autumn','day',-44,36,-48.5,3,30.5,2);const passing=S.seen.size;
    look('momiji','spring','day',-44,36,-48.5,3,30.5);const wrong=S.seen.has('momiji');S.seen.clear();
    look(0,'spring','dawn',0,20,40,6,20);look(0,'spring','day',-28,11,-28,2.4,6);look(0,'spring','day',12,30,16,3.4,21);look(0,'summer','day',-49,10,-49,2.4,4);look(0,'summer','dawn',10,36,12,.1,44);
    look(0,'summer','dusk',-35,34,-22,0,40);look(0,'summer','night',-6,24,-12,1,38);look(0,'autumn','day',-44,36,-48.5,3,30.5);look(0,'autumn','dusk',6,17,2.5,1.3,14);
    look(0,'autumn','night',-30,55,-30+m.x*9,1.62-m.y*9,55+m.z*9);
    let k=null;for(let x=-30;x<30&&!k;x++)for(let z=30;z<56;z++){if(inPond(x,z)&&groundH(x,z)<.3)continue;const c=KAGARIBI[0],t=(groundH(x,z)+1.67)/(groundH(x,z)+3.37),px=x+(c.x-x)*t,pz=z+(c.z-z)*t;if(inPond(px,pz)&&Math.hypot(x-c.x,z-c.z)<45){k=[x,z,px,0,pz];break;}}if(k)look(0,'winter','night',...k);
    applySeason('summer');setTime('day');rainFall.visible=true;look(0,'summer','day',0,7.4,0,1.5,30);rainFall.visible=false;look(0,'winter','day',0,3,0,2,30);look(0,'winter','day',-6,30,-19,1.2,40);gimmicks.braziers[0].lit=true;look(0,'winter','dawn',-1.6,3.2,-1.6,1.6,1.2);gimmicks.braziers[0].lit=false;
    const missing=S.list.filter(s=>!S.seen.has(s.id)).map(s=>s.id);openCodex('discover');const cards=document.querySelectorAll('.sight-item.got').length;closeCodex();
    return {passing,wrong,missing,cards,total:S.list.length,k,stored:JSON.parse(localStorage.getItem('shinden3d-sights-v1')).length};});
  assert.equal(sights.passing,0,'通り過ぎただけで記録した');assert.equal(sights.wrong,false);assert.deepEqual(sights.missing,[]);assert.equal(sights.cards,sights.total);assert.equal(sights.stored,sights.total);
  const quiz=await page.evaluate(()=>{
    const r=Math.random,t=document.getElementById('quizTarget'),o={};Math.random=()=>.01;APP.quizDiff='normal';APP.quizTA=false;enterMode('quiz');startQuiz();APP.quiz.qs[0]='hajitomi';showQuizQ();o.scene=t.textContent;o.flag=APP.quiz.scene;
    quizAnswer('hajitomi');o.ok=APP.quiz.score>0;APP.quiz.lock=false;APP.quiz.ta=true;showQuizQ();o.ta=t.textContent;Math.random=()=>.999;APP.quiz.ta=false;showQuizQ();o.name=t.textContent;Math.random=r;
    o.bad=Object.keys(QUIZ_SCENE).filter(k=>!QUIZ_POOL.includes(k)||QUIZ_SCENE[k].includes(ITEMS[k].n));enterMode('walk');return o;});
  assert(/雨と風/.test(quiz.scene)&&quiz.flag&&quiz.ok);assert(/格子/.test(quiz.ta)&&/格子/.test(quiz.name));assert.deepEqual(quiz.bad,[],'答えの名前が問いに出ている');
  const link=await page.evaluate(()=>{
    const o={};const strip=s=>s.replace(/<rt>.*?<\/rt>|<[^>]+>/g,'');
    o.bad=Object.entries(SAIGEN_LINKS.MAP).flatMap(([k,l])=>l.filter(([s,b,w])=>{const c=SAIGEN_SCENES.find(x=>x.id===s);return !ITEMS[k]||!c||!strip(c.beats[b].honbun||c.beats[b].text).includes(w);}).map(l=>k+l[2]));
    player.pos.set(3,1.62,20);showInfo('hioke');o.chip=!!document.querySelector('#infoRelated [data-saigen]');document.querySelector('#infoRelated [data-saigen]').click();o.mode=APP.mode;o.beat=APP.saigen.i;o.back=document.getElementById('sgBackWalk').style.display;
    const size=()=>parseFloat(getComputedStyle(document.getElementById('sgYaku')).fontSize);const a=size();document.getElementById('sgFont').click();o.bigger=size()>a*1.15;document.getElementById('sgFont').click();document.getElementById('sgFont').click();o.same=size()===a;
    document.getElementById('sgBackWalk').click();o.home=[APP.mode,player.pos.x,player.pos.z];
    SAIGEN_LINKS.open('makura_haru',0);endSaigen();o.items=document.querySelectorAll('#sgFinItems button').length;SAIGEN_LINKS.toWalk('hotaru');o.at=[APP.mode,APP.season,APP.time,beacon.visible,SAIGEN_LINKS.guiding];
    player.pos.set(beacon.position.x,1.62,beacon.position.z);SAIGEN_LINKS.update();o.done=!beacon.visible;o.viewport=document.querySelector('meta[name=viewport]').content;return o;});
  assert.deepEqual(link.bad,[],'本文にない言葉を結んでいる');assert(link.chip&&link.bigger&&link.same&&link.done,JSON.stringify(link));assert.deepEqual([link.mode,link.beat,link.back],['saigen',14,'']);assert.deepEqual(link.home,['walk',3,20]);
  assert.equal(link.items,4);assert.deepEqual(link.at,['walk','summer','night',true,'hotaru']);assert(!/user-scalable|maximum-scale/.test(link.viewport));
  assert.deepEqual(page.errors,[]);await page.close();
  page=await open('?map=kamakura');assert.equal(await page.evaluate(()=>ESTATE_SIGHTS.active||!!SAIGEN_LINKS.html('hotaru')),false);assert.deepEqual(page.errors,[]);
  await browser.close();console.log(JSON.stringify({ok:true,sights:sights.total,walk:walk.want}));
})().catch(e=>{console.error(e);process.exit(1);});
