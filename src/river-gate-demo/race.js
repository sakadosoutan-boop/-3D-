/* River Gate: player-driven out-and-back riding on the world module's single road. */
var RG_RACE=(function(){
  "use strict";
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const finite=(v,fallback)=>Number.isFinite(v)?v:fallback;
  const approach=(value,target,step)=>value+clamp(target-value,-step,step);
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
      collisions:0,direction:"outbound",rivalDistance:0,lateral:0,heading:0,jumpHeight:0,relaxed:false,
      combo:0,boost:0,draft:0,perfect:0};
    let ctl=controls(),jumpRequested=false,jumpVelocity=0,rivalFinishTime=Infinity;
    const resolvedObstacles=new Set(),cleanPasses=new Map();
    let rivalSpeed=0,rivalLane=0,sprinting=false,spentSprint=false,impact=0;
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
      group.userData.replaySpeed=speed;group.userData.replayJump=jump;
      if(group.userData&&typeof group.userData.animate==="function")
        group.userData.animate(dt,speed,jump,lean,state.time);
      return p;
    }
    function updateRival(dt){
      if(state.rivalDistance<length){
        const progress=state.rivalDistance/length;
        const rhythm=Math.sin(progress*Math.PI*6-.7);
        const closing=clamp((progress-.84)/.16,0,1);
        const pace=(state.relaxed?9.1:11.35)+rhythm*(state.relaxed?.65:1.2)+closing*1.3;
        rivalSpeed=approach(rivalSpeed,pace,dt*(state.relaxed?2.3:2.8));
        const remaining=length-state.rivalDistance;
        state.rivalDistance=Math.min(length,state.rivalDistance+rivalSpeed*dt);
        if(state.rivalDistance>=length)rivalFinishTime=state.time-dt+remaining/rivalSpeed;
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
      rivalLane=lane;
      setPose(rival,lane,yaw,dt,state.rivalDistance>=length?0:rivalSpeed,jump,0,p);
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
      const trailing=6.5+portrait*1.6;
      const behind=sample(state.distance-trailing,behindRoute),forward=forwardAt(behind),right=rightAt(point);
      const lead=8+state.speed*.25,ahead=sample(state.distance+lead,aheadRoute);
      const overStart=Math.max(0,trailing-state.distance),side=state.lateral*.6+(1.9-portrait*.7)*Math.min(1,state.distance/12,(length-state.distance)/14);
      desiredCamera.set(behind.position.x-forward.x*overStart+right.x*side,
        point.position.y+6.2+portrait*3.6,behind.position.z-forward.z*overStart+right.z*side);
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
      const pitchToHorse=Math.atan2(origin.y-point.position.y,range*Math.cos(turn));
      // A lower framing point keeps the player's view ahead of the horse.
      const pitch=pitchToHorse-Math.atan(lens*(.64-.24*portrait));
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
      if(state.draft>.5)return "伊都の後ろで風よけ。息を整えて追い抜こう";
      return sprinting?"駆けている。馬の息にも気を配ろう":"道を見て速度と進路を調整しよう";
    }
    function hud(point){
      if(typeof onHUD!=="function")return;
      onHUD({speed:state.speed,stamina:state.stamina,progress:state.distance/length,time:state.time,
        distance:state.distance,remaining:length-state.distance,rivalGap:state.distance-state.rivalDistance,
        combo:state.combo,boost:state.boost,draft:state.draft,perfect:state.perfect,
        hint:guidance(point||sample(state.distance,oldRoute))});
    }
    function crossObstacles(oldProgress,newProgress,oldLateral,oldHeight){
      const span=newProgress-oldProgress;
      if(span<=0)return;
      const direction=sign();
      for(let i=0;i<obstacles.length;i++){
        if(resolvedObstacles.has(i))continue;
        const ob=obstacles[i],radius=ob.type==="log"?.70:.85;
        const at=direction>0?ob.s:length-ob.s;
        if(newProgress<at-radius||oldProgress>at+radius)continue;
        const along=clamp((at-oldProgress)/span,0,1);
        const lateral=oldLateral+(state.lateral-oldLateral)*along;
        const height=oldHeight+(state.jumpHeight-oldHeight)*along;
        const sideGap=Math.abs(direction*lateral-ob.lateral);
        const clearance=finite(ob.width,1)*.5+.42,requiredHeight=finite(ob.height,.4)+.17;
        if(sideGap<=clearance&&height<=requiredHeight){
          resolvedObstacles.add(i);cleanPasses.delete(i);
          state.collisions++;state.combo=0;state.boost=0;impact=1;
          state.speed*=state.relaxed?.78:.68;
          state.stamina=clamp(state.stamina-.075,0,1);
          setHint(ob.type==="log"?"丸太にぶつかった。立て直して進もう":"岩に当たった。路面を見て進もう",2.5);
          continue;
        }
        if(oldProgress<=at&&newProgress>=at){
          if(sideGap<=clearance&&height>=requiredHeight+.22)cleanPasses.set(i,"jump");
          else if(sideGap>clearance&&sideGap<=clearance+.48&&height<=requiredHeight)cleanPasses.set(i,"dodge");
        }
        if(newProgress>=at+radius){
          resolvedObstacles.add(i);
          const clean=cleanPasses.get(i);
          cleanPasses.delete(i);
          if(!clean)continue;
          state.perfect++;state.combo++;
          state.boost=Math.min(3.6,Math.max(state.boost,1.8)+Math.min(state.combo,3)*.45);
          setHint(clean==="jump"?"鮮やかな跳躍。勢いに乗った！":"間一髪の回避。勢いに乗った！",1.65);
        }
      }
    }
    function finish(finishTime){
      if(state.finished||finishedEmitted)return;
      state.time=finishTime;state.distance=length;state.speed=0;state.active=false;state.finished=true;finishedEmitted=true;
      hud(sample(length,oldRoute));
      if(typeof onFinish==="function")onFinish({time:state.time,collisions:state.collisions,
        rank:state.time<=rivalFinishTime?1:2,direction:state.direction,
        combo:state.combo,perfect:state.perfect});
    }
    function start(options){
      if(disposed)return false;
      const config=options||{};
      state.active=true;state.finished=false;state.paused=false;state.distance=0;state.speed=0;state.stamina=1;
      state.time=0;state.collisions=0;state.direction=config.direction==="return"?"return":"outbound";
      state.rivalDistance=0;state.lateral=0;state.jumpHeight=0;state.relaxed=!!config.relaxed;
      state.combo=0;state.boost=0;state.draft=0;state.perfect=0;
      ctl=controls();jumpRequested=false;jumpVelocity=0;lateralRate=0;
      resolvedObstacles.clear();cleanPasses.clear();rivalFinishTime=Infinity;rivalSpeed=0;rivalLane=0;
      sprinting=false;spentSprint=false;impact=0;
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
      const oldHeight=state.jumpHeight;
      if(jumpRequested&&state.jumpHeight<=0&&state.speed>1&&state.stamina>.08){
        jumpVelocity=5.4;state.stamina-=.08;
      }
      jumpRequested=false;
      if(jumpVelocity||state.jumpHeight){
        state.jumpHeight+=jumpVelocity*dt;jumpVelocity-=12.5*dt;
        if(state.jumpHeight<=0){state.jumpHeight=0;jumpVelocity=0;}
      }
      if(!ctl.sprint)spentSprint=false;
      if(state.stamina<=.06&&sprinting)spentSprint=true;
      sprinting=ctl.sprint&&!spentSprint&&ctl.throttle>.05&&ctl.brake<.1&&state.stamina>(sprinting?.06:.20);
      const gap=state.rivalDistance-state.distance,offset=Math.abs(rivalLane-state.lateral);
      const windbreak=gap>1.8&&gap<11&&state.rivalDistance<length&&state.speed>5&&state.jumpHeight<.2?
        clamp((gap-1.8)/1.5,0,1)*clamp((11-gap)/4,0,1)*clamp(1-offset/1.4,0,1):0;
      state.draft+=(windbreak-state.draft)*(1-Math.exp(-5*dt));
      state.boost=Math.max(0,state.boost-dt);
      impact=Math.max(0,impact-1.4*dt);
      state.stamina=clamp(state.stamina+(sprinting?-.105:(state.relaxed?.060:.044)+state.draft*.025)*dt,0,1);
      const sprintPower=sprinting?clamp((state.stamina-.06)/.22,0,1):0;
      const boostPower=clamp(state.boost/.65,0,1);
      const cap=10.8+3.7*sprintPower+1.45*boostPower+.45*state.draft;
      const acceleration=ctl.throttle*(4+1.2*sprintPower+.55*boostPower)*(1-impact*.55)
        -ctl.brake*9-1.1-state.speed*.08;
      const paceLimit=approach(state.speed,cap,dt*2.5);
      state.speed=Math.max(0,Math.min(state.speed+acceleration*dt,Math.max(cap,paceLimit)));
      const oldProgress=state.distance,oldLateral=state.lateral,travel=state.speed*dt;
      state.distance=Math.min(length,state.distance+travel);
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
      crossObstacles(oldProgress,state.distance,oldLateral,oldHeight);
      horse.userData.breath=1-state.stamina;
      setPose(horse,state.lateral,state.heading,dt,state.speed,state.jumpHeight,
        slope*.32,newPoint);
      updateRival(dt);cameraFollow(newPoint,dt,false);hud(newPoint);
      if(state.distance>=length)finish(state.time-dt+dt*(length-oldProgress)/travel);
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
    function dispose(){if(disposed)return;stop();resolvedObstacles.clear();cleanPasses.clear();disposed=true;}
    return {start,input,frame,pause,stop,dispose,state};
  }
  return {create};
})();
