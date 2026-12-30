/* 散策の光と水: 池の水鏡、篝火の炎、見える雨、接地の陰、小型端末の金と漆の映り。
   負荷は QUALITY の段階で落とす。省電力・再現・退治・鎌倉では水鏡と雨を止め、元の描き方に戻す。
   ?mirror=0 で水鏡だけを止められる。 */
var ESTATE_LIGHT=(()=>{
  const off={update(){},active:false,mirror:{on:false},rain:null};
  if(APP.map==="kamakura"||typeof TSURE_NATURE==="undefined")return off;
  const eco=()=>!!window.LOW_POWER?.active,level=()=>QUALITY.level;
  const special=()=>APP.mode==="saigen"||APP.mode==="taiji"||!!APP.storyTokoyoSky;
  const root=new THREE.Group();root.name="estate-light";root.userData.noAutoShadow=true;world.add(root);

  /* ---- 池の水鏡 ----
     池面(y=.06)に対して視点を上下に返し、一枚だけ描いて既存の水の材質に重ねる。鯉・落ち葉・汀は水面より上に描くので写さない。 */
  const WATER_Y=.06,CLIP_Y=.13,NO_MIRROR=/[?&]mirror=0/.test(location.search);
  const samples=[];
  pondCircles.forEach(([x,z,radius])=>{for(const k of [1,.8,.6,.4,.2])for(let i=0;i<24;i++){const a=i/24*Math.PI*2;samples.push(new THREE.Vector3(x+Math.cos(a)*radius*k,WATER_Y,z+Math.sin(a)*radius*k));}samples.push(new THREE.Vector3(x,WATER_Y,z));});
  const mU={tEstateMirror:{value:null},uEstateMirrorM:{value:new THREE.Matrix4()},uEstateMirror:{value:0},uEstateMirrorRain:{value:0}};
  const vcam=new THREE.PerspectiveCamera(),pv=new THREE.Matrix4(),crop=new THREE.Matrix4(),v4=new THREE.Vector4(),look=new THREE.Vector3(),eye=new THREE.Vector3(),
    plane=new THREE.Plane(),clip=new THREE.Vector4(),q=new THREE.Vector4(),up=new THREE.Vector3(0,1,0);
  const mirror={on:false,passes:0,calls:0,triangles:0,width:0,height:0};
  const near=Array.from({length:81},()=>new THREE.Vector3());
  let rt=null,tick=0,failed=false,fresh=false;
  {
    const old=MAT.water.onBeforeCompile,key=MAT.water.customProgramCacheKey();
    MAT.water.onBeforeCompile=s=>{
      old.call(MAT.water,s);Object.assign(s.uniforms,mU);
      s.fragmentShader="uniform sampler2D tEstateMirror;uniform mat4 uEstateMirrorM;uniform float uEstateMirror,uEstateMirrorRain;\n"+s.fragmentShader;
      // 映り込みは階調を整えた後の色なので、同じ段階で混ぜてから画面の符号化へ渡す。
      s.fragmentShader=s.fragmentShader.replace("#include <encodings_fragment>",`
        if(uEstateMirror>.001){
          vec3 mw=vGardenWorld;vec3 toEye=cameraPosition-mw;float md=length(toEye);toEye/=md;
          vec3 mn=normalize((vec4(normal,0.0)*viewMatrix).xyz);if(mn.y<0.0)mn=-mn;
          float ripple=(.55+uEstateMirrorRain*.8)/(1.0+md*.035);
          vec4 mp=uEstateMirrorM*vec4(mw.x+mn.x*ripple*6.0,mw.y,mw.z+mn.z*ripple*6.0,1.0);
          vec2 muv=mp.xy/mp.w;float blur=.0022+.006*uEstateMirrorRain;
          vec3 seen=texture2D(tEstateMirror,muv).rgb*.4+texture2D(tEstateMirror,muv+vec2(0.0,blur)).rgb*.2+texture2D(tEstateMirror,muv-vec2(0.0,blur)).rgb*.2
            +texture2D(tEstateMirror,muv+vec2(blur*.6,0.0)).rgb*.1+texture2D(tEstateMirror,muv-vec2(blur*.6,0.0)).rgb*.1;
          seen=mix(seen*.0773994,pow(seen*.9478673+.0521327,vec3(2.4)),step(.04045,seen));
          float grazing=pow(1.0-clamp(toEye.y,0.0,1.0),4.0);
          float share=(.36+.60*grazing)*(1.0-.25*uEstateMirrorRain)*uEstateMirror;
          gl_FragColor.rgb=mix(gl_FragColor.rgb*mix(1.0,.70,uEstateMirror),seen,share);
        }
        #include <encodings_fragment>`);
    };
    MAT.water.customProgramCacheKey=()=>key+"-estate-mirror-v1";MAT.water.needsUpdate=true;
  }
  // 浅瀬の帯は光を受けない材質なので、夜に白く浮かないよう時刻で明るさを決める。
  const shallows=[],pools=[],SHALLOW_TONE={day:1,dawn:.62,dusk:.55,night:.10};world.traverse(o=>{if(o.geometry?.userData.pondShallows)shallows.push(o.material);if(o.material===MAT.water)pools.push(o);});
  function target(w,h){
    if(rt&&rt.width===w&&rt.height===h)return;
    if(!rt){rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});rt.texture.encoding=THREE.sRGBEncoding;mU.tEstateMirror.value=rt.texture;}
    else rt.setSize(w,h);
    mirror.width=w;mirror.height=h;fresh=false;
  }
  // 映っても小さすぎて見えないもの、水面に貼り付く飾りは写す描画から外す。
  // 中画質と小型端末では、金具や小枝など半径0.7mに満たない部材も省く。
  const skipped=[];let small=null;
  function smallParts(){
    small=[];const s=new THREE.Sphere();
    world.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry||root===o.parent)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);if(s.radius<.7&&!o.children.length)small.push(o);});
  }
  function hide(o){if(o&&o.visible){o.visible=false;skipped.push(o);}}
  function drawMirror(){
    const tier=Math.min(level(),2)+(IS_TOUCH?1:0); // 0:PC高 1:中・小型端末 2以上:軽い
    const long=[1024,640,448,320][tier],every=[1,2,3,3][tier],portrait=camera.aspect<1;
    target(portrait?Math.max(128,Math.round(long*camera.aspect)):long,portrait?long:Math.round(long/camera.aspect));
    if(fresh&&(++tick%every))return;
    eye.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(look);
    vcam.position.set(eye.x,2*WATER_Y-eye.y,eye.z);vcam.up.copy(up).transformDirection(camera.matrixWorld);vcam.up.y*=-1;vcam.up.negate();
    vcam.lookAt(eye.x+look.x,2*WATER_Y-eye.y-look.y,eye.z+look.z);
    vcam.near=camera.near;vcam.far=camera.far;vcam.updateMatrixWorld();vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
    vcam.projectionMatrix.copy(camera.projectionMatrix);
    // 画面のうち池のある範囲だけを切り出して描く。範囲の外の物は描画から外れ、同じ画像の大きさで細かく映る。
    pv.multiplyMatrices(vcam.projectionMatrix,vcam.matrixWorldInverse);let x0=9,x1=-9,y0=9,y1=-9;
    for(let i=0;i<near.length;i++){const p=near[i],nx=eye.x+(i%9-4)*.7,nz=eye.z+((i/9|0)-4)*.7;p.set(inPond(nx,nz)?nx:NaN,WATER_Y,nz);}
    for(const list of [samples,near])for(const p of list){
      v4.set(p.x,p.y,p.z,1).applyMatrix4(pv);if(!(v4.w>.12)||v4.w>75)continue;
      const x=v4.x/v4.w,y=v4.y/v4.w;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    if(x0>1||x1<-1||y0>1||y1<-1){fresh=false;mirror.inView=false;return;}
    const pad=.07;x0=Math.max(-1,x0-pad);x1=Math.min(1,x1+pad);y0=Math.max(-1,y0-pad);y1=Math.min(1,y1+pad);
    const cx=2/(x1-x0),cy=2/(y1-y0);mirror.share=+((x1-x0)*(y1-y0)/4).toFixed(3);
    crop.set(cx,0,0,-(x1+x0)/(x1-x0),0,cy,0,-(y1+y0)/(y1-y0),0,0,1,0,0,0,0,1);vcam.projectionMatrix.premultiply(crop);
    mU.uEstateMirrorM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    plane.set(up,-CLIP_Y).applyMatrix4(vcam.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const e=vcam.projectionMatrix.elements;
    q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
    const shadowAuto=renderer.shadowMap.autoUpdate,shadowNeed=renderer.shadowMap.needsUpdate,sceneAuto=scene.autoUpdate,previous=renderer.getRenderTarget(),clear=renderer.autoClear;
    try{
      pools.forEach(hide); // 映り込みの画像を、描いている最中に読まない
      [moonRefl,rainFall,snowFall,petals,leavesFall,shade,rainGroup].forEach(hide);if(tier){if(!small)smallParts();small.forEach(hide);}waterBirds.forEach(b=>{if(b.kind==="koi")hide(b.g);});
      renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false;scene.autoUpdate=false;renderer.autoClear=true;
      renderer.setRenderTarget(rt);renderer.render(scene,vcam);
      mirror.passes++;mirror.calls=renderer.info.render.calls;mirror.triangles=renderer.info.render.triangles;fresh=true;
    }catch(error){failed=true;console.warn("池の映り込みを停止しました",error);}
    finally{
      renderer.setRenderTarget(previous);renderer.autoClear=clear;scene.autoUpdate=sceneAuto;renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowNeed;
      while(skipped.length)skipped.pop().visible=true;
    }
  }
  function updateMirror(){
    let on=!NO_MIRROR&&!failed&&!eco()&&!special()&&APP.mode!=="title"&&APP.view!=="ov"&&level()<3&&world.visible;
    if(on){
      camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();eye.setFromMatrixPosition(camera.matrixWorld);
      mirror.inView=eye.y>CLIP_Y&&eye.z>-9; // 寝殿の裏では池は見えない
      if(mirror.inView)drawMirror();on=!failed&&fresh;
    }else{fresh=false;mirror.inView=false;}
    mirror.on=on;mU.uEstateMirror.value=on?1:0;mU.uEstateMirrorRain.value=rainFall.visible?1:0;
    shallows.forEach(m=>m.color.setScalar(SHALLOW_TONE[APP.time]??1));
    // 月は水鏡へ実際に映るため、貼り絵の月は薄い光の筋だけを残す。
    if(on&&moonRefl.visible)moonRefl.material.color.setHex(0x3a362c);else moonRefl.material.color.setHex(0xfff1cf);
  }

  /* ---- 篝火 ---- 炎・火の粉・地面の照り返しを、それぞれ一描画にまとめる。 */
  const fT={value:0},fI={value:0},fires=[];
  gimmicks.kagaribi.forEach(st=>{const p=new THREE.Vector3();st.flame.getWorldPosition(p);fires.push({st,x:p.x,y:p.y-.40,z:p.z,ph:st.phase});});
  const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
  const instanced=(geo,count,fill)=>{
    const g=new THREE.InstancedBufferGeometry();g.index=geo.index;g.setAttribute("position",geo.attributes.position);g.setAttribute("uv",geo.attributes.uv);
    const a=new Float32Array(count*4),b=new Float32Array(count*4);for(let i=0;i<count;i++)fill(i,a,b);
    g.setAttribute("iPos",new THREE.InstancedBufferAttribute(a,4));g.setAttribute("iRnd",new THREE.InstancedBufferAttribute(b,4));g.instanceCount=count;return g;};
  let seed=7;const rnd01=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const put=(a,i,...v)=>a.set(v,i*4);
  const fireMat=(vs,fs)=>new THREE.ShaderMaterial({uniforms:{uT:fT,uI:fI,uGlow:{value:.10}},vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const quad=new THREE.PlaneGeometry(1,1),fireMeshes=[];
  if(fires.length){
    // 立ち上がる舌を三層: 外は朱、中は橙、芯は淡い黄。根元は薪の上に広く、先は千切れる。
    const flame=new THREE.Mesh(instanced(quad,fires.length,(i,a,b)=>{const f=fires[i];put(a,i,f.x,f.y,f.z,f.ph);put(b,i,1,1,0,0);}),fireMat(`
      attribute vec4 iPos;varying vec2 v;varying float ph;void main(){v=uv;ph=iPos.w;vec3 r=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0]));
      vec3 p=iPos.xyz+r*position.x*1.25+vec3(0.0,(position.y+.5)*1.75,0.0);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}`,`
      uniform float uT,uI;varying vec2 v;varying float ph;${NOISE}
      float tongue(vec2 p,float w,float top,float sp,float s){
        float sway=(vn(vec2(p.y*2.2-uT*sp*.7,s+ph))-.5)*.55*p.y;float x=p.x+sway;
        float n=vn(vec2(x*5.0+s,p.y*3.0-uT*sp))*.62+vn(vec2(x*11.0-s,p.y*6.5-uT*sp*1.7))*.38;
        float body=w*(.55+.65*smoothstep(0.0,.16,p.y))*pow(max(0.0,1.0-p.y/top),.75);
        return smoothstep(0.0,.12,body*(.60+.75*n)-abs(x)-p.y*n*.05);}
      void main(){vec2 p=vec2((v.x-.5)*1.62,v.y);float gust=.92+.16*vn(vec2(uT*1.3,ph));
        float a=tongue(p,.52,.97*gust,1.9,3.1),b=tongue(p,.38,.78*gust,2.3,11.7),c=tongue(p,.24,.52*gust,2.8,23.0);
        vec3 col=vec3(.86,.17,.015)*a*(1.0-.35*p.y);col=mix(col,vec3(1.0,.42,.05),b*.92);col=mix(col,vec3(1.0,.83,.42),c*.95);
        float al=max(a*.82,max(b*.95,c));al*=smoothstep(0.0,.05,v.y);if(al*uI<.004)discard;gl_FragColor=vec4(col*al*uI,al*.88*uI);}`));
    // 火の粉は風に流れながら上がり、赤く暗くなって消える。
    const SP=26,spark=new THREE.Mesh(instanced(quad,fires.length*SP,(i,a,b)=>{const f=fires[i/SP|0];put(a,i,f.x,f.y+.35,f.z,f.ph);put(b,i,rnd01(),rnd01(),rnd01(),rnd01());}),fireMat(`
      attribute vec4 iPos,iRnd;uniform float uT;varying vec2 v;varying float k;void main(){v=uv*2.0-1.0;float life=1.5+iRnd.x*1.9;float n=uT/life+iRnd.y;k=fract(n);float c=floor(n);
      float r1=fract(sin(c*12.98+iRnd.z*78.2)*437.5),r2=fract(sin(c*39.34+iRnd.w*11.1)*287.3);
      vec3 p=iPos.xyz+vec3((r1-.5)*.36,k*(1.3+r2*2.0),(r2-.5)*.36)+vec3(.55,0.0,.18)*k*k*(.5+r1)+vec3(sin(uT*3.0+r1*20.0),0.0,cos(uT*2.6+r2*20.0))*.10*k;
      vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float s=mix(.030,.012,k)*(.6+r1*.8)*step(.35,r2);
      gl_Position=projectionMatrix*viewMatrix*vec4(p+rt*position.x*s*2.0+u*position.y*s*2.6,1.0);}`,`
      uniform float uI;varying vec2 v;varying float k;void main(){float d=max(0.0,1.0-dot(v,v));float a=d*d*(1.0-k*k)*uI;if(a<.004)discard;
      gl_FragColor=vec4(mix(vec3(1.0,.72,.28),vec3(.95,.20,.03),k)*a*1.3,0.0);}`));
    // 揺れる照り返し。鉄籠の三脚の影を淡く残し、縁は砂へ溶かす。
    const glow=new THREE.Mesh(instanced(quad,fires.length,(i,a,b)=>{const f=fires[i];put(a,i,f.x,groundH(f.x,f.z)+.022,f.z,f.ph);put(b,i,0,0,0,0);}),fireMat(`
      attribute vec4 iPos;varying vec2 v;varying float ph;void main(){v=position.xy*2.0;ph=iPos.w;gl_Position=projectionMatrix*viewMatrix*vec4(iPos.xyz+vec3(position.x*11.0,0.0,position.y*11.0),1.0);}`,`
      uniform float uT,uI,uGlow;varying vec2 v;varying float ph;${NOISE}
      void main(){float r=length(v);if(r>1.0)discard;float a=atan(v.y,v.x);float f=.80+.34*vn(vec2(uT*5.0,ph));
      float lick=vn(vec2(a*1.6+ph,uT*1.7+r*2.0))*.5+vn(v*4.0+vec2(uT*.9,-uT*.6))*.5;
      float cage=1.0-.55*smoothstep(.17,.03,r);float leg=1.0-.30*smoothstep(.93,.99,cos((a+.4)*3.0))*smoothstep(.05,.12,r)*smoothstep(.75,.2,r);
      float g=pow(1.0-r,2.1)*f*(.62+.62*lick)*cage*leg*uI;gl_FragColor=vec4(vec3(1.0,.46,.13)*g*uGlow,0.0);}`));
    glow.renderOrder=-1;flame.renderOrder=5;spark.renderOrder=6;
    [glow,flame,spark].forEach(m=>{m.frustumCulled=false;m.userData.noAutoShadow=true;m.castShadow=m.receiveShadow=false;m.visible=false;root.add(m);fireMeshes.push(m);});
  }
  function updateFire(dt,t){
    const night=APP.time==="night"&&!special()&&fires.length>0;
    fI.value+=((night?1:0)-fI.value)*Math.min(1,dt*3);const lit=fI.value>.01&&!special();
    if(!REDUCED_MOTION)fT.value=t%600;
    fireMeshes.forEach(m=>{m.visible=lit;});if(fireMeshes[2]&&(eco()||REDUCED_MOTION))fireMeshes[2].visible=false;
    if(lit)fires.forEach(({st})=>{st.flame.visible=st.flame2.visible=false;});
  }

  /* ---- 雨 ---- 近くを密に降らせ、池に輪、寝殿の軒に雫。屋根の下には降らせない。 */
  let rainGroup=null,rainKey="";const windowBounds=[0,0,24,24];
  const roofs=[[SH.cx,SH.cz,(SH.sw+4.6)/2,(SH.sd+4.6)/2,SH.f2+SH.ph+.1],[TAI.e.x,TAI.e.z,11.2,8.4,4.1],[TAI.w.x,TAI.w.z,11.2,8.4,4.1],[TAI.n.x,TAI.n.z,12.3,7.9,4.1],[35,34.5,5.3,5.3,3.7],[-35,34.5,5.3,5.3,3.7]];
  function buildRain(){
    const tier=Math.min(level(),2)+(IS_TOUCH?1:0),drips=[],[cx,cz,hx,hz,y]=roofs[0];
    const step=tier?1.3:.75;for(let x=-hx+.4;x<=hx-.4;x+=step)drips.push([cx+x,y,cz+hz-.05,groundH(cx+x,cz+hz+.1)+.02]);
    if(!tier)for(let z=-hz+.6;z<=hz-.6;z+=1.1)for(const s of [-1,1])drips.push([cx+s*(hx-.05),y,cz+z,.02]);
    rainGroup=TSURE_NATURE.makeRain({area:{width:44,depth:44,height:18},drips,water:{y:WATER_Y+.012,bounds:windowBounds,shape:"rect",inside:(x,z)=>inPond(x,z)&&groundH(x,z)<.02},
      shelter:{hull:[[cx-hx,cz-hz],[cx+hx,cz-hz],[cx+hx,cz+hz],[cx-hx,cz+hz]],top:y+.1},count:[7000,3200,1800,1400][tier],rippleCount:[120,80,56,40][tier],
      dropWidth:.0034,streakLength:.5,alpha:.46,ringSky:.26,wind:[.7,.3],quality:tier?"medium":"high",seed:41});
    rainGroup.userData.noAutoShadow=true;rainGroup.traverse(o=>{o.userData.noAutoShadow=true;});rainGroup.visible=false;root.add(rainGroup); // 屋敷と一緒に隠れ、草庵などへ雨を持ち込まない
    rainGroup.userData.hull=rainGroup.children[0].material.uniforms;
  }
  function shelter(){
    const x=camera.position.x,z=camera.position.z;let best=0,near=1e9;
    roofs.forEach((r,i)=>{const d=Math.max(Math.abs(x-r[0])-r[2],Math.abs(z-r[1])-r[3]);if(d<near){near=d;best=i;}});
    if(rainKey===best)return;rainKey=best;const [cx,cz,hx,hz,y]=roofs[best],u=rainGroup.userData.hull;
    [1,0,cx+hx,-1,0,hx-cx,0,1,cz+hz,0,-1,hz-cz].forEach((v,i)=>{u.uHull.value[i]=v;});u.uHullN.value=4;u.uRoofY.value=y+.1;
  }
  const RAIN_LIGHT={day:[.62,.66,.70],dawn:[.48,.50,.55],dusk:[.46,.44,.47],night:[.12,.14,.18]};
  function updateRainView(dt,t){
    const on=rainFall.visible&&!eco()&&!special()&&level()<3;
    rainFall.userData.batch.visible=!on;
    if(!on){if(rainGroup)rainGroup.visible=false;return;}
    if(!rainGroup)buildRain();
    rainGroup.visible=true;shelter();
    // 輪は見ている側の24m四方へ寄せ、広い池でも密度を保つ。
    camera.getWorldDirection(look);const bx=camera.position.x+look.x*11,bz=camera.position.z+look.z*11;
    windowBounds[0]=bx-12;windowBounds[1]=bz-12;windowBounds[2]=bx+12;windowBounds[3]=bz+12;
    const c=RAIN_LIGHT[APP.time]||RAIN_LIGHT.day;rainGroup.userData.setAmbient(rainColor.setRGB(...c));
    rainGroup.userData.setIntensity(APP.season==="autumn"?1:.8);rainGroup.userData.setWind(.7+(WEATHER_FX.gustPush||0)*4,.3);
    rainGroup.userData.update(REDUCED_MOTION?dt*.4:dt,t,camera);
    rainGroup.children[1].material.uniforms.uSky.value.multiplyScalar(.72); // 輪が白い点の群れに見えないよう、空の映りを抑える
  }
  const rainColor=new THREE.Color();

  /* ---- 接地の陰 ---- 柱・庭石・篝火の足元に、薄い陰を一枚の束で敷く。影の計算がない端末でも物が浮かない。 */
  const shade=(()=>{
    scene.updateMatrixWorld(true);const items=[],b=new THREE.Box3(),s=new THREE.Vector3(),seen=new Set();
    const instance=new THREE.Matrix4();
    function add(x,z,bottom,w,d,k){
      if(Math.abs(x)>58||Math.abs(z)>58||w>3.2||d>3.2)return;const ground=groundH(x,z);if(Math.abs(bottom-ground)>.42||inPond(x,z)&&ground<.03)return;
      const id=(x*4|0)+":"+(z*4|0);if(seen.has(id))return;seen.add(id);items.push([x,ground+.014,z,w*k+.22,d*k+.22]);
    }
    world.traverse(o=>{
      if(!o.isMesh||!o.geometry||!o.material||o.material===MAT.water)return;
      const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
      const n=o.isInstancedMesh?o.count:1;if(n>400)return;
      const stone=o.material===MAT.stone;
      for(let i=0;i<n;i++){
        b.copy(g.boundingBox);if(o.isInstancedMesh){o.getMatrixAt(i,instance);b.applyMatrix4(instance);}b.applyMatrix4(o.matrixWorld);b.getSize(s);
        const post=s.y>1.2&&s.x<.62&&s.z<.62&&s.x>.08&&s.z>.08;
        if(post||stone&&s.y>.22&&s.x>.35)add((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2,b.min.y,s.x,s.z,post?3.0:1.42);
      }
    });
    fires.forEach(f=>add(f.x,f.z,0,.75,.75,1.5));
    const tex=canv(64,64,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.38,"rgba(255,255,255,.62)");g.addColorStop(.7,"rgba(255,255,255,.18)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,w,h);});
    const mesh=new THREE.InstancedMesh(quad,new THREE.MeshBasicMaterial({map:tex,color:0x1f1a12,transparent:true,opacity:.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),Math.max(1,items.length));
    const pose=new THREE.Object3D();pose.rotation.x=-Math.PI/2;
    items.forEach(([x,y,z,w,d],i)=>{pose.position.set(x,y,z);pose.scale.set(w,d,1);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);});
    mesh.count=items.length;mesh.frustumCulled=false;mesh.renderOrder=-2;mesh.userData.noAutoShadow=true;mesh.name="contact-shade";root.add(mesh);return mesh;
  })();

  /* ---- 金と漆の映り ---- 小型端末では場面全体の環境光を使わず、金と漆だけへ小さな環境画像を渡す。 */
  const env={on:false,key:""},ENV_ON=/[?&]ibl=1/.test(location.search)||IS_TOUCH&&!navigator.webdriver&&!ENV_IBL_PARAM_OFF&&renderer.capabilities.isWebGL2&&(navigator.hardwareConcurrency||4)>=4;
  const envCache={};let envMaker=null;
  function updateEnv(){
    if(!ENV_ON||scene.environment||eco()||env.key===APP.time)return;
    const p=ENV_PAL[APP.time];if(!p)return;env.key=APP.time;
    if(!envCache[APP.time]){
      envMaker=envMaker||new THREE.PMREMGenerator(renderer);
      const tex=canv(16,64,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,p.top);g.addColorStop(.49,p.hor);g.addColorStop(.53,p.grd);g.addColorStop(1,p.grd);x.fillStyle=g;x.fillRect(0,0,w,h);
        const s=x.createRadialGradient(w/2,h*p.sunU,0,w/2,h*p.sunU,h*.2);s.addColorStop(0,p.sun);s.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=s;x.fillRect(0,0,w,h);});
      tex.mapping=THREE.EquirectangularReflectionMapping;envCache[APP.time]=envMaker.fromEquirectangular(tex).texture;tex.dispose();
    }
    [MAT.kin,MAT.black].forEach(m=>{const first=!m.envMap;m.envMap=envCache[APP.time];if(first)m.needsUpdate=true;});env.on=true;
  }

  function update(dt,t){
    shade.visible=!special();updateEnv();updateFire(dt,t);updateRainView(dt,t);updateMirror();
  }
  return {update,mirror,env,shade,shadeCount:shade.count,fires,fireMeshes,get rain(){return rainGroup;},get mirrorTarget(){return rt;},active:true};
})();
