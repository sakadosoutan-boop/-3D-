/* 散策の樹と草: 松・楓・桜・梅を、枝と葉を持つ樹(TSURE_TREES)に替える。汀の草・下草・薄は細い葉の株にする。
   樹は一度に一本ずつ作り、できるまでは元の樹を見せる。遠い樹は葉を間引き、残した葉を大きくして樹形を保つ。細い枝も省く。
   画質「低」以下と省電力では元の樹に戻す。?trees=0 で樹だけを元に戻せる。 */
var ESTATE_TREES=(()=>{
  const off={update(){},buildAll(){},active:false,list:[]};
  if(APP.map==="kamakura"||typeof TSURE_TREES==="undefined")return off;
  const HIDDEN=9,NO_TREES=/[?&]trees=0/.test(location.search);
  const eco=()=>!!window.LOW_POWER?.active;
  const gust=()=>typeof VISUAL_EXPERIENCE==="undefined"?1:VISUAL_EXPERIENCE.wind.strength.value; // 動きを減らす設定では0

  /* ---- 草 ---- 円錐を並べていた草を、根元が濃く先が細い葉の株に替える。置き場所は変えない。 */
  function bladeGeo(blades,o){
    const pos=[],col=[],uv=[],idx=[];
    const ribbon=(x,z,a,len,lean,width,dark,light,seg)=>{
      const base=pos.length/3,dx=Math.cos(a),dz=Math.sin(a);
      for(let i=0;i<=seg;i++){
        const t=i/seg,out=lean*len*t*t,y=len*(t-.28*lean*t*t*t),w=width*(i===seg?0:(1-t*t*.75))/2;
        const c=dark.map((d,k)=>d+(light[k]-d)*t);
        for(const s of i===seg?[0]:[-1,1]){pos.push(x+dx*out-dz*w*s,y,z+dz*out+dx*w*s);col.push(...c);uv.push(s*.5+.5,t);}
        if(i<seg-1){const n=base+i*2;idx.push(n,n+1,n+2,n+1,n+3,n+2);}else if(i===seg-1){const n=base+i*2;idx.push(n,n+1,n+2);}
      }
    };
    for(let i=0;i<blades;i++){
      const r=k=>{const v=Math.sin(i*k+o.seed)*43758.5453;return v-Math.floor(v);};
      const a=i*2.39996+r(12.9)*.9,root=o.root*Math.sqrt(r(7.3));
      ribbon(Math.cos(a)*root,Math.sin(a)*root,a,.62+.38*r(3.1),o.lean*(.35+r(5.7)),o.width*(.75+.5*r(9.2)),o.dark,o.light,o.seg||3);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
    g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    // 葉の裏表で明暗が割れないよう、法線は空へ向ける。
    const n=new Float32Array(pos.length);for(let i=0;i<pos.length;i+=3){const l=Math.hypot(pos[i],1.6,pos[i+2]);n[i]=pos[i]/l;n[i+1]=1.6/l;n[i+2]=pos[i+2]/l;}
    g.setAttribute("normal",new THREE.BufferAttribute(n,3));g.computeBoundingSphere();g.computeBoundingBox();return g;
  }
  const oneSided=m=>{ // 裏面でも空向きの法線のまま照らす
    const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.vertexColors=true;m.side=THREE.DoubleSide;
    m.onBeforeCompile=s=>{old.call(m,s);s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);");};
    m.customProgramCacheKey=()=>key+"-estate-grass";m.needsUpdate=true;
  };
  const grass={reeds:null,sprigs:null,susuki:null};
  {
    const reeds=[];world.traverse(o=>{if(o.isInstancedMesh&&o.material===window.POND_REED_MATERIAL)reeds.push(o);});
    grass.reeds=reeds[0]||null;
    if(grass.reeds){
      const g=bladeGeo(9,{seed:3,root:.09,lean:.6,width:.026,dark:[.20,.25,.13],light:[.62,.68,.42]});g.translate(0,-.5,0);
      grass.reeds.geometry.dispose();grass.reeds.geometry=g;fitDetailInstances(grass.reeds);oneSided(grass.reeds.material);
    }
    grass.sprigs=(typeof VISUAL_FINISH!=="undefined"&&VISUAL_FINISH.batches||[]).find(m=>m.userData.finishBatch==="ground-sprigs")||null;
    if(grass.sprigs){
      const g=bladeGeo(12,{seed:11,root:.3,lean:1.0,width:.075,dark:[.26,.32,.16],light:[.66,.76,.44]});
      grass.sprigs.geometry.dispose();grass.sprigs.geometry=g;{const culled=grass.sprigs.frustumCulled;fitDetailInstances(grass.sprigs);grass.sprigs.frustumCulled=culled;}oneSided(grass.sprigs.material);
    }
    // 薄: 弓なりの葉と、傾いた穂
    const clumps=SEASONAL.susuki.children.slice(),sites=clumps.map(c=>{const p=new THREE.Vector3();c.children.forEach(b=>p.add(b.position));return p.multiplyScalar(1/Math.max(1,c.children.length));});
    if(sites.length){
      const leaf=bladeGeo(26,{seed:21,root:.17,lean:1.0,width:.02,dark:[.10,.13,.04],light:[.36,.31,.12],seg:5});
      const pos=[],col=[],idx=[],put=(p,c)=>{pos.push(p.x,p.y,p.z);col.push(...c);return pos.length/3-1;};
      const strip=(pts,width,c0,c1,side)=>{let last=null;pts.forEach((p,i)=>{const t=i/(pts.length-1),w=width*(i===0?.55:1-t*.8)/2,c=c0.map((v,k)=>v+(c1[k]-v)*t);
        const a=put(p.clone().addScaledVector(side,w),c),b=put(p.clone().addScaledVector(side,-w),c);if(last)idx.push(last[0],last[1],a,last[1],b,a);last=[a,b];});};
      for(let k=0;k<7;k++){
        const a=k*2.4+.3,lean=.16+.05*(k%3),h=1.45+.09*((k*3)%5),d=new THREE.Vector3(Math.cos(a),0,Math.sin(a)),side=new THREE.Vector3(-d.z,0,d.x);
        const at=t=>new THREE.Vector3(d.x*(.06+lean*h*t*t),h*t,d.z*(.06+lean*h*t*t));
        strip([0,.35,.7,1].map(at),.012,[.26,.24,.09],[.42,.33,.15],side);
        // 穂の一枝ずつ。風下へ流れる
        for(let i=0;i<11;i++){
          const t=.80+.2*i/10,o=at(t),turn=i*2.4,spread=new THREE.Vector3(Math.cos(turn),0,Math.sin(turn)).multiplyScalar(.045).addScaledVector(d,.055),L=.24-.008*i;
          const pts=[0,.4,.75,1].map(u=>o.clone().addScaledVector(spread,u*1.25).add(new THREE.Vector3(0,L*(u-.62*u*u),0)));
          strip(pts,.019,[.52,.40,.25],[.86,.79,.64],side.clone().applyAxisAngle(new THREE.Vector3(0,1,0),turn));
        }
      }
      const plume=new THREE.BufferGeometry();plume.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));plume.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
      const up=new Float32Array(pos.length);for(let i=1;i<up.length;i+=3)up[i]=1;plume.setAttribute("normal",new THREE.BufferAttribute(up,3));plume.setIndex(idx);
      const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0});oneSided(mat);
      const group=new THREE.Group();group.name="estate-susuki";group.userData.noAutoShadow=true;const pose=new THREE.Object3D();
      [leaf,plume].forEach((g,n)=>{
        const mesh=new THREE.InstancedMesh(g,mat,sites.length*3);let i=0;
        sites.forEach((p,s)=>{for(let k=0;k<3;k++){const a=s*1.7+k*2.1,r=k?.36:0;pose.position.set(p.x+Math.cos(a)*r,.01,p.z+Math.sin(a)*r);pose.rotation.set(0,s*2.1+k*1.3,0);
          const h=(n?1:1.15)*(1-.12*k);pose.scale.set(h,h,h);pose.updateMatrix();mesh.setMatrixAt(i++,pose.matrix);}});
        fitDetailInstances(mesh);mesh.userData.noAutoShadow=true;mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);
      });
      clumps.forEach(c=>c.traverse(o=>{if(o.isMesh)o.layers.set(HIDDEN);}));SEASONAL.susuki.add(group);grass.susuki=group;
    }
  }

  /* ---- 樹 ---- */
  raycaster.layers.enable(HIDDEN); // 元の樹は隠しても、図鑑で指した時の当たり判定に使い続ける
  const list=[],size=IS_TOUCH?"low":"medium";
  const islandPines=[];world.traverse(o=>{if(o.userData.treeSpecies==="pine"&&!SEASONAL.miscTrees.includes(o))islandPines.push(o);});
  const add=(root,kind,height,turn,o)=>list.push({root,kind,height,turn,opts:o||{},old:[],tree:null,cut:[],share:-1,shown:false});
  islandPines.forEach((r,i)=>add(r,"pine",6.4,2.2+i*2.4,{lean:.22,seed:"i"+i,padScale:.86}));
  SEASONAL.sakura.forEach((r,i)=>add(r,"cherry",5.8+i*.3,i*2.1,{seed:"s"+i,spread:.9,limb:.76,limbs:1,fill:.8}));
  SEASONAL.maples.forEach((r,i)=>add(r,"maple",5.2,i*1.4,{seed:"m"+(i+2),limb:.68,limbs:1,fill:.75}));
  SEASONAL.miscTrees.forEach((r,i)=>{if(r.userData.treeSpecies==="pine")add(r,"pine",5.6+(i%3)*.8,i*1.9,{lean:.2,seed:"g"+i,padScale:.84});});
  SEASONAL.ume.forEach((r,i)=>add(r,"ume",3.9+i*.3,1+i*2.3,{seed:"u"+i,spread:.78,lean:.22,limb:.8,fill:.4}));
  list.forEach(e=>e.root.traverse(o=>{if(o.isMesh)e.old.push(o);}));

  /* 葉の並びを混ぜておくと、描く数を減らすだけで樹全体が均等に薄くなる。 */
  function shuffle(mesh,seed){
    const n=mesh.count,order=Array.from({length:n},(_,i)=>i);let a=seed>>>0||1;
    for(let i=n-1;i>0;i--){a=(Math.imul(a,1664525)+1013904223)>>>0;const j=a%(i+1),t=order[i];order[i]=order[j];order[j]=t;}
    const list=[mesh.instanceMatrix,...Object.values(mesh.geometry.attributes).filter(x=>x.isInstancedBufferAttribute)];
    for(const at of list){const k=at.itemSize,src=at.array.slice();for(let i=0;i<n;i++)for(let j=0;j<k;j++)at.array[i*k+j]=src[order[i]*k+j];at.needsUpdate=true;}
  }
  const season=()=>APP.season||"spring";
  function dress(e){
    const u=e.tree.userData,r=u.uniforms;u.setSeason(season());
    if(e.kind==="ume"&&season()==="spring"){r["L.uPresence"].value=0;r["B.uPresence"].value=.8;r["B.uTint"].value.setRGB(1.0,.80,.86);}
    if(e.kind==="cherry"&&season()==="spring"){r["L.uPresence"].value=.45;r["B.uLeafScale"].value*=1.45;} // 山桜: 花が主で、赤い若葉が少し混じる
    if(e.kind==="maple")r["L.uLeafScale"].value*=1.22;
    e.cut.forEach(c=>{c.scale=c.uniform.value;});e.season=season();e.share=-1;
  }
  let built=0;
  function build(e){
    const make=e.kind==="pine"?"makePine":e.kind==="maple"?"makeMaple":"makeCherry";
    const t=TSURE_TREES[make](Object.assign({height:e.height,quality:e.kind==="pine"?"medium":size,season:season()},e.opts));
    t.rotation.y=e.turn;t.name="estate-"+e.kind;t.userData.noAutoShadow=true;e.tree=t;
    t.children.forEach((m,i)=>{
      m.userData.noAutoShadow=true;m.raycast=()=>{};
      if(m.name==="wood"){e.wood=m;return;}
      if(m.name==="snow"){e.snow=m;return;}
      const key=e.kind==="pine"?"N":m===t.children[1]?"L":"B";
      shuffle(m,built*97+i+1);e.cut.push({mesh:m,full:m.count,key,uniform:t.userData.uniforms[key+".uLeafScale"],presence:t.userData.uniforms[key+".uPresence"],scale:1});
    });
    e.root.add(t);dress(e);built++;return e;
  }
  /* 自動調整で画質が上下しても、樹が元の形と行き来しないよう、下げるときは葉の数だけを減らす。 */
  /* 近くは全部、遠くは2割弱まで。減らした分だけ葉を大きくする。 */
  const NEAR=IS_TOUCH?8:11;
  function detail(e,distance){
    const pine=e.kind==="pine",near=pine?NEAR*(IS_TOUCH?1.2:1.7):NEAR,k=distance<=near?1:Math.max(IS_TOUCH?.22:.16,Math.pow(near/distance,pine?1.1:1.15)); // 松は葉を大きくすると層がつぶれるので、減らし方を緩める
    const share=Math.pow(.92,Math.round(Math.log(k*[1,.75,.5][QUALITY.level])/Math.log(.92)));if(share===e.share)return; // 段を決め、同じ場所ならいつも同じ数にする
    e.share=share;
    for(const c of e.cut){c.mesh.count=Math.max(1,Math.round(c.full*share));c.uniform.value=c.scale*(pine?Math.min(1.5,Math.pow(share,-.27)):Math.min(1.9,Math.pow(share,-.42)));}
    const w=e.wood.geometry,ends=w.userData.levelEnds||[];
    // 冬の楓は枝が見えるので、細い枝を一段多く残す。
    const bare=e.cut.every(c=>c.presence&&c.presence.value<.1),deep=distance<NEAR*1.6?9:distance<NEAR*(bare?6:3)?3:2;
    w.setDrawRange(0,ends.length&&deep<ends.length?ends[deep]:Infinity);
  }
  const at=new THREE.Vector3();
  const state={active:false,list,grass,get built(){return built;},triangles:0};
  function show(e,on){
    if(e.shown===on)return;e.shown=on;if(e.tree)e.tree.visible=on;
    e.old.forEach(o=>{if(on)o.layers.set(HIDDEN);else o.layers.set(0);});
    if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
  }
  const wanted=()=>!NO_TREES&&!eco()&&QUALITY.level<3;
  const seen=e=>{for(let o=e.root;o;o=o.parent)if(!o.visible)return false;return true;};
  let wait=0;
  state.buildAll=()=>{list.forEach(e=>{if(!e.tree&&wanted())build(e);});};
  state.update=(dt,t)=>{
    const on=wanted();state.active=on;
    if(on&&built<list.length&&--wait<=0){
      let best=null,bd=Infinity;
      for(const e of list)if(!e.tree&&seen(e)){e.root.getWorldPosition(at);const d=at.distanceToSquared(camera.position);if(d<bd){bd=d;best=e;}}
      if(best)build(best);wait=APP.mode==="title"?4:10;
    }
    const wet=typeof rainFall!=="undefined"&&rainFall.visible,wind=gust()?wet?.5:.32:0;
    for(const e of list){
      show(e,on&&!!e.tree);if(!e.shown||!seen(e))continue;
      if(e.season!==season())dress(e);
      e.root.getWorldPosition(at);const d=Math.hypot(at.x-camera.position.x,at.z-camera.position.z);
      detail(e,d);
      if(e.wind!==wind){e.wind=wind;e.tree.userData.setWind(wind);}
      if(wind&&d<70)e.tree.userData.update(dt,t);
    }
  };
  state.count=()=>{let n=0;for(const e of list)if(e.shown&&seen(e)){for(const c of e.cut)n+=c.mesh.count*(c.mesh.geometry.index.count/3);const g=e.wood.geometry;n+=Math.min(g.index.count,g.drawRange.count)/3;}return n|0;};
  return state;
})();
