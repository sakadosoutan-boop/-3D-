/* River Gate: player-driven out-and-back riding on the world module's single road. */
var RG_RACE=(function(){
  "use strict";
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const finite=(v,fallback)=>Number.isFinite(v)?v:fallback;
  const controls=()=>({throttle:0,brake:0,steer:0,jump:false,sprint:false});
  const halfWidth=point=>finite(point.width,5.6)*.5;
  const laneLimit=point=>halfWidth(point)+(point.width<4?-.55:.55);

  function create({world,camera,onFinish,onHUD}){
    if(!world||!world.horse||!world.rival||typeof world.sampleRoute!=="function"||!camera)
      throw new Error("RG_RACE requires world horses, sampleRoute and camera");
    const length=finite(world.routeLength,0);
    if(length<=0)throw new Error("RG_RACE requires a positive routeLength");
    const horse=world.horse,rival=world.rival,obstacles=world.obstacles||[];
    const state={active:false,finished:false,paused:false,distance:0,speed:0,stamina:1,time:0,
      collisions:0,direction:"outbound",rivalDistance:0,lateral:0,heading:0,jumpHeight:0,relaxed:false};
    let ctl=controls(),jumpRequested=false,jumpVelocity=0,hitObstacles=new Set(),rivalFinishTime=Infinity;
    let hint="",hintUntil=0,finishedEmitted=false,disposed=false,lateralRate=0;
    const look=new THREE.Vector3(),desiredCamera=new THREE.Vector3(),leadOffset=new THREE.Vector3(),desiredLead=new THREE.Vector3();
    const routeScratch=()=>({position:new THREE.Vector3(),tangent:new THREE.Vector3(),normal:new THREE.Vector3(),width:0});
    const oldRoute=routeScratch(),newRoute=routeScratch(),rivalRoute=routeScratch(),aheadRoute=routeScratch(),behindRoute=routeScratch();
    const gate=world.root?.getObjectByName("gate"),overhead=[];
    const sightRay=gate&&new THREE.Ray(),sightHit=gate&&new THREE.Vector3();
    if(gate){
      gate.updateWorldMatrix(true,true);
      for(const name of ["roof","gate-lintel"]){
        const object=gate.getObjectByName(name);
        if(object)overhead.push({object,bounds:new THREE.Box3().setFromObject(object),visible:object.visible});
      }
    }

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
    function blocksView(bounds,target){
      const origin=camera.position;
      sightRay.direction.set(target.x-origin.x,target.y+.3-origin.y,target.z-origin.z);
      const distance=sightRay.direction.length();
      sightRay.origin.copy(origin);
      sightRay.direction.divideScalar(distance);
      return !!sightRay.intersectBox(bounds,sightHit)&&sightHit.distanceToSquared(origin)<distance*distance;
    }
    function cameraFollow(point,dt,immediate){
      const aspect=finite(camera.aspect,1.6),portrait=1-clamp((aspect-.75)/.4,0,1);
      const trailing=7+portrait;
      const behind=sample(state.distance-trailing,behindRoute),forward=forwardAt(behind),right=rightAt(point);
      const lead=8+state.speed*.25,ahead=sample(state.distance+lead,aheadRoute);
      const overStart=Math.max(0,trailing-state.distance),side=state.lateral*.6;
      desiredCamera.set(behind.position.x-forward.x*overStart+right.x*side,
        point.position.y+9.5+portrait*2.5,behind.position.z-forward.z*overStart+right.z*side);
      const overFinish=Math.max(0,state.distance+lead-length),endForward=forwardAt(ahead);
      desiredLead.set((ahead.position.x+endForward.x*overFinish-point.position.x)*.65,0,
        (ahead.position.z+endForward.z*overFinish-point.position.z)*.65);
      if(immediate){camera.position.copy(desiredCamera);leadOffset.copy(desiredLead);}
      else{
        camera.position.lerp(desiredCamera,1-Math.exp(-9*dt));
        leadOffset.lerp(desiredLead,1-Math.exp(-9*dt));
      }

      // Preview the bend while keeping the horse in frame on narrow screens.
      const origin=camera.position,hooves=horse.position;
      const dx=hooves.x-origin.x,dz=hooves.z-origin.z,range=Math.hypot(dx,dz);
      const angle=Math.atan2(dx,dz);
      const aimAhead=leadOffset.x*Math.sin(angle)+leadOffset.z*Math.cos(angle);
      const aimAcross=leadOffset.x*Math.cos(angle)-leadOffset.z*Math.sin(angle);
      const lens=Math.tan(finite(camera.fov,55)*Math.PI/360);
      const yawLimit=Math.atan(lens*aspect*.46);
      const turn=clamp(Math.atan2(aimAcross,Math.max(1,range+aimAhead)),-yawLimit,yawLimit);
      const pitchToHorse=Math.atan2(origin.y-hooves.y,range*Math.cos(turn));
      // A lower framing point keeps the player's view ahead of the horse.
      const pitch=pitchToHorse-Math.atan(lens*(.70-.30*portrait));
      const aimRange=range+Math.max(5,aimAhead);
      look.set(origin.x+Math.sin(angle+turn)*aimRange,origin.y-Math.tan(pitch)*aimRange,
        origin.z+Math.cos(angle+turn)*aimRange);
      camera.lookAt(look);
      if(overhead.length){
        const nearRoad=sample(state.distance+4,aheadRoute).position;
        for(const {object,bounds,visible} of overhead)
          object.visible=visible&&!blocksView(bounds,hooves)&&!blocksView(bounds,nearRoad);
      }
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
      if(state.speed<.5)return "加速して出発。左右で走る位置を変えよう";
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
      ctl=controls();jumpRequested=false;jumpVelocity=0;lateralRate=0;hitObstacles.clear();rivalFinishTime=Infinity;
      finishedEmitted=false;hint="";hintUntil=0;
      const p=sample(0,oldRoute),f=forwardAt(p);state.heading=Math.atan2(f.x,f.z);
      horse.visible=true;rival.visible=true;horse.userData.breath=0;
      setPose(horse,0,state.heading,0,0,0,0,p);updateRival(0);cameraFollow(p,0,true);hud(p);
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
      const oldProgress=state.distance,oldLateral=state.lateral;
      state.distance=Math.min(length,state.distance+state.speed*dt);
      const newPoint=sample(state.distance,newRoute),half=halfWidth(newPoint),limit=laneLimit(newPoint);
      // Begin easing inward before the road narrows to the bridge deck.
      let targetLimit=limit;
      for(let ahead=2;ahead<=6;ahead+=2){
        sample(state.distance+ahead,aheadRoute);
        targetLimit=Math.min(targetLimit,laneLimit(aheadRoute)+ahead*.30);
      }
      const targetLane=clamp(oldLateral+ctl.steer*1.25,-targetLimit,targetLimit);
      const grip=clamp(state.speed/4,0,1);
      const targetRate=(targetLane-oldLateral)*2.8*grip;
      lateralRate+=(targetRate-lateralRate)*(1-Math.exp(-dt*12));
      const lateral=oldLateral+lateralRate*grip*dt;
      state.lateral=clamp(lateral,-limit,limit);
      if(state.lateral!==lateral)lateralRate=0;
      const along=state.distance-oldProgress,across=state.lateral-oldLateral;
      const slope=along>0?clamp(across/along,-.48,.48):0;
      const f=forwardAt(newPoint),r=rightAt(newPoint);
      state.heading=Math.atan2(f.x+r.x*slope,f.z+r.z*slope);
      const excess=Math.max(0,Math.abs(state.lateral)-half*.72);
      if(excess>0)state.speed=Math.min(state.speed,Math.max(2.4,8.1-excess*4.4));
      collide(oldProgress,state.distance,oldLateral,state.lateral);
      horse.userData.breath=1-state.stamina;
      setPose(horse,state.lateral,state.heading,dt,state.speed,state.jumpHeight,
        slope*.32,newPoint);
      updateRival(dt);cameraFollow(newPoint,dt,false);hud(newPoint);
      if(state.distance>=length)finish();
    }
    function pause(on){
      if(!state.active)return;
      state.paused=!!on;
      if(on){ctl=controls();jumpRequested=false;lateralRate=0;}
    }
    function stop(){
      state.active=false;state.paused=false;ctl=controls();jumpRequested=false;
      horse.visible=false;rival.visible=false;
      for(const {object,visible} of overhead)object.visible=visible;
    }
    function dispose(){if(disposed)return;stop();hitObstacles.clear();disposed=true;}
    return {start,input,frame,pause,stop,dispose,state};
  }
  return {create};
})();
