/* はじめの一手: 散策と四つの遊びが、説明札なしで一手ずつ進むことを実際の操作で確かめる。 */
const assert=require('node:assert'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve(__dirname,'..','寝殿造り3D探訪_統合版.html')).href;
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL});
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};});
  await page.goto(url,{timeout:120000});await page.waitForFunction(()=>typeof FIRST_MOVE!=='undefined'&&typeof KENKO_HERMITAGE!=='undefined',null,{timeout:90000});
  const enter=async m=>{await page.evaluate(m=>{onboardClose();enterMode(m);},m);await page.waitForFunction(()=>getComputedStyle(document.getElementById('loadingScreen')).display==='none');},step=(id,n)=>page.waitForFunction(([id,n])=>FIRST_MOVE.active===id&&FIRST_MOVE.step>=n,[id,n],{timeout:15000}).catch(async e=>{throw new Error(id+n+' '+await page.evaluate(()=>JSON.stringify([FIRST_MOVE.active,FIRST_MOVE.step,APP.mode,KAI&&[KAI.flippedIdx,KAI.moves,KAI.matchedCount,KAI.locked]])));}),
    ended=id=>page.waitForFunction(id=>FIRST_MOVE.active!==id&&FIRST_MOVE.seen(id),id,{timeout:15000}),
    fit=()=>page.evaluate(()=>{const r=document.getElementById('firstMove').getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}),
    none=ids=>page.evaluate(ids=>ids.every(i=>{const e=document.getElementById(i);return !e.classList.contains('show')&&!e.classList.contains('on');}),ids);

  // 散策: 見回す→歩く→調べる。ほかの知らせは重ならず、終わってから出る
  await enter('walk');await step('walk',0);assert(await fit());await page.waitForTimeout(1100);
  assert.deepEqual(await page.evaluate(()=>[document.getElementById('modeBrief').classList.contains('show'),getComputedStyle(document.getElementById('toast')).display,(()=>{const a=document.getElementById('firstMove').getBoundingClientRect(),b=document.getElementById('selectedWorldOpen').getBoundingClientRect();return b.width>0&&a.bottom<=b.top;})()]),[false,'none',true]);
  await page.evaluate(()=>{player.yaw+=.5;});await step('walk',1);await page.waitForFunction(()=>document.getElementById('joy').classList.contains('fm-spot'));
  await page.evaluate(()=>{player.pos.x+=3;});await step('walk',2);
  await page.evaluate(()=>showInfo(Object.keys(ITEMS)[0]));await ended('walk');
  assert.equal(await page.evaluate(()=>document.querySelectorAll('.fm-spot').length),0);
  await page.evaluate(()=>closeInfo());await enter('walk');await page.waitForTimeout(800);assert.equal(await page.evaluate(()=>FIRST_MOVE.active),null,'二度目は出ない');

  // 貝合わせ: 光る貝を二枚めくると必ず一組そろう
  await enter('kaiawase');await step('kai',0);assert(await none(['kaiHelp','kaiDiffPicker']));assert(await fit());
  assert(await page.evaluate(()=>[...document.querySelectorAll('.kai-card')].every(e=>e.getBoundingClientRect().bottom<=innerHeight)),'横画面で貝が切れている');
  await page.locator('.kai-card.fm-spot').click({force:true});await step('kai',1);await page.waitForFunction(()=>document.querySelector('.kai-card.fm-spot:not(.flipped)'));await page.locator('.kai-card.fm-spot:not(.flipped)').click({force:true});await step('kai',2);
  assert.equal(await page.evaluate(()=>KAI.matchedCount),1);await ended('kai');
  await enter('kaiawase');assert(await page.evaluate(()=>document.getElementById('kaiDiffPicker').classList.contains('show')&&!FIRST_MOVE.active));

  // 位階出世: 同じ位を二つ落とすと必ず出世する
  await enter('ikaiSuika');await step('ikai',0);assert(await none(['ikaiHelp']));assert(await fit());
  const c=await page.locator('#ikaiCanvas').boundingBox();assert(c.y+c.height<=390,'横画面で盤が切れている');
  const drop=()=>page.evaluate(()=>{IKAI.dropCd=0;ikaiDrop();});
  await page.mouse.move(c.x+c.width/2,c.y+c.height/2);await page.mouse.down();await page.mouse.up();await step('ikai',1);await page.waitForTimeout(900);await drop();await step('ikai',2);assert(await page.evaluate(()=>IKAI.score>0));await ended('ikai');

  // 蹴鞠: 落としても余裕が減らず、三鞠で終わる
  await enter('kemari');await step('kemari',0);assert(await none(['kemariHelp']));assert(await fit());
  await page.waitForFunction(()=>KMR.phase==='flight'&&KMR.delivery);await page.evaluate(()=>kmrDrop(KMR,{kind:'miss'}));assert.equal(await page.evaluate(()=>KMR.poise),3);
  for(let i=0;i<3;i++){await page.waitForFunction(i=>KMR.rally===i&&KMR.phase==='flight'&&KMR.delivery,i,{timeout:15000});
    await page.evaluate(()=>{kmrMoveTo(KMR.delivery.lane);KMR.playerX=KMR.delivery.lane;});
    await page.waitForFunction(()=>(kmrNow()-KMR.delivery.start)/KMR.delivery.flight>.97,null,{polling:10});assert(await page.evaluate(()=>kemariAttemptKick(KMR.delivery.technique,{at:KMR.delivery.start+KMR.delivery.flight})));await step('kemari',i+1);}
  await ended('kemari');assert.equal(await page.evaluate(()=>KMR.lesson),false);

  // 歌合: 光る短冊→精神統一→止める
  await enter('utakai');await page.waitForFunction(()=>!document.getElementById('ukCut').classList.contains('show')&&document.querySelector('.uk-card.fm-spot'),null,{timeout:15000});assert(await none(['ukOnboard']));assert(await fit());
  await page.evaluate(()=>document.querySelector('.uk-card.fm-spot').click());await step('utakai',1);
  await page.waitForFunction(()=>document.querySelector('#ukActions .fm-spot'));await page.evaluate(()=>document.querySelector('#ukActions .fm-spot').click());await step('utakai',2);
  await page.evaluate(()=>finishFocusAction());await page.waitForFunction(()=>FIRST_MOVE.step>=3||FIRST_MOVE.seen('utakai'),null,{timeout:20000});
  await enter('walk');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>FIRST_MOVE.active),null,'場を離れたら消える');
  assert.deepEqual(errors,[]);await browser.close();console.log(JSON.stringify({ok:true}));
})().catch(e=>{console.error(e);process.exit(1);});
