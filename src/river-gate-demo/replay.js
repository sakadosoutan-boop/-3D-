/* Last ride, sampled in simulation time. A bounded ring also handles long stops. */
var RG_REPLAY={create(world,camera){
  const stride=15,size=5400,frames=new Float32Array(size*stride);
  const horses=[world.horse,world.rival],point=new THREE.Vector3(),eye=new THREE.Vector3();
  const state={speed:0,collisions:0,direction:'outbound',distance:0,finished:false};
  let head=0,count=0,t=0,from=0,last=-1,index=0,first=false;
  function at(i){return ((head-count+size+i)%size)*stride;}
  function reset(){head=count=0;last=-1;}
  function record(s){
    if(s.time-last<1/45&&!s.finished)return;
    let a=head*stride;frames[a++]=s.time;frames[a++]=s.distance;frames[a++]=s.speed;
    for(const h of horses){
      const p=h.position;
      frames[a++]=p.x;frames[a++]=p.y;frames[a++]=p.z;frames[a++]=h.rotation.y;
      frames[a++]=h.userData.replaySpeed;frames[a++]=h.userData.replayJump;
    }
    state.direction=s.direction;last=s.time;head=(head+1)%size;count=Math.min(size,count+1);
  }
  function start(){index=0;t=from=frames[at(0)];first=true;world.show("ride");}
  function play(dt){
    t+=dt;
    if(t>=last)return false;
    while(index<count-2&&frames[at(index+1)]<=t)index++;
    const i=at(index),j=at(index+1),f=Math.min(1,(t-frames[i])/(frames[j]-frames[i]||1));
    const mix=k=>frames[i+k]+(frames[j+k]-frames[i+k])*f;
    state.speed=mix(2);state.distance=mix(1);
    let n=3;
    for(const h of horses){
      h.position.set(mix(n),mix(n+1),mix(n+2));
      const a=frames[i+n+3],delta=frames[j+n+3]-a;
      h.rotation.y=a+Math.atan2(Math.sin(delta),Math.cos(delta))*f;
      h.userData.animate(first?0:dt,mix(n+4),mix(n+5),0,t);n+=6;
    }
    const horse=horses[0],nearGate=horse.position.z<34;
    const wide=camera.aspect>.85,dist=wide?5.2:8.9;
    const dir=horse.rotation.y,angle=nearGate?-.38:1.36+.27*Math.cos((t-from)*.48);
    eye.set(Math.sin(dir+angle)*dist,nearGate?7:wide?2.05:2.8,Math.cos(dir+angle)*dist).add(horse.position);
    point.copy(horse.position);point.y+=1.45;
    camera.position.lerp(eye,first?1:1-Math.exp(-dt*9));
    camera.lookAt(point);first=false;return true;
  }
  return {reset,record,start,play,state,get available(){return count>3;},get elapsed(){return t-from;}};
}};
