/* A fictional medieval riverside estate. Procedural, offline, Three.js r128. */
var RG_WORLD=(function(){
  'use strict';
  function create(scene){
    var T=THREE,root=new T.Group();root.name='river-gate-world';scene.add(root);
    var geometries=new Set(),materials=new Set(),textures=new Set(),cache={},matCache={},disposed=false;
    var tmpA=new T.Vector3(),tmpB=new T.Vector3(),up=new T.Vector3(0,1,0),mode='ride',era='past',gateAngle=0,gateTarget=0;
    function geo(key,make){if(!cache[key]){cache[key]=make();geometries.add(cache[key]);}return cache[key];}
    function material(color,extra){var key=color+JSON.stringify(extra||{});if(!matCache[key]){matCache[key]=new T.MeshStandardMaterial(Object.assign({color:color,roughness:.92},extra));materials.add(matCache[key]);}return matCache[key];}
    var wood=material(0x74604a),lightWood=material(0xa78c63),darkWood=material(0x403d34),stone=material(0x898577),plaster=material(0xc1b997),roofMat=material(0x646154),straw=material(0x9d9266),iron=material(0x4b4c48,{metalness:.2}),cordMat=material(0x567384),skin=material(0xb89071),indigo=material(0x435d72),rust=material(0x9f684b),cloth=material(0x8d896e),leaf=material(0x697b4b),trunk=material(0x70614c);
    var boxGeo=geo('box',function(){return new T.BoxGeometry(1,1,1);}),sphereGeo=geo('sphere',function(){return new T.SphereGeometry(1,12,8);}),cylGeo=geo('cylinder',function(){return new T.CylinderGeometry(1,1,1,10);}),coneGeo=geo('cone',function(){return new T.CylinderGeometry(.05,1,1,9);});
    function group(parent,name,x,y,z){var g=new T.Group();g.name=name||'';g.position.set(x||0,y||0,z||0);parent.add(g);return g;}
    function mesh(parent,g,m,x,y,z,sx,sy,sz,name){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.scale.set(sx==null?1:sx,sy==null?1:sy,sz==null?1:sz);o.name=name||'';parent.add(o);return o;}
    function box(p,m,w,h,d,x,y,z,name){return mesh(p,boxGeo,m,x,y,z,w,h,d,name);}
    function ellipsoid(p,m,x,y,z,sx,sy,sz,name){return mesh(p,sphereGeo,m,x,y,z,sx,sy,sz,name);}
    function beam(p,m,a,b,r1,r2,name){if(typeof r2==='string'){name=r2;r2=null;}var av=new T.Vector3(a[0],a[1],a[2]),bv=new T.Vector3(b[0],b[1],b[2]),delta=bv.clone().sub(av),g=cylGeo;if(r2!=null&&r2!==r1){var ratio=Math.round(r2/r1*100)/100;g=geo('taper'+ratio,function(){return new T.CylinderGeometry(ratio,1,1,10);});}var o=mesh(p,g,m,0,0,0,r1,delta.length(),r1,name);o.position.copy(av).add(bv).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,delta.normalize());return o;}
    function ribbon(points,width,y,m,parent,name){var positions=[],indices=[];for(var i=0;i<points.length;i++){var a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;positions.push(points[i].x+nx*width/2,points[i].y+y,points[i].z+nz*width/2,points[i].x-nx*width/2,points[i].y+y,points[i].z-nz*width/2);if(i<points.length-1){var j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3);}}var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();geometries.add(g);return mesh(parent,g,m,0,0,0,1,1,1,name);}
    var land=group(root,'landscape');box(land,material(0x919771),480,.4,540,0,-.25,170,'ground');
    var route=new T.CatmullRomCurve3([new T.Vector3(-5,0,355),new T.Vector3(14,0,307),new T.Vector3(-15,0,259),new T.Vector3(-9,0,205),new T.Vector3(22,0,151),new T.Vector3(24,0,91),new T.Vector3(11,0,36),new T.Vector3(11,0,29),new T.Vector3(11,0,23),new T.Vector3(11,0,17),new T.Vector3(6,0,14),new T.Vector3(0,0,15)],false,'centripetal');
    route.arcLengthDivisions=1000;var routeLength=route.getLength();
    function sampleRoute(s,out){out=out||{position:new T.Vector3(),tangent:new T.Vector3(),normal:new T.Vector3(),width:5.6};var u=T.MathUtils.clamp(s/routeLength,0,1);route.getPointAt(u,out.position);route.getTangentAt(u,out.tangent);out.tangent.y=0;out.tangent.normalize();out.normal.set(-out.tangent.z,0,out.tangent.x);var z=out.position.z,x=out.position.x,bridge=(Math.abs(x-11)<2.8&&z>17&&z<29);out.position.y=bridge?.27*Math.min(1,(z-17)/1.2,(29-z)/1.2):0;out.width=bridge?3.8:5.6;return out;}
    var roadPoints=[],roadPieces=[];for(var i=0;i<=760;i++){var rp=sampleRoute(routeLength*i/760).position;if(rp.z>17.8&&rp.z<28.2&&Math.abs(rp.x-11)<2){if(roadPoints.length>1)roadPieces.push(roadPoints);roadPoints=[];}else roadPoints.push(rp);}if(roadPoints.length>1)roadPieces.push(roadPoints);roadPieces.forEach(function(points){ribbon(points,6.8,.015,material(0xaaa083),land,'road-verge');ribbon(points,5.6,.027,material(0xb5a484),land,'river-road');});
    var riverCurve=new T.CatmullRomCurve3([new T.Vector3(-180,-.02,21),new T.Vector3(-50,-.02,23),new T.Vector3(-4,-.02,23),new T.Vector3(11,-.02,23),new T.Vector3(24,-.02,23),new T.Vector3(61,-.02,51),new T.Vector3(63,-.02,137),new T.Vector3(44,-.02,220),new T.Vector3(64,-.02,304),new T.Vector3(43,-.02,420)]),riverPts=riverCurve.getPoints(190);
    ribbon(riverPts,11,.005,material(0x767c67),land,'river-banks');var waterMat=material(0x65878b,{roughness:.38,metalness:.12});ribbon(riverPts,8,.025,waterMat,land,'river');
    // Stable deterministic placement; no assets or random per-frame allocations.
    var seed=64713;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
    var vegetation=group(land,'river-trees'),treeGeo=geo('foliage',function(){return new T.IcosahedronGeometry(1,1);});
    function tree(x,z,s){var g=group(vegetation,'willow',x,0,z);beam(g,trunk,[0,0,0],[.12,3.4*s,0],.18*s,.10*s);for(var j=0;j<4;j++){var a=j*1.7,sx=Math.cos(a),sz=Math.sin(a);beam(g,trunk,[.08,2.1*s,0],[sx*1.15*s,3.8*s,sz*.9*s],.085*s,.025*s);mesh(g,treeGeo,leaf,sx*1.06*s,3.7*s,sz*.85*s,1.3*s,1.05*s,1.2*s);}return g;}
    for(i=0;i<58;i++){var q=sampleRoute(routeLength*(i+.5)/60),side=i%2?1:-1,dist=10+random()*13,x=q.position.x+q.normal.x*dist*side,z=q.position.z+q.normal.z*dist*side;if(z<45)continue;tree(x,z,.8+random()*.8);}
    tree(-16,7,1.5);tree(19,-12,1.3);tree(-23,-11,1.7);tree(28,16,1.1);
    var grassGeo=geo('grass',function(){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.14,0,0,0,.65,.06,.12,0,0,0,0,-.14,.04,.5,0,0,0,.14],3));g.computeVertexNormals();return g;}),grassMat=material(0x7b8455,{side:T.DoubleSide});
    var grasses=new T.InstancedMesh(grassGeo,grassMat,420),dummy=new T.Object3D();land.add(grasses);for(i=0;i<420;i++){var gs=sampleRoute(routeLength*random());if(gs.position.z<30)gs=sampleRoute(routeLength*.6*random());var off=(random()<.5?-1:1)*(3.8+random()*3);dummy.position.set(gs.position.x+gs.normal.x*off,0,gs.position.z+gs.normal.z*off);dummy.rotation.set(0,random()*Math.PI,0);dummy.scale.setScalar(.5+random());dummy.updateMatrix();grasses.setMatrixAt(i,dummy.matrix);}
    function farm(x,z,w,d){var g=group(land,'tilled-field',x,.02,z);box(g,material(0x746e4d),w,.05,d,0,0,0);for(var n=0;n<Math.floor(w/.8);n++){box(g,material(0x9c9169),.25,.09,d-.5,-w/2+.5+n*.8,.04,0);for(var k=0;k<5;k++)mesh(g,grassGeo,grassMat,-w/2+.5+n*.8,.1,-d/2+.7+k*(d-1.4)/4,.65,.8,.65);}box(g,wood,w+.5,.12,.12,0,.1,d/2+.2);}
    farm(-20,56,15,21);farm(-15,104,14,24);farm(41,170,12,19);farm(-35,240,14,20);farm(-22,32,12,11);
    var distant=group(land,'distant-ridges');for(i=0;i<16;i++){var mg=mesh(distant,geo('hill',function(){return new T.ConeGeometry(1,1,7);}),material(i%2?0x7d8d86:0x86928b),(i-8)*49,9,-52-(i%3)*25,50+random()*20,26+random()*17,35);mg.rotation.y=random();}
    // The bridge bears on banks, with deck, joists, posts and connected rails.
    var bridge=group(root,'wooden-bridge',11,0,23);for(i=0;i<15;i++)box(bridge,lightWood,4,.14,.66,0,.2,-4.8+i*.686,'bridge-plank');for(var side=-1;side<=1;side+=2){box(bridge,darkWood,.22,.33,11,side*1.55,.02,0,'bridge-joist');for(i=0;i<4;i++){var bz=-4.6+i*3.06;box(bridge,wood,.16,1.5,.16,side*1.94,.6,bz,'bridge-post');}box(bridge,wood,.12,.12,9.8,side*1.94,1.22,0,'bridge-rail');beam(bridge,wood,[side*1.55,-.15,-4.7],[side*1.55,-.15,4.7],.1);}
    var estate=group(root,'estate'),pastProps=group(estate,'inhabited-details'),ruinProps=group(estate,'abandoned-details'),savedProps=group(estate,'renewed-details');
    box(estate,material(0xaaa38b),25,.04,25,0,-.01,-.3,'courtyard');
    function roof(p,w,d,y){var rg=group(p,'roof',0,y,0),angle=Math.atan2(1.7,d/2+.65),slant=Math.hypot(d/2+.65,1.7);for(var sign=-1;sign<=1;sign+=2){var panel=box(rg,roofMat,w+1.5,.16,slant,0,.85,sign*(d/2+.65)/2,'roof-slope');panel.rotation.x=sign*angle;}box(rg,darkWood,w+1.7,.2,.2,0,1.72,0,'roof-ridge');for(var x=-w/2;x<=w/2+.01;x+=w/4)for(sign=-1;sign<=1;sign+=2)beam(rg,wood,[x,1.6,0],[x,-.04,sign*(d/2+.65)],.055);return rg;}
    function house(x,z,w,d){var h=group(estate,'timber-building',x,0,z);box(h,wood,w,.25,d,0,.54,0,'raised-floor');for(var xx=-1;xx<=1;xx+=2)for(var zz=-1;zz<=1;zz+=2){box(h,stone,.6,.22,.6,xx*(w/2-.25),.11,zz*(d/2-.25));box(h,wood,.24,3.25,.24,xx*(w/2-.25),1.82,zz*(d/2-.25),'load-bearing-post');}box(h,plaster,w-.5,2.4,.12,0,1.88,-d/2+.18,'back-wall');box(h,plaster,.12,2.4,d-.5,-w/2+.18,1.88,0,'side-wall');box(h,plaster,.12,2.4,d-.5,w/2-.18,1.88,0,'side-wall');box(h,wood,w+.2,.22,.22,0,3.35,d/2-.2,'lintel');roof(h,w,d,3.4);for(var t=0;t<3;t++)box(h,lightWood,2,.18,.5,0,.09+t*.18,d/2+.85-t*.37,'entry-step');for(xx=-1;xx<=1;xx+=2){box(h,wood,w*.23,2.5,.1,xx*w*.35,1.92,d/2-.18,'front-shutter');for(t=0;t<5;t++)box(h,darkWood,.025,2.5,.015,xx*w*.35+(t-2)*w*.045,1.92,d/2-.12);}return h;}
    var mainHouse=house(0,-6,11,6),storeHouse=house(9,-5,4,4),stable=group(estate,'small-stable',-9,0,-5);roof(stable,4.8,6,2.7);for(var xx=-1;xx<=1;xx+=2)for(var zz=-1;zz<=1;zz+=2)box(stable,wood,.22,2.7,.22,xx*2.2,1.35,zz*2.7);box(stable,wood,4.6,1.2,.15,0,.6,-2.6);box(stable,wood,.15,1.2,5.3,-2.2,.6,0);box(stable,wood,3.7,.25,.7,0,.55,2.1,'manger');box(stable,straw,3.4,.11,.5,0,.73,2.1,'hay');
    function fence(x,z,length,rot){var f=group(estate,'palisade',x,0,z);f.rotation.y=rot||0;for(var n=0;n<=Math.floor(length/.48);n++)box(f,wood,.39,1.8,.13,-length/2+n*.48,.9,0);box(f,darkWood,length,.15,.16,0,.45,-.09);box(f,darkWood,length,.15,.16,0,1.4,-.09);}
    fence(-7.75,12,9.2);fence(7.75,12,9.2);fence(-12.4,-.3,24.6,Math.PI/2);fence(12.4,-.3,24.6,Math.PI/2);fence(0,-12.6,24.8);
    var gate=group(estate,'gate',0,0,12),pillarLeft=box(gate,wood,.5,3.6,.5,-2.65,1.8,0,'scarred-pillar'),pillarRight=box(gate,wood,.5,3.6,.5,2.65,1.8,0,'cord-pillar');box(gate,darkWood,6.25,.35,.55,0,3.5,0,'gate-lintel');var gateRoof=roof(gate,6,1.4,3.7);
    var doors=[];for(var sign=-1;sign<=1;sign+=2){var door=group(gate,'hinged-gate',sign*2.4,0,0);for(i=0;i<6;i++)box(door,wood,.38,2.7,.13,-sign*(.2+i*.39),1.45,0,'door-plank');box(door,darkWood,2.35,.16,.18,-sign*1.16,.55,-.12);box(door,darkWood,2.35,.16,.18,-sign*1.16,2.3,-.12);beam(door,darkWood,[-sign*.15,.6,-.13],[-sign*2.25,2.2,-.13],.075);for(i=0;i<2;i++)mesh(door,cylGeo,iron,0,.6+i*1.7,0,.10,.27,.10,'hinge-pin');doors.push(door);}
    var scar=group(gate,'persistent-forked-scar',-2.65,0,.256),scarMat=material(0x312b25);beam(scar,scarMat,[0,.85,0],[.025,1.49,0],.026);beam(scar,scarMat,[.025,1.32,0],[-.12,1.65,0],.023);beam(scar,scarMat,[.025,1.38,0],[.13,1.56,0],.020);ellipsoid(scar,darkWood,-.08,.67,.001,.075,.11,.013,'wood-knot');
    var cord=group(gate,'persistent-indigo-knot',2.65,1.35,0),torusGeo=geo('cord-loop',function(){return new T.TorusGeometry(.29,.025,5,16);});var tie=mesh(cord,torusGeo,cordMat,0,0,0);tie.rotation.x=Math.PI/2;var knot=ellipsoid(cord,cordMat,0,-.015,.29,.075,.065,.04,'double-knot');beam(cord,cordMat,[-.025,-.03,.3],[-.07,-.36,.29],.024);beam(cord,cordMat,[.025,-.03,.3],[.11,-.23,.32],.024);var loop=mesh(cord,geo('small-knot-loop',function(){return new T.TorusGeometry(.06,.022,5,12);}),cordMat,-.04,-.02,.31);loop.scale.y=1.4;
    // A hollow ring: the front rim's cut is built into its mesh, never painted on.
    var well=group(estate,'chipped-well',-4,0,0),wellGeo=geo('well-ring',function(){var shape=new T.Shape();shape.absarc(0,0,.98,0,Math.PI*2,false);var hole=new T.Path();hole.absarc(0,0,.69,0,Math.PI*2,true);shape.holes.push(hole);var g=new T.ExtrudeGeometry(shape,{depth:.72,bevelEnabled:false,curveSegments:24});g.rotateX(-Math.PI/2);return g;});mesh(well,wellGeo,stone,0,0,0,1,1,1,'well-shaft');
    for(i=0;i<16;i++){var a=i*Math.PI/8,pts=[],cut=i===4;var a1=a-.085,a2=a+.085;var chunk=box(well,stone,.38,.19,.30,Math.cos(a)*.835,.8,Math.sin(a)*.835,'rim-stone');chunk.rotation.y=-a+Math.PI/2;if(cut){chunk.visible=false;var cg=new T.BufferGeometry(),verts=[-.18,0,-.15,.18,0,-.15,-.18,0,.15,-.18,.19,-.15,.18,.19,-.15,-.18,.19,.15];cg.setAttribute('position',new T.Float32BufferAttribute(verts,3));cg.setIndex([0,2,1,3,4,5,0,1,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,4]);cg.computeVertexNormals();geometries.add(cg);mesh(well,cg,stone,0,.70,.835,1,1,1,'persistent-triangular-chip');}}
    var wellWater=mesh(well,geo('well-water',function(){return new T.CircleGeometry(.68,24);}),waterMat,0,.35,0);wellWater.rotation.x=-Math.PI/2;for(sign=-1;sign<=1;sign+=2)box(well,wood,.15,2.2,.15,sign*1.15,1.1,0);box(well,wood,2.6,.16,.16,0,2.22,0);beam(well,straw,[0,2.2,0],[0,.4,0],.035);var bucket=mesh(well,geo('bucket',function(){return new T.CylinderGeometry(.23,.19,.34,12,1,true);}),wood,0,.48,0);mesh(well,geo('bucket-rim',function(){return new T.TorusGeometry(.23,.025,5,16);}),iron,0,.65,0).rotation.x=Math.PI/2;
    // Everyday objects remain grounded and explain the use of the shelter.
    for(i=0;i<4;i++)ellipsoid(pastProps,straw,-9.6+i*.5,.24,-6.6,.38,.24,.55,'feed-sack');box(pastProps,wood,1.4,.16,.65,3.3,.66,-2.4,'workbench-top');for(sign=-1;sign<=1;sign+=2)box(pastProps,wood,.12,.58,.5,3.3+sign*.55,.29,-2.4);box(pastProps,lightWood,.8,.04,.4,3.3,.77,-2.4,'writing-board');
    for(i=0;i<8;i++){var debris=box(ruinProps,darkWood,1+random()*1.2,.10,.2,-5+random()*10,.09,-1+random()*9,'fallen-timber');debris.rotation.y=random()*3;}for(i=0;i<28;i++)mesh(ruinProps,grassGeo,grassMat,-10+random()*20,.02,-10+random()*20,1.3,1.6,1.3);for(i=0;i<3;i++)box(ruinProps,darkWood,4.8,.18,.2,0,.55+i*.7,11.76,'inside-barricade');
    box(savedProps,lightWood,1.6,.15,.6,6,.52,5,'repaired-bench');for(sign=-1;sign<=1;sign+=2)box(savedProps,wood,.12,.45,.45,6+sign*.6,.225,5);ellipsoid(savedProps,material(0xa87754),5.7,.79,5,.16,.22,.16,'water-jar');
    function person(parent,name,clothing,height){var p=group(parent,name),body=group(p,'body',0,0,0),scale=height||1;p.scale.setScalar(scale);var legL=group(body,'leg-left',-.13,.75,0),legR=group(body,'leg-right',.13,.75,0);[legL,legR].forEach(function(l){ellipsoid(l,clothing,0,-.25,0,.135,.30,.14);beam(l,clothing,[0,-.43,0],[0,-.69,.02],.07);ellipsoid(l,darkWood,0,-.70,.09,.105,.065,.18);});ellipsoid(body,clothing,0,1.03,0,.31,.39,.18,'upper-garment');box(body,darkWood,.59,.08,.37,0,.90,0,'belt');beam(body,skin,[0,1.29,0],[0,1.43,0],.09);ellipsoid(body,skin,0,1.53,.015,.14,.19,.13,'head');ellipsoid(body,darkWood,0,1.65,-.025,.15,.095,.13,'hair');for(sign=-1;sign<=1;sign+=2){beam(body,clothing,[sign*.24,1.23,0],[sign*.36,.91,.11],.115);beam(body,skin,[sign*.36,.91,.11],[sign*.32,.80,.16],.055);}p.userData.legs=[legL,legR];return p;}
    var residents=group(pastProps,'residents');var worker=person(residents,'stable-worker',cloth);worker.position.set(-8,0,-1.8);worker.rotation.y=-.8;var cook=person(residents,'water-carrier',rust);cook.position.set(-5.6,0,1);cook.rotation.y=.8;
    function horseModel(name,coatColor,riderMat){
      var h=group(root,name),body=group(h,'horse-body');
      var coat=material(coatColor,{roughness:.76});
      var darkCoat=material(coat.color.clone().multiplyScalar(.68).getHex());
      var muzzle=material(0x503932),mane=material(0x352924),hairLight=material(0x4c3b32);
      var hoof=material(0x413936,{roughness:.62}),shoe=material(0x393b3c,{metalness:.48});
      var leather=material(0x503227),trim=material(0x895038),braid=material(0xc3a271);
      var brass=material(0xa9864b,{roughness:.41,metalness:.57});
      var horseSphere=geo('horse-muscle',function(){return new T.SphereGeometry(1,16,11);});
      var hoofGeo=geo('horse-hoof',function(){return new T.CylinderGeometry(.76,1,1,14);});
      var ringGeo=geo('horse-tack-ring',function(){return new T.TorusGeometry(1,.16,6,16);});
      function muscle(parent,mat,x,y,z,sx,sy,sz,label,tilt){
        var shape=mesh(parent,Math.max(sx,sy,sz)<.13?sphereGeo:horseSphere,mat,x,y,z,sx,sy,sz,label);
        shape.rotation.x=tilt||0;
        return shape;
      }
      function ring(parent,mat,x,y,z,r,label){
        var item=mesh(parent,ringGeo,mat,x,y,z,r,r,r,label);
        item.rotation.y=Math.PI/2;
        return item;
      }

      // Each station gives distance along the spine, lower/upper silhouette and half-width.
      // Vertical sections use the same winding with the transverse axis pointing back.
      function profile(parent,label,mat,stations,vertical){
        var geometry=geo('equine-'+label,function(){
          var vertices=[],faces=[],count=20;
          stations.forEach(function(row,i){
            for(var n=0;n<count;n++){
              var angle=n*Math.PI*2/count,x=row[3]*Math.cos(angle);
              var edge=(row[1]+row[2]+(row[2]-row[1])*Math.sin(angle)*(vertical?-1:1))*.5;
              vertices.push(x,vertical?row[0]:edge,vertical?edge:row[0]);
              if(i){
                var a=(i-1)*count+n,b=(i-1)*count+(n+1)%count;
                faces.push(a,b,a+count,b,b+count,a+count);
              }
            }
          });
          var end=(stations.length-1)*count;
          for(var n=1;n<count-1;n++)faces.push(0,n+1,n,end,end+n,end+n+1);
          var g=new T.BufferGeometry();
          g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
          g.setIndex(faces);
          g.computeVertexNormals();
          return g;
        });
        return mesh(parent,geometry,mat,0,0,0,1,1,1,label);
      }
      // Oblique rings turn the barrel into the neck without a seam at the shoulder.
      // Each row runs from the underside to the topline (z,y), then width and neck weight.
      var neck=group(body,'neck-pivot',0,1.49,.46);
      var sections=[
        [-1.13,1.39,-1.13,1.49,.065,0],[-1.09,1.23,-1.09,1.64,.226,0],
        [-1,1.115,-1,1.745,.343,0],[-.84,1.06,-.84,1.81,.415,0],
        [-.66,1.048,-.66,1.826,.43,0],[-.48,1.014,-.48,1.79,.402,0],
        [-.28,.943,-.28,1.775,.409,0],[0,.90,-.065,1.795,.435,0],
        [.26,.896,.11,1.84,.445,0],[.48,.927,.224,1.901,.44,0],
        [.645,.986,.308,1.962,.413,.015],[.786,1.093,.385,2.025,.38,.06],
        [.878,1.227,.466,2.105,.331,.13],[.918,1.374,.55,2.187,.289,.25],
        [.902,1.57,.632,2.258,.235,.43],[.899,1.723,.717,2.322,.196,.61],
        [.936,1.872,.802,2.381,.174,.8],[1.018,2.018,.89,2.427,.159,.94],
        [1.138,2.115,.99,2.454,.15,1],[1.194,2.236,1.099,2.45,.113,1],
        [1.185,2.316,1.168,2.397,.053,1]
      ];
      var mix=T.MathUtils.lerp,sides=24,restSkin=[],skinFaces=[];
      sections.forEach(function(row,i){
        for(var n=0;n<sides;n++){
          var theta=2*Math.PI*n/sides,t=.5+.5*Math.sin(theta);
          restSkin.push(row[4]*Math.cos(theta),mix(row[1],row[3],t),mix(row[0],row[2],t));
          if(i){
            var a=(i-1)*sides+n,b=(i-1)*sides+(n+1)%sides;
            skinFaces.push(a,b,a+sides,b,b+sides,a+sides);
          }
        }
      });
      var end=(sections.length-1)*sides;
      for(var n=1;n<sides-1;n++)skinFaces.push(0,n+1,n,end,end+n,end+n+1);
      // Independent buffers allow the two horses to animate out of phase.
      var skinGeo=new T.BufferGeometry(),coords=new T.Float32BufferAttribute(restSkin,3);
      geometries.add(skinGeo);
      skinGeo.setAttribute('position',coords.setUsage(T.DynamicDrawUsage));
      skinGeo.setIndex(skinFaces);
      skinGeo.computeBoundingSphere();
      skinGeo.boundingSphere.radius+=.45;
      mesh(body,skinGeo,coat,0,0,0,1,1,1,'barrel');
      var point=new T.Vector3();
      function poseSkin(geometry,rest,ringSize,start,breathing){
        var coords=geometry.attributes.position;
        for(var i=0;i<coords.count/ringSize;i++){
          var weight=sections[start+i][5];
          for(var k=i*ringSize;k<(i+1)*ringSize;k++){
            var x=rest[3*k],y=rest[3*k+1],z=rest[3*k+2];
            if(!weight){coords.setX(k,x*(1+.021*breathing));continue;}
            point.set(x,y,z).sub(neck.position).applyQuaternion(neck.quaternion).add(neck.position);
            coords.setXYZ(k,mix(x*(1+.021*breathing),point.x,weight),mix(y,point.y,weight),mix(z,point.z,weight));
          }
        }
        coords.needsUpdate=true;
        geometry.computeVertexNormals();
      }
      poseSkin(skinGeo,restSkin,sides,0,0);
      var head=group(neck,'head-pivot',0,.87,.57);
      head.scale.set(1.24,1.32,1.24);
      profile(head,'skull',coat,[
        [-.121,-.102,.046,.063],[-.072,-.216,.119,.15],[.012,-.274,.151,.18],
        [.108,-.292,.14,.193],[.186,-.246,.103,.17],[.252,-.219,.046,.143],
        [.335,-.266,-.042,.115],[.426,-.326,-.128,.11],[.489,-.36,-.188,.115],
        [.548,-.355,-.26,.084]
      ]);
      var nose=profile(head,'muzzle',muzzle,[
        [.395,-.284,-.233,.064],[.46,-.362,-.19,.112],[.503,-.387,-.204,.127],
        [.555,-.38,-.241,.119],[.593,-.351,-.278,.088],[.603,-.324,-.302,.055]
      ]);
      var bridleBits=[],ears=[];
      for(var side=-1;side<=1;side+=2){
        var ear=group(head,'ear-pivot',side*.092,.098,.002);
        profile(ear,'ear',coat,[[0,-.048,.036,.037],[.071,-.049,.058,.052],
          [.138,-.025,.066,.045],[.201,.021,.072,.025],[.227,.059,.066,.004]],true);
        muscle(ear,darkCoat,0,.122,.055,.031,.079,.012,'ear-inner',.145);
        ear.scale.set(.92,.84,.92);
        ear.rotation.z=-side*.21;
        ears.push(ear);
        muscle(head,darkCoat,side*.15,.003,.183,.026,.038,.052,'eye-socket',.37);
        muscle(head,material(0x160f0a,{roughness:.19}),side*.164,.004,.19,.017,.025,.035,'eye',.36);
        muscle(head,material(0xeee0c6),side*.18,.014,.198,.004,.005,.005,'eye-glint');
        muscle(head,material(0x33201d),side*.106,-.266,.543,.018,.019,.03,'nostril',.54);
        beam(head,leather,[side*.153,.088,.026],[side*.197,-.09,.148],.013,.013,'cheekpiece');
        beam(head,leather,[side*.197,-.09,.148],[side*.124,-.313,.46],.013,.012,'cheekpiece');
        beam(head,trim,[side*.153,.088,.026],[side*.116,.083,.156],.014,.011,'browband');
        beam(head,trim,[side*.116,.083,.156],[0,.103,.193],.012,.012,'browband');
        muscle(head,brass,side*.156,.088,.026,.016,.017,.017,'bridle-stud');
        ring(head,brass,side*.124,-.313,.46,.031,'bit-ring');
        bridleBits.push(new T.Vector3(side*.124,-.313,.46));
        beam(head,trim,[side*.124,-.313,.46],[side*.113,-.194,.438],.014,.014,'noseband');
        beam(head,trim,[side*.113,-.194,.438],[0,-.128,.438],.014,.014,'noseband');
        beam(head,leather,[side*.115,-.333,.48],[side*.091,-.348,.577],.005,.005,'lip');
      }
      profile(head,'forelock',mane,[[-.071,.091,.166,.057],[.032,.119,.185,.086],
        [.118,.117,.162,.067],[.21,.059,.105,.041],[.252,.027,.05,.005]]);
      // The mane follows the same weighted topline as the moving shoulder.
      var crestRows=sections.slice(9,20).map(function(r,i){
        var radius=Math.min(1,(i+.5)/2,(11-i)/2);
        return [r[3],r[2]-.098*radius,r[2]+.097*radius,.084*radius];
      });
      var crest=profile(body,'crest-'+name,mane,crestRows,true);
      var crestCoords=crest.geometry.attributes.position,crestRest=crestCoords.array.slice();
      crestCoords.setUsage(T.DynamicDrawUsage);
      // Breast strap follows the shoulder and meets at the central brass boss.
      for(var flank of [-1,1]){
        var path=[[.36,1.7,.15],[.382,1.602,.52],[.304,1.52,.757],[.188,1.468,.875],[0,1.46,.922]];
        for(var n=0;n<path.length;n++){
          path[n][0]*=flank;
          if(n)beam(body,leather,path[n-1],path[n],.025,.025,'breast-strap');
        }
        muscle(body,brass,flank*.304,1.52,.757,.035,.035,.035,'breast-stud');
      }
      muscle(body,brass,0,1.46,.927,.061,.061,.019,'breast-boss');
      var locks=[];
      for(var j=0;j<7;j++){
        var lock=group(body,'mane-lock');
        profile(lock,'mane-hair',j%3===0?hairLight:mane,[
          [-.237,-.205,-.197,.003],[-.143,-.16,-.085,.038],
          [-.055,-.109,.04,.053],[.029,-.03,.075,.032]
        ],true).rotation.z=.42;
        locks.push(lock);
      }
      var tail=group(body,'tail-root',0,1.54,-.975);
      function shapedLimb(key,rings){
        return geo(key,function(){
          var outline=rings.map(function(ring){return new T.Vector2(ring[1],ring[0]);});
          var shape=new T.LatheGeometry(outline,14),vertices=shape.attributes.position;
          for(var i=0;i<vertices.count;i++){
            var ring=rings[i%rings.length];
            vertices.setZ(i,vertices.getZ(i)*ring[2]+ring[3]);
          }
          shape.computeVertexNormals();
          return shape;
        });
      }
      var tailGeo=shapedLimb('horse-tail-profile',[
        [-.76,0,1,-.43],[-.70,.031,1.10,-.42],[-.59,.055,1.24,-.39],
        [-.45,.073,1.31,-.35],[-.31,.086,1.23,-.29],[-.18,.088,1.06,-.22],
        [-.08,.076,1.04,-.12],[-.015,.061,1.08,-.043],[.05,0,1,.016]
      ]);
      mesh(tail,tailGeo,mane,0,0,0,1.25,1.24,1,'tail-hair');
      mesh(tail,tailGeo,hairLight,.049,-.016,-.030,.66,1.14,1,'tail-strand');

      var legs=[];
      var rig=[];
      for(var index=0;index<4;index++){
        var front=index>=2,left=index%2===0?-1:1;
        var localHip=new T.Vector3(left*(front?.278:.291),front?1.399:1.427,front?.485:-.615);
        var leg=group(body,(front?'fore':'hind')+(left<0?'-left':'-right'));
        var upper=group(leg,front?'shoulder':'hip');
        var lower=group(leg,front?'knee':'hock');
        var pastern=group(leg,'fetlock');
        var foot=group(leg,'hoof-pivot');
        var upperLength=front?.680:.741,lowerLength=front?.750:.720;
        var upperGeo=shapedLimb(front?'horse-forearm-profile':'horse-gaskin-profile',[
          [-1.04,0,1,0],[-1,.077,1.18,0],[-.89,.079,1.17,front?.006:-.010],
          [-.66,front?.108:.124,1.26,front?.018:-.018],
          [-.40,front?.14:.168,1.33,front?.016:-.028],
          [-.18,front?.164:.198,1.32,front?-.016:-.038],
          [.06,front?.137:.166,1.36,-.023],[.26,0,1,0]
        ]);
        var lowerGeo=shapedLimb(front?'horse-fore-cannon-profile':'horse-hind-cannon-profile',[
          [-1.05,0,1,0],[-1,.048,1.15,.001],[-.90,.046,1.20,-.004],
          [-.75,.038,1.29,-.006],[-.38,.041,1.29,-.009],
          [-.14,.054,1.28,front?-.006:-.015],[0,.068,1.22,front?0:-.016],[.09,0,1,0]
        ]);
        mesh(upper,upperGeo,coat,0,0,0,1,upperLength,1,'proximal-muscle');
        muscle(lower,darkCoat,0,0,0,.084,.09,.098,'knee-joint');
        mesh(lower,lowerGeo,darkCoat,0,0,0,1.26,lowerLength,1.26,'cannon-bone');
        muscle(pastern,darkCoat,0,-.008,-.003,.074,.081,.078,'fetlock-joint');
        muscle(pastern,darkCoat,0,-.096,0,.057,.083,.06,'pastern',-.08);
        mesh(foot,hoofGeo,hoof,0,.065,.025,.084,.122,.113,'hoof-wall');
        mesh(foot,hoofGeo,shoe,0,.014,.025,.085,.026,.116,'horseshoe');
        legs.push(leg);
        rig.push({front:front,hip:localHip,upper:upper,lower:lower,pastern:pastern,foot:foot,
          upperLength:upperLength,lowerLength:lowerLength,anchor:new T.Vector3(),launch:new T.Vector3(),
          last:new T.Vector3(),planted:false,lifting:false});
      }

      function blanket(side,mat,width,height,depth,x,y,z,rotation,label){
        var clothPiece=muscle(body,mat,side*x,y,z,width,height,depth,label,rotation);
        clothPiece.rotation.z=side*.35;
      }
      muscle(body,braid,0,1.75,-.11,.432,.096,.558,'blanket-border');
      muscle(body,riderMat,0,1.77,-.108,.415,.092,.529,'saddle-blanket');
      muscle(body,leather,0,1.85,-.102,.305,.086,.427,'saddle-seat',.04);
      muscle(body,trim,0,1.90,-.455,.305,.095,.094,'raised-cantle',-.20);
      muscle(body,trim,0,1.92,.222,.275,.084,.092,'saddle-pommel',.12);
      var rider=group(body,'rider-pelvis',0,1.91,-.15);
      muscle(rider,riderMat,0,.052,0,.238,.145,.193,'rider-hips');
      var torso=group(rider,'rider-torso');
      muscle(torso,riderMat,0,.337,.015,.255,.313,.158,'riding-coat');
      muscle(torso,leather,0,.127,0,.239,.051,.163,'riders-belt');
      beam(torso,braid,[0,.212,-.136],[0,.524,-.112],.013,.009,'back-seam');
      beam(torso,riderMat,[-.17,.515,-.093],[.17,.515,-.093],.023,.023,'shoulder-yoke');
      var riderHead=group(torso,'rider-head-pivot',0,.615,.034);
      muscle(riderHead,skin,0,.018,.005,.078,.097,.072,'rider-neck');
      muscle(riderHead,skin,0,.142,.022,.117,.151,.111,'rider-face');
      muscle(riderHead,darkWood,0,.178,-.037,.124,.129,.084,'hair-and-nape');
      muscle(riderHead,leather,0,.259,-.015,.136,.082,.135,'leather-riding-cap',.28);
      muscle(riderHead,trim,0,.225,.086,.131,.024,.075,'cap-brim');
      var silk=material(0xe6cc94),ink=material(0x251d19),lip=material(0x7a4432);
      for(var side of [-1,1]){
        muscle(riderHead,skin,side*.112,.14,.006,.023,.038,.021,'ear');
        muscle(riderHead,ink,side*.05,.154,.121,.017,.009,.008,'eye');
        beam(riderHead,ink,[side*.026,.176,.122],[side*.076,.181,.107],.005,.006);
        muscle(riderHead,darkWood,side*.102,.184,.043,.015,.061,.023,'temple');
        beam(torso,silk,[side*.108,.59,.031],[-side*.088,.37,.163],.026,.017);
        beam(torso,leather,[side*.18,.513,-.09],[side*.085,.16,-.155],.018,.01);
      }
      muscle(riderHead,skin,0,.126,.13,.017,.032,.02,'nose');
      muscle(riderHead,lip,0,.087,.119,.027,.005,.006,'mouth');
      muscle(riderHead,darkWood,0,.314,-.044,.082,.096,.076,'cap-crown',-.5);
      muscle(torso,braid,0,.39,-.143,.087,.088,.014,'crest');
      muscle(torso,riderMat,0,.39,-.155,.066,.067,.01,'crest-center');
      for(var n=0;n<3;n++)muscle(torso,silk,Math.sin(n*2.094)*.031,.39+Math.cos(n*2.094)*.031,-.165,.016,.026,.007,'petal').rotation.z=-n*2.094;
      var arms=[],boots=[];
      function adjustable(parent,mat,radius,label){
        return mesh(parent,cylGeo,mat,0,0,0,radius,1,radius,label);
      }
      function armSection(parent,mat,radius,label){
        var section=group(parent,label);
        muscle(section,mat,0,-.5,0,radius,.60,radius,label+'-sleeve');
        return section;
      }
      for(side=-1;side<=1;side+=2){
        blanket(side,braid,.074,.218,.475,.359,1.61,-.153,.11,'blanket-hem');
        blanket(side,riderMat,.069,.194,.451,.371,1.634,-.155,.11,'blanket-skirt');
        blanket(side,leather,.050,.185,.266,.409,1.654,-.111,.14,'saddle-flap');
        beam(body,leather,[side*.337,1.823,-.123],[side*.427,.987,.106],.022,.017,'stirrup-leather');
        beam(body,trim,[side*.372,1.655,.175],[side*.409,1.487,.162],.024,.023,'girth-billet');
        var stirrup=ring(body,brass,side*.446,.982,.113,.094,'stirrup');
        stirrup.scale.y=.104;
        box(body,brass,.087,.026,.151,side*.447,.905,.106,'stirrup-tread');
        var boot=group(body,'rider-foot',side*.445,.984,.136);
        muscle(boot,leather,0,-.019,.049,.075,.068,.122,'boot-vamp',.07);
        muscle(boot,darkWood,0,-.057,.038,.073,.022,.126,'boot-sole');
        boots.push({side:side,foot:boot,thigh:armSection(body,riderMat,.102,'rider-thigh'),
          shin:armSection(body,leather,.071,'rider-shin')});
        var hand=group(body,'rein-hand');
        muscle(hand,skin,0,0,0,.055,.051,.063,'rider-knuckles',.12);
        arms.push({side:side,hand:hand,upper:armSection(body,riderMat,.079,'upper-arm'),
          lower:armSection(body,riderMat,.061,'forearm'),
          front:adjustable(body,trim,.014,'rein-to-bit'),back:adjustable(body,trim,.014,'rein-to-hand')});
      }

      var down=new T.Vector3(0,-1,0),rotation=new T.Quaternion(),bodyInverseRotation=new T.Quaternion(),inverse=new T.Matrix4();
      var a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3();
      var axis=new T.Vector3(),bend=new T.Vector3(),span=new T.Vector3();
      var prevRoot=new T.Vector3(),velocity=new T.Vector3(),goal=new T.Vector3(),toe=new T.Vector3();
      var torsoFrame=new T.Matrix4(),headFrame=new T.Matrix4();
      var phase=0,pace=0,lastTime=-1,airborne=false,lastHeight=0,landingLoad=0,bodyJumpPitch=0;
      var walkOffsets=[0,.50,.75,.25],trotOffsets=[0,.50,.50,0],gallopOffsets=[0,.13,.54,.39];
      var clamp=T.MathUtils.clamp,fullTurn=Math.PI*2;
      function smooth(t){return t*t*(3-2*t);}
      function aim(object,start,end,scale){
        span.subVectors(end,start);
        var length=span.length();
        object.position.copy(start);
        object.quaternion.setFromUnitVectors(down,span.divideScalar(length||1));
        if(scale)object.scale.y=length;
      }
      function connect(object,start,end){
        span.subVectors(end,start);
        var length=span.length();
        object.position.copy(start).addScaledVector(span,.5);
        object.quaternion.setFromUnitVectors(up,span.divideScalar(length||1));
        object.scale.y=length;
      }
      function solveLeg(limb,toeLocal,fold,plant,extension){
        // Sole, fetlock and shoulder targets use the same body coordinate frame.
        var hoofAngle=plant?0:fold*(limb.front?-1.02:.71);
        rotation.setFromAxisAngle(axis.set(1,0,0),hoofAngle);
        a.set(0,.157,-.033).applyQuaternion(rotation).add(toeLocal);
        d.subVectors(a,limb.hip);
        var distance=d.length(),u=limb.upperLength,v=limb.lowerLength;
        d.divideScalar(distance||1);
        var reach=clamp(distance,.20,u+v-.005);
        var projection=(u*u-v*v+reach*reach)/(2*reach);
        bend.set(0,0,limb.front?-1:1).addScaledVector(d,limb.front?d.z:-d.z).normalize();
        var flexion=Math.sqrt(Math.max(0,u*u-projection*projection));
        b.copy(limb.hip).addScaledVector(d,projection).addScaledVector(bend,flexion*mix(limb.front?.13:.36,1,extension));
        // Preserve the sole lock under lateral motion and bridge approaches.
        c.copy(limb.hip).addScaledVector(d,reach);
        aim(limb.upper,limb.hip,b,true);
        limb.upper.scale.y/=u;
        aim(limb.lower,b,c,true);
        limb.lower.scale.y/=v;
        aim(limb.pastern,c,toeLocal,true);
        limb.pastern.scale.y/=.157;
        limb.foot.position.copy(toeLocal);
        limb.foot.quaternion.copy(rotation);
        if(plant)limb.foot.quaternion.premultiply(bodyInverseRotation);
      }
      function alignment(){
        body.updateMatrix();
        bodyInverseRotation.copy(body.quaternion).invert();
        inverse.multiplyMatrices(h.matrix,body.matrix).invert();
        torso.updateMatrix();
        rider.updateMatrix();
        torsoFrame.multiplyMatrices(rider.matrix,torso.matrix);
        neck.updateMatrix();
        head.updateMatrix();
        headFrame.multiplyMatrices(neck.matrix,head.matrix);
      }
      function poseRider(rise,drive,jumpBlend,wave){
        rider.position.set(0,1.91+rise,-.15+drive*.077);
        torso.rotation.x=.12+drive*.63+jumpBlend*.24+wave*.042*drive;
        torso.rotation.z=-body.rotation.z*.55;
        riderHead.rotation.x=-torso.rotation.x*.57;
      }
      function moveRider(drive,jumpBlend,wave){
        for(var k=0;k<arms.length;k++){
          var arm=arms[k],boot=boots[k],s=arm.side;
          a.set(s*.188,.505,.033).applyMatrix4(torsoFrame);
          b.set(s*.273,.315,.154).applyMatrix4(torsoFrame);
          b.z-=.085*drive;
          c.set(s*.238,1.997+.07*drive+jumpBlend*.145,.346+drive*.289+jumpBlend*.145+wave*.027);
          arm.hand.position.copy(c);
          aim(arm.upper,a,b,true);
          aim(arm.lower,b,c,true);
          a.copy(bridleBits[k]).applyMatrix4(headFrame);
          b.copy(a).lerp(c,.52);
          b.y-=.038-drive*.023;
          b.x=s*(.312-drive*.041);
          connect(arm.front,a,b);
          connect(arm.back,b,c);
          a.set(s*.153,.045,.025).add(rider.position);
          b.set(s*.436,1.412+drive*.066,.233+drive*.229+jumpBlend*.071);
          c.copy(boot.foot.position);
          aim(boot.thigh,a,b,true);
          aim(boot.shin,b,c,true);
          boot.foot.rotation.x=.10+drive*.20;
        }
      }
      function animate(dt,speed,jump,lean,time){
        speed=Math.abs(speed);
        var reset=time<lastTime||lastTime<0||h.position.distanceToSquared(prevRoot)>9;
        var jumping=jump>.001;
        velocity.set(0,0,0);
        if(!reset&&dt>0){
          velocity.subVectors(h.position,prevRoot).multiplyScalar(1/dt);
          velocity.y=0;
          velocity.clampLength(0,Math.max(1,speed*1.35));
        }
        if(reset){phase=0;pace=speed;airborne=false;lastHeight=0;landingLoad=0;bodyJumpPitch=0;}
        pace+= (speed-pace)*(1-Math.exp(-dt*10));
        var walkToTrot=smooth(clamp((pace-2.2)/2.8,0,1));
        var trotToGallop=smooth(clamp((pace-5)/3,0,1));
        var activity=smooth(clamp(pace/1.35,0,1));
        var frequency=Math.min(2.55,pace/mix(mix(1.65,2.53,walkToTrot),mix(3.9,5.75,clamp((pace-8)/6.5,0,1)),trotToGallop));
        var duty=mix(mix(.67,.46,walkToTrot),.17,trotToGallop);
        if(!jumping&&airborne){
          // Restore the stride with the lead fore hoof bearing the landing.
          phase=mix(mix(walkOffsets[2],trotOffsets[2],walkToTrot),gallopOffsets[2],trotToGallop)+.014;
          landingLoad=1;
        }else phase=(phase+dt*frequency)%1;
        landingLoad*=Math.exp(-dt*12);
        h.userData.stride=phase;
        var p=phase*fullTurn,roll=Math.sin(p),wave=Math.sin(p-.27);
        var breath=clamp(h.userData.breath||0,0,1);
        var breathing=Math.sin(time*(2.5+breath*3))*(.19+breath*.81);
        var jumpBlend=jumping?smooth(clamp(jump/.48,0,1)):0;
        var rising=jump>lastHeight;
        var targetPitch=jumping?clamp(-(jump-lastHeight)/Math.max(dt,.001)*.052,-.27,.24)*(.58+jumpBlend*.42):0;
        bodyJumpPitch+=(targetPitch-bodyJumpPitch)*(1-Math.exp(-dt*19));
        body.position.y=(Math.cos(p*2)*.018*(1-trotToGallop)+(wave*.079-.022)*trotToGallop)*activity*(1-jumpBlend)-.101*landingLoad;
        body.rotation.set((Math.sin(p+.26)*.098*trotToGallop+Math.sin(p*2)*.013*(1-trotToGallop))*activity*(1-jumpBlend)+bodyJumpPitch,0,-lean*.23+roll*.034*activity);
        neck.rotation.x=(Math.cos(p-.64)*.124*trotToGallop+Math.sin(p)*.035*(1-trotToGallop))*activity-bodyJumpPitch*.50+landingLoad*.065;
        neck.rotation.y=lean*.16+roll*.038*activity;
        head.rotation.x=.185-neck.rotation.x*.58+Math.sin(p-.34)*.044*activity;
        poseSkin(skinGeo,restSkin,sides,0,breathing);
        poseSkin(crest.geometry,crestRest,20,9,0);
        nose.scale.x=(1+breathing*.042);
        for(var k=0;k<ears.length;k++)ears[k].rotation.x=.075*Math.sin(time*3.35+k*1.4)-trotToGallop*.13;
        for(k=0;k<locks.length;k++){
          var crestIndex=(k+2)*20+5;
          locks[k].position.fromBufferAttribute(crestCoords,crestIndex);
          locks[k].position.x+=.057;
          locks[k].position.z+=.052;
          locks[k].rotation.x=neck.rotation.x*sections[k+11][5]-trotToGallop*.28+Math.sin(p-k*.40)*activity*.30;
          locks[k].rotation.z=.10+Math.sin(p-k*.25)*activity*.23;
        }
        tail.rotation.x=.55*trotToGallop+Math.sin(p-.32)*activity*.16;
        tail.rotation.y=lean*.42+.12*Math.sin(time*2.5)+roll*.17*activity;
        tail.rotation.z=.07*Math.sin(time*2.5-.8)+Math.sin(p-.75)*activity*.09;
        poseRider(.025*activity+(.135+wave*.056)*trotToGallop+jumpBlend*.24,trotToGallop,jumpBlend,wave);
        h.updateMatrix();
        alignment();

        for(k=0;k<rig.length;k++){
          var limb=rig[k],offset=mix(mix(walkOffsets[k],trotOffsets[k],walkToTrot),gallopOffsets[k],trotToGallop);
          var localPhase=(phase+1-offset)%1;
          var standing=speed<.10,contact=!jumping&&(standing||localPhase<duty);
          var reach=Math.min(.61,speed*duty/(2*Math.max(.25,frequency)))*activity;
          var rest=limb.hip.z+(limb.front?.105:-.075);
          if(standing)rest+=(k%2?1:-1)*(limb.front?.085:.107);
          var fold=0;
          if(jumping){
            var tuck=limb.front?(rising?1:.68):rising?.39:.86;
            var landing=jumpBlend*tuck;
            goal.set(limb.hip.x,.031+jumpBlend*(limb.front?.58:.45)*tuck,
              rest+landing*(limb.front?(rising?-.27:.47):rising?-.52:.30)).applyMatrix4(h.matrix);
            fold=landing;
            limb.lifting=false;
          }else if(standing){
            goal.set(limb.hip.x,.031,rest).applyMatrix4(h.matrix);
            limb.anchor.copy(goal);
            limb.lifting=false;
          }else if(contact){
            if(reset||!limb.planted){
              // Plant in world space so the supporting hoof stays fixed through a turn.
              var plantReach=reach*(1-2*localPhase/duty);
              limb.anchor.set(limb.hip.x,.031,rest+plantReach).applyMatrix4(h.matrix);
              if(!reset&&h.userData.onHoof)h.userData.onHoof(k,speed,limb.anchor);
            }
            limb.lifting=false;
            goal.copy(limb.anchor);
            goal.y=mix(goal.y,h.position.y+.031,clamp((Math.abs(goal.y-h.position.y-.031)-.04)/.09,0,1));
          }else{
            var swing=clamp((localPhase-duty)/(1-duty),0,1),blend=smooth(swing);
            if(!limb.lifting){
              limb.launch.copy(limb.last);
              if(reset||airborne)limb.launch.set(limb.hip.x,.031,rest-reach).applyMatrix4(h.matrix);
              limb.lifting=true;
            }
            goal.set(limb.hip.x,.031,rest+reach).applyMatrix4(h.matrix);
            goal.addScaledVector(velocity,(1-swing)*(1-duty)/Math.max(.25,frequency));
            goal.lerp(limb.launch,1-blend);
            var lift=Math.sin(Math.PI*swing);
            fold=lift*activity;
            goal.y+=lift*lift*(mix(mix(.17,.34,walkToTrot),limb.front?.68:.56,trotToGallop))*activity;
          }
          limb.last.copy(goal);
          toe.copy(goal).applyMatrix4(inverse);
          solveLeg(limb,toe,fold,contact,jumping?1:activity);
          limb.planted=contact;
        }
        moveRider(trotToGallop,jumpBlend,wave);
        prevRoot.copy(h.position);
        lastHeight=jump;
        lastTime=time;
        airborne=jumping;
      }
      h.userData.parts={body:body,head:head,neck:neck,rider:rider,legs:legs,tail:tail};
      h.userData.animate=animate;
      animate(0,0,0,0,0);
      return h;
    }
    var horse=horseModel('your-horse',0x804a30,rust),rival=horseModel('ito-horse',0x5f5c53,indigo);horse.position.copy(sampleRoute(0).position);rival.position.copy(sampleRoute(3).position);
    var obstacles=[{s:routeLength*.19,lateral:-.75,width:2.1,height:.48,type:'log'},{s:routeLength*.42,lateral:1.4,width:1.25,height:.65,type:'rock'},{s:routeLength*.65,lateral:.3,width:2.2,height:.48,type:'log'},{s:routeLength*.79,lateral:-1.5,width:1.1,height:.58,type:'rock'}];obstacles.forEach(function(o){var p=sampleRoute(o.s),g=group(land,'obstacle-'+o.type,p.position.x+p.normal.x*o.lateral,p.position.y,p.position.z+p.normal.z*o.lateral);g.rotation.y=Math.atan2(p.tangent.x,p.tangent.z);if(o.type==='log'){beam(g,trunk,[-o.width/2,o.height/2,0],[o.width/2,o.height/2,0],o.height/2);for(var k=0;k<3;k++)beam(g,darkWood,[-o.width/2+.2+k*.65,o.height*.65,-.16],[-o.width/2+.2+k*.65,o.height*.8,.16],.025);}else{mesh(g,treeGeo,stone,0,o.height*.45,0,o.width*.5,o.height*.55,.50);}});
    var defense=group(root,'defense-cast'),defenders=[],civilians=[],enemies=[],targets=[];
    for(i=0;i<6;i++){var soldier=person(defense,'defender-'+i,i<2?indigo:cloth);beam(soldier,wood,[.32,.15,.2],[.32,2.5,.2],.035);mesh(soldier,coneGeo,iron,.32,2.63,.2,.07,.30,.04,'spearhead');defenders.push(soldier);targets.push(new T.Vector3());var civ=person(defense,'civilian-'+i,i%2?rust:cloth,i===3||i===5?.73:1);civilians.push(civ);var enemy=person(defense,'distant-threat-'+i,darkWood,.95);enemy.position.set(-6+i*2.1,0,43+i%2*2);enemies.push(enemy);}
    var messenger=person(defense,'ito-returning',indigo);messenger.visible=false;
    var defenseState={units:{gate:2,bridge:2,yard:2},gateOpen:false,progress:0,evacuated:0,total:6,threat:0,phase:'plan',round:1,messengerReturned:false,retreatReady:false,evacuationProgress:0};
    var retreat=[new T.Vector3(-7,0,3),new T.Vector3(-3,0,7),new T.Vector3(0,0,12),new T.Vector3(5,0,14),new T.Vector3(11,0,17),new T.Vector3(11,.27,18.3),new T.Vector3(11,.27,27.7),new T.Vector3(11,0,29),new T.Vector3(11,0,33)];
    function along(points,u,out){var f=T.MathUtils.clamp(u,0,1)*(points.length-1),n=Math.min(points.length-2,Math.floor(f));return out.copy(points[n]).lerp(points[n+1],f-n);}
    function updateDefense(s){Object.assign(defenseState,s);if(s.units)defenseState.units=Object.assign({},s.units);gateTarget=s.gateOpen?1.42:0;var n=0,zones={gate:[-2,9],bridge:[9.65,22],yard:[-7,5]};['gate','bridge','yard'].forEach(function(zone){var count=Math.max(0,Math.min(6,Math.floor(defenseState.units[zone]||0)));for(var k=0;k<count&&n<6;k++,n++){targets[n].set(zones[zone][0]+(k%3)*1.25,0,zones[zone][1]+Math.floor(k/3)*1.25);if(zone==='bridge')targets[n].set(k%2?12.36:9.64,.27,21+Math.floor(k/2)*2.5);}});for(;n<6;n++)targets[n].set(-9+n,0,7);for(var j=0;j<6;j++){enemies[j].position.z=43-defenseState.threat*12+(j%2)*2;enemies[j].rotation.y=Math.PI;}messenger.visible=defenseState.round<3;}
    function setEra(next){era=next;root.userData.era=next;var future=next==='future';wood.color.setHex(future?0x56544a:0x74604a);roofMat.color.setHex(future?0x494d46:0x646154);plaster.color.setHex(future?0x999c88:0xc1b997);cordMat.color.setHex(future?0x39658b:0x18477a);[wood,roofMat,plaster,cordMat].forEach(m=>m.color.convertSRGBToLinear());lampMat.emissiveIntensity=future?0:1.4;lampMat.color.setHex(future?0x443e38:0xffd176).convertSRGBToLinear();pastProps.visible=!future;ruinProps.visible=future;savedProps.visible=next==='saved';wellWater.position.y=future?.08:.35;gateTarget=future?0:1.42;}
    function show(next){mode=next;horse.visible=rival.visible=next==='ride';defense.visible=next==='defense';residents.visible=next!=='defense';if(next==='defense'){setEra('past');updateDefense(defenseState);}else if(next==='estate')gateTarget=era==='future'?0:1.42;}
    function focusCamera(camera,which){var poses={estate:[[21,13,29],[0,1,1]],pillar:[[-4.4,1.85,15.1],[-2.65,1.3,12.25]],well:[[-2,2.3,3.0],[-4,.85,.1]],cord:[[3.29,1.62,13.48],[2.65,1.23,12.28]],defense:[[28,33,40],[4,0,15]],ending:[[17,10,25],[0,1,1]]},p=poses[which]||poses.estate;camera.position.set.apply(camera.position,p[0]);camera.lookAt(p[1][0],p[1][1],p[1][2]);camera.updateMatrixWorld();}
    function tick(dt,time){if(disposed)return;gateAngle+=(gateTarget-gateAngle)*Math.min(1,dt*5);doors[0].rotation.y=-gateAngle;doors[1].rotation.y=gateAngle;waterMat.color.setHex(era==='future'?0x687a77:0x65878b).convertSRGBToLinear();if(mode!=='defense')return;var a=Math.min(1,dt*5);for(var j=0;j<6;j++){var p=defenders[j],moving=p.position.distanceToSquared(targets[j])>.02;p.position.lerp(targets[j],a);p.rotation.y=Math.PI;p.userData.legs.forEach(function(l,k){l.rotation.x=moving?Math.sin(time*7+k*Math.PI)*.3:0;});var evacuation=Math.max(0,Math.min(1,(defenseState.evacuationProgress-2*Math.floor(j/2))*.5)),c=civilians[j];c.visible=true;along(retreat,evacuation,tmpA);tmpA.x+=(j%2?1:-1)*(.4+(1-evacuation)*.35);tmpA.z+=(Math.max(0,evacuation*6-5)-Math.max(0,1-evacuation*6))*Math.floor(j/2)*.9;c.position.copy(tmpA);c.rotation.y=evacuation>.01?Math.atan2(11-c.position.x,33-c.position.z):.3;c.userData.legs.forEach(function(l,k){l.rotation.x=defenseState.phase==='run'&&evacuation>0&&evacuation<1?Math.sin(time*6+k*Math.PI+j)*.23:0;});}if(messenger.visible){var u=defenseState.messengerReturned?1:Math.min(defenseState.units.bridge<2?.2:.95,defenseState.progress*7.5/Math.max(2.1,5.5-defenseState.units.bridge*.65));along(retreat,1-u*.75,messenger.position);messenger.position.x+=.75;messenger.rotation.y=Math.PI;messenger.userData.legs.forEach(function(l,k){l.rotation.x=u<1&&defenseState.phase==='run'?Math.sin(time*9+k*Math.PI)*.5:0;});}}
    // The two roof-hung lights visibly keep their suspension even in the ruined era.
    var lampMat=material(0xd8b66b,{emissive:0x7c521b,emissiveIntensity:.5});for(var ls=-1;ls<=1;ls+=2){beam(gate,iron,[ls*2.1,3.5,.5],[ls*2.1,2.95,.5],.025);var lantern=group(gate,'suspended-light',ls*2.1,2.75,.5);box(lantern,lampMat,.26,.35,.26,0,0,0);for(var lx=-1;lx<=1;lx+=2)for(var lz=-1;lz<=1;lz+=2)box(lantern,darkWood,.035,.4,.035,lx*.15,0,lz*.15);box(lantern,darkWood,.37,.07,.37,0,.22,0);box(lantern,darkWood,.34,.07,.34,0,-.22,0);}
    // Batch repeated static geometry only; animated actors and the clue objects retain identity.
    function batchStatic(parent){parent.updateMatrixWorld(true);var batches=new Map(),inv=new T.Matrix4().copy(parent.matrixWorld).invert();parent.traverse(function(o){if(!o.isMesh||o.isInstancedMesh)return;var key=o.geometry.uuid+'|'+o.material.uuid;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);});batches.forEach(function(list){if(list.length<4)return;var inst=new T.InstancedMesh(list[0].geometry,list[0].material,list.length),m=new T.Matrix4();inst.name='static-batch-'+list[0].name;list.forEach(function(o,n){m.multiplyMatrices(inv,o.matrixWorld);inst.setMatrixAt(n,m);o.parent.remove(o);});inst.instanceMatrix.needsUpdate=true;parent.add(inst);});}
    batchStatic(land);batchStatic(bridge);batchStatic(mainHouse);batchStatic(storeHouse);batchStatic(stable);batchStatic(ruinProps);batchStatic(savedProps);estate.children.forEach(function(o){if(o.name==='palisade')batchStatic(o);});
    function dispose(){if(disposed)return;disposed=true;scene.remove(root);geometries.forEach(function(g){g.dispose();});materials.forEach(function(m){m.dispose();});textures.forEach(function(t){t.dispose();});}
    root.userData.clues={pillar:scar,well:well.getObjectByName('persistent-triangular-chip'),cord:cord};root.userData.anchors={gate:new T.Vector3(0,0,12),bridge:new T.Vector3(11,.26,23),yard:new T.Vector3(-7,0,3)};
    setEra('past');show('ride');return {root:root,horse:horse,rival:rival,routeLength:routeLength,sampleRoute:sampleRoute,obstacles:obstacles,setEra:setEra,show:show,focusCamera:focusCamera,updateDefense:updateDefense,tick:tick,dispose:dispose};
  }
  return {create:create};
})();
