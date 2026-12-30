/* Ride-only scenery, generated from the course centerline. */
var RG_COURSE=(function(){
  "use strict";

  function create({world,scene}){
    const T=THREE,root=new T.Group(),length=world.routeLength;
    root.name="ride-course-details";
    scene.add(root);
    const geometries=new Set(),materials=new Set(),textures=new Set();
    const wind={value:0},dummy=new T.Object3D(),color=new T.Color();
    const flags=[],grassSections=[],directional={outbound:[],return:[]};
    let seed=0x934ba8,disposed=false;
    function random(){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    const between=(a,b)=>a+(b-a)*random();
    const sample=s=>world.sampleRoute(T.MathUtils.clamp(s,0,length));
    const linear=hex=>new T.Color(hex).convertSRGBToLinear();
    function mesh(name,geometry,material,parent=root){
      const object=new T.Mesh(geometry,material);
      object.name=name;
      parent.add(object);
      return object;
    }
    function geometry(value){geometries.add(value);return value;}
    function material(options,unlit=false){
      const value=unlit?new T.MeshBasicMaterial(options):new T.MeshStandardMaterial(options);
      materials.add(value);
      return value;
    }
    function canvasTexture(w,h,paint){
      const canvas=document.createElement("canvas");
      canvas.width=w;
      canvas.height=h;
      paint(canvas.getContext("2d"));
      const texture=new T.CanvasTexture(canvas);
      texture.encoding=T.sRGBEncoding;
      texture.anisotropy=4;
      textures.add(texture);
      return texture;
    }
    function batch(name,shape,paint,placements){
      const group=new T.InstancedMesh(shape,paint,placements.length);
      group.name=name;
      for(let i=0;i<placements.length;i++){
        const p=placements[i];
        dummy.position.set(p.x,p.y,p.z);
        dummy.rotation.set(p.tilt||0,p.angle,0);
        dummy.scale.set(p.sx,p.sy,p.sz);
        dummy.updateMatrix();
        group.setMatrixAt(i,dummy.matrix);
        group.setColorAt(i,color.setHex(p.color).convertSRGBToLinear());
      }
      group.instanceMatrix.needsUpdate=true;
      if(group.instanceColor)group.instanceColor.needsUpdate=true;
      root.add(group);
      return group;
    }

    const grain=canvasTexture(256,256,ctx=>{
      const image=ctx.createImageData(256,256);
      function layer(size){
        const grid=Float32Array.from({length:size*size},()=>between(-1,1));
        return (u,v)=>{
          const x=u*size,y=v*size,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
          const t=a*a*(3-2*a),f=b*b*(3-2*b),right=(i+1)%size,below=(j+1)%size;
          return T.MathUtils.lerp(T.MathUtils.lerp(grid[j*size+i],grid[j*size+right],t),
            T.MathUtils.lerp(grid[below*size+i],grid[below*size+right],t),f);
        };
      }
      const wash=layer(6),grit=layer(31),gravel=layer(94);
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const u=x/256,v=y/256;
        const value=223+wash(u,v)*14+grit(u,v)*16+gravel(u,v)*19+between(-14,14),i=(y*256+x)*4;
        image.data[i]=value+6;image.data[i+1]=value+4;image.data[i+2]=value;
        image.data[i+3]=255;
      }
      ctx.putImageData(image,0,0);
    });
    grain.wrapS=grain.wrapT=T.RepeatWrapping;
    const dirt=material({map:grain,vertexColors:true,roughness:1});
    const canopyShade=[];
    function shadeAt(x,z){
      let shade=0;
      for(const patch of canopyShade){
        const l=(x-patch.x)/patch.sx,w=(z-patch.z)/patch.sz;
        const d=l*l+w*w;
        if(d<1)shade=Math.max(shade,(1-d)*patch.depth);
      }
      if(shade===0)return 1;
      const flecks=.72+.19*Math.sin(x*2.6+Math.cos(z*3.1))+.09*Math.cos(z*4.1-x*2.3);
      return 1-shade*flecks;
    }
    function addDirt(){
      const xyz=[],rgb=[],uv=[],index=[];
      const across=16,steps=Math.ceil(length/.59);
      let previous=-1;
      const shoulder=linear(0xa59265),edgeColor=linear(0x929265),packed=linear(0x876c4d),loose=linear(0xbfa37a);
      for(let i=0;i<=steps;i++){
        const s=i*length/steps,p=sample(s),z=p.position.z;
        if(z>17.8&&z<28.2&&Math.abs(p.position.x-11)<2){previous=-1;continue;}
        const row=xyz.length/3;
        for(let j=0;j<=across;j++){
          const offset=(j/across-.5)*(7.03+Math.sin(s*.77)*.11+Math.cos(s*1.82)*.07);
          const x=p.position.x+offset*p.normal.x,groundZ=z+offset*p.normal.z;
          xyz.push(x,p.position.y+.039,groundZ);
          const center=1.05+Math.sin(s*.09)*.13+Math.sin(s*.31)*.07;
          const groove=Math.exp(-Math.pow((Math.abs(offset)-center)/.52,2));
          const edges=T.MathUtils.smoothstep(Math.abs(offset),1.9,2.79);
          const mottling=Math.sin(s*.57+offset*3.5)*.052+Math.sin(s*1.71-offset*5.4)*.028;
          color.copy(loose).lerp(packed,Math.min(1,.12+groove*.77)).lerp(shoulder,edges);
          color.lerp(edgeColor,T.MathUtils.smoothstep(Math.abs(offset),2.7,3.52));
          color.multiplyScalar(shadeAt(x,groundZ)*(1+mottling+between(-.024,.024)));
          rgb.push(color.r,color.g,color.b);
          uv.push(offset/1.65+s*.025,s/3.25);
          if(previous>=0&&j<across)index.push(previous+j,previous+j+1,row+j,previous+j+1,row+j+1,row+j);
        }
        previous=row;
      }
      const path=geometry(new T.BufferGeometry());
      path.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
      path.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
      path.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      path.setIndex(index);
      path.computeVertexNormals();
      mesh("packed earth and wheel ruts",path,dirt);
    }

    function placement(p,offset,y,sx,sy,sz,colors){
      return {x:p.position.x+p.normal.x*offset,y,z:p.position.z+p.normal.z*offset,
        sx,sy,sz,angle:random()*Math.PI*2,color:colors[Math.floor(random()*colors.length)]};
    }
    function addWoodland(){
      const stems=[],crowns=[],groves=[];
      const route=[];
      for(let s=0;s<=length;s+=2)route.push(sample(s).position);
      const water=world.root.getObjectByName("river");
      const river=[];
      if(water){
        const a=water.geometry.attributes.position;
        for(let i=0;i<a.count-1;i+=2)river.push({x:(a.getX(i)+a.getX(i+1))*.5,z:(a.getZ(i)+a.getZ(i+1))*.5});
      }
      const existing=[];
      const trees=world.root.getObjectByName("river-trees");
      if(trees)for(const tree of trees.children)existing.push(tree.position);
      const planted=[],leafColors=[0x43583d,0x546a43,0x65794b,0x75834b,0x839454];
      function near(points,x,z,radius){
        const limit=radius*radius;
        return points.some(p=>(p.x-x)**2+(p.z-z)**2<limit);
      }
      function farmGround(x,z){
        return [[-20,56,9,12],[-15,104,8,14],[41,170,7,11],[-35,240,8,12],[-22,32,7,7]]
          .some(([fx,fz,w,d])=>Math.abs(x-fx)<w&&Math.abs(z-fz)<d);
      }
      function plant(x,z,scale){
        const h=scale*between(4.6,7.6),style=random(),angle=between(0,Math.PI*2);
        planted.push({x,z});
        stems.push({x,y:h*.33-.05,z,sx:.16*scale,sy:h*.71,sz:.18*scale,angle,tilt:between(-.06,.06),color:0x79614a});
        for(let i=0;i<3;i++){
          const turn=angle+i*2.4,width=scale*between(1.18,1.89);
          crowns.push({x:x+Math.cos(turn)*scale*.8,y:h*(.65+i*.125),z:z+Math.sin(turn)*scale*.8,
            sx:width,sy:width*(style>.62?1.12:.79),sz:width*between(.78,.97),angle:turn,
            color:leafColors[Math.floor(between(0,5))]});
        }
        canopyShade.push({x:x+h*.58,z:z-h*.32,sx:scale*5.8,sz:scale*4.5,depth:between(.48,.65)});
      }
      for(let s=5;s<length-26;s+=between(13,21)){
        const p=sample(s);
        for(const side of [-1,1]){
          if(random()<.24)continue;
          const off=side*between(7.4,26),x=p.position.x+p.normal.x*off,z=p.position.z+p.normal.z*off;
          if(z<37)continue;
          groves.push({x,z,sx:between(12,24),sz:between(8,18),depth:between(.17,.34)});
          for(let i=0;i<11;i++){
            const row=i<4?1:2.35;
            const dx=x+between(-5.5,5.5)*row,dz=z+between(-4.8,4.8)*row;
            if(dx>84||dx< -105||dz<37||dz>387||farmGround(dx,dz))continue;
            if(near(route,dx,dz,6.1)||near(river,dx,dz,6.8)||near(planted,dx,dz,2.8)||near(existing,dx,dz,3.7))continue;
            plant(dx,dz,between(.68,1.26));
          }
        }
      }
      for(const p of existing){
        if(p.z>37)canopyShade.push({x:p.x+2.8,z:p.z-1.5,sx:5.4,sz:4.5,depth:.42});
      }
      const woodlandMat=material({roughness:.91});
      batch("woodland trunks",geometry(new T.CylinderGeometry(.57,1,1,5)),woodlandMat,stems);
      const canopy=geometry(new T.SphereGeometry(1,8,5));
      const surface=canopy.attributes.position;
      for(let i=0;i<surface.count;i++){
        const x=surface.getX(i),y=surface.getY(i),z=surface.getZ(i);
        const mass=1+.085*Math.sin(x*9.4+z*8.3)*Math.cos(y*5.7+x*3.4);
        surface.setXYZ(i,x*mass,y*mass,z*mass);
      }
      batch("layered woodland crowns",canopy,woodlandMat,crowns);

      const positions=[],colors=[],uv=[],faces=[];
      const cols=66,rows=119,field=linear(0x8c9563),forestFloor=linear(0x4f643f),meadow=linear(0xabb182),edge=linear(0x93986f);
      const turf=canvasTexture(128,128,ctx=>{
        ctx.fillStyle="#fcfaf1";
        ctx.fillRect(0,0,128,128);
        ctx.globalAlpha=.34;
        ctx.drawImage(grain.image,0,0,128,128);
      });
      turf.wrapS=turf.wrapT=T.RepeatWrapping;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const x=-118+i*208/cols,z=392-j*357/rows;
        let woodland=0;
        for(const grove of groves){
          const dx=(x-grove.x)/grove.sx,dz=(z-grove.z)/grove.sz;
          woodland=Math.max(woodland,Math.max(0,1-dx*dx-dz*dz)*grove.depth);
        }
        const terrainNoise=.5+Math.sin(x*.109+Math.cos(z*.087)*2)*.16+Math.cos(z*.131-x*.059)*.16
          +Math.sin(x*.37+z*.22)*.12;
        const outskirts=Math.min(i,cols-i,j,rows-j)/5;
        color.copy(field).lerp(meadow,terrainNoise*.52).lerp(forestFloor,Math.min(1,woodland*2.2));
        color.multiplyScalar(.94+terrainNoise*.17);
        color.lerp(edge,1-Math.min(1,outskirts));
        color.multiplyScalar(shadeAt(x,z));
        positions.push(x,-.045,z);
        colors.push(color.r,color.g,color.b);
        uv.push(x/7.3,z/8.1);
        if(j<rows&&i<cols){
          const n=j*(cols+1)+i;
          faces.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1);
        }
      }
      const patchwork=geometry(new T.BufferGeometry());
      patchwork.setAttribute("position",new T.Float32BufferAttribute(positions,3));
      patchwork.setAttribute("color",new T.Float32BufferAttribute(colors,3));
      patchwork.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      patchwork.setIndex(faces);
      patchwork.computeVertexNormals();
      mesh("meadow and woodland floor",patchwork,material({map:turf,vertexColors:true,roughness:1}));
    }
    addWoodland();
    addDirt();

    const sectionLength=27,sectionCount=Math.ceil(length/sectionLength);
    const roadside=Array.from({length:sectionCount},()=>({pebbles:[],tufts:[],plumes:[],flowers:[]}));
    const stoneColors=[0x937c61,0xb19b7e,0x887d68,0xaaa28d,0xc6b291];
    const grassColors=[0x646d39,0x778445,0x8b9550,0x9b9a51,0x627349];
    const plumeColors=[0xc8b784,0xbaa276,0xd4c6a4,0xc7b894];
    const flowerColors=[0xf0d79b,0xe0c77d,0xcfa8ae,0xddd1aa];
    for(let s=.8;s<length-2;s+=between(.3,.95)){
      const p=sample(s);
      if(p.position.z<36)continue;
      const {pebbles}=roadside[Math.floor(s/sectionLength)];
      const side=random()<.5?-1:1;
      const size=between(.035,.117);
      pebbles.push(placement(p,side*between(1.65,3.45),.041,size,between(.015,.041),size*between(.7,1.5),stoneColors));
    }
    for(let s=0;s<length-3;s+=between(1.05,2.75)){
      const p=sample(s);
      if(p.position.z<38)continue;
      const {tufts,plumes,flowers}=roadside[Math.floor(s/sectionLength)];
      for(const side of [-1,1]){
        const off=side*between(3.75,6.2);
        const thick=Math.sin(s*.13+side)>-.35;
        for(let i=0;i<(thick?5:2);i++){
          const scale=between(.52,1.19);
          const plant=placement(p,off+side*between(0,1.15),-.052,scale,scale,scale,grassColors);
          plant.x+=p.tangent.x*between(-1.25,1.25);
          plant.z+=p.tangent.z*between(-1.25,1.25);
          tufts.push(plant);
          if(thick&&i<2&&random()>.24){
            const height=between(.84,1.32);
            const reed={...plant,sx:height,sy:height,sz:height};
            tufts.push({...reed,color:grassColors[2]});
            plumes.push({...reed,color:plumeColors[Math.floor(random()*plumeColors.length)]});
          }else if(i===2&&random()>.43){
            const blossom={...plant,sy:plant.sy*.67};
            tufts.push(blossom);
            flowers.push({...blossom,color:flowerColors[Math.floor(random()*flowerColors.length)]});
          }
        }
      }
    }
    function windMaterial(){
      const result=material({roughness:1,side:T.DoubleSide});
      result.onBeforeCompile=shader=>{
        shader.uniforms.courseWind=wind;
        shader.vertexShader="uniform float courseWind;\n"+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>",`
          #include <begin_vertex>
          vec3 stand=instanceMatrix[3].xyz;
          float gust=sin(courseWind*1.65+dot(stand.xz,vec2(.23,.17)));
          float flutter=sin(courseWind*3.75+stand.z*.47)*.22;
          transformed.x+=pow(max(position.y,0.),1.65)*(.10*gust+.06*flutter+.07);
          transformed.z+=pow(max(position.y,0.),1.65)*(.055*gust);
        `);
      };
      return result;
    }
    function flora(shape){
      const vertices=[];
      for(let i=0;i<7;i++){
        const a=i*2.39996,r=between(.08,.32),h=between(.32,.81),w=between(.025,.069);
        const dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx;
        if(shape==="leaves"){
          vertices.push(-nx*w,0,-nz*w,dx*r*.44+nx*w,h*.45,dz*r*.44+nz*w,nx*w,0,nz*w);
          vertices.push(-nx*w,0,-nz*w,dx*r*.44-nx*w,h*.45,dz*r*.44-nz*w,dx*r*.44+nx*w,h*.45,dz*r*.44+nz*w);
          vertices.push(dx*r*.44+nx*w,h*.45,dz*r*.44+nz*w,dx*r*.44-nx*w,h*.45,dz*r*.44-nz*w,dx*r,h,dz*r);
          if(i<3)vertices.push(dx*.02+nx*.011,0,dz*.02+nz*.011,dx*.02-nx*.011,0,dz*.02-nz*.011,dx*.078,1.12,dz*.078);
        }else if(shape==="plumes"&&i<3){
          const x=dx*.078,z=dz*.078;
          for(let k=0;k<2;k++){
            const ux=k?dx:nx,uz=k?dz:nz;
            vertices.push(x,.88,z,x+ux*.063,1.03,z+uz*.063,x+dx*.045,1.27,z+dz*.045,
              x,.88,z,x+dx*.045,1.27,z+dz*.045,x-ux*.063,1.03,z-uz*.063);
          }
        }else if(shape==="flowers"&&i<3){
          const x=dx*.042,z=dz*.042;
          for(let k=0;k<5;k++){
            const a1=k*1.2566,a2=(k+.66)*1.2566;
            vertices.push(x,.58,z,x+Math.cos(a1)*.085,.635,z+Math.sin(a1)*.085,
              x+Math.cos(a2)*.086,.625,z+Math.sin(a2)*.086);
          }
        }
      }
      const asset=geometry(new T.BufferGeometry());
      asset.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
      asset.computeVertexNormals();
      return asset;
    }
    const foliage=windMaterial();
    const roadsideKinds=[
      ["pebbles","weathered shoulder gravel",geometry(new T.IcosahedronGeometry(1,0)),material({roughness:1})],
      ["tufts","wind-bent verge grasses",flora("leaves"),foliage],
      ["plumes","pale susuki seed heads",flora("plumes"),foliage],
      ["flowers","wildflowers among grasses",flora("flowers"),foliage]
    ];
    for(let i=0;i<roadside.length;i++){
      if(roadside[i].tufts.length===0)continue;
      const objects=[];
      for(const [category,name,shape,paint] of roadsideKinds){
        const placements=roadside[i][category];
        if(placements.length)objects.push(batch(name,shape,paint,placements));
      }
      grassSections.push({from:i*sectionLength,to:(i+1)*sectionLength,objects});
    }

    function ridge(name,originZ,depth,height,paint,phase){
      const pos=[],indices=[],cols=100,rows=19;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const x=(i/cols-.5)*545,z=originZ-j/rows*depth;
        const profile=.48+.24*Math.sin(x*.033+phase)+.18*Math.cos(x*.063+phase*.8)+.11*Math.sin(x*.117+phase);
        const y=-.35+height*Math.pow(Math.sin(j/rows*Math.PI),1.24)*Math.max(.08,profile);
        pos.push(x,y,z);
        if(j<rows&&i<cols){
          const n=j*(cols+1)+i;
          indices.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1);
        }
      }
      const hills=geometry(new T.BufferGeometry());
      hills.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      hills.setIndex(indices);
      hills.computeVertexNormals();
      mesh(name,hills,material({color:linear(paint),roughness:1}));
    }
    ridge("far blue ridgeline",-85,116,57,0x80968d,2.1);
    ridge("mid wooded ridgeline",-49,67,33,0x70856f,4.6);
    ridge("near valley slopes",-33,45,24,0x7a8968,.45);

    const wood=material({color:linear(0x76543c),roughness:.94});
    const brass=material({color:linear(0xb68f55),metalness:.18,roughness:.62});
    const pole=geometry(new T.CylinderGeometry(.042,.067,1,7));
    const cube=geometry(new T.BoxGeometry(1,1,1));
    function scaled(name,g,paint,parent,x,y,z,sx,sy,sz){
      const item=mesh(name,g,paint,parent);
      item.position.set(x,y,z);
      item.scale.set(sx,sy,sz);
      return item;
    }
    function pointGroup(s,offset,name){
      const p=sample(s),group=new T.Group();
      group.name=name;
      group.position.set(p.position.x+p.normal.x*offset,0,p.position.z+p.normal.z*offset);
      group.rotation.y=Math.atan2(-p.tangent.x,-p.tangent.z);
      root.add(group);
      return group;
    }
    function boardTexture(label,turn){
      return canvasTexture(256,128,ctx=>{
        ctx.fillStyle="#775137";
        ctx.fillRect(0,0,256,128);
        ctx.fillStyle="#322d26";
        ctx.fillRect(9,9,238,110);
        ctx.strokeStyle="#b69a64";
        ctx.lineWidth=2;
        ctx.strokeRect(15,15,226,98);
        ctx.fillStyle="#f2d9a4";
        if(turn){
          ctx.save();
          ctx.translate(128,63);
          ctx.scale(turn,1);
          ctx.beginPath();
          ctx.moveTo(-60,4);ctx.lineTo(21,4);ctx.lineTo(21,23);
          ctx.lineTo(61,-2);ctx.lineTo(21,-29);ctx.lineTo(21,-11);ctx.lineTo(-60,-11);
          ctx.closePath();ctx.fill();ctx.restore();
        }else{
          ctx.font="bold 54px serif";
          ctx.textAlign="center";
          ctx.textBaseline="middle";
          ctx.fillText(label,128,66);
        }
      });
    }
    function board(s,offset,label,turn,direction){
      const group=pointGroup(s,offset,label||"curve warning");
      if(direction==="return")group.rotation.y+=Math.PI;
      if(direction)directional[direction].push(group);
      scaled("stake",pole,wood,group,0,.76,0,1,1.62,1);
      scaled("sign board",cube,wood,group,0,1.49,0,1.34,.69,.095);
      const face=material({map:boardTexture(label,turn)});
      scaled("painted sign face",geometry(new T.PlaneGeometry(1.30,.65)),face,group,0,1.49,.05,1,1,1);
    }
    function bendNotice(fraction){
      const apex=length*fraction,mid=sample(apex);
      for(const direction of ["outbound","return"]){
        const reverse=direction==="return",s=apex+(reverse?1:-1)*11,ref=sample(s);
        const turn=Math.sign((mid.position.x-ref.position.x)*ref.normal.x+(mid.position.z-ref.position.z)*ref.normal.z);
        board(s,reverse?-3.95:3.95,"",(turn||1)*(reverse?-1:1),direction);
      }
    }
    [.132,.275,.436,.716].forEach(bendNotice);
    board(length*.25,-4.5,"野道",0,"outbound");
    board(length*.53,-4.5,"中程",0,"outbound");
    board(length*.53,4.5,"中程",0,"return");
    board(length*.785,4.5,"川門",0,"outbound");
    board(length*.215,-4.5,"野辺",0,"return");

    function crestTexture(field){
      return canvasTexture(160,384,ctx=>{
        ctx.fillStyle=field;ctx.fillRect(0,0,160,384);
        ctx.strokeStyle="#e6d7b6";ctx.lineWidth=3;ctx.strokeRect(11,11,138,362);
        ctx.beginPath();ctx.arc(80,148,44,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle="#e6d7b6";
        for(let i=0;i<3;i++){
          ctx.save();ctx.translate(80,148);ctx.rotate(i*Math.PI*2/3);
          ctx.beginPath();ctx.ellipse(0,-15,10,18,0,0,Math.PI*2);ctx.fill();ctx.restore();
        }
        ctx.fillRect(45,256,70,4);ctx.fillRect(55,266,50,2);
      });
    }
    const flagColors=["#973f34","#334e59"];
    const flagPaint=flagColors.map(field=>material({map:crestTexture(field),side:T.DoubleSide,roughness:.96}));
    function banner(group,index){
      const direction=index===0?1:-1;
      scaled("banner pole",pole,wood,group,0,1.68,0,1,3.46,1);
      scaled("banner finial",pole,brass,group,0,3.52,0,.86,.18,.86);
      scaled("banner arm",cube,wood,group,direction*.42,3.30,0,.94,.045,.045);
      const cloth=geometry(new T.PlaneGeometry(.77,1.88,7,15));
      const object=mesh("dyed battle standard",cloth,flagPaint[index],group);
      object.position.set(direction*.425,2.33,0);
      const positions=cloth.attributes.position;
      flags.push({cloth,positions,phase:index*2.4+group.position.z*.26});
    }
    banner(pointGroup(2,4.22,"starting standard"),0);
    banner(pointGroup(2,-4.22,"starting standard"),1);
    banner(pointGroup(length*.49,4.75,"field standard"),0);
    banner(pointGroup(length*.49,-4.75,"field standard"),1);
    for(const [index,x,z] of [[0,-4.5,15.8],[1,1.25,17.62]]){
      const group=new T.Group();group.position.set(x,0,z);root.add(group);banner(group,index);
    }

    const flecks=[];
    for(let i=0;i<46;i++)flecks.push({x:between(-4.45,4.45),y:between(1,4.2),z:between(-.65,.65),
      sx:between(.036,.086),sy:between(.018,.052),sz:.014,angle:between(0,6.28),tilt:between(0,3.14),
      color:[0xe8ca87,0xea965c,0xf1ddac][i%3]});
    const confettiMaterial=material({transparent:true,opacity:.9,depthWrite:false},true);
    const confetti=batch("finish petals",cube,confettiMaterial,flecks);
    confetti.visible=false;
    const finishStart=sample(2),finishEnd=sample(length-.4);
    const finishCenters={outbound:finishEnd.position,return:finishStart.position};
    let finished=false,burstAge=0,lastDirection="";
    function tick(dt,time,raceState){
      if(disposed||!root.visible)return;
      wind.value=time;
      const direction=raceState&&raceState.direction==="return"?"return":"outbound";
      const travel=raceState&&Number.isFinite(raceState.distance)?raceState.distance:0;
      const location=direction==="return"?length-travel:travel;
      for(const section of grassSections){
        const lower=section.from-location,upper=section.to-location;
        const visible=direction==="return"?lower<=19&&upper>=-62:lower<=62&&upper>=-19;
        for(const object of section.objects)object.visible=visible;
      }
      if(direction!==lastDirection){
        for(const key of Object.keys(directional))for(const sign of directional[key])sign.visible=key===direction;
        lastDirection=direction;
      }
      for(const flag of flags){
        for(let i=0;i<flag.positions.count;i++){
          const x=flag.positions.getX(i),y=flag.positions.getY(i),drop=(.94-y)/1.88;
          flag.positions.setZ(i,drop*(.14*Math.sin(time*4.8-x*5-y*3+flag.phase)+.057*Math.sin(time*7.3+y*6)));
        }
        flag.positions.needsUpdate=true;
        flag.cloth.computeVertexNormals();
      }
      const complete=Boolean(raceState&&raceState.finished);
      if(complete&&!finished)burstAge=0;
      finished=complete;
      confetti.visible=complete&&burstAge<2.2;
      if(confetti.visible){
        burstAge+=dt;
        confetti.position.copy(raceState.podium?sample(41).position:finishCenters[direction]);
        confettiMaterial.opacity=Math.min(.95,(2.2-burstAge)*1.6);
        for(let i=0;i<flecks.length;i++){
          const f=flecks[i];
          dummy.position.set(f.x+burstAge*.34,Math.max(.12,f.y+burstAge*.8-burstAge*burstAge*(.61+(i%4)*.08)),f.z+burstAge*.24);
          dummy.rotation.set(f.tilt+time*2.9,f.angle+time*2.4,time);
          dummy.scale.set(f.sx,f.sy,f.sz);
          dummy.updateMatrix();
          confetti.setMatrixAt(i,dummy.matrix);
        }
        confetti.instanceMatrix.needsUpdate=true;
      }
    }

    function dispose(){
      if(disposed)return;
      disposed=true;
      scene.remove(root);
      geometries.forEach(g=>g.dispose());
      materials.forEach(m=>m.dispose());
      textures.forEach(t=>t.dispose());
      root.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
    }
    tick(0,0);
    return {root,tick,dispose};
  }
  return {create};
})();
