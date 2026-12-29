/* River Gate: player-driven out-and-back riding on the world module's single road. */
var RG_RACE=(function(){
  "use strict";
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const finite=(v,fallback)=>Number.isFinite(v)?v:fallback;
  const controls=()=>({throttle:0,brake:0,steer:0,jump:false,sprint:false});

  function create({world,camera,onFinish,onHUD}){
    if(!world||!world.horse||!world.rival||typeof world.sampleRoute!=="function"||!camera)
      throw new Error("RG_RACE requires world horses, sampleRoute and camera");
    const length=finite(world.routeLength,0);
    if(length<=0)throw new Error("RG_RACE requires a positive routeLength");
    const horse=world.horse,rival=world.rival,obstacles=world.obstacles||[];
    const state={active:false,finished:false,paused:false,distance:0,speed:0,stamina:1,time:0,
      collisions:0,direction:"outbound",rivalDistance:0,lateral:0,heading:0,jumpHeight:0,relaxed:false};
    let ctl=controls(),jumpRequested=false,jumpVelocity=0,hitObstacles=new Set(),rivalFinishTime=Infinity;
    let hint="",hintUntil=0,finishedEmitted=false,disposed=false;
    const look=new THREE.Vector3(),desiredCamera=new THREE.Vector3(),desiredLook=new THREE.Vector3();
    const routeScratch=()=>({position:new THREE.Vector3(),tangent:new THREE.Vector3(),normal:new THREE.Vector3(),width:0});
    const oldRoute=routeScratch(),newRoute=routeScratch(),rivalRoute=routeScratch(),aheadRoute=routeScratch();

    function sign(){return state.direction==="outbound"?1:-1;}
    function routeS(progress){return sign()>0?progress:length-progress;}
    function sample(progress,out){return world.sampleRoute(clamp(routeS(progress),0,length),out);}
    function forwardAt(point){return {x:point.tangent.x*sign(),z:point.tangent.z*sign()};}
    function rightAt(point){return {x:point.normal.x*sign(),z:point.normal.z*sign()};}
    function setPose(group,lateral,yaw,dt,speed,jump,lean,p){
      const offset=sign()*lateral;
      group.position.set(p.position.x+p.normal.x*offset,p.position.y+jump,p.position.z+p.normal.z*offset);
      group.rotation.y=yaw;
      if(group.userData&&typeof group.userData.animate==="function")
        group.userData.animate(dt,speed,jump,lean,state.time);
      return p;
    }
    function updateRival(dt){
      if(state.rivalDistance<length){
        const pace=state.relaxed?6.6:8.0;
        state.rivalDistance=Math.min(length,state.rivalDistance+pace*dt);
        if(state.rivalDistance>=length&&rivalFinishTime===Infinity)rivalFinishTime=state.time;
      }
      const p=sample(state.rivalDistance,rivalRoute),f=forwardAt(p),r=rightAt(p);
      const baseLane=-Math.min(1.10,p.width*.23),here=routeS(state.rivalDistance),direction=sign();
      const laneLimit=Math.max(0,p.width*.5-.50);
      let lane=baseLane,slope=0,jump=0;
      for(const ob of obstacles){
        if(ob.type!=="rock")continue;
        const delta=(ob.s-here)*direction,center=direction*ob.lateral;
        const clearance=finite(ob.width,1)*.5+.58;
        if(Math.abs(delta)>=9||Math.abs(baseLane-center)>=clearance)continue;
        const left=center-clearance,right=center+clearance;
        const target=left>=-laneLimit&&(right>laneLimit||baseLane-left<=right-baseLane)?left:right;
        const shift=clamp(target,-laneLimit,laneLimit)-baseLane;
        const approach=clamp((Math.abs(delta)-1.55)/(9-1.55),0,1);
        lane+=shift*(1+Math.cos(Math.PI*approach))*.5;
        slope+=shift*Math.PI/(2*(9-1.55))*Math.sin(Math.PI*approach)*Math.sign(delta);
      }
      lane=clamp(lane,-laneLimit,laneLimit);
      for(const ob of obstacles){
        if(ob.type!=="log")continue;
        const delta=Math.abs(ob.s-here);
        if(delta>=3.4||Math.abs(direction*lane-ob.lateral)>=finite(ob.width,1)*.5+.58)continue;
        const approach=clamp((delta-1.25)/(3.4-1.25),0,1);
        jump=Math.max(jump,(finite(ob.height,.4)+.45)*(1+Math.cos(Math.PI*approach))*.5);
      }
      const yaw=Math.atan2(f.x+r.x*slope,f.z+r.z*slope);
      setPose(rival,lane,yaw,dt,state.rivalDistance>=length?0:state.relaxed?6.6:8.0,jump,0,p);
    }
    function cameraFollow(dt,immediate){
      const headingX=Math.sin(state.heading),headingZ=Math.cos(state.heading);
      const portrait=camera.aspect<.85, trailing=portrait?8:6.4;
      desiredCamera.set(horse.position.x-headingX*trailing,horse.position.y+(portrait?5.5:4.1),horse.position.z-headingZ*trailing);
      desiredLook.set(horse.position.x+headingX*8,horse.position.y+1.45,horse.position.z+headingZ*8);
      if(immediate){camera.position.copy(desiredCamera);look.copy(desiredLook);}
      else{const follow=1-Math.exp(-4.5*dt),aim=1-Math.exp(-6*dt);
        camera.position.lerp(desiredCamera,follow);
        look.lerp(desiredLook,aim);}
      camera.lookAt(look);
    }
    function setHint(text,seconds){hint=text;hintUntil=state.time+seconds;}
    function guidance(point){
      if(state.time<hintUntil)return hint;
      const shoulder=point.width*.36;
      if(Math.abs(state.lateral)>shoulder)return "路肩に寄っている。内側へ操舵して速度を戻そう";
      if(state.stamina<.22)return "馬の息が荒い。駆けるのをやめて回復しよう";
      const here=routeS(state.distance),direction=sign();
      let next=null,nearest=Infinity;
      for(const obstacle of obstacles){
        const ahead=(obstacle.s-here)*direction;
        if(ahead>0&&ahead<nearest){nearest=ahead;next=obstacle;}
      }
      if(next&&nearest<15)return next.type==="log"?"丸太が近い。左右に避けるか跳ぼう":"岩が近い。道の空いた側へ操舵しよう";
      const ahead=sample(Math.min(length,state.distance+16),aheadRoute),right=rightAt(point);
      const bend=ahead.tangent.x*direction*right.x+ahead.tangent.z*direction*right.z;
      if(bend>.10)return "右へ曲がる道。舵を合わせよう";
      if(bend<-.10)return "左へ曲がる道。舵を合わせよう";
      if(state.speed<.5)return "加速して出発。舵で道の中央を保とう";
      return ctl.sprint&&state.stamina>.15?"駆けている。馬の息にも気を配ろう":"道を見て速度と進路を調整しよう";
    }
    function hud(point){
      if(typeof onHUD!=="function")return;
      onHUD({speed:state.speed,stamina:state.stamina,progress:state.distance/length,time:state.time,
        distance:state.distance,remaining:length-state.distance,rivalGap:state.distance-state.rivalDistance,
        hint:guidance(point||sample(state.distance,oldRoute))});
    }
    function collide(oldProgress,newProgress,oldLateral,newLateral){
      const oldS=routeS(oldProgress),newS=routeS(newProgress),span=Math.abs(newS-oldS);
      for(let i=0;i<obstacles.length;i++){
        if(hitObstacles.has(i))continue;
        const ob=obstacles[i],radius=ob.type==="log"?.70:.85;
        if(ob.s<Math.min(oldS,newS)-radius||ob.s>Math.max(oldS,newS)+radius)continue;
        const along=span>1e-5?clamp(Math.abs(ob.s-oldS)/span,0,1):0;
        const lateral=oldLateral+(newLateral-oldLateral)*along;
        const sideGap=Math.abs(sign()*lateral-ob.lateral);
        if(sideGap>finite(ob.width,1)*.5+.42)continue;
        if(state.jumpHeight>finite(ob.height,.4)+.17)continue;
        hitObstacles.add(i);state.collisions++;state.speed*=state.relaxed?.58:.43;
        state.stamina=clamp(state.stamina-.075,0,1);
        setHint(ob.type==="log"?"丸太にぶつかった。立て直して進もう":"岩に当たった。路面を見て進もう",2.5);
      }
    }
    function finish(){
      if(state.finished||finishedEmitted)return;
      state.distance=length;state.speed=0;state.active=false;state.finished=true;finishedEmitted=true;
      hud(sample(length,oldRoute));
      if(typeof onFinish==="function")onFinish({time:state.time,collisions:state.collisions,
        rank:state.time<=rivalFinishTime?1:2,direction:state.direction});
    }
    function start(options){
      if(disposed)return false;
      const config=options||{};
      state.active=true;state.finished=false;state.paused=false;state.distance=0;state.speed=0;state.stamina=1;
      state.time=0;state.collisions=0;state.direction=config.direction==="return"?"return":"outbound";
      state.rivalDistance=0;state.lateral=0;state.jumpHeight=0;state.relaxed=!!config.relaxed;
      ctl=controls();jumpRequested=false;jumpVelocity=0;hitObstacles.clear();rivalFinishTime=Infinity;
      finishedEmitted=false;hint="";hintUntil=0;
      const p=sample(0,oldRoute),f=forwardAt(p);state.heading=Math.atan2(f.x,f.z);
      horse.visible=true;rival.visible=true;horse.userData.breath=0;
      setPose(horse,0,state.heading,0,0,0,0,p);updateRival(0);cameraFollow(0,true);hud(p);
      return true;
    }
    function input(next){
      if(!state.active||state.paused||!next)return;
      for(const name of ["throttle","brake","steer"])
        if(Object.prototype.hasOwnProperty.call(next,name))ctl[name]=clamp(finite(next[name],0),name==="steer"?-1:0,1);
      if(Object.prototype.hasOwnProperty.call(next,"sprint"))ctl.sprint=!!next.sprint;
      if(Object.prototype.hasOwnProperty.call(next,"jump")){
        if(next.jump&&!ctl.jump)jumpRequested=true;
        ctl.jump=!!next.jump;
      }
    }
    function frame(dt){
      if(!state.active||state.paused||disposed)return;
      dt=clamp(finite(dt,0),0,.08);if(dt<=0)return;
      state.time+=dt;
      if(jumpRequested&&state.jumpHeight<=0&&state.speed>1&&state.stamina>.08){
        jumpVelocity=5.4;state.stamina-=.08;
      }
      jumpRequested=false;
      if(jumpVelocity||state.jumpHeight){
        state.jumpHeight+=jumpVelocity*dt;jumpVelocity-=12.5*dt;
        if(state.jumpHeight<=0){state.jumpHeight=0;jumpVelocity=0;}
      }
      const sprinting=ctl.sprint&&ctl.throttle>.05&&state.stamina>.06;
      state.stamina=clamp(state.stamina+(sprinting?-.105:state.relaxed?.060:.044)*dt,0,1);
      const cap=sprinting?14.5:10.8;
      state.speed=clamp(state.speed+(ctl.throttle*(sprinting?5.2:4.0)-ctl.brake*9.0-1.1-state.speed*.08)*dt,0,cap);
      state.heading-=ctl.steer*(.50+.75*clamp(state.speed/10,0,1))*dt;
      const oldProgress=state.distance,oldLateral=state.lateral,point=sample(oldProgress,oldRoute),f=forwardAt(point),r=rightAt(point);
      // Keep the road ahead even after a long press or a sharp bend at the bridge.
      const roadYaw=Math.atan2(f.x,f.z),delta=state.heading-roadYaw;
      let offset=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-.68,.68);
      if(!ctl.steer&&(state.relaxed||Math.abs(state.lateral)>point.width*.35)){
        offset+=(-state.lateral*.13-offset)*(1-Math.exp(-dt*3));
      }
      state.heading=roadYaw+offset;
      const headingX=Math.sin(state.heading),headingZ=Math.cos(state.heading);
      const along=Math.max(0,headingX*f.x+headingZ*f.z),across=headingX*r.x+headingZ*r.z;
      state.distance=Math.min(length,state.distance+state.speed*along*dt);
      state.lateral+=state.speed*across*dt;
      const newPoint=sample(state.distance,newRoute),half=finite(newPoint.width,5)*.5;
      state.lateral=clamp(state.lateral,-half-.55,half+.55);
      const excess=Math.max(0,Math.abs(state.lateral)-half*.72);
      if(excess>0)state.speed=Math.min(state.speed,Math.max(2.4,8.1-excess*4.4));
      collide(oldProgress,state.distance,oldLateral,state.lateral);
      horse.userData.breath=1-state.stamina;
      setPose(horse,state.lateral,state.heading,dt,state.speed,state.jumpHeight,
        clamp(ctl.steer*.13+across*.06,-.20,.20),newPoint);
      updateRival(dt);cameraFollow(dt,false);hud(newPoint);
      if(state.distance>=length)finish();
    }
    function pause(on){
      if(!state.active)return;
      state.paused=!!on;
      if(on){ctl=controls();jumpRequested=false;}
    }
    function stop(){
      state.active=false;state.paused=false;ctl=controls();jumpRequested=false;
      horse.visible=false;rival.visible=false;
    }
    function dispose(){if(disposed)return;stop();hitObstacles.clear();disposed=true;}
    return {start,input,frame,pause,stop,dispose,state};
  }
  return {create};
})();
