/* CPU checks with the real offline Three r128, no WebGL/browser or production debug globals. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),main=fs.readFileSync(path.join(root,'寝殿造り3D探訪_統合版.html'),'utf8');
const vendor=main.match(/<script>([\s\S]*?)<\/script>/)[1];
assert(vendor.includes('Three.js r128 embedded'));
const context={console};vm.createContext(context);vm.runInContext(vendor,context);vm.runInContext(fs.readFileSync(path.join(root,'src/river-gate-demo/world.js'),'utf8'),context);
const T=context.THREE,scene=new T.Scene(),world=context.RG_WORLD.create(scene),checks=[];
function check(value,name){assert.ok(value,name);checks.push(name);}
check(T.REVISION==='128','real Three r128');
check(world.routeLength>350&&world.routeLength<440,'route length');
let count=0,bad=0,meshes=0;const geometrySet=new Set(),materialSet=new Set();
world.root.updateMatrixWorld(true);world.root.traverse(o=>{count++;if(!o.isMesh)return;meshes++;geometrySet.add(o.geometry);materialSet.add(o.material);for(const attr of Object.values(o.geometry.attributes))for(const v of attr.array)if(!Number.isFinite(v))bad++;if(o.instanceMatrix)for(const v of o.instanceMatrix.array)if(!Number.isFinite(v))bad++;for(const v of o.matrixWorld.elements)if(!Number.isFinite(v))bad++;});
check(bad===0,'every geometry attribute / instance / world transform finite');
check(meshes<850,'static scenery batching bounds draw objects');
const out={position:new T.Vector3(),tangent:new T.Vector3(),normal:new T.Vector3(),width:0},pos=out.position,tangent=out.tangent,normal=out.normal;let last=null,maxStep=0;
for(let i=0;i<=500;i++){const s=world.sampleRoute(world.routeLength*i/500,out);assert.equal(s,out);assert.equal(s.position,pos);assert.equal(s.tangent,tangent);assert.equal(s.normal,normal);assert.ok(Math.abs(s.tangent.length()-1)<1e-6);assert.ok(Math.abs(s.normal.dot(s.tangent))<1e-6);assert.ok(s.width>=3.8);assert.ok(s.normal.x===-s.tangent.z);if(last)maxStep=Math.max(maxStep,s.position.distanceTo(last));last=s.position.clone();}
check(maxStep<1.2,'route continuous and output reused');
let bridgeSamples=0;for(let s=0;s<world.routeLength;s+=.15){const p=world.sampleRoute(s,out);if(p.position.z>19&&p.position.z<27){bridgeSamples++;assert.ok(Math.abs(p.position.x-11)<.45,'bridge centerline remains inside rails');assert.ok(Math.abs(p.position.y-.27)<.001,'hooves meet bridge deck');assert.equal(p.width,3.8);}}
check(bridgeSamples>40,'bridge route remains centered at deck height');
const finish=world.sampleRoute(world.routeLength);check(finish.position.distanceTo(new T.Vector3(0,0,15))<.001,'route ends outside gate');
check(world.obstacles.length===4&&world.obstacles.every(o=>o.s>0&&o.s<world.routeLength&&o.width>0),'four reachable obstacles');
const clues=Object.assign({},world.root.userData.clues),clueGeometries={};Object.entries(clues).forEach(([k,v])=>clueGeometries[k]=v.isMesh?v.geometry:v.children[0].geometry);
for(const era of ['future','saved','past']){world.setEra(era);check(world.root.userData.era===era,era+' published');for(const k of Object.keys(clues)){assert.equal(world.root.userData.clues[k],clues[k]);assert.equal(clues[k].isMesh?clues[k].geometry:clues[k].children[0].geometry,clueGeometries[k]);}}
check(true,'all three clue objects and geometry retained across eras');
world.show('estate');check(!world.horse.visible&&!world.rival.visible,'investigation hides race actors');world.show('ride');check(world.horse.visible&&world.rival.visible,'ride restores actors');
world.show('defense');world.updateDefense({units:{gate:2,bridge:2,yard:2},gateOpen:false,progress:0,evacuationProgress:0,round:1,phase:'plan'});world.tick(1,1);
const civilians=Array.from({length:6},(_,i)=>world.root.getObjectByName('civilian-'+i)),doors=[];world.root.traverse(o=>{if(o.name==='hinged-gate')doors.push(o);});
check(civilians.every(c=>c.visible&&c.position.z<12),'six people start inside gate');check(doors.every(d=>Math.abs(d.rotation.y)<.001),'gate closed');
const courier=world.root.getObjectByName('ito-returning');
let crossings=0;
for(let i=0;i<=100;i++){
  world.updateDefense({units:{gate:2,bridge:2,yard:2},round:1,phase:'run',progress:i/100,gateOpen:true,evacuationProgress:i/50});
  world.tick(.016,i*.016);
  for(const actor of [courier,...civilians.slice(0,2)]){
    const {x,y,z}=actor.position;
    if(z>19&&z<27){assert.ok(Math.abs(x-11)<1.7&&Math.abs(y-.27)<.01);crossings++;}
  }
}
check(crossings>10,'courier and villagers cross on the bridge deck');
world.updateDefense({units:{gate:1,bridge:2,yard:3},gateOpen:true,progress:1,evacuationProgress:6,evacuated:6,retreatReady:true,round:3,phase:'result',messengerReturned:true});world.tick(1,2);
check(civilians.every(c=>c.position.z>=32),'all six leave through bridge route');check(doors.every(d=>Math.abs(d.rotation.y)>1),'hinged gate opens');
for(const actor of [world.horse,world.rival]){const p=actor.position.clone();actor.userData.breath=1;actor.userData.animate(.016,8,.3,.5,10);assert.ok(actor.position.equals(p));assert.ok(actor.userData.parts.head.parent===actor.userData.parts.neck);}
check(true,'horse local animation preserves race root / attached head');
const racer=world.horse,rig=racer.userData.parts;
const hooves=rig.legs.map(leg=>leg.getObjectByName('hoof-pivot'));
const hoofPositions=hooves.map(()=>new T.Vector3());
const savedPosition=racer.position.clone(),savedRotation=racer.rotation.clone();
const strideStep=1/120,ground=.031;
function resetStride(){
  racer.position.set(0,0,0);
  racer.rotation.set(0,0,0);
  racer.userData.animate(0,0,0,0,0);
}
function strideAt(speed){
  resetStride();
  const contacts=[],contactFrames=new Map();
  let supportingFrames=0,flightFrames=0,maxLift=0,wraps=0,previousStride=0;
  let frame=1;
  racer.userData.onHoof=(leg,pace)=>{
    assert.equal(pace,speed);
    if(frame<=180)return;
    contacts.push(leg);
    if(!contactFrames.has(frame))contactFrames.set(frame,[]);
    contactFrames.get(frame).push(leg);
  };
  for(;frame<=600;frame++){
    racer.position.z=frame*strideStep*speed;
    racer.userData.animate(strideStep,speed,0,0,frame*strideStep);
    let supporting=0;
    const stride=racer.userData.stride;
    assert.ok(stride>=0&&stride<1);
    if(frame>180&&stride<previousStride)wraps++;
    previousStride=stride;
    for(let i=0;i<hooves.length;i++){
      const previous=hoofPositions[i],{x,y,z}=previous,p=hooves[i].getWorldPosition(previous);
      assert.ok(Number.isFinite(p.x+p.y+p.z));
      if(frame<=180)continue;
      maxLift=Math.max(maxLift,p.y-ground);
      if(Math.abs(p.y-ground)<.00001){
        if(Math.abs(y-ground)<.00001)assert.ok(Math.hypot(p.x-x,p.z-z)<.001,'supporting hoof stays planted');
        supporting++;
      }
    }
    if(frame>180){
      supportingFrames+=supporting;
      if(!supporting)flightFrames++;
    }
  }
  delete racer.userData.onHoof;
  assert.ok(wraps>=3&&supportingFrames>150);
  assert.equal(new Set(contacts).size,4);
  return {contacts,contactFrames,flightFrames,maxLift};
}
function followsOrder(contacts,order){
  const first=order.indexOf(contacts[0]);
  return contacts.every((leg,i)=>leg===order[(i+first)%order.length]);
}
const walking=strideAt(1.6),trotting=strideAt(5),galloping=strideAt(14.5);
check(followsOrder(walking.contacts,[0,3,1,2])&&walking.flightFrames===0,'walk has four ordered footfalls and continuous support');
check([...trotting.contactFrames.values()].every((pair,i,pairs)=>pair.length===2&&
  ((pair[0]===0&&pair[1]===3)||(pair[0]===1&&pair[1]===2))&&
  (i===0||pairs[i-1][0]!==pair[0])),'trot alternates diagonal pairs');
check(followsOrder(galloping.contacts,[0,1,3,2])&&galloping.flightFrames>60&&galloping.maxLift>.60,
  'gallop drives from hind hoof through staggered fore footfalls and suspension');
check(true,'all four supporting hooves stay within 1 mm in steady gait');
resetStride();
let verticalSpeed=5.4,height=0,previousHeight=0,prelandingBodyY=0,tuckedFrames=0,landed=false;
const landingContacts=[];
racer.userData.onHoof=leg=>landingContacts.push(leg);
for(let frame=1;frame<=360;frame++){
  landingContacts.length=0;
  racer.position.set(0,height,frame*strideStep*9);
  racer.userData.animate(strideStep,9,height,0,frame*strideStep);
  if(height>.65){
    tuckedFrames++;
    for(const hoof of hooves)assert.ok(hoof.getWorldPosition(new T.Vector3()).y>height+.10);
    assert.equal(landingContacts.length,0,'jump has no midair footfalls');
  }
  if(previousHeight>0&&height===0){
    assert.ok(landingContacts.length>0&&landingContacts.every(leg=>leg>=2),'fore hooves contact on landing');
    assert.ok(rig.body.position.y<prelandingBodyY-.015,'the horse compresses on landing');
    landed=true;
    break;
  }
  previousHeight=height;
  prelandingBodyY=rig.body.position.y;
  if(frame>=240){
    height=Math.max(0,height+verticalSpeed*strideStep);
    verticalSpeed-=12.5*strideStep;
  }
}
check(tuckedFrames>20&&landed,'jump tucks four hooves and returns through a loaded foreleg landing');
delete racer.userData.onHoof;
racer.position.copy(savedPosition);
racer.rotation.copy(savedRotation);
for(let i=0;i<12;i++){world.setEra(i%2?'future':'past');world.show(i%2?'estate':'ride');world.tick(.016,i);}
let after=0;world.root.traverse(()=>after++);check(after===count,'era/show/reset do not grow scene');
const camera=new T.PerspectiveCamera();for(const focus of ['estate','pillar','well','cord','defense','ending']){world.focusCamera(camera,focus);assert.ok(camera.matrixWorld.elements.every(Number.isFinite));}check(true,'six camera compositions finite');
let disposedGeometry=0,disposedMaterial=0;geometrySet.forEach(g=>g.addEventListener('dispose',()=>disposedGeometry++));materialSet.forEach(m=>m.addEventListener('dispose',()=>disposedMaterial++));world.dispose();world.dispose();
check(scene.children.length===0&&disposedGeometry===geometrySet.size&&disposedMaterial===materialSet.size,'idempotent disposal removes scene and releases resources once');
console.log('river-gate world: '+checks.length+' checks passed; '+Math.round(world.routeLength)+' m; '+meshes+' draw objects, '+geometrySet.size+' geometries');
