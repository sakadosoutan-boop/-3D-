/* Reuse the same dust pool, shadows and short synthesized hoof samples on both legs. */
var RG_TRACK_FX={create({scene,world,camera}){
  const root=new THREE.Group(),T=THREE;
  scene.add(root);
  const sky=new T.Mesh(new T.SphereGeometry(320,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;
    void main(){
      vec3 d=normalize(v);
      float up=smoothstep(-.04,.56,d.y);
      vec3 c=mix(vec3(.92,.86,.70),vec3(.14,.45,.67),up);
      float sun=max(dot(d,normalize(vec3(-.65,.32,.7))),0.);
      c+=vec3(1.,.78,.4)*(.41*pow(sun,10.)+1.6*pow(sun,620.));
      gl_FragColor=vec4(c,1.);
      #include <encodings_fragment>
    }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-100;root.add(sky);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#fff');g.addColorStop(.54,'#ffffff94');g.addColorStop(1,'#ffffff00');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(canvas),plane=new T.PlaneGeometry(1,1);
  const horses=[world.horse,world.rival],shadows=horses.map(()=>{
    const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map,color:0x241a15,transparent:true,depthWrite:false}));
    mesh.rotation.order='YXZ';mesh.rotation.x=-Math.PI/2;root.add(mesh);return mesh;
  });
  const count=48,particles=Array.from({length:count},()=>({life:0,x:0,y:0,z:0,dx:0,dz:0}));
  const dust=new T.InstancedMesh(plane,new T.MeshBasicMaterial({map,color:0xe9ce9c,transparent:true,opacity:.45,depthWrite:false}),count);
  dust.frustumCulled=false;root.add(dust);
  const temp=new T.Object3D(),pos=new T.Vector3();
  let next=0,audio,bus,wind,clips=[],muted=false,prev=0;
  function unlock(){
    if(muted)return;
    if(audio){if(audio.state==='suspended')audio.resume().catch(()=>{});return;}
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
    try{
      audio=new Audio();bus=audio.createGain();bus.gain.value=.64;bus.connect(audio.destination);
      const sr=audio.sampleRate;
      for(let k=0;k<4;k++){
        const clip=audio.createBuffer(1,Math.floor(sr*.19),sr),a=clip.getChannelData(0);
        let noise=0;
        for(let i=0;i<a.length;i++){
          const t=i/sr;
          noise=.64*noise+.36*(Math.random()*2-1);
          const thud=Math.sin(6.283*(87+11*k+48*Math.exp(-t*75))*t)*Math.exp(-t*31);
          const clack=Math.sin(6.283*(380+k*42)*t)*Math.exp(-t*110);
          a[i]=Math.min(1,t*1600)*(.44*thud+.26*clack+noise*Math.exp(-t*42)*.82);
        }
        clips.push(clip);
      }
      const breeze=audio.createBuffer(1,sr*2,sr),samples=breeze.getChannelData(0);
      let low=0;for(let i=0;i<samples.length;i++){low=.965*low+.035*(Math.random()*2-1);samples[i]=low;}
      const stream=audio.createBufferSource();stream.buffer=breeze;stream.loop=true;
      wind=audio.createGain();wind.gain.value=0;stream.connect(wind);wind.connect(bus);stream.start();
    }catch{muted=true;}
  }
  function quiet(){if(wind)wind.gain.setTargetAtTime(0,audio.currentTime,.025);}
  function sound(k,vol,wood){
    if(!audio||muted||!clips[k])return;
    const voice=audio.createBufferSource(),gain=audio.createGain();
    voice.buffer=clips[k];voice.playbackRate.value=(wood?1.39:1)*(.96+Math.random()*.08);
    gain.gain.value=vol;voice.connect(gain);gain.connect(bus);voice.start();
  }
  horses.forEach((h,j)=>{
    h.userData.onHoof=(leg,speed,anchor)=>{
      if(speed<.4||!root.visible)return;
      const gap=j?h.position.distanceTo(world.horse.position):0;
      if(gap>32)return;
      const wood=Math.abs(h.position.x-11)<2.4&&h.position.z>18&&h.position.z<28;
      sound(leg%4,(j?.23/(1+gap*.22):.64)*Math.min(1,speed*.23),wood);
      if(wood||reduced||speed<3)return;
      pos.copy(anchor||h.position);
      for(let n=0;n<3;n++){
        const p=particles[next++%count];p.life=.55+Math.random()*.23;
        p.x=pos.x;p.y=pos.y+.09;p.z=pos.z;p.dx=(Math.random()-.5)*1.1;p.dz=(Math.random()-.5)*1.1;
      }
    };
  });
  function tick(dt,s){
    sky.position.copy(camera.position);
    if(wind)wind.gain.setTargetAtTime(muted?0:s.speed*.014,audio.currentTime,.13);
    for(let j=0;j<2;j++){
      const h=horses[j],m=shadows[j],p=h.position;m.visible=h.visible;
      const ground=Math.abs(p.x-11)<2.6&&p.z>18&&p.z<28?.286:.046;
      m.position.set(p.x+.14,ground,p.z-.08);m.rotation.y=h.rotation.y;
      m.scale.set(2.1,3.65,1);m.material.opacity=.56/(1+Math.max(0,p.y-ground)*1.6);
    }
    temp.quaternion.copy(camera.quaternion);
    let i=0;
    for(const p of particles){
      if((p.life-=dt)<=0)continue;
      p.x+=p.dx*dt;p.z+=p.dz*dt;p.y+=dt*.54;
      temp.position.set(p.x,p.y,p.z);temp.scale.setScalar(Math.sin(p.life*3.9)*.79);
      temp.updateMatrix();dust.setMatrixAt(i++,temp.matrix);
    }
    dust.count=i;dust.instanceMatrix.needsUpdate=true;
    if(s.collisions>prev)sound(0,1.5,true);prev=s.collisions;
  }
  return {root,tick,unlock,quiet,toggle(){muted=!muted;if(!muted)unlock();if(bus)bus.gain.value=muted?0:.64;return !muted;},
    reset(){quiet();prev=0;dust.count=0;for(const p of particles)p.life=0;},
    dispose(){audio?.close();scene.remove(root);sky.material.dispose();sky.geometry.dispose();plane.dispose();map.dispose();for(const m of [...shadows,dust])m.material.dispose();}};
}};
