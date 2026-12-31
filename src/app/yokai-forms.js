/* 夜の物の怪の姿: 鬼・河童・提灯お化け・雪女・退治の怨霊を彫った形に、人魂・狐火を揺れる炎に、式神を紙の人形に替える。
   形は scripts/bake-yokai.js で前もって作り、YOKAI_FORMS_DATA に収める。元の形はレイヤー9に隠して残すので、
   動き・灯り・会敵の決まりは元のまま。当たりは新しい網目に軽い楕円体で付ける。?yokai=0 で元の姿に戻る。
   姿は後世の絵や昔話の型を借りたゲームの演出で、平安の史料を写したものではない。 */
var YOKAI_FORMS=(()=>{
  const off={ready:Promise.resolve(false),active:false,list:[],update(){},spirit(){},release(){}};
  if(/[?&]yokai=0/.test(location.search)||typeof creatures==="undefined")return off;
  const HIDDEN=9,time={value:0},data=new Map(),geos=new Map(),mats=new Map(),list=[],spirits=[];
  const still=()=>typeof REDUCED_MOTION!=="undefined"&&REDUCED_MOTION;

  /* ---- 形を開く ---- */
  async function unpack(){
    if(typeof YOKAI_FORMS_DATA!=="string"||typeof DecompressionStream==="undefined")return false;
    const raw=atob(YOKAI_FORMS_DATA),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const n=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));
    for(const r of head){r.bytes=new Uint8Array(buf,4+n);data.set(r.name,r);}return true;
  }
  function geometry(name,lod){
    const key=name+lod;if(geos.has(key))return geos.get(key);
    const r=data.get(name),q=r.lods[lod],b=r.bytes,n=q.n,g=new THREE.BufferGeometry();
    const read=(at,d,wide,to)=>{for(let j=0;j<d;j++){let v=0;for(let i=0;i<n;i++){const o=at+j*n+i;v=(v+(wide?b[o]|b[o+n*d]<<8:b[o]))&(wide?0xffff:255);to(i,j,v);}}};
    const pos=new Float32Array(n*3),nrm=new Float32Array(n*3),col=new Float32Array(n*3),ext=new Uint8Array(n*4);
    read(q.a.pos,3,true,(i,j,v)=>{pos[i*3+j]=q.lo[j]+v/4095*(q.hi[j]-q.lo[j]);});read(q.a.nrm,3,false,(i,j,v)=>{nrm[i*3+j]=v/127.5-1;});
    read(q.a.col,3,false,(i,j,v)=>{v/=255;col[i*3+j]=v*v;});read(q.a.ext,4,false,(i,j,v)=>{ext[i*4+j]=v;});
    for(let i=0;i<n*3;i+=3){const l=Math.hypot(nrm[i],nrm[i+1],nrm[i+2])||1;nrm[i]/=l;nrm[i+1]/=l;nrm[i+2]/=l;}
    if(r.bones){const si=new Uint8Array(n*4),sw=new Float32Array(n*4);read(q.a.bw,3,false,(i,j,v)=>{if(j<2)si[i*4+j]=v;else{sw[i*4]=v/255;sw[i*4+1]=1-v/255;}});g.setAttribute("skinIndex",new THREE.BufferAttribute(si,4));g.setAttribute("skinWeight",new THREE.BufferAttribute(sw,4));}
    const idx=new Uint16Array(q.m);let last=0;for(let i=0;i<q.m;i++){const z=b[q.a.idx+i]|b[q.a.idx+q.m+i]<<8;last+=z&1?-((z+1)>>1):z>>1;idx[i]=last;}
    g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(nrm,3));g.setAttribute("color",new THREE.BufferAttribute(col,3));g.setAttribute("aExt",new THREE.BufferAttribute(ext,4,true));
    g.setIndex(new THREE.BufferAttribute(idx,1));g.computeBoundingSphere();geos.set(key,g);return g;
  }

  /* ---- 材質: つや・光る所・風の揺れ・裾の消え方を頂点ごとに持つ ---- */
  function material(key,o){
    if(mats.has(key))return mats.get(key);
    const m=new THREE.MeshStandardMaterial({color:o.color||0xffffff,vertexColors:true,roughness:1,metalness:0,skinning:!!o.skin,transparent:!!o.fade,side:o.fade?THREE.DoubleSide:THREE.FrontSide}),u=m.userData.u={uGlow:{value:o.glow==null?1:o.glow},uRim:{value:new THREE.Color(o.rim==null?0x32405e:o.rim)},uAura:{value:new THREE.Color(o.aura||0)},uHit:{value:0},uSway:{value:o.sway==null?.06:o.sway}};
    m.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,u,{uTime:time});
      sh.vertexShader="attribute vec4 aExt;varying vec4 vExt;varying vec3 vRest;uniform float uTime,uSway;\n"+sh.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vExt=aExt;vRest=position;{float ph=modelMatrix[3].x*1.7+modelMatrix[3].z*2.3,w=aExt.z*aExt.z*uSway;
 transformed.x+=w*(sin(uTime*1.7+position.y*4.1+position.z*3.+ph)+.45*sin(uTime*3.9+position.y*9.+position.x*7.+ph));
 transformed.z+=w*(cos(uTime*1.3+position.y*3.7+position.x*3.+ph)*.8+.4*sin(uTime*3.3+position.y*8.+ph));}`);
      sh.fragmentShader=`varying vec4 vExt;varying vec3 vRest;uniform float uGlow,uHit;uniform vec3 uRim,uAura;
float yh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float yn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(yh(i),yh(i+e.yxx),f.x),mix(yh(i+e.xyx),yh(i+e.yyx),f.x),f.y),mix(mix(yh(i+e.xxy),yh(i+e.yxy),f.x),mix(yh(i+e.xyy),yh(i+e.yyy),f.x),f.y),f.z);}
`+sh.fragmentShader
        .replace("#include <color_fragment>",o.grain===0?"#include <color_fragment>\n float grain=.5;":`#include <color_fragment>
 float grain=yn(vRest*${(o.grain||46).toFixed(1)})*.6+yn(vRest*${((o.grain||46)*2.7).toFixed(1)})*.4;diffuseColor.rgb*=.68+.64*grain;`)
        .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.96,.24,clamp(vExt.x+(.5-grain)*.35,0.,1.));")
        .replace("#include <emissivemap_fragment>",`{float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);
 totalEmissiveRadiance+=diffuseColor.rgb*vExt.y*uGlow*1.6+uRim*rim*(.35+diffuseColor.rgb*1.6)+uAura*(rim*1.1+.05)+(uAura*.8+.25)*uHit;}`)
        .replace("#include <alphatest_fragment>",o.fade?"diffuseColor.a*=vExt.w;if(diffuseColor.a<.01)discard;":"");
    };
    m.customProgramCacheKey=()=>"yokai"+(o.fade?1:0)+(o.skin?1:0)+(o.grain==null?"":o.grain);mats.set(key,m);return m;
  }

  /* ---- 当たり: 楕円体(中心・半径)だけで調べる ---- */
  const inv=new THREE.Matrix4(),ray=new THREE.Ray(),ball=new THREE.Sphere(new THREE.Vector3(),1),hitAt=new THREE.Vector3();
  function hittable(mesh,c,r){
    const shape=new THREE.Matrix4().makeScale(...r).setPosition(...c);
    mesh.raycast=function(rc,out){inv.multiplyMatrices(this.matrixWorld,shape).invert();ray.copy(rc.ray).applyMatrix4(inv);if(!ray.intersectSphere(ball,hitAt))return;
      const point=hitAt.clone().applyMatrix4(inv.invert()),distance=rc.ray.origin.distanceTo(point);if(distance>=rc.near&&distance<=rc.far)out.push({distance,point,object:this});};
  }
  function body(name,mat,o){ // 近景と遠景の二段。骨は二段で共有する
    const r=data.get(name),g=new THREE.Group();g.name="yokai-form-"+name;let bones=null,skeleton=null;
    if(r.bones){bones={};const all=r.bones.map(([id,parent,p])=>{const b=new THREE.Bone();b.name=id;b.userData.home=p;b.userData.parent=parent;bones[id]=b;return b;});
      all.forEach(b=>{const q=b.userData.parent,h=b.userData.home,w=q<0?[0,0,0]:all[q].userData.home;b.position.set(h[0]-w[0],h[1]-w[1],h[2]-w[2]);(q<0?g:all[q]).add(b);b.userData.rest=b.position.clone();});g.updateMatrixWorld(true);skeleton=new THREE.Skeleton(all);}
    const lods=[0,1].map(lod=>{const geo=geometry(name,lod),m=bones?new THREE.SkinnedMesh(geo,mat):new THREE.Mesh(geo,mat);if(bones){m.bind(skeleton,new THREE.Matrix4());m.frustumCulled=true;}
      m.castShadow=!mat.transparent&&lod===0;m.receiveShadow=false;m.userData.noAutoShadow=true;m.visible=lod===0;hittable(m,o.at,o.size);g.add(m);return m;});
    return {g,bones,lods,lod:0};
  }

  /* ---- 炎: いつもこちらを向く一枚に、立ちのぼる火を計算で描く ---- */
  const QUAD=new THREE.PlaneGeometry(1,1);geos.set("quad",QUAD);
  function flameMat(o){
    return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:time,uCore:{value:new THREE.Color(o.core)},uEdge:{value:new THREE.Color(o.edge)},uSeed:{value:o.seed||0},uTail:{value:o.tail||0},uFade:{value:1}},
      vertexShader:`varying vec2 vP;void main(){vP=position.xy*2.;vec3 c=vec3(modelMatrix[3]);vec2 s=vec2(length(vec3(modelMatrix[0])),length(vec3(modelMatrix[1])));
 vec4 v=viewMatrix*vec4(c,1.);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz*vec3(1.,1.,0.)+vec3(0.,.0001,0.));v.xyz+=vec3(up.y,-up.x,0.)*position.x*s.x+up*position.y*s.y;gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying vec2 vP;uniform float uTime,uSeed,uTail,uFade;uniform vec3 uCore,uEdge;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){return n(p)*.55+n(p*2.1+3.)*.29+n(p*4.3+7.)*.16;}
void main(){vec2 p=vP;float t=uTime+uSeed*7.3,y=p.y+.55; // y=0 が火の芯
 float lift=max(y,0.);p.x+=(b(vec2(p.x*1.3+uSeed,y*1.5-t*1.15))-.5)*lift*1.05+sin(t*1.3+y*2.6)*lift*.13*(1.+uTail);
 float r=.30*mix(1.,.66,uTail),w=y<0.?r*sqrt(max(0.,1.-y*y/(r*r)))+.0:r*pow(max(0.,1.-y/1.42),mix(.85,1.5,uTail));
 float d=(w-abs(p.x))/r,lick=b(vec2(p.x*4.2,y*2.6-t*2.1)+uSeed)*1.15-.32;
 float body=smoothstep(-.10,.62,d-lick*smoothstep(.0,.9,y)*.9)*step(0.,w-.002);
 float core=smoothstep(.45,1.05,d-lift*.55-lick*.25);
 float halo=exp(-dot(vec2(p.x,(p.y+.42)*.86),vec2(p.x,(p.y+.42)*.86))*5.2)*.34;
 halo*=smoothstep(1.,.72,length(vP*vec2(1.,.98)));
 vec3 c=uEdge*(body*.85+halo)+mix(uEdge,uCore,.8)*body*body*.55+uCore*core*1.1;
 gl_FragColor=vec4(c*uFade,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`});
  }
  function flame(o){const m=new THREE.Mesh(QUAD,flameMat(o));m.scale.set(o.w,o.h,1);m.position.set(o.x||0,(o.y||0)+o.h*.275,o.z||0);m.frustumCulled=false;m.renderOrder=3;m.userData.noAutoShadow=true;m.raycast=()=>{};return m;}

  /* ---- 式神: 切り紙の人形 ---- */
  const paper=()=>{
    if(mats.has("paper"))return mats.get("paper");
    const c=document.createElement("canvas");c.width=256;c.height=384;const x=c.getContext("2d");x.fillStyle="#f6f1e4";x.beginPath();x.arc(128,62,46,0,7);x.fill();
    x.beginPath();x.moveTo(110,96);x.lineTo(146,96);x.lineTo(150,118);x.lineTo(244,128);x.lineTo(238,206);x.lineTo(186,196);x.lineTo(180,232);x.lineTo(206,372);x.lineTo(136,366);x.lineTo(128,276);x.lineTo(120,366);x.lineTo(50,372);x.lineTo(76,232);x.lineTo(70,196);x.lineTo(18,206);x.lineTo(12,128);x.lineTo(106,118);x.closePath();x.fill();
    x.globalCompositeOperation="source-atop";for(let i=0;i<260;i++){x.strokeStyle=`rgba(120,96,60,${.03+.05*((i*37%17)/17)})`;x.beginPath();const a=i*83%256,b=i*151%384;x.moveTo(a,b);x.lineTo(a+(i*29%40)-20,b+(i*13%30)-15);x.stroke();}
    x.strokeStyle="rgba(70,56,40,.35)";x.lineWidth=2;x.beginPath();x.moveTo(128,120);x.lineTo(128,270);x.moveTo(76,214);x.lineTo(180,214);x.stroke();
    x.strokeStyle="#1b1512";x.lineCap="round";x.lineJoin="round";x.lineWidth=6;x.beginPath();for(let i=0;i<=5;i++){const a=-Math.PI/2+i*4*Math.PI/5,X=128+Math.cos(a)*36,Y=166+Math.sin(a)*36;i?x.lineTo(X,Y):x.moveTo(X,Y);}x.stroke();
    x.lineWidth=5;for(const s of [-1,1]){x.beginPath();x.moveTo(128+s*10,60);x.quadraticCurveTo(128+s*19,56,128+s*27,62);x.stroke();}x.lineWidth=4;x.beginPath();x.moveTo(122,82);x.lineTo(134,82);x.stroke();
    x.lineWidth=5;[[238,18],[258,30],[280,16],[300,24]].forEach(([y,w])=>{x.beginPath();x.moveTo(128-w*.5,y+4);x.lineTo(128+w*.5,y-2);x.stroke();});
    const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
    const m=new THREE.MeshStandardMaterial({map:tex,alphaTest:.5,roughness:.9,side:THREE.DoubleSide,emissive:0x8fa4dd,emissiveMap:tex,emissiveIntensity:.28});
    m.onBeforeCompile=sh=>{sh.uniforms.uTime=time;sh.vertexShader="uniform float uTime;\n"+sh.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 {float ph=modelMatrix[3].x*2.+modelMatrix[3].z,a=abs(position.x);transformed.z+=a*a*1.5*(.35+sin(uTime*3.1+ph))+.05*sin(uTime*2.3+position.y*6.+ph)*(1.-position.y)+position.y*position.y*.12;}`);};
    m.customProgramCacheKey=()=>"yokai-paper";mats.set("paper",m);return m;
  };

  /* ---- 置き換え ---- */
  function wear(g,form,id,o){ // 元の形を隠し、新しい形を持たせる
    g.traverse(q=>{if(q.isMesh)q.layers.set(HIDDEN);});
    const e=Object.assign({g,form,holder:form.g},o||{});g.add(form.g);
    for(const m of form.lods||[]){m.userData.iid=id;rayTargets.push(m);}
    g.userData.yokaiForm=e;list.push(e);return e;
  }
  const turn=(b,x,y,z)=>b&&b.rotation.set(x,y,z);
  function walkOni(e,t){ // 足の運びは元の歩みと同じ拍子
    const b=e.form.bones,p=t*1.48+e.o.phase*2.3,s=Math.sin(p),c=Math.cos(p),up=v=>Math.max(0,v),br=Math.sin(t*1.7+e.o.phase);
    turn(b.tR,-s*.34,0,0);turn(b.tL,s*.34,0,0);turn(b.sR,.10+up(c)*.50,0,0);turn(b.sL,.10+up(-c)*.50,0,0);
    b.hip.position.y=b.hip.userData.rest.y-.035+Math.abs(c)*.035;turn(b.hip,.04,s*.10,c*.035);turn(b.chest,.05+br*.018,-s*.15,-c*.03);turn(b.head,-.05-br*.015,s*.10+Math.sin(t*.37)*.16,Math.sin(t*.53)*.05);
    turn(b.aL,-s*.36,0,-.02);turn(b.fL,-.16-up(-s)*.22,0,0);turn(b.aR,s*.05,0,c*.02);turn(b.fR,br*.02,0,0);
  }
  function restKappa(e,t){
    const b=e.form.bones,q=Math.sin(t*1.25+e.phase),l=Math.sin(t*.41+e.phase);
    turn(b.chest,.03+q*.022,l*.05,0);turn(b.head,-.03-q*.02,l*.34,Math.sin(t*.63)*.07);turn(b.aL,q*.05,0,-.03+q*.03);turn(b.aR,Math.sin(t*.9)*.07,0,.03-q*.03);turn(b.fR,Math.sin(t*1.9)*.08,0,0);turn(b.fL,-q*.05,0,0);
  }
  function build(){
    for(const o of creatures.oni)wear(o.g,body("oni",material("oni",{skin:true,rim:0x2a3048}),{at:[0,1.45,0],size:[.85,1.6,.65]}),"oni",{o,pose:walkOni});
    for(const y of creatures.yokai){const type=y.def.type,id=y.def.id,g=y.g;
      if(type==="kappa")wear(g,body("kappa",material("kappa",{skin:true,color:new THREE.Color(1.75,1.7,1.6),rim:0x3f6a74}),{at:[0,.62,0],size:[.50,.75,.48]}),id,{phase:y.phase,pose:restKappa});
      else if(type==="chochin"){const f=body("chochin",material("chochin",{glow:1.15,sway:.10,rim:0x54301a}),{at:[0,-.05,0],size:[.36,.62,.40]});f.g.add(flame({core:0xffb060,edge:0xc8480c,w:.30,h:.50,y:-.12,z:.0,seed:y.phase}));f.g.children[f.g.children.length-1].material.uniforms.uFade.value=.55;wear(g,f,id,{});}
      else if(type==="yukionna"){const f=body("yuki",material("yuki",{fade:true,grain:0,sway:.09,glow:.5,rim:0x7fa6dd}),{at:[0,.95,0],size:[.48,1.0,.40]}),e=wear(g,f,id,{phase:y.phase});snowFace(e);}
      else if(type==="hitodama"||type==="kitsunebi"){
        const f={g:new THREE.Group()};f.g.name="yokai-form-"+type;const c=new THREE.Color(y.def.col),fire=type==="kitsunebi";
        const edge=c.clone().convertSRGBToLinear().multiplyScalar(fire?1.15:1.25),core=fire?new THREE.Color(1,.80,.42):new THREE.Color(.80,.92,1);
        const parts=fire?[[0,0,0,.66,1.15],[.34,.10,-.14,.44,.80],[-.32,.14,.16,.40,.74],[.06,.46,.05,.30,.52]]:[[0,0,0,1.25,1.8]];
        parts.forEach(([x,yy,z,w,h],i)=>f.g.add(flame({core,edge,w,h,x,y:yy,z,seed:(y.phase||0)+i*1.7,tail:fire?.15:.55})));
        const hit=new THREE.Mesh(QUAD,new THREE.MeshBasicMaterial({visible:false}));hit.userData.noAutoShadow=true;hittable(hit,[0,.1,0],[.42,.48,.42]);f.g.add(hit);f.lods=[hit];const e=wear(g,f,id,{fire:f.g.children.filter(m=>m.material.uniforms)});e.single=true;}
    }
    for(const s of creatures.shiki){const m=new THREE.Mesh(new THREE.PlaneGeometry(.66,.99,8,12),paper());m.userData.noAutoShadow=true;hittable(m,[0,0,0],[.30,.48,.26]);const f={g:new THREE.Group(),lods:[m]};f.g.name="yokai-form-shiki";f.g.add(m);const e=wear(s.g,f,"shikigami",{});e.single=true;}
  }
  // 雪女と怨霊の顔は人物の頭を借り、血の気のない色と伏せた目にする
  function pale(id,far,o){
    if(typeof GENJI_HEADS==="undefined"||!GENJI_HEADS.has(id))return null;
    const h=GENJI_HEADS.make(id,{far}).group;if(o.bald)h.children.slice(1).forEach(m=>h.remove(m));
    h.children.forEach((m,i)=>{const key="pale|"+o.key+"|"+id+(i?"hair":"skin");if(!mats.has(key)){const a=m.material,b=a.clone();b.onBeforeCompile=sh=>{a.onBeforeCompile(sh);if(sh.uniforms.blink)sh.uniforms.blink={value:o.lid};};b.customProgramCacheKey=a.customProgramCacheKey;b.userData={};
      if(i)b.color.setRGB(.62,.72,.95);else{b.color.setRGB(...o.skin);b.emissive.setRGB(...o.lit);}mats.set(key,b);}m.castShadow=false;m.material=mats.get(key);});
    h.scale.setScalar(o.k);h.position.set(...o.at);h.rotation.x=o.nod;return h;
  }
  function snowFace(e){const h=pale("fujitsubo",false,{key:"yuki",lid:.18,skin:[.86,.95,1.06],lit:[.045,.065,.10],k:1.12,at:[0,1.575,.035],nod:.10});if(h)e.holder.add(h);}

  /* ---- 退治の怨霊: 当たりの玉はそのまま残し、姿だけを重ねる ---- */
  const KIND={normal:{form:"onryo",face:"kokiden",lit:[.10,.05,.16],aura:0x4a1f8c,edge:0x6a2fd0,core:0xc9a2ff,size:1},strong:{form:"hannya",aura:0x8c0c18,edge:0xd0142a,core:0xffa08c,size:1.22},wander:{form:"onryo",face:"kata",lit:[.04,.09,.19],aura:0x103f96,edge:0x1f5fe0,core:0xa6d4ff,size:.92}};
  function spirit(g){
    if(!state.active||!g||g.userData.yokaiForm)return;const ud=g.userData,k=KIND[ud.spiritType]||KIND.normal,h=new THREE.Group(),m=new THREE.Mesh(geometry(k.form,0),material("spirit"+ud.spiritType,{fade:true,grain:0,sway:.10,glow:1.5,rim:0x20222c,aura:k.aura}).clone());
    const src=mats.get("spirit"+ud.spiritType);m.material.onBeforeCompile=sh=>{src.onBeforeCompile(sh);sh.uniforms.uHit=m.userData.hit;};m.material.customProgramCacheKey=src.customProgramCacheKey;m.userData.hit={value:0};m.userData.noAutoShadow=true;m.raycast=()=>{};m.renderOrder=2;
    h.name="yokai-form-"+k.form;h.scale.setScalar(k.size);h.add(m,flame({core:k.core,edge:k.edge,w:2.3,h:2.7,y:-.72,z:0,seed:ud.phase,tail:.1}));h.children[1].renderOrder=1;h.children[1].material.uniforms.uFade.value=.42;
    ud.outer.layers.set(HIDDEN);ud.inner.material.visible=false; // 矢と札はこれまでどおり inner の玉で当たりを調べる
    g.add(h);const faces=k.face?[false,true].map(far=>pale(k.face,far,{key:ud.spiritType,bald:true,lid:.14,skin:[.92,.94,1.02],lit:k.lit,k:1.36,at:[0,-.012,.0],nod:.06})).filter(Boolean):[];faces.forEach((f,i)=>{f.visible=!i;f.traverse(q=>{q.raycast=()=>{};});h.add(f);});
    const e={g,holder:h,mesh:m,faces,lod:0,geos:[0,1].map(l=>geometry(k.form,l))};ud.yokaiForm=e;spirits.push(e);
  }
  function release(g){const e=g?.userData.yokaiForm,i=spirits.indexOf(e);if(i<0)return;spirits.splice(i,1);g.remove(e.holder);[0,1].forEach(i=>e.holder.children[i].material.dispose());g.userData.yokaiForm=null;}

  const at=new THREE.Vector3(),state={active:false,list,spirits,flame,body,material,data,get geos(){return geos;}};
  state.spirit=spirit;state.release=release;
  state.update=(cam,t,fade=1)=>{
    if(!state.active)return;if(!still())time.value=t;
    const lite=!!window.LOW_POWER?.active||(typeof QUALITY!=="undefined"&&QUALITY.level>=2),reach=lite?6:IS_TOUCH?11:18;
    for(const e of list){
      if(!e.g.visible)continue;
      if(e.fire)for(const m of e.fire)m.material.uniforms.uFade.value=fade;
      if(e.single)continue;
      e.g.getWorldPosition(at);const d=at.distanceTo(cam.position),lod=d<reach*(e.form.lod?1:1.15)?0:1;
      if(lod!==e.form.lod){e.form.lod=lod;e.form.lods.forEach((m,i)=>m.visible=i===lod);}
      if(e.pose&&!still()&&d<60)e.pose(e,t);
    }
    for(const e of spirits){const o=e.g.userData.inner.material.opacity;e.mesh.userData.hit.value=o>.9?1:Math.max(0,e.mesh.userData.hit.value-.12);
      if(!e.g.visible)continue;e.g.getWorldPosition(at);const lod=at.distanceTo(cam.position)<(lite?4:IS_TOUCH?6:9)?0:1;if(lod!==e.lod){e.lod=lod;e.mesh.geometry=e.geos[lod];e.faces.forEach((f,i)=>f.visible=i===lod);}
      e.holder.rotation.y=Math.atan2(cam.position.x-at.x,cam.position.z-at.z)-e.g.rotation.y;e.holder.rotation.x=still()?0:Math.sin(t*1.1+e.g.position.x)*.06+.10;}
  };
  state.ready=(async()=>{if(typeof GENJI_HEADS!=="undefined")await GENJI_HEADS.ready;if(!await unpack())return false;build();return state.active=true;})().catch(err=>{console.warn("物の怪の形を開けないため、元の姿で表示します",err);return false;});
  return state;
})();
