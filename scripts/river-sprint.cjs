const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(path.resolve('demos/river-gate.html')).href+'?race=1';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const out='artifacts/river-gate-demo',errors=[];fs.mkdirSync(out,{recursive:true});
 try{
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 p.on('pageerror',err=>errors.push(err.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.setDefaultTimeout(9000);await p.goto(process.argv[2]||url);
 const tap=text=>p.getByText(text,{exact:true}).tap();
 const phase=()=>p.evaluate(()=>RG_DEMO.state.phase);
 assert.equal(await phase(),'grid');
 await tap('出走する');
 await p.waitForFunction(()=>RG_DEMO.race.state.distance>2,null,{timeout:20000});
 await p.locator('[data-control=sprint]').tap();
 await p.locator('#pauseBtn').tap();await p.locator('#resumeBtn').tap();
 if(await p.locator('[data-control=throttle]').innerText()==='走る')await p.locator('[data-control=throttle]').tap();
 const finish=async()=>p.evaluate(()=>{
   const {race}=RG_DEMO;
   for(let i=0;i<2000&&race.state.active;i++){
     race.input({throttle:1,sprint:race.state.stamina>.28});race.frame(.04);
     if(race.state.active)RG_DEMO.step(.001);
   }
   return [RG_DEMO.state.phase,race.state.distance];
 });
 // Accelerate the simulation and keep real DOM input and the actual replay recorder.
 await p.evaluate(()=>{const r=RG_DEMO.renderer;window.draw=r.render;r.render=()=>{};});
 assert.equal((await finish())[0],'finish');
 await p.evaluate(()=>{RG_DEMO.renderer.render=window.draw;RG_DEMO.step(.016);});
 await p.screenshot({path:out+'/sprint-finish.png'});
 await tap('走りを見返す');await p.selectOption('#replaySpeed','0.5');
 await p.evaluate(()=>{const r=RG_DEMO.renderer;r.render=()=>{};for(let i=0;i<170;i++)RG_DEMO.step(.08);r.render=window.draw;RG_DEMO.step(.016);});
 assert.equal(await phase(),'replay');
 await p.screenshot({path:out+'/sprint-replay.png'});
 await p.setViewportSize({width:844,height:390});
 await p.waitForTimeout(250);
 await p.screenshot({path:out+'/sprint-replay-side.png'});
 await tap('結果へ');await tap('コース選択');await tap('往路　館へ ⇄');
 await p.screenshot({path:out+'/sprint-return.png'});
 await tap('出走する');await p.evaluate(()=>{RG_DEMO.renderer.render=()=>{};for(let i=0;i<42;i++)RG_DEMO.step(.08);});
 assert.equal((await finish())[0],'finish');
 assert.equal(await p.evaluate(()=>RG_DEMO.race.state.direction),'return');
 await p.evaluate(()=>{RG_DEMO.renderer.render=window.draw;RG_DEMO.step(.016);});
 await tap('走りを見返す');await p.evaluate(()=>{RG_DEMO.renderer.render=()=>{};for(let i=0;i<950&&RG_DEMO.state.phase==='replay';i++)RG_DEMO.step(.08);RG_DEMO.renderer.render=window.draw;});
 assert.equal(await phase(),'finish');await tap('物語へ');assert.equal(await phase(),'intro');
 assert.deepEqual(errors,[]);console.log('Solo race: start, countdown, pause, both directions, finish, replay, speed, exit OK');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
