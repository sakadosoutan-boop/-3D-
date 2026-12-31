"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,".."),out=path.join(root,"artifacts/river-gate-demo");
const passed=[],errors=[];const check=(ok,label)=>{assert.ok(ok,label);passed.push(label);};
(async()=>{
  fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||"chrome",headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});
    await page.addInitScript(()=>{window.SHINDEN_ONLINE_CONFIG={enabled:false};localStorage.setItem("shinden3d-onboard-v1","1");});
    page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&/WebGLProgram|VALIDATE_STATUS|ERROR: 0:/.test(m.text()))errors.push(m.text());});
    await page.goto(pathToFileURL(path.join(root,"demos/river-gate.html")).href);
    await page.waitForFunction(()=>typeof RG_DEMO!=="undefined"&&RG_DEMO.world);
    check(await page.locator("canvas").count()===1,"offline standalone demo initializes one WebGL canvas");
    check(await page.locator("#fatal").isHidden(),"no initialization failure");
    await page.screenshot({path:path.join(out,"01-intro-desktop.png")});
    await page.getByRole("button",{name:"霧の道へ",exact:true}).click();
    for(let i=0;i<15&&await page.evaluate(()=>RG_DEMO.state.phase==="intro");i++)await page.locator("#storyPanel .primary").click();
    check(await page.evaluate(()=>RG_DEMO.state.phase==="ride-out"),"intro leads to outbound ride");
    const zero=await page.evaluate(()=>RG_DEMO.race.state.distance);await page.waitForTimeout(350);
    check(Math.abs(await page.evaluate(()=>RG_DEMO.race.state.distance)-zero)<.01&&await page.evaluate(()=>RG_DEMO.race.state.rivalDistance===0&&RG_DEMO.race.state.time===0),"horse stays still without acceleration");
    await page.keyboard.down("w");await page.waitForTimeout(650);await page.keyboard.up("w");
    check(await page.evaluate(()=>RG_DEMO.race.state.distance>.1&&RG_DEMO.race.state.speed>0),"real keyboard accelerates the horse");
    await page.locator("#pauseBtn").click();const paused=await page.evaluate(()=>({distance:RG_DEMO.race.state.distance,time:RG_DEMO.race.state.time}));
    await page.waitForTimeout(250);check(JSON.stringify(await page.evaluate(()=>({distance:RG_DEMO.race.state.distance,time:RG_DEMO.race.state.time})))===JSON.stringify(paused),"pause freezes horse, rival and race clock");
    await page.locator("#resumeBtn").click();await page.locator("#notebookBtn").click();
    check(await page.evaluate(()=>RG_DEMO.state.paused),"notebook pauses active ride");await page.locator("#closeNotebookBtn").click();
    check(await page.evaluate(()=>!RG_DEMO.state.paused),"closing notebook resumes the ride");
    const sprint=await page.locator('[data-control="sprint"]').boundingBox();
    await page.mouse.move(sprint.x+sprint.width/2,sprint.y+sprint.height/2);await page.mouse.down();await page.waitForTimeout(200);
    check(await page.locator('[data-control="sprint"]').getAttribute("data-held")==="true","on-screen riding control accepts a captured pointer");await page.mouse.up();
    check(await page.locator('[data-control="sprint"]').getAttribute("data-held")==="false","releasing the pointer clears held input");
    async function drive(){return page.evaluate(()=>{
      const race=RG_DEMO.race,world=RG_DEMO.world;let frames=0;
      while(race.state.active&&frames++<20000){
        const s=race.state,sign=s.direction==="outbound"?1:-1,p=world.sampleRoute(sign>0?s.distance:world.routeLength-s.distance);
        const desired=Math.atan2(p.tangent.x*sign-p.normal.x*sign*s.lateral*.35,p.tangent.z*sign-p.normal.z*sign*s.lateral*.35);
        let diff=desired-s.heading;while(diff>Math.PI)diff-=2*Math.PI;while(diff< -Math.PI)diff+=2*Math.PI;
        const near=world.obstacles.some(ob=>{const ahead=(ob.s-(sign>0?s.distance:world.routeLength-s.distance))*sign;return ahead>1&&ahead<5&&Math.abs(ob.lateral-sign*s.lateral)<ob.width/2+.5;});
        race.input({throttle:1,brake:0,steer:Math.max(-1,Math.min(1,-diff*2.5)),jump:near,sprint:s.stamina>.3});race.frame(1/30);
      }
      return {phase:RG_DEMO.state.phase,frames,finished:race.state.finished,collisions:race.state.collisions};
    });}
    const outbound=await drive();check(outbound.phase==="future"&&outbound.finished,"manual steering/acceleration controller completes the real outbound road");
    async function reloadStory(label){
      await page.reload();
      const resume=page.locator("#resumeStory");
      check((await resume.innerText()).includes(label),"saved location: "+label);
      await resume.click();
    }
    const original=await page.evaluate(()=>({objects:RG_DEMO.world.root.children.length,geometries:RG_DEMO.renderer.info.memory.geometries}));
    for(const id of ["pillar","well","cord"])await page.locator('[data-clue="'+id+'"]').click();
    check(await page.evaluate(()=>RG_DEMO.state.clues.length===3),"three visible estate clues can be investigated");
    await reloadStory("館の調査");
    check(await page.evaluate(()=>RG_DEMO.state.clues.length===3&&RG_DEMO.state.rides.length===1&&RG_DEMO.world.root.userData.era==="future"),"reload restores clues and the outbound record");
    await page.screenshot({path:path.join(out,"02-future-clue.png")});
    await page.locator("#revealBtn").click();
    for(let i=0;i<15&&!await page.locator("#notebookDialog").isVisible();i++)await page.locator("#storyPanel .primary").click();
    check(await page.locator("#notebookDialog").isVisible(),"same-place reveal leads to the separate classical notebook");
    check(await page.locator("#notebookContinue").isDisabled(),"classical question requires reading and an answer");
    await page.locator('#notebookBody [data-choice="0"]').click();
    check(await page.locator("#notebookBody .feedback").innerText()!=="","classical answer supplies text-based feedback");
    await page.locator("#notebookContinue").click();check(await page.evaluate(()=>RG_DEMO.state.phase==="ride-back"),"return trip starts without resetting clues or notebook record");
    await reloadStory("帰りの騎乗");
    check(await page.evaluate(()=>RG_DEMO.state.notebookAnswered&&RG_DEMO.race.state.direction==="return"),"return checkpoint restores the notebook and direction");
    const back=await drive();check(back.phase==="briefing"&&back.finished,"the same road is playable in reverse");
    for(let i=0;i<15&&await page.evaluate(()=>RG_DEMO.state.phase==="briefing");i++)await page.locator("#storyPanel .primary").click();
    check(await page.evaluate(()=>RG_DEMO.state.phase==="defense"),"return briefing opens tactical planning");
    // UI actions, not direct writes to defense state. Move two of the four gate guards.
    const defense=page.locator(".rgd-panel");
    await defense.getByRole("button",{name:"門から橋へ一人移す",exact:true}).click();
    await defense.getByRole("button",{name:"門から退避の庭へ一人移す",exact:true}).click();
    check(await page.evaluate(()=>JSON.stringify(RG_DEMO.defense.state.units)==='{"gate":2,"bridge":2,"yard":2}'),"six guards are reassigned through actual controls");
    // Choose wrong evidence once, run, read feedback, revise the same round.
    await page.locator(".rgd-clause").nth(0).click();await defense.getByRole("button",{name:"この計画で実行",exact:true}).click();
    await page.evaluate(()=>{for(let i=0;i<160;i++)RG_DEMO.defense.frame(.05);});
    check(await page.evaluate(()=>RG_DEMO.defense.state.phase==="result"&&!RG_DEMO.defense.state.outcome.ok),"an incorrect reading yields an explanatory report");
    await defense.getByRole("button",{name:"この巡を計画し直す",exact:true}).click();
    check(await page.evaluate(()=>RG_DEMO.defense.state.round===1&&RG_DEMO.defense.state.evacuated===0),"replanning restores round baseline without losing people");
    for(let round=1;round<=3;round++){
      if(round===3){
        await reloadStory("第3巡");
        check(await page.evaluate(()=>RG_DEMO.defense.state.evacuated===4&&RG_DEMO.defense.state.learning.length===2&&RG_DEMO.state.rides.length===2),"third round restores four evacuees, two readings and both rides");
      }
      const evidence=await page.evaluate(r=>RG_DEFENSE.rounds[r-1].evidence,round);
      await page.locator(".rgd-clause").nth(evidence).click();
      if(round===1){await defense.getByRole("button",{name:"語注を読む",exact:true}).click();await defense.getByRole("button",{name:"部分ヒントを読む",exact:true}).click();await defense.getByRole("button",{name:"訳を読む",exact:true}).click();}
      if(round===3){
        const order=defense.locator(".rgd-order[aria-pressed=true]");
        check(await order.count()===0,"last gate order requires a decision");
        await defense.locator("[data-order=closed]").click();
        await defense.getByText("この計画で実行",{exact:true}).click();
        await page.evaluate(()=>{for(let i=0;i<160;i++)RG_DEMO.defense.frame(.05);});
        await defense.getByText("閉門した未来を見る").click();
        check(await page.evaluate(()=>RG_DEMO.state.outcome.rescued===4&&RG_DEMO.world.root.userData.era==="future"),"closed gate leaves two inside");
        for(let i=0;i<12&&!await page.getByText("三巡目からやり直す").count();i++)await page.locator("#storyPanel .primary").first().click();
        await page.getByText("三巡目からやり直す").click();
        await defense.locator("[data-order=ready]").click();
        await page.screenshot({path:path.join(out,"03-defense-planning.png")});
      }
      await defense.getByRole("button",{name:"この計画で実行",exact:true}).click();
      if(round===1){
        await page.locator("#pauseBtn").click();
        const snapshot=await page.evaluate(()=>{const s=RG_DEMO.defense.state;return [s.elapsed,s.progress,s.threat,s.evacuated];});
        await page.evaluate(()=>{for(let i=0;i<50;i++)RG_DEMO.defense.frame(.05);});
        check(JSON.stringify(await page.evaluate(()=>{const s=RG_DEMO.defense.state;return [s.elapsed,s.progress,s.threat,s.evacuated];}))===JSON.stringify(snapshot),"pause freezes the actual running defense state");
        await page.locator("#resumeBtn").click();await page.locator("#notebookBtn").click();
        await page.evaluate(()=>{for(let i=0;i<50;i++)RG_DEMO.defense.frame(.05);});
        check(await page.evaluate(()=>RG_DEMO.defense.state.paused),"classical notebook pauses running defense");await page.locator("#closeNotebookBtn").click();
        check(await page.evaluate(()=>!RG_DEMO.defense.state.paused),"defense resumes after notebook closes");
      }
      await page.evaluate(()=>{for(let i=0;i<65;i++){RG_DEMO.defense.frame(.05);RG_DEMO.world.tick(.05,i*.05);}RG_DEMO.step(0);});
      if(round===3)await page.screenshot({path:path.join(out,"04-defense-running.png")});
      await page.evaluate(()=>{for(let i=0;i<100;i++)RG_DEMO.defense.frame(.05);});
      check(await page.evaluate(()=>RG_DEMO.defense.state.outcome.ok),"round "+round+" simulates the chosen guard distribution and conditional gate order");
      await defense.getByRole("button",{name:round===3?"六人のその後へ":"次の書状へ",exact:true}).click();
    }
    check(await page.evaluate(()=>RG_DEMO.state.phase==="ending"&&RG_DEMO.state.outcome.rescued===6&&RG_DEMO.state.outcome.learning.corrections===2),"all six escape; corrected reading is recorded without ending penalty");
    await reloadStory("結末");
    check(await page.evaluate(()=>RG_DEMO.state.outcome.learning.corrections===2&&RG_DEMO.state.rides.length===2),"ending restores both rides and corrections");
    for(let i=0;i<15&&await page.locator("#storyPanel .primary").innerText()!=="もう一度遊ぶ";i++)await page.locator("#storyPanel .primary").click();
    await page.screenshot({path:path.join(out,"05-ending.png")});
    await page.getByRole("button",{name:"もう一度遊ぶ",exact:true}).click();
    check(await page.evaluate(()=>RG_DEMO.state.phase==="intro"&&RG_DEMO.state.clues.length===0&&RG_DEMO.world.root.children.length>0),"replay clears only demo session and reuses the scene");
    check(await page.evaluate(()=>RG_DEMO.world.root.children.length)===original.objects,"replay does not duplicate scene objects");
    // Compact layouts: physical devices remain a separate test.
    for(const view of [{width:390,height:844},{width:844,height:390}]){
      await page.setViewportSize(view);await page.screenshot({path:path.join(out,"06-intro-"+view.width+".png")});
      check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),view.width+"px has no page overflow");
      await page.locator("#notebookBtn").click();await page.locator('#notebookBody [data-choice="1"]').click();
      await page.screenshot({path:path.join(out,"07-notebook-"+view.width+".png")});await page.locator("#closeNotebookBtn").click();
      await page.getByRole("button",{name:"霧の道へ",exact:true}).click();
      for(let i=0;i<15&&await page.evaluate(()=>RG_DEMO.state.phase==="intro");i++)await page.locator("#storyPanel .primary").click();
      if(view.width===390){
        const runButton=page.locator("[data-control=throttle]");
        await runButton.tap();
        await page.waitForFunction(()=>RG_DEMO.race.state.speed>1);
        check(await runButton.innerText()==="止まる","one tap maintains speed without holding");
        await page.touchscreen.tap(55,330);
        await page.waitForFunction(()=>RG_DEMO.race.state.lateral<-.1);
        check(await page.evaluate(()=>RG_DEMO.race.state.lateral<0),"brief screen tap moves left");
        await page.mouse.move(180,390);await page.mouse.down();await page.mouse.move(245,390);
        await page.waitForFunction(()=>RG_DEMO.race.state.lateral>.15);
        await page.mouse.up();await runButton.tap();
        await page.waitForFunction(()=>RG_DEMO.race.state.speed===0);
        check(await runButton.innerText()==="走る","drag steering and tap stop");
        const session=await page.context().newCDPSession(page),r=await page.locator('[data-control="right"]').boundingBox(),a=await page.locator('[data-control="sprint"]').boundingBox();
        await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1},{x:a.x+a.width/2,y:a.y+a.height/2,id:2}]});
        await page.waitForTimeout(200);
        check(await page.evaluate(()=>document.querySelector('[data-control="right"]').dataset.held==="true"&&document.querySelector('[data-control="sprint"]').dataset.held==="true"&&RG_DEMO.race.state.speed>0),"390px supports simultaneous touch steering and acceleration");
        await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await session.detach();
        check(await page.evaluate(()=>[...document.querySelectorAll('[data-control]')].every(b=>b.dataset.held==="false")),"touch end clears every held control");
      }
      check(await page.evaluate(()=>[...document.querySelectorAll("[data-control]")].every(b=>{
        const r=b.getBoundingClientRect();return r.width>=60&&r.height>=55&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
      })),view.width+"px all ride controls reachable");
      await page.screenshot({path:path.join(out,"08-ride-"+view.width+".png")});await drive();
      for(const id of ["pillar","well"])await page.locator('[data-clue="'+id+'"]').click();await page.locator("#revealBtn").click();
      for(let i=0;i<15&&!await page.locator("#notebookDialog").isVisible();i++)await page.locator("#storyPanel .primary").click();
      await page.locator('#notebookBody [data-choice="0"]').click();await page.locator("#notebookContinue").click();await drive();
      for(let i=0;i<15&&await page.evaluate(()=>RG_DEMO.state.phase==="briefing");i++)await page.locator("#storyPanel .primary").click();
      check(await page.evaluate(()=>{const p=document.querySelector('.rgd-panel').getBoundingClientRect();return p.top>=document.querySelector('#topbar').getBoundingClientRect().bottom&&p.bottom<=innerHeight&&document.documentElement.scrollWidth<=innerWidth;}),view.width+"px defense panel fits below navigation");
      for(const selector of [".rgd-clause", ".rgd-field select", ".rgd-help-button", ".rgd-primary"]){
        const node=page.locator(selector).first();await node.scrollIntoViewIfNeeded();
        check(await node.evaluate(n=>{const r=n.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.height>=42&&r.top>=0&&r.bottom<=innerHeight&&(at===n||n.contains(at));}),view.width+"px "+selector+" can be reached and hit");
      }
      await page.locator(".rgd-content").evaluate(n=>n.scrollTop=0);await page.screenshot({path:path.join(out,"09-defense-"+view.width+".png")});
      await defense.locator(".rgd-balance").tap();
      for(let round=1;round<=3;round++){
        const evidence=await page.evaluate(r=>RG_DEFENSE.rounds[r-1].evidence,round);await page.locator(".rgd-clause").nth(evidence).click();
        if(round===3){
          await defense.locator("[data-order=ready]").click();
          for(const name of ["語注を読む","部分ヒントを読む","訳を読む"])await defense.getByRole("button",{name,exact:true}).click();
          check(await page.locator(".rgd-help-text p").count()===3,view.width+"px final order exposes all three levels of reading support");
        }
        await defense.getByRole("button",{name:"この計画で実行",exact:true}).click();await page.evaluate(()=>{for(let i=0;i<160;i++)RG_DEMO.defense.frame(.05);});
        check(await page.evaluate(()=>RG_DEMO.defense.state.outcome.ok),view.width+"px round "+round+" remains playable");
        const next=defense.getByRole("button",{name:round===3?"六人のその後へ":"次の書状へ",exact:true});await next.scrollIntoViewIfNeeded();
        if(round===3)await page.screenshot({path:path.join(out,"10-final-report-"+view.width+".png")});
        await next.click();
      }
      await page.locator("#pauseBtn").click();await page.locator("#restartBtn").click();
    }
    await page.goto(pathToFileURL(path.join(root,"寝殿造り3D探訪_統合版.html")).href,{timeout:90000});
    await page.waitForFunction(()=>document.getElementById("riverGateDemoLink")&&document.getElementById("loadingScreen")&&!document.getElementById("loadingScreen").classList.contains("show"));
    check(await page.locator("#riverGateDemoLink").getAttribute("href")==="demos/river-gate.html","original game's title provides a separate demo entry");
    await page.locator("#riverGateDemoLink").click();await page.waitForFunction(()=>typeof RG_DEMO!=="undefined"&&RG_DEMO.state.phase==="intro");
    check(await page.locator("#fatal").isHidden(),"title entry navigates to the playable standalone demo");
    check(errors.length===0,"no JavaScript exceptions or shader compile errors: "+errors.join("; "));
    const report={date:new Date().toISOString(),passed,errors,outbound,back,devices:"Desktop Chrome and viewport emulation; no physical iPhone/iPad claim"};fs.writeFileSync(path.join(out,"results.json"),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
