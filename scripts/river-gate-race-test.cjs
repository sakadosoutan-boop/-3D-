/* CPU contract test: manual riding, road curvature, obstacles, return, pause and finish. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

class Vec3{
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  copy(v){return this.set(v.x,v.y,v.z);}
  lerp(v,t){this.x+=(v.x-this.x)*t;this.y+=(v.y-this.y)*t;this.z+=(v.z-this.z)*t;return this;}
}
const context={THREE:{Vector3:Vec3}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/river-gate-demo/race.js'),'utf8'),context);
const Race=context.RG_RACE;
const tally=[];
function check(condition,name){assert.ok(condition,name);tally.push(name);}
function actor(){return {position:new Vec3(),rotation:{y:0},visible:false,userData:{calls:0,animate(){this.calls++;}}};}
function setup({curved=false,bridge=false,obstacles=[],length=120}={}){
  const world={routeLength:length,horse:actor(),rival:actor(),obstacles,sampleAllocations:0,
    sampleRoute(s,out){
      const x=curved?5*Math.sin(s/6):0,dx=curved?5*Math.cos(s/6)/6:0,n=Math.hypot(dx,1);
      const result=out||{position:new Vec3(),tangent:new Vec3(),normal:new Vec3(),width:5};
      if(!out)world.sampleAllocations++;
      result.position.set(x,0,-s);
      result.tangent.set(dx/n,0,-1/n);
      result.normal.set(-result.tangent.z,0,result.tangent.x);
      result.width=bridge&&s>=56&&s<=64?3.8:5;
      return result;
    }};
  const camera={position:new Vec3(),lookAtCalls:0,lookAt(v){this.lookAtCalls++;this.target=new Vec3().copy(v);}};
  const finishes=[],huds=[];
  const race=Race.create({world,camera,onFinish:v=>finishes.push(v),onHUD:v=>huds.push(v)});
  return {world,camera,finishes,huds,race};
}
function drive(race,condition,max=500){let frames=0;while(!condition()&&frames++<max)race.frame(.08,frames*.08);return frames;}

{
  const {world,camera,race,huds}=setup({curved:true});
  race.start({direction:'outbound',relaxed:false});
  for(let i=0;i<100;i++)race.frame(.08,i*.08);
  check(race.state.distance===0&&race.state.speed===0,'no auto-rail progress without input');
  check(race.state.rivalDistance>0&&world.rival.position.z<0,'rival runs independently');
  race.input({throttle:1,brake:0,steer:0,jump:false,sprint:false});
  drive(race,()=>race.state.distance>=25);
  check(race.state.distance>=25&&world.horse.userData.calls>0,'manual throttle and horse animation');
  const before=race.state.lateral;
  race.input({steer:1});for(let i=0;i<12;i++)race.frame(.08,i*.08);
  check(race.state.lateral>before+.25,'right steering changes actual lane');
  const turned=race.state.lateral;
  race.input({steer:-1});for(let i=0;i<36;i++)race.frame(.08,i*.08);
  check(race.state.lateral<turned-.25,'left steering recovers lane');
  const behind=(camera.position.x-world.horse.position.x)*Math.sin(race.state.heading)+
    (camera.position.z-world.horse.position.z)*Math.cos(race.state.heading);
  check(camera.lookAtCalls>1&&behind<-1,'camera follows behind');
  check(huds.at(-1).progress>0&&huds.at(-1).remaining<120&&Number.isFinite(huds.at(-1).rivalGap),'HUD contract values');
  check(world.sampleAllocations===0,'route sampling reuses preallocated vectors during riding');
  race.stop();
  check(!race.state.active&&!world.horse.visible&&!world.rival.visible,'stop hides both horses');
  race.dispose();
}
{
  const {race}=setup();race.start({direction:'outbound',relaxed:false});
  race.input({throttle:1,steer:1});drive(race,()=>race.state.lateral>2.4,150);
  check(race.state.lateral>2.4&&race.state.speed<=8.1,'shoulder limits speed');
  const d=race.state.distance;race.input({brake:1,throttle:0,steer:0});for(let i=0;i<12;i++)race.frame(.08,i*.08);
  check(race.state.speed<7&&race.state.distance>=d,'brake slows horse');race.dispose();
}
for(const direction of ['outbound','return']){
  for(const relaxed of [false,true]){
    const {race,world,camera}=setup({curved:true,bridge:true});
    race.start({direction,relaxed});race.input({throttle:1});
    drive(race,()=>race.state.distance>25);
    check(Math.abs(race.state.lateral)<.01&&race.state.speed>=10.7,'neutral steering follows the winding road at speed');
    race.input({steer:1});drive(race,()=>race.state.lateral>1.4);
    race.input({steer:0});drive(race,()=>race.state.distance>40);
    const settled=race.state.lateral;
    drive(race,()=>race.state.distance>45);
    const sign=direction==='outbound'?1:-1,s=sign>0?race.state.distance:120-race.state.distance;
    const road=world.sampleRoute(s).tangent;
    const alignment=sign*(road.x*Math.sin(race.state.heading)+road.z*Math.cos(race.state.heading));
    check(Math.abs(settled-race.state.lateral)<.02&&alignment>.999&&settled>1.4,
      'released steering keeps the chosen lane and faces along the road');
    race.input({steer:1});
    let railClear=true,bridgeFrames=0,cameraAhead=true,aimStep=0;
    for(let i=0;i<200&&race.state.distance<66;i++){
      const previousAim=camera.target;
      race.frame(.08);
      aimStep=Math.max(aimStep,Math.hypot(camera.target.x-previousAim.x,camera.target.z-previousAim.z));
      cameraAhead=cameraAhead&&sign*(world.horse.position.z-camera.target.z)>2;
      if(race.state.distance>=56&&race.state.distance<=64){
        bridgeFrames++;
        railClear=railClear&&Math.abs(race.state.lateral)<=1.35;
      }
    }
    check(race.state.distance>=66&&bridgeFrames>0&&railClear,'held steering keeps the horse within the bridge rails');
    check(cameraAhead&&aimStep<1.4,'camera looks ahead without jerking through the winding bridge approach');
    race.dispose();
  }
}
{
  const {race}=setup();race.start({direction:'outbound',relaxed:false});
  race.input({throttle:1,sprint:true});for(let i=0;i<65;i++)race.frame(.08,i*.08);
  check(race.state.stamina<.6&&race.state.speed>0,'sprint costs stamina while accelerating');
  const tired=race.state.stamina;race.input({throttle:0,sprint:false,brake:1});for(let i=0;i<20;i++)race.frame(.08,i*.08);
  check(race.state.stamina>tired,'resting restores the horse breath');race.dispose();
}
{
  const obstacle={s:40,lateral:0,width:1.5,height:.35,type:'log'};
  const {race}=setup({obstacles:[obstacle]});race.start({direction:'outbound',relaxed:false});race.input({throttle:1});
  drive(race,()=>race.state.distance>42);
  check(race.state.collisions===1,'visible log collides at actual route coordinate');
  for(let i=0;i<30;i++)race.frame(.08,i*.08);
  check(race.state.collisions===1,'same obstacle counts once');race.dispose();
}
{
  const obstacle={s:40,lateral:0,width:1.5,height:.35,type:'log'};
  const {race}=setup({obstacles:[obstacle]});race.start({direction:'outbound',relaxed:true});race.input({throttle:1});
  drive(race,()=>race.state.distance>34);
  race.input({jump:true});race.frame(.08);race.input({jump:false});
  drive(race,()=>race.state.distance>42);
  check(race.state.collisions===0,'timed jump clears low log');
  check(race.state.perfect===1&&race.state.combo===1&&race.state.boost>1.5,'timed jump earns one clean-pass boost');
  race.dispose();
}
{
  const {world,race}=setup({obstacles:[{s:80,lateral:0,width:1.5,height:.7,type:'rock'}]});
  race.start({direction:'return',relaxed:false});
  check(Math.abs(world.horse.position.z+120)<.001&&race.state.direction==='return','return starts from far endpoint');
  race.input({throttle:1});drive(race,()=>race.state.distance>42);
  check(world.horse.position.z>-80&&race.state.collisions===1,'return crosses same obstacle in reverse coordinates');
  race.pause(true);const frozen=race.state.distance;race.input({throttle:1});for(let i=0;i<30;i++)race.frame(.08,i*.08);
  check(race.state.distance===frozen,'pause freezes player and course');
  race.pause(false);race.input({throttle:1});race.frame(.08);
  check(race.state.distance>frozen,'resume needs renewed input');race.dispose();
}
for(const direction of ['outbound','return']){
  const sign=direction==='outbound'?1:-1;
  const log={s:28,lateral:0,width:2.2,height:.48,type:'log'};
  const rock={s:85,lateral:0,width:2,height:.65,type:'rock'};
  const {world,race}=setup({obstacles:[log,rock]});
  race.start({direction,relaxed:direction==='return'});
  const naturalLane=world.rival.position.x;
  let logFrames=0,rockFrames=0,clearsLog=true,clearsRock=true;
  while(race.state.rivalDistance<world.routeLength){
    race.frame(.08);
    const {x,y,z}=world.rival.position;
    if(Math.abs(z+log.s)<=1.25){
      logFrames++;
      clearsLog=clearsLog&&y>log.height+.17&&Math.abs(x-naturalLane)<.001;
    }
    if(Math.abs(z+rock.s)<=1.55){
      rockFrames++;
      clearsRock=clearsRock&&Math.abs(x-rock.lateral)>=rock.width*.5+.5&&Math.abs(x)<=2&&y===0;
    }
  }
  check(logFrames>0&&clearsLog,`rival jumps clear of the log in the ${direction} direction`);
  check(rockFrames>0&&clearsRock,`rival moves around the rock in the ${direction} direction`);
  check(world.rival.position.x*sign<0&&Math.abs(world.rival.position.x-naturalLane)<.001&&world.rival.position.y===0,
    `rival returns to its riding lane and lands in the ${direction} direction`);
  race.dispose();
}
{
  const {race,finishes}=setup();race.start({direction:'outbound',relaxed:true});race.input({throttle:1,sprint:true});
  drive(race,()=>race.state.distance>=120,900);
  check(race.state.finished&&!race.state.active&&finishes.length===1,'one finish event on completing route');
  check(finishes[0].direction==='outbound'&&Number.isFinite(finishes[0].time)&&[1,2].includes(finishes[0].rank),'finish payload');
  for(let i=0;i<100;i++)race.frame(.08,i*.08);
  check(finishes.length===1,'finish never repeats');
  race.start({direction:'return',relaxed:false});
  check(race.state.distance===0&&!race.state.finished&&race.state.collisions===0,'restart resets race state');
  race.dispose();
}
{
  const {race,finishes}=setup({length:370});
  race.start({relaxed:false});race.input({throttle:1});
  drive(race,()=>race.state.finished,1000);
  check(finishes[0].rank===2&&race.state.time<38,'cruising alone yields a close standard-mode loss');
  race.start({relaxed:false});race.input({throttle:1,sprint:true});
  drive(race,()=>race.state.finished,1000);
  check(finishes[1].rank===1&&race.state.time<finishes[0].time,'sprinting can beat the standard rival');
  race.dispose();
}
{
  const {race}=setup({length:600});
  race.start();race.input({throttle:1,sprint:true});
  let smooth=true,usableRecovery=true;
  drive(race,()=>race.state.time>=8.5);
  for(let frame=0;frame<125;frame++){
    const {speed,stamina}=race.state;
    race.frame(.08);
    smooth=smooth&&speed-race.state.speed<=.201;
    if(race.state.time>9.2)usableRecovery=usableRecovery&&race.state.stamina>=stamina;
  }
  check(smooth&&usableRecovery&&race.state.stamina>.20&&race.state.speed<11.4,
    'held sprint tapers smoothly and stays disengaged through stamina recovery');
  race.input({sprint:false});race.frame(.08);
  race.input({sprint:true});drive(race,()=>race.state.speed>13,35);
  check(race.state.speed>13,'sprint can resume after releasing and recovering');
  race.dispose();
}
{
  const log={s:40,lateral:0,width:1.5,height:.35,type:'log'};
  const rock={s:70,lateral:1.6,width:1.5,height:.55,type:'rock'};
  const {race,huds}=setup({obstacles:[log,rock]});
  race.start();race.input({throttle:1,steer:1});
  drive(race,()=>race.state.lateral>1.38);
  race.input({steer:0});drive(race,()=>race.state.distance>42);
  check(race.state.perfect===1&&huds.at(-1).boost>0&&race.state.collisions===0,'close lateral evasion earns a boost');
  drive(race,()=>race.state.distance>72);
  check(race.state.collisions===1&&race.state.perfect===1&&race.state.combo===0&&race.state.boost===0,
    'a collision breaks the combo and boost but keeps earned clean passes');
  race.start();
  check(race.state.perfect===0&&race.state.combo===0&&race.state.boost===0&&race.state.draft===0,
    'restart clears bonus state');
  race.dispose();
}
{
  const {race}=setup({length:370});
  race.start();race.input({throttle:1,steer:-.45});
  drive(race,()=>race.state.lateral<-.95);
  race.input({steer:0});
  let strongestDraft=0;
  for(let i=0;i<200;i++){
    race.frame(.08);
    strongestDraft=Math.max(strongestDraft,race.state.draft);
  }
  check(strongestDraft>.5&&race.state.draft<=1,'following the rival in its lane builds draft');
  race.input({steer:1});drive(race,()=>race.state.lateral>1.4);
  check(race.state.draft<.15,'leaving the slipstream clears draft');
  race.dispose();
}
console.log(`river-gate-race: ${tally.length} checks passed`);
