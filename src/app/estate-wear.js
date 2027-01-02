/* 邸の人々の装束: ESTATE_ROBES の型紙から、女房(唐衣裳)・姫君と北の方(袿)・下女(小袖と褶)・主人と貴公子(直衣)・家司(狩衣)・随身(褐衣)・下男(水干)・童を仕立てる。
   make(kind,{face,kasane,fine}) は一人分の姿を返す。形は kind と細かさごとに一度だけ作って使い回し、色は表だけを替える。 */
var ESTATE_WEAR=(()=>{
  const R=ESTATE_ROBES,{bolt,trunk,mix,st,cl,V,PI,noise,table,curve}=R;
  /* ---- 色 ---- 番号: 0 表着/袍 1〜7 内の衣 8 袴 9 唐衣 10 返し衿・裏 11 裳 12 肌 13 白(単・小袖) 14 紐・帯 15 履物・小物 */
  const NONE=0,MARU=1,HISHI=2,KIKKO=3,WAKU=4;
  const set=(p,i,g,f,pat=0,amt=.6,rough=.68)=>{p[i]=[g,f||g,pat,amt,rough];return p;};
  const base=()=>{const p=[];for(let i=0;i<16;i++)set(p,i,"#efe9dc");set(p,12,"#f3dccb",null,0,0,.62);set(p,13,"#f4f0e6",null,HISHI,.10,.8);set(p,14,"#efe8d6");set(p,15,"#1c1715",null,0,0,.42);return p;};
  /* 襲の色目。itsu(五衣)は外から内へ、hitoe は単。並びは『満佐須計装束抄』による(docs/historical-check.md)。
     表と裏の色が違う衣は、裾や袖口に出る裏の色を映して淡く染める。表着(uwa)・唐衣(kara)の取り合わせは演出。
     uchiki は袿姿: いちばん外の袿、そのあとに同じ並びから三枚 */
  const KASANE={
    // 紅梅の匂: 淡い紅梅から内へ濃く。青(緑)の単
    koubai:{kara:["#7f9a4e","#e3e8c4"],ura:"#c9627c",uwa:["#b9a3cc","#e9dff0"],uchi:"#9c2237",itsu:["#f8dfe5","#f0bfcb","#e294aa","#cf6686","#ae3d61"],hitoe:"#5f8a3f",uchiki:[["#f0b9c6","#fbe6ea"],["#e294aa","#f3c3cf"],["#cf6686","#e39bb0"],["#ae3d61","#c9627c"]]},
    // 卯花: 表はみな白、裏に白・黄・青。白い単
    unohana:{kara:["#5f8a58","#dfe9d2"],ura:"#f3f1e6",uwa:["#c3d3a2","#eef3df"],uchi:"#9c2237",itsu:["#fbfaf4","#f8f4e4","#f0e3a4","#a9c586","#cfdfb6"],hitoe:"#fbfaf5",uchiki:[["#86aa62","#dfebcb"],["#fbfaf4","#fffdf5"],["#f0e3a4","#f8f1cf"],["#a9c586","#cfdfb6"]]},
    // 撫子: 蘇芳を内へ淡く三枚、裏の青い白を二枚。紅の単
    nadeshiko:{kara:["#cc6a86","#f7dbe3"],ura:"#6f9150",uwa:["#f3dfe3","#dba3b4"],uchi:"#7c1f33",itsu:["#97304e","#bb5a77","#dc94a8","#a9c586","#d5e3bf"],hitoe:"#b8323f",uchiki:[["#d97392","#f7d6de"],["#97304e","#bb5a77"],["#dc94a8","#efc3cf"],["#b9d09b","#dbe8c8"]]},
    // 紅紅葉: 紅・淡朽葉・黄・濃い青・淡い青。紅の単
    momiji:{kara:["#a93226","#e2bb62"],ura:"#dba53c",uwa:["#b9803f","#e8c67e"],uchi:"#4e1b29",itsu:["#b8322a","#d98b4c","#e6c25e","#4f7a3c","#9dbb74"],hitoe:"#b02a30",uchiki:[["#b5402a","#e6ab64"],["#d98b4c","#efba86"],["#e6c25e","#f3dd98"],["#4f7a3c","#7ba05c"]]},
    // 雪の下: 白を二枚、紅梅を内へ淡く三枚。青(緑)の単
    yukinoshita:{kara:["#8c2f4b","#e3b06a"],ura:"#f4f2ea",uwa:["#8fae5c","#d3e0b0"],uchi:"#a3213a",itsu:["#fbf9f4","#f4f0ea","#d4607f","#e796a9","#f5cbd3"],hitoe:"#4f8038",uchiki:[["#b13550","#eeb2bd"],["#fbf9f4","#fffdf7"],["#d4607f","#eaa2b3"],["#f2bfca","#fae0e5"]]},
    // 松重: 蘇芳の濃い・淡い、萌黄を内へ淡く三枚。紅の単
    matsugasane:{kara:["#5d3c78","#c5aadb"],ura:"#5b7a3d",uwa:["#ead9b4","#b98f55"],uchi:"#46204a",itsu:["#8c2f4b","#b9647c","#6f9a44","#9dbb74","#c9dcae"],hitoe:"#b02a30",uchiki:[["#577a40","#b7cc90"],["#8c2f4b","#b9647c"],["#6f9a44","#9dbb74"],["#b4cf92","#d6e5c0"]]}
  };
  const HAKAMA="#b0202e";
  function lady(k){const q=KASANE[k]||KASANE.koubai,p=base();set(p,0,q.uwa[0],q.uwa[1],MARU,.72,.58);set(p,1,q.uchi,null,NONE,0,.36);q.itsu.forEach((c,i)=>set(p,2+i,c,V2(c,1.22),HISHI,.35,.66));set(p,7,q.hitoe,V2(q.hitoe,1.3),HISHI,.45,.66);
    set(p,8,HAKAMA,null,NONE,0,.46);set(p,9,q.kara[0],q.kara[1],KIKKO,.85,.52);set(p,10,q.ura,V2(q.ura,1.1),HISHI,.3,.6);set(p,11,"#f6f3ea","#8fa9bd",WAKU,.42,.72);set(p,14,"#f4efdf","#c99b3c",HISHI,.7,.6);return p;}
  function casual(k){const q=KASANE[k]||KASANE.koubai,p=base();q.uchiki.forEach((c,i)=>set(p,i,c[0],c[1],i?HISHI:MARU,i?.4:.78,.58));set(p,4,q.hitoe,V2(q.hitoe,1.3),HISHI,.45,.66);set(p,8,HAKAMA,null,NONE,0,.46);return p;}
  function V2(c,k){return "#"+new THREE.Color(c).multiplyScalar(k).getHexString();}
  const man=(o)=>()=>{const p=base();set(p,0,o.ho[0],o.ho[1],o.ho[2],o.ho[3]==null?.6:o.ho[3],o.rough||.62);set(p,1,o.uchi||"#f2ede0",null,HISHI,.2,.7);set(p,2,o.kinu||"#b5404a",null,HISHI,.3,.66);set(p,8,o.sashi[0],o.sashi[1],o.sashi[2],o.sashi[3]==null?.5:o.sashi[3],.62);set(p,9,o.ho[0],o.ho[1],o.ho[2],o.ho[3]==null?.6:o.ho[3],o.rough||.62);set(p,10,o.ura||o.ho[0],null,0,0,.6);set(p,14,o.cord||"#efe6cf",null,0,0,.7);set(p,12,o.skin||"#e8c4a6",null,0,0,.62);set(p,15,o.shoe||"#191513",null,0,0,o.shoe?.8:.36);return p;};
  const PALS={
    aruji:man({ho:["#5a2b40","#8d5a70",WAKU,.55],sashi:["#4c3f6e","#8878ac",MARU,.55],kinu:"#c0424d",skin:"#e6c0a3"}),
    kikoshi:man({ho:["#f3efe4","#d3d6cf",MARU,.65],sashi:["#6a5596","#a996cc",MARU,.6],kinu:"#c2566e",uchi:"#f6d9df",skin:"#f0cbb2"}),
    keishi:man({ho:["#3e5a45","#65826a",HISHI,.5],sashi:["#9a8a66","#b5a684",HISHI,.3],ura:"#8fae7e",cord:"#e9d9a8",skin:"#dcb592"}),
    zuishin:man({ho:["#27354e","#46587a",HISHI,.4],sashi:["#e4ddcc","#cfc6ae",HISHI,.35],ura:"#5f7397",cord:"#b5404a",skin:"#e2c2a4"}),
    toneri:man({ho:["#7a6140","#927750",NONE,0],sashi:["#d3cab5","#bfb59c",NONE,0],cord:"#efe6cf",skin:"#dcbf9f",shoe:"#8f7748",rough:.86}),
    genan:man({ho:["#59606a","#6d747e",NONE,0],sashi:["#8b7f68","#9a8e76",NONE,0],cord:"#d8ceb8",skin:"#cfa683",shoe:"#8f7748",rough:.88}),
    warabe:man({ho:["#c8683a","#edb27a",MARU,.6],sashi:["#6a4c86","#a78dc2",MARU,.5],cord:"#f4ecd8",skin:"#f6dcc8",shoe:"#8f7748"}),
    seimei:man({ho:["#f4f2ea","#cfd6dc",HISHI,.35],sashi:["#4a3a66","#8f7db4",MARU,.6],ura:"#6a558e",kinu:"#7a5aa0",cord:"#5a4280",skin:"#ecc9ae"}),
    monban:man({ho:["#7a3b2a","#9c5a42",HISHI,.4],sashi:["#e4ddcc","#cfc6ae",HISHI,.35],ura:"#b0785c",cord:"#efe6cf",skin:"#dcb592"}),
    gejo:()=>{const p=base();set(p,0,"#8a7350","#a78f68",HISHI,.35,.86);set(p,1,"#efe6d2",null,0,0,.85);set(p,8,"#6d7b86","#8a98a2",HISHI,.3,.86);set(p,14,"#d9cdb0",null,0,0,.8);set(p,15,"#8f7748",null,0,0,.85);set(p,12,"#ecd0ba",null,0,0,.62);return p;}
  };

  // 再現場面や歌合の人: 場面で決めてある色(3〜4色)から装束の色を起こす
  const hex=c=>"#"+("00000"+(c>>>0).toString(16)).slice(-6),blend=(a,b,t)=>"#"+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
  function tinted(role,c){
    const k=(c||[]).map(hex),a=k[0]||"#7a6140",b=k[1]||a,d=k[2]||b,e=k[3]||blend(d,"#ffffff",.5),pale=x=>blend(x,"#fff6e6",.45);
    if(role==="man")return man({ho:[a,pale(a),WAKU,.45],sashi:[b,pale(b),MARU,.4],kinu:blend(d,"#b5404a",.45),cord:pale(d)})();
    if(role==="hunt")return man({ho:[a,pale(a),HISHI,.35],sashi:[b,pale(b),HISHI,.3],ura:d,cord:pale(d)})();
    if(role==="himegimi"){const p=casual("koubai");[a,b,d,e].forEach((x,i)=>set(p,i,x,pale(x),i?HISHI:MARU,i?.4:.7,.58));return p;}
    const p=lady("koubai");set(p,0,b,pale(b),MARU,.6,.58);[blend(b,d,.4),d,blend(d,e,.5),e,pale(e)].forEach((x,i)=>set(p,2+i,x,pale(x),HISHI,.3,.66));set(p,9,a,pale(a),KIKKO,.7,.52);set(p,10,d,pale(d),HISHI,.3,.6);return p;
  }

  /* ---- 布の材質: 番号ごとの色と織り文様、絹のつや、近くでは織り目 ---- */
  let weave=null;
  function pattern(){
    if(weave)return weave;const S=512,layer=draw=>{const c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,S,S);g.strokeStyle=g.fillStyle="#fff";draw(g);return g.getImageData(0,0,S,S).data;};
    const tile=(g,at,f)=>at.forEach(([x,y])=>{for(const a of [-1,0,1])for(const b of [-1,0,1]){g.save();g.translate((x+a)*S,(y+b)*S);f(g);g.restore();}});
    const petal=(g,n,r0,r1,w)=>{for(let k=0;k<n;k++){g.save();g.rotate(k*2*PI/n);g.beginPath();g.moveTo(r0,0);g.quadraticCurveTo((r0+r1)*.5,-w,r1,-w*.35);g.quadraticCurveTo(r1*.95,0,r1,w*.35);g.quadraticCurveTo((r0+r1)*.5,w,r0,0);g.fill();g.restore();}};
    // 臥蝶丸ふうの丸文、花菱、亀甲に丸、立涌
    const maru=layer(g=>tile(g,[[.25,.25],[.75,.75]],g=>{g.lineWidth=5;g.beginPath();g.arc(0,0,74,0,7);g.stroke();g.lineWidth=2;g.beginPath();g.arc(0,0,66,0,7);g.stroke();petal(g,4,18,62,26);g.rotate(PI/4);petal(g,4,20,58,12);g.globalCompositeOperation="destination-out";g.globalCompositeOperation="source-over";g.fillStyle="#000";g.beginPath();g.arc(0,0,15,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(0,0,9,0,7);g.fill();}));
    const hishi=layer(g=>{const at=[];for(let i=0;i<6;i++)for(let j=0;j<6;j++)at.push([(i+.25)/6,(j+.25)/6],[(i+.75)/6,(j+.75)/6]);tile(g,at,g=>{g.scale(1.25,.85);for(let k=0;k<4;k++){g.save();g.rotate(k*PI/2);g.beginPath();g.moveTo(3,0);g.quadraticCurveTo(12,-9,23,0);g.quadraticCurveTo(12,9,3,0);g.fill();g.restore();}});});
    const kikko=layer(g=>{const r=S/12,h=S/ (2*Math.round(S/(r*Math.sqrt(3)*2)))*1;g.lineWidth=3.4;for(let i=-1;i<=5;i++)for(let j=-1;j<=15;j++){const cx=i*S/4+(j&1)*S/8,cy=j*h,k=h/(r*Math.sqrt(3)/2);g.beginPath();for(let q=0;q<=6;q++){const a=q*PI/3,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*k;q?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.save();g.translate(cx,cy);petal(g,6,3,15,5);g.restore();}});
    const waku=layer(g=>{g.lineWidth=7;const n=4;for(let i=-1;i<=n;i++){const x0=(i+.5)*S/n;for(const s of [-1,1]){g.beginPath();for(let y=-10;y<=S+10;y+=6){const x=x0+s*(S/n)*(.25+.17*Math.sin(y/S*4*PI+(i&1)*PI));y<-5?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();}
      for(let k=0;k<2;k++){const y=((k+.25+((i&1)?.5:0))*S/2)%S;for(const d of [-S,0,S]){g.save();g.translate(x0,y+d);petal(g,5,3,24,10);g.restore();}}}});
    const d=new Uint8Array(S*S*4);for(let i=0;i<S*S;i++){d[i*4]=maru[i*4];d[i*4+1]=hishi[i*4];d[i*4+2]=kikko[i*4];d[i*4+3]=waku[i*4];}
    weave=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.magFilter=THREE.LinearFilter;weave.minFilter=THREE.LinearMipmapLinearFilter;weave.generateMipmaps=true;weave.anisotropy=4;weave.needsUpdate=true;return weave;
  }
  function clothMat(pal){ // 一人に一つ。形の面を読み替えるだけなので軽い
    const G=[],F=[],P=[];pal.forEach(([g,f,p,a,r])=>{G.push(new THREE.Color(g).convertSRGBToLinear());F.push(new THREE.Color(f).convertSRGBToLinear());P.push(new THREE.Vector3(p,a,r));});
    const u={uG:{value:G},uF:{value:F},uP:{value:P},uWeave:{value:pattern()},uBreath:{value:0},uBY:{value:new THREE.Vector2(.3,.6)},uWalk:{value:new THREE.Vector4(0,0,1,0)}};
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:0,side:THREE.DoubleSide});m.extensions={derivatives:true};m.userData.uni=u;
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
      sh.vertexShader="attribute vec2 aCloth;varying vec2 vCloth;varying vec2 vWv;uniform float uBreath;uniform vec2 uBY;uniform vec4 uWalk;\n"+sh.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vCloth=aCloth;vWv=uv;transformed.y+=uBreath*smoothstep(uBY.x,uBY.y,position.y);
 if(uWalk.x>0.){float low=1.-smoothstep(0.,uWalk.z,position.y),leg=(aCloth.x>7.5&&aCloth.x<8.5||aCloth.x>14.5||aCloth.x>11.5&&aCloth.x<12.5&&position.y<.4)?1.:.28,s=sin(uWalk.y)*(position.x>0.?1.:-1.);
  transformed.z+=uWalk.x*low*leg*s*uWalk.w;transformed.y+=uWalk.x*low*leg*max(0.,cos(uWalk.y)*(position.x>0.?1.:-1.))*.30*uWalk.w;transformed.x+=uWalk.x*.010*low*sin(uWalk.y+position.z*4.);}`).replace("#include <uv_pars_vertex>","varying vec2 vUnused;").replace("#include <uv_vertex>","");
      if(!/attribute vec2 uv;/.test(sh.vertexShader)&&!/USE_UV/.test(sh.vertexShader))sh.vertexShader=sh.vertexShader;
      sh.fragmentShader="varying vec2 vCloth;varying vec2 vWv;uniform vec3 uG[16];uniform vec3 uF[16];uniform vec3 uP[16];uniform sampler2D uWeave;float gWv=0.;vec3 gP=vec3(0.);\n"+sh.fragmentShader.replace("#include <map_fragment>",`int id=int(floor(vCloth.x+.5));vec3 gc=uG[0],fc=uF[0];gP=uP[0];
 for(int i=1;i<16;i++)if(i==id){gc=uG[i];fc=uF[i];gP=uP[i];}
 vec4 t=texture2D(uWeave,vWv*(gP.x>1.5&&gP.x<2.5?4.6:gP.x>2.5&&gP.x<3.5?4.2:3.1));gWv=gP.x<.5?0.:gP.x<1.5?t.r:gP.x<2.5?t.g:gP.x<3.5?t.b:t.a;
 vec3 c=mix(gc,fc,gWv*gP.y);
 {vec2 q=vWv*900.;float w=fwidth(q.x)+fwidth(q.y);c*=1.+(1.-smoothstep(.5,2.2,w))*.07*(sin(q.x*3.14)*sin(q.y*3.14));}
 diffuseColor.rgb*=c*vCloth.y;`)
        .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n roughnessFactor=gP.z*(1.-.22*gWv*gP.y);")
        .replace("#include <emissivemap_fragment>",`{float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectDiffuse+=vec3(0.);diffuseColor.rgb+=(diffuseColor.rgb*.55+.02)*rim*(1.-gP.z)*1.1;}`).replace("reflectedLight.indirectDiffuse+=vec3(0.);","");};
    m.customProgramCacheKey=()=>"estate-wear1";return m;
  }

  /* ---- 女性 ---- */
  // 座り姿の胴(y, 半幅, 前, 後, 中心)
  const SEAT=[[.06,.24,.21,.20,-.03],[.16,.225,.195,.185,-.03],[.28,.195,.160,.155,-.03],[.38,.182,.146,.135,-.03],[.46,.178,.134,.124,-.032],[.52,.160,.112,.112,-.034],[.565,.126,.088,.096,-.034],[.60,.094,.070,.082,-.032],[.635,.070,.058,.070,-.030],[.665,.060,.054,.064,-.028]];
  const lift=(rows,y0,k=1)=>rows.map(r=>[r[0]+y0,...r.slice(1).map((v,i)=>i<3?v*k:v)]);
  function bust(B,T,o){ // 胴の布。前は衿の線で切る。その奥に小袖と肌
    const {neck,cross,bottom,layer}=o,line=a=>{const k=Math.abs(a);return k>1.5?neck-.004:mix(cross-.012,neck-.010,Math.pow(st(0,1.45,k),.8));};
    B.sheet(40,16,(u,v)=>{const a=(u-.5)*2*PI,y=mix(bottom,line(a),v),p=T(a,y);const f=.006*Math.sin(a*9+noise(a*2,y*6)*2)*st(cross+.02,bottom+.08,y);return [p[0]*(1+f*2),p[1],p[2]+f*(Math.cos(a)>0?1:-1)];},{layer,loop:true,shade:(u,v)=>mix(.78,1,st(0,.35,v)),fold:1});
    B.sheet(16,6,(u,v)=>{const a=(u-.5)*2.7,p=T(a,mix(cross-.05,neck+.004,v),-.010);return p;},{layer:12,fold:0,shade:(u,v)=>mix(.80,.98,v)});
  }
  const arms={
    lap:s=>[[s*.075,.600,-.034],[s*.150,.530,-.030],[s*.262,.355,.030],[s*.205,.300,.150],[s*.105,.300,.232]],
    fan:s=>s<0?[[-.075,.600,-.034],[-.150,.530,-.030],[-.262,.375,.030],[-.232,.415,.098],[-.160,.464,.138]]:arms.lap(1)
  };
  function seatedLady(fine,o){
    const kara=o.kara,B=bolt(fine),T=trunk(SEAT),neck=.655,cross=kara?.475:.485;
    const H=R.lapField({caps:[{a:[-.10,.12,-.02],b:[-.20,.075,.24],r:.085,w:.150},{a:[.10,.12,-.02],b:[.215,.085,.25],r:.090,w:.150},{a:[-.20,.05,.24],b:[.05,.05,.13],r:.055,w:.15},{a:[.215,.055,.25],b:[-.03,.05,.14],r:.055,w:.15},{a:[-.10,.13,-.10],b:[.10,.13,-.10],r:.10,w:.20}]});
    const inner=kara?[0,1,2,3,4,5,6,7]:[0,1,2,3,4];
    R.under(B,H,{layer:8,arc:1.5,r:.50,cz:-.02});
    R.skirts(B,H,{layers:inner,rx:kara?.62:.55,front:kara?.56:.50,back:kara?.52:.50,cz:-.03,step:kara?.0135:.020,open:kara?.125:.115,fold:.011,seed:o.seed||3});
    bust(B,T,{neck,cross,bottom:.12,layer:0});
    R.collars(B,T,{neck,cross,low:.23,layers:inner.concat(13),width:.046,step:kara?.0088:.0125});
    const A=arms[o.pose]||arms.lap,floor=(x,z)=>H(x,z)+(kara?.054:.040),half=[[0,.050],[.25,.056],[.5,.056],[.8,.054],[1,.058]],drop=[[0,.05],[.22,.17],[.5,.27],[.8,.17],[1,.118]];
    const ends={};for(const s of [-1,1]){const up=o.pose==="fan"&&s<0;
      ends[s]=R.sleeve(B,s,{arm:A(s),half,drop:up?[[0,.05],[.22,.18],[.5,.28],[.8,.31],[1,.30]]:drop,from:kara&&!o.whole?.55:0,layer:0,under:kara?[1,2,3,4,5,6,7]:[1,2,3,4],step:kara?.0105:.015,floor,flare:.055,flareAt:t=>st(.2,.7,t),seed:s>0?1:4,ext:.030,waves:12});
      if(kara)R.sleeve(B,s,{arm:A(s),half,grow:.019,drop:up?[[0,.06],[.22,.17],[.5,.24],[.8,.26],[1,.26]]:[[0,.06],[.22,.17],[.5,.225],[.8,.150],[1,.11]],layer:9,lipLayer:10,step:.004,floor,lay:.020,flare:.060,flareAt:t=>st(.2,.7,t),seed:s>0?1:4,ext:.03,to:.70,waves:12});}
    if(kara){ // 唐衣: 背から腰までの短い上着。前は開き、衿を外へ返す
      const e=y=>mix(.62,.98,st(.60,.30,y))+.55*st(.56,.635,y),yb=.255;
      B.sheet(34,12,(u,v)=>{const y=mix(yb,neck-.012,v),a0=e(y),a=mix(a0,2*PI-a0,u),fl=.012*st(.38,yb,y);return T(a,y,.017+fl+.004*Math.sin(a*8)*st(.45,yb,y));},{layer:9,lip:["v0","u0","u1"],lipLayer:10,out:1,shade:(u,v)=>mix(.86,1,st(0,.3,v))});
      const cy=[[PI,neck+.006],[2.3,neck+.002],[1.55,neck-.008],[1.02,neck-.034],[.72,mix(neck,yb,.30)],[.80,mix(neck,yb,.62)],[.965,yb+.004]]; // 返し衿: 首の後ろから肩を越え、前の縁に沿って下りる
      for(const s of [-1,1])B.sheet(5,26,(u,v)=>{const [a,y]=curve(cy,v),w=mix(.030,.058,st(.12,.5,v)),b=(a+u*w/.16*st(.10,.42,v))*s,yy=y-u*mix(.030,.010,st(.15,.5,v));return T(b,yy,.036+.012*st(.38,.8,v)+.007*Math.sin(u*PI)-.008*u);},{layer:10,lip:["u0","u1"],thick:.004,out:-s,fold:0,minV:13});
      // 裳: 腰の後ろから床へ引くひだ。上の帯(大腰)と、斜めに引く二筋の飾り帯(引腰)
      const back=(z)=>H(0,z)+.03,mp=[[0,.30,-.205],[0,.24,-.235],[0,.17,-.285],[0,.120,-.37],[0,.088,-.49],[0,.072,-.63],[0,.034,-.84],[0,.020,-1.10],[0,.016,-1.34]],W=t=>mix(.17,.50,Math.pow(st(0,1,t),.8));
      const mo=(b,t,h=0)=>{const p=curve(mp,t),x=b*W(t),pl=Math.abs(((b*11+50)%1)*2-1),d=V.nrm(V.sub(curve(mp,Math.min(1,t+.02)),curve(mp,Math.max(0,t-.02)))),n=[0,-d[2],d[1]],k=n[1]<0||n[2]>0&&Math.abs(n[1])<.2?-1:1,bend=Math.pow(Math.abs(b),2)*.085*(1-st(.15,.5,t)),q=h+.011*pl+.008*Math.sin(t*13+b*3)*st(.4,.6,t);return [x,Math.max(.012,p[1]+n[1]*k*q-Math.pow(Math.abs(b),2.4)*.008*st(.3,.5,t)),p[2]+n[2]*k*q+bend];};
      B.sheet(66,24,(u,v)=>mo(u*2-1,v),{layer:11,out:-1,lip:["v1","u0","u1"],fold:1.8,minU:22,uv:.8});
      B.sheet(16,2,(u,v)=>{const p=T(PI+(u-.5)*2.5,mix(.335,.270,v),.034);return p;},{layer:14,out:1,lip:["v0","v1"],fold:0});
      for(const s of [-1,1])B.sheet(2,20,(u,v)=>mo(s*mix(.10,.62,v)+(u-.5)*.07/mix(.22,1,v),mix(.03,.94,v),.022),{layer:14,out:-1,fold:0,lip:["u0","u1"],thick:.003,minV:10});
      // 前で結ぶ小腰
      for(const s of [-1,1])R.strap(B,[T(s*1.75,.315,.040),T(s*1.35,.316,.050),T(s*.95,.317,.062),T(s*.5,.315,.036),T(s*.2,.311,.026),T(0,.308,.026)],.014,13,{up:(p)=>[p[0],0,p[2]+.03],n:16,min:8,lip:["v0","v1"]});
const kx=T(0,.308,.032); // 結び目と二つの輪、垂れる端
      R.knob(B,kx,[.011,.010,.008],13,{nu:10,nv:6});
      for(const s of [-1,1]){R.strap(B,[kx,V.add(T(s*.16,.318,.040),[0,0,0]),T(s*.34,.312,.046),T(s*.30,.298,.042),T(s*.12,.300,.036),kx],.012,13,{up:()=>[0,0,1],n:14,min:8});
        R.strap(B,[kx,T(s*.10,.285,.036),T(s*.17,.250,.040),T(s*.20,.205,.050)],.013,13,{up:()=>[0,0,1],n:8});}
    }
    return {B,ends,H,wrist:s=>A(s)[4],neck:[0,.655,-.012],hair:[[0,.690,-.070],[0,.640,-.098],[0,.56,-.146],[0,.45,-.182],[0,.34,kara?-.215:-.200],[0,.235,-.255],[0,kara?.172:.150,-.330],[0,kara?.132:.085,-.45],[0,kara?.108:.050,-.60],[0,kara?.072:.038,-.80],[0,kara?.052:.030,-1.02]]};
  }
  const STAND=[[.70,.215,.165,.175,-.03],[.90,.190,.150,.150,-.025],[1.02,.180,.142,.132,-.024],[1.12,.180,.134,.122,-.026],[1.18,.162,.112,.112,-.028],[1.225,.128,.088,.096,-.028],[1.26,.095,.070,.082,-.026],[1.295,.070,.058,.070,-.024],[1.325,.060,.054,.064,-.022]];
  function standingLady(fine,o){
    const B=bolt(fine),T=trunk(STAND),neck=1.315,cross=1.14,inner=[0,1,2,3,4];
    const flow=(a,y,i)=>{const t=cl((.98-y)/.98),s=Math.sin(a),k=Math.cos(a),tr=k<0?st(.72,1,t)*.46*Math.pow(-k,1.6):0,rx=mix(.182,.330,Math.pow(t,1.15)),rz=k>0?mix(.145,.255,Math.pow(t,1.3)):mix(.140,.250,t)+tr,q=1/Math.sqrt(s*s/(rx*rx)+k*k/(rz*rz)),f=1+(.030*Math.sin(a*11+noise(a*2,y*2)*2)+.018*Math.sin(a*23+y*3))*st(.06,.6,t);return [s*q*f,y,-.026+k*q*f];};
    const gap=(y,i)=>Math.max(.004,mix(.012,.120,Math.pow(cl((.98-y)/.98),1.2))-i*.015),layers=inner.length;
    const pt=(u,v,i,yb)=>{const y=mix(.98,yb,v),e=Math.asin(cl(gap(y,i)/.25,0,.95)),a=e+u*(2*PI-2*e),p=flow(a,y,i),r=1-i*.017;return [p[0]*r,p[1]+(p[1]<.06&&Math.cos(a)<0?.012:0),(p[2]+.026)*r-.026];};
    // 緋の長袴
    B.sheet(24,14,(u,v)=>{const a=(u-.5)*2.6,y=mix(.92,.014,v),p=flow(a,y,0),k=.80-.012*Math.cos(a*22);return [p[0]*k,y,(p[2]+.026)*k-.026+.035*st(.80,1,v)];},{layer:8,out:1,shade:(u,v)=>mix(.65,.95,v)});
    B.sheet(70,24,(u,v)=>pt(u,v,0,.050),{layer:0,out:1,lip:["v1","u0","u1"],shade:(u,v)=>mix(.96,1,v)});
    for(let i=1;i<layers;i++){B.sheet(70,1,(u,v)=>{const p=pt(u,mix(.965,1,v),i,.050-i*.0115),a=Math.atan2(p[0],p[2]),bk=Math.pow(Math.max(0,-Math.cos(a)),2);return [p[0]*(1+.02*i*bk*.6),p[1],p[2]-bk*i*.016];},{layer:i,out:1,lip:fine?["v1"]:[],thick:.004,shade:(u,v)=>mix(.6,1.03,v)});
      for(const e of [0,1])B.sheet(3,24,(u,v)=>pt(e?1-u*.022*st(-.02,.25,v):u*.022*st(-.02,.25,v),v,i,.050-i*.0115),{layer:i,out:e?-1:1,fold:0,minV:10,lip:fine?["u0"]:[],thick:.004,shade:(u,v)=>mix(1.03,.6,u)});}
    bust(B,T,{neck,cross,bottom:.93,layer:0});
    R.collars(B,T,{neck,cross,low:.86,lowA:-.16,layers:inner.concat(13),width:.046,step:.0125});
    const A=s=>[[s*.075,1.262,-.028],[s*.152,1.190,-.026],[s*.262,1.000,.020],[s*.205,.935,.150],[s*.118,.930,.262]];
    const ends={};for(const s of [-1,1])ends[s]=R.sleeve(B,s,{arm:A(s),half:[[0,.050],[.25,.056],[.5,.054],[.8,.052],[1,.056]],drop:[[0,.05],[.22,.18],[.5,.34],[.8,.46],[1,.50]],layer:0,under:[1,2,3,4],step:.015,flare:.040,flareAt:t=>st(.2,.6,t),seed:s>0?1:4,ext:.03,waves:12,fold:.014});
    return {B,ends,wrist:s=>A(s)[4],neck:[0,1.315,-.006],carry:[0,.955,.300],hair:[[0,1.350,-.064],[0,1.300,-.092],[0,1.22,-.138],[0,1.10,-.168],[0,.96,-.184],[0,.80,-.206],[0,.64,-.236],[0,.48,-.268],[0,.34,-.305],[0,.22,-.36]]};
  }

  /* ---- 男性 ---- 立ち姿の胴。帯で締め、その上に布がふくらむ */
  const MAN=[[.74,.205,.160,.165,-.012],[.86,.190,.142,.150,-.010],[.925,.172,.124,.132,-.010],[.965,.196,.158,.146,-.008],[1.04,.196,.156,.142,-.010],[1.14,.196,.144,.136,-.014],[1.22,.192,.128,.126,-.018],[1.275,.176,.110,.113,-.020],[1.318,.136,.088,.096,-.020],[1.350,.088,.070,.082,-.016],[1.375,.066,.064,.070,-.010]];
  const blade=(B,T,o)=>{ // 盤領: 首を巡る丸い衿と、右の首元で留める蜻蛉
    const y=o.y,tilt=a=>y-.012*Math.cos(a),ring=(r,h,y0,layer)=>B.sheet(26,4,(u,v)=>{const a=u*2*PI,k=v*PI;return [Math.sin(a)*(r+.010*Math.sin(k)),tilt(a)+y0+h*(v-.5),-.010+Math.cos(a)*(r*.98+.010*Math.sin(k))];},{layer,loop:true,fold:0,lip:["v1"],thick:.010,out:1,minU:12,minV:2});
    ring(.0605,.034,.004,0);ring(.0545,.030,.017,13);
    R.knob(B,[-.052,y+.004,.046],.0095,14);R.strap(B,[[-.066,y-.002,.024],[-.058,y+.008,.042],[-.044,y+.006,.055]],.007,14,{up:p=>[p[0],0,p[2]],n:6});
  };
  // 打ち合わせの縁。右の首元から脇へ下りる
  const seam=(B,T,y0,y1,a0,a1,layer=0)=>B.sheet(2,14,(u,v)=>{const y=mix(y0,y1,v),a=mix(a0,a1,st(0,.5,v))+u*.10;return T(a,y,.004+.004*(1-u));},{layer,lip:["u0"],thick:.006,out:1,fold:0,minV:6,shade:u=>mix(1.05,.94,u)});
  function foot(B,s,x,z,kind,yaw){let y0=0; // asagutsu 浅沓 / tabi 襪(しとうず) / room 素足 / bare 素足に草履 / waraji
    const c=Math.cos(yaw),n=Math.sin(yaw),put=(px,py,pz)=>[x+px*c+pz*n,py+y0,z-px*n+pz*c];
    if(kind==="asagutsu")B.sheet(18,9,(u,v)=>{const a=u*2*PI,L=.140*(Math.cos(a)>0?1:.92),w=.052,up=Math.sin(v*PI*.5),r=Math.cos(v*PI*.5*.86),toe=Math.max(0,Math.cos(a));return put(Math.sin(a)*w*mix(1,.72,v)*(1-.25*toe*toe),.004+up*(.058+.018*toe*(1-v)*2),.045+Math.cos(a)*L*mix(1,.62,v)+.02*v);},{layer:15,loop:true,fold:0,minU:10,minV:4});
    else{if(kind==="tabi"||kind==="room"){y0=-.012;}B.sheet(16,6,(u,v)=>{const a=u*2*PI,k=v*PI/2,t=Math.max(0,Math.cos(a));return put(Math.sin(a)*.043*Math.cos(k),.016+.052*Math.sin(k)*(1-.62*t),.035+Math.cos(a)*(.115)*Math.cos(k*.92));},{layer:kind==="bare"||kind==="room"?12:13,loop:true,fold:0,minU:9,minV:3});
      if(y0)return;B.sheet(16,1,(u,v)=>{const a=u*2*PI;return put(Math.sin(a)*.052,.014*v,.035+Math.cos(a)*.128);},{layer:15,loop:true,fold:0,minU:9,lip:["v1"],thick:.02});
      for(const e of [-1,1])R.strap(B,[put(e*.046,.020,.02),put(e*.034,.050,.060),put(0,.040,.115)],.010,15,{n:6,min:4});}
  }
  function legs(B,o){ // 指貫: 膝の下までふくらみ、足首でくくって布がかぶさる。小袴: 膝下でくくる
    const full=o.full;for(const s of [-1,1]){
      const rows=full?[[.050,.050,.052,s*.108,.012],[.085,.078,.080,s*.110,.014],[.115,.122,.128,s*.112,.018],[.20,.142,.150,s*.112,.020],[.38,.140,.148,s*.106,.016],[.62,.132,.142,s*.096,.004],[.90,.094,.114,s*.074,-.008]]
        :[[.360,.058,.060,s*.098,.010],[.385,.086,.088,s*.100,.012],[.42,.112,.118,s*.102,.014],[.52,.122,.130,s*.100,.012],[.70,.120,.134,s*.092,.002],[.90,.094,.114,s*.074,-.008]];
      const y0=rows[0][0];B.sheet(40,24,(u,v)=>{const y=mix(.90,y0,v),a=u*2*PI,[rx,rz,x,z]=table(rows,y),g=st(y0+.36,y0+.03,y),f=1+.055*mix(.55,1,g)*Math.sin(a*8+noise(a*1.2+s,y*3)*2.6)+.035*g*Math.sin(a*17+s);return [x+Math.sin(a)*rx*f,y,z+Math.cos(a)*rz*f];},{layer:8,loop:true,fold:2.2,shade:(u,v)=>mix(.74,1,st(0,.35,v))*mix(1,.80,st(.93,1,v))});
      if(!full){ // すねと脛巾、くくり緒
        B.sheet(16,6,(u,v)=>{const a=u*2*PI,y=mix(.39,.06,v),r=mix(.050,.036,v)*(1+.16*Math.sin(v*PI));return [s*.098+Math.sin(a)*r,y,.008+Math.cos(a)*r-.006*Math.sin(v*PI)];},{layer:o.gaiter?13:12,loop:true,fold:0,minU:8});
        if(o.gaiter)for(const y of [.335,.105])B.sheet(14,1,(u,v)=>{const a=u*2*PI,r=y>.2?.055:.045;return [s*.098+Math.sin(a)*r,y+.012*v,.004+Math.cos(a)*r];},{layer:14,loop:true,fold:0});
        R.strap(B,[[s*.098+.03,.385,.070],[s*.098+.045,.34,.080],[s*.098+.040,.29,.082]],.010,14,{up:()=>[0,0,1],n:5});}
      foot(B,s,s*.112,full?.012:.010,o.foot,s*.14);}
  }
  const cord=(B,e,o)=>{ // 袖括り: 袖口に通した緒と、下に垂れる端
    const n=fineN(B,26);for(let i=0;i<n;i++){const a=i/n,b=a+.55/n,p=e.ring(.975,a),q=e.ring(.975,b),c=e.ring(.975,(a+.5)%1);const out=x=>V.add(x,V.nrm(V.sub(x,c)),.0035);R.strap(B,[out(p),out(e.ring(.975,(a+b)/2)),out(q)],.009,14,{up:x=>V.sub(x,c),n:2,min:1});}
    const d=e.ring(.98,.5);for(const k of [-1,1])R.strap(B,[d,[d[0]+k*.008,d[1]-.05,d[2]+.004],[d[0]+k*.014,d[1]-.12,d[2]+.006]],.009,14,{up:()=>[0,0,1],n:4,min:2});
  },fineN=(B,n)=>B.fine?n:Math.round(n*.45);
  const manArm={
    front:s=>[[s*.070,1.312,-.018],[s*.186,1.268,-.018],[s*.296,1.010,.010],[s*.205,.985,.150],[s*.070,1.010,.225]],
    down:s=>[[s*.070,1.312,-.018],[s*.188,1.266,-.018],[s*.262,.985,.000],[s*.270,.86,.090],[s*.250,.80,.175]],
    hold:s=>s<0?[[-.070,1.312,-.018],[-.188,1.266,-.018],[-.280,1.000,.030],[-.245,1.03,.150],[-.215,1.08,.245]]:manArm.down(1)
  };
  function standingMan(fine,o){
    const B=bolt(fine),T=trunk(MAN),kind=o.kind,noshi=kind==="noshi",suikan=kind==="suikan",A=manArm[o.arm||"front"];
    legs(B,{full:o.full!==false,foot:o.foot||"asagutsu",gaiter:o.gaiter});
    // 胴: 帯の上のふくらみまで一枚
    B.sheet(46,20,(u,v)=>{const a=u*2*PI,y=mix(.90,1.372,v),f=.006*st(1.14,.97,y)*Math.sin(a*11+noise(a*2,y*5)*2.4)+.004*Math.sin(a*4+y*9);return T(a,y,.004+f);},{layer:0,loop:true,shade:(u,v)=>mix(.80,1,st(0,.18,v))});
    blade(B,T,{y:1.378});
    if(noshi){ // 直衣: 裾まわりに横布の襴。両脇は張り出す
      const hem=.40,F=(a,y)=>{const t=cl((.93-y)/(.93-hem)),s=Math.sin(a),k=Math.cos(a),e=2.6,rx=mix(.176,.262,Math.pow(t,.8)),rz=mix(k>0?.134:.140,k>0?.205:.215,Math.pow(t,.9)),r=1/Math.pow(Math.pow(Math.abs(s)/rx,e)+Math.pow(Math.abs(k)/rz,e),1/e),f=1+.030*st(.05,.5,t)*Math.sin(a*9+noise(a*2,y*3)*2)+.10*Math.pow(Math.abs(s),14)*st(.45,.7,t);return [s*r*f,y+.012*Math.cos(a*2)*t,-.008+k*r*f];};
      B.sheet(62,12,(u,v)=>F(u*2*PI,mix(.93,.625,v)),{layer:0,loop:true,shade:(u,v)=>mix(.74,1,st(0,.3,v))});
      B.sheet(62,8,(u,v)=>{const p=F(u*2*PI,mix(.632,hem,v));return [p[0]*1.012,p[1],(p[2]+.008)*1.012-.008];},{layer:9,loop:true,lip:["v0","v1"],lipLayer:10,out:1,shift:.13});
      B.sheet(62,1,(u,v)=>{const p=F(u*2*PI,mix(hem+.02,hem-.018,v));return [p[0]*.985,p[1],(p[2]+.008)*.985-.008];},{layer:2,loop:true,lip:["v1"]});
      seam(B,T,1.352,.93,-.62,-1.02);
    }else if(!suikan){ // 狩衣・褐衣: 前後の身頃は脇を縫わない。後ろは長く、前は短く端折る
      const panel=(a0,a1,y1,spread,back)=>B.sheet(26,16,(u,v)=>{const y=mix(.93,y1,v),t=v,a=mix(a0,a1,u),p=T(a,Math.max(.74,y),.017),k=1+spread*Math.pow(t,1.1),f=.011*st(.05,.6,t)*Math.sin((u-.5)*21+noise(u*4,v*2.4)*2.2),e=1.75*Math.pow(Math.abs(u-.5)*2,2)*.012*t;return [p[0]*k,y+.010*Math.cos((u-.5)*PI)*t*-1,p[2]*(1+spread*.65*t)+(back?-1:1)*(f+.030*t)-(back?-1:1)*e];},{layer:0,lip:["v1","u0","u1"],lipLayer:10,out:1,shade:(u,v)=>mix(.74,1,st(0,.2,v))});
      panel(-1.18,1.18,o.front||.56,.12,false);panel(PI-1.12,PI+1.12,o.back||.24,.16,true);
      seam(B,T,1.352,.93,-.62,-.92);
      // 脇からのぞく単
for(const s of [-1,1]){B.sheet(3,8,(u,v)=>{const y=mix(1.225,.955,v);return T(s*mix(.98,1.34,u),y,.0155);},{layer:1,out:1,fold:0,shade:(u,v)=>.90});
        B.sheet(8,8,(u,v)=>{const a=s*mix(1.0,2.2,u),y=mix(.94,.70,v),p=T(a,Math.max(.74,y),.0135);return [p[0]*(1+.06*v),y,p[2]];},{layer:1,out:1,fold:.6,shade:(u,v)=>mix(.7,.95,v)});}
    }else seam(B,T,1.352,.95,-.62,-.80);
    // 当帯
    B.sheet(40,3,(u,v)=>{const a=u*2*PI;return T(a,mix(.905,.952,v),.013+.006*Math.sin(v*PI));},{layer:suikan?8:noshi||kind==="kari"?0:14,loop:true,lip:["v0","v1"],out:1,fold:0,shade:()=>.90});
    if(suikan){ // 水干: 裾を袴に着込める。胸と袖に菊綴、衿の緒を前で結ぶ
      B.sheet(40,5,(u,v)=>T(u*2*PI,mix(.93,.80,v),.016+.004*Math.sin(u*2*PI*12)*v),{layer:8,loop:true,out:1,fold:2,lip:["v0"]});
      for(const s of [-1,1])for(const y of [1.17,1.08])for(let k=0;k<3;k++)R.knob(B,V.add(T(s*.32,y,.010),[Math.cos(k*2.1)*.010,Math.sin(k*2.1)*.010,0]),[.012,.012,.008],14,{nu:7,nv:4});
      for(const s of [-1,1])R.strap(B,[T(s*.5,1.350,.010),T(s*.10,1.27,.012),T(s*.04,1.20,.014),T(s*.16,1.11,.014)],.011,14,{up:p=>[p[0],0,p[2]+.02],n:9});}
    // 袖
    const wide=o.sleeve||1,ends={};for(const s of [-1,1]){const low=(o.arm==="down"||(o.arm==="hold"&&s>0));
      ends[s]=R.sleeve(B,s,{arm:A(s),half:[[0,.050],[.25,.062],[.5,.062],[.8,.060],[1,.064]],drop:wide<.8?[[0,.05],[.22,.14],[.5,.17],[.8,.20],[1,.21]]:low?[[0,.05],[.22,.18],[.5,.30],[.8,.38],[1,.42]]:[[0,.05],[.22,.18],[.5,.36],[.8,.46],[1,.48]],layer:0,under:noshi?[13,2]:suikan?[13]:[1,2],step:.013,flare:.035,flareAt:t=>st(.2,.6,t),seed:s>0?2:6,ext:wide<.8?.02:.045,waves:11,fold:.015,from:0,lipLayer:10});
      if(o.cord)cord(B,ends[s]);}
    return {B,ends,wrist:s=>A(s)[4],neck:[0,1.392,-.004],arm:o.arm||"front"};
  }
  const MANSEAT=MAN.map(r=>[r[0]-.785,...r.slice(1)]);
  function seatedMan(fine){ // 直衣で安座する姿。指貫の膝が左右に張り、直衣の裾が後ろへ広がる
    const B=bolt(fine),T=trunk(MANSEAT),H=R.lapField({caps:[{a:[-.10,.10,-.02],b:[-.285,.075,.20],r:.085,w:.155},{a:[.10,.10,-.02],b:[.285,.075,.20],r:.085,w:.155},{a:[-.285,.055,.20],b:[.02,.05,.24],r:.060,w:.13},{a:[.285,.055,.20],b:[-.02,.05,.21],r:.060,w:.13},{a:[-.10,.10,-.10],b:[.10,.10,-.10],r:.10,w:.19}]});
    B.sheet(70,16,(u,v)=>{const a=(u-.5)*3.7,r=mix(.10,1,v),k=Math.cos(a),s=Math.sin(a),R0=1/Math.sqrt(s*s/(.45*.45)+(k>0?k*k/(.40*.40):k*k/(.3*.3))),x=s*R0*r,z=.02+k*R0*r;return [x,Math.max(.006,(H(x,z)-.01)*(1-.45*st(.86,1,r))+.010*Math.sin(a*12+noise(a*3,r*3)*2.5)*st(.2,.6,r)),z];},{layer:8,out:-1,lip:["v1"],thick:.02,fold:2});
    R.skirts(B,(x,z)=>H(x,z)+.012,{layers:[9,2],rx:.50,front:.30,back:.56,cz:-.05,step:.020,open:.34,fold:.010,seed:4,r0:.2});
    B.sheet(46,20,(u,v)=>{const a=u*2*PI,y=mix(.10,.587,v),f=.006*st(.35,.18,y)*Math.sin(a*11+noise(a*2,y*5)*2.4)+.004*Math.sin(a*4+y*9);return T(a,y,.004+f);},{layer:0,loop:true,shade:(u,v)=>mix(.80,1,st(0,.18,v))});
    blade(B,T,{y:.593});seam(B,T,.567,.16,-.62,-1.0);
    B.sheet(40,3,(u,v)=>T(u*2*PI,mix(.12,.167,v),.013+.006*Math.sin(v*PI)),{layer:0,loop:true,lip:["v0","v1"],out:1,fold:0,shade:()=>.90});
    const A=s=>[[s*.070,.527,-.018],[s*.186,.483,-.018],[s*.290,.285,.030],[s*.205,.270,.160],[s*.080,.290,.235]],ends={},floor=(x,z)=>H(x,z)+.028;
    for(const s of [-1,1])ends[s]=R.sleeve(B,s,{arm:A(s),half:[[0,.050],[.25,.062],[.5,.062],[.8,.060],[1,.064]],drop:[[0,.05],[.22,.18],[.5,.22],[.8,.20],[1,.17]],layer:0,under:[13,2],step:.013,floor,flare:.030,spread:.45,flareAt:t=>st(.2,.6,t),seed:s>0?2:6,ext:.04,waves:11,fold:.013,lipLayer:10});
    return {B,ends,wrist:s=>A(s)[4],neck:[0,.607,-.004],arm:"front"};
  }
  /* 下女: 筒袖の小袖に褶(しびら)を巻く。髪は背で束ねる */
  function maid(fine){
    const B=bolt(fine),T=trunk(STAND),neck=1.315,cross=1.15;
    const F=(a,y,k=1)=>{const t=cl((.98-y)/.98),s=Math.sin(a),c=Math.cos(a),rx=mix(.180,.215,t)*k,rz=mix(.142,.185,t)*k,q=1/Math.sqrt(s*s/(rx*rx)+c*c/(rz*rz)),f=1+.030*Math.sin(a*8+noise(a*2,y*2)*2)*st(.05,.7,t);return [s*q*f,y,-.022+c*q*f];};
    for(const s of [-1,1])foot(B,s,s*.075,.012,"room",s*.1);
    for(const s of [-1,1])B.sheet(12,3,(u,v)=>{const a=u*2*PI,r=.038;return [s*.075+Math.sin(a)*r,mix(.22,.055,v),.002+Math.cos(a)*r];},{layer:12,loop:true,fold:0});
    B.sheet(52,18,(u,v)=>F(u*2*PI,mix(.98,.135,v)),{layer:0,loop:true,lip:["v1"],out:1,shade:(u,v)=>mix(.9,1,v)});
    B.sheet(2,14,(u,v)=>{const y=mix(.60,.135,v),p=F(-.30+u*.09,y,1.012);return p;},{layer:0,lip:["u0"],out:1,fold:0});
    B.sheet(46,12,(u,v)=>{const a=mix(-2.5,2.5,u),p=F(a,mix(.985,.52,v),1.05+.03*v),f=1+.012*Math.sin(a*26)*st(.05,.3,v);return [p[0]*f,p[1],p[2]*f];},{layer:8,lip:["v1","u0","u1"],out:1,fold:2.4});
    B.sheet(36,2,(u,v)=>T(u*2*PI,mix(.965,1.0,v),.014),{layer:14,loop:true,lip:["v0","v1"],out:1,fold:0});
    for(const s of [-1,1])R.strap(B,[[s*.008,.98,T(0,.98)[2]+.016],[s*.034,.91,T(0,.9)[2]+.028],[s*.045,.82,T(0,.9)[2]+.036]],.022,14,{up:()=>[0,0,1],n:6});
    bust(B,T,{neck,cross,bottom:.96,layer:0});R.collars(B,T,{neck,cross,low:.96,layers:[0,1],width:.040,step:.013});
    const A=s=>[[s*.075,1.262,-.028],[s*.152,1.190,-.026],[s*.240,1.005,.030],[s*.190,.945,.150],[s*.118,.930,.262]],ends={};
    for(const s of [-1,1])ends[s]=R.sleeve(B,s,{arm:A(s),half:[[0,.050],[.25,.056],[.5,.052],[.8,.046],[1,.044]],drop:[[0,.05],[.22,.12],[.5,.13],[.8,.12],[1,.11]],layer:0,under:[1],step:.010,flare:0,seed:3,ext:-.01,fold:.008});
    B.sheet(12,2,(u,v)=>{const a=u*2*PI;return [Math.sin(a)*.040,1.085+.022*v,-.176+Math.cos(a)*.026];},{layer:1,loop:true,fold:0,lip:["v0","v1"]});
    return {B,ends,wrist:s=>A(s)[4],neck:[0,1.315,-.006],carry:[0,.955,.300],tied:1,hair:[[0,1.350,-.064],[0,1.300,-.092],[0,1.22,-.142],[0,1.10,-.168],[0,.98,-.184],[0,.86,-.198],[0,.76,-.21]]};
  }

  /* ---- 一人分を組み立てる ---- */
  const man_={head:1.21,up:.085};
  const KINDS={
    hime:{pal:"casual",build:f=>seatedLady(f,{pose:"lap",seed:5}),lady:1,head:1.28,hand:"hold",fan:"closed"},
    gaze:{pal:"lady",build:f=>seatedLady(f,{pose:"lap",kara:1,seed:3}),lady:1,head:1.24,hand:"hold",fan:"closed"},
    fan:{pal:"lady",build:f=>seatedLady(f,{pose:"fan",kara:1,seed:8}),lady:1,head:1.24,hand:"fan",fan:"open"},
    carry:{pal:"casual",build:f=>standingLady(f,{}),lady:1,head:1.22,hand:"carry"},
    gejo:{build:maid,head:1.20,hand:"carry"},
    aruji:{build:f=>standingMan(f,{kind:"noshi",foot:"tabi"}),...man_,fan:"up",fanAt:[.004,.93,.275]},
    kikoshi:{build:seatedMan,...man_,fan:"up",fanAt:[.004,.24,.285]},
    keishi:{build:f=>standingMan(f,{kind:"kari",cord:1}),...man_},
    saburai:{build:f=>standingMan(f,{kind:"kari",foot:"tabi",cord:1}),...man_},
    seimei:{build:f=>standingMan(f,{kind:"kari",arm:"hold",cord:1}),...man_,hand:"tool"},
    zuishin:{build:f=>standingMan(f,{kind:"kachi",full:false,gaiter:1,foot:"waraji",arm:"hold",front:.60,back:.34,cord:1}),...man_,hand:"tool"},
    toneri:{build:f=>standingMan(f,{kind:"suikan",full:false,gaiter:1,foot:"waraji",arm:"hold",sleeve:.6}),...man_,hand:"tool"},
    genan:{build:f=>standingMan(f,{kind:"suikan",full:false,foot:"bare",arm:"hold",sleeve:.6}),...man_,hand:"tool"},
    warabe:{build:f=>standingMan(f,{kind:"suikan",full:false,foot:"room",arm:"down",cord:1}),...man_,hand:"down"}
  };
  const shapes=new Map();
  function shape(kind,fine){const key=kind+(fine?1:0);if(!shapes.has(key)){const q=KINDS[kind].build(fine),g={q,cloth:q.B.geometry()};if(q.hair)g.hair=R.hairBolt(fine,q.hair,q.tied?{width:t=>mix(.050,.085,st(0,.2,t))*mix(1,.40,st(.30,.48,t)),thick:t=>mix(.024,.016,st(0,.4,t))}:{width:t=>mix(.050,.112,st(0,.16,t))*mix(1,.62,st(.35,1,t)),thick:t=>mix(.026,.013,st(0,.4,t))});shapes.set(key,g);}return shapes.get(key);}
  /* ---- 手と持ち物 ---- 手は estate-hands-data.js の彫った形。腕の先の向きは [指先の向き, 手の甲の向き] */
  const hands=new Map(),GRIP={
    hold:{L:["holdL",[-.72,-.12,.68],[.05,.97,.22],[-.010,-.046,.016]],R:["holdR",[.72,-.12,.68],[-.05,.97,.22],[.010,-.046,.016]]},
    carry:{L:["carryL",[-.35,.20,.90],[.90,.10,.20],[-.004,-.022,.004]],R:["carryR",[.35,.20,.90],[-.90,.10,.20],[.004,-.022,.004]]},
    down:{L:["manL",[-.10,-.70,.70],[.90,.05,.25],[0,-.040,-.010]]},
    grip:{R:["manR",[.20,.22,.95],[-.88,.28,.08],[0,-.036,-.020]]}
  };
  let skinMat=null;const props=new Map(),once=(k,f)=>{if(!props.has(k))props.set(k,f());return props.get(k);};
  const skin=()=>skinMat||(skinMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.58}));
  function hand(name,W,fwd,dor,tint){
    const h=hands.get(name);if(!h)return null;const y=V.nrm(fwd),z=V.nrm(V.add(dor,y,-(dor[0]*y[0]+dor[1]*y[1]+dor[2]*y[2]))),x=V.cross(y,z),g=new THREE.Group();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x),new THREE.Vector3(...y),new THREE.Vector3(...z)));g.position.set(...W);
    const m=new THREE.Mesh(h,once("skin"+tint,()=>{const q=skin().clone();q.color.set(tint).convertSRGBToLinear();if(typeof ESTATE_INDOOR!=="undefined")ESTATE_INDOOR.patch(q,true);return q;}));m.castShadow=true;g.add(m);return g;
  }
  function openHands(parts){for(const [k,p] of parts){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p.pos,3));g.setAttribute("normal",new THREE.BufferAttribute(p.nrm,3));g.setAttribute("color",new THREE.BufferAttribute(p.col,3));g.setIndex(new THREE.BufferAttribute(p.idx,1));hands.set(k,g);}}
  const solid=(c,r=.8)=>once("m"+c+r,()=>{const m=new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:r});if(typeof ESTATE_INDOOR!=="undefined")ESTATE_INDOOR.patch(m,true);return m;});
  const rod=(r0,r1,h,c,x,y,z,n=8,ro)=>{const m=new THREE.Mesh(once("rod"+[r0,r1,h,n],()=>new THREE.CylinderGeometry(r0,r1,h,n)),solid(c,ro));m.position.set(x,y,z);return m;};
  const slab=(w,h,d,c,x,y,z,ro)=>{const m=new THREE.Mesh(once("slab"+[w,h,d],()=>new THREE.BoxGeometry(w,h,d)),solid(c,ro));m.position.set(x,y,z);return m;};
  const bend=(pts,r,c,n=20,ro=.7)=>new THREE.Mesh(once("bend"+pts.join()+r,()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,6)),solid(c,ro));
  const LOAD={
    tray(){const g=new THREE.Group();g.add(slab(.34,.014,.26,"#7a4c2c",0,.01,0));[[0,.13,.34,.012],[0,-.13,.34,.012],[.17,0,.012,.26],[-.17,0,.012,.26]].forEach(([x,z,w,d])=>g.add(slab(w,.030,d,"#7a4c2c",x,.026,z)));[-.07,.07].forEach(x=>g.add(rod(.042,.026,.04,"#e9e2d2",x,.04,0,14,.5)));return g;},
    box(){const g=new THREE.Group();g.add(slab(.27,.075,.19,"#141011",0,.042,0,.3),slab(.278,.010,.198,"#b08a3c",0,.066,0,.35),slab(.282,.030,.202,"#141011",0,.088,0,.3));for(const s of [-1,1])g.add(slab(.010,.112,.206,"#a3303a",s*.05,.050,0));return g;},
    broom(){const g=new THREE.Group();g.add(rod(.011,.013,1.30,"#7d5836",0,-.05,0));const b=rod(.028,.115,.36,"#86683c",0,-.86,0,12,.96);b.scale.z=.45;g.add(b,rod(.030,.034,.05,"#4a3520",0,-.70,0,10));return g;},
    pole(){const g=new THREE.Group();g.add(rod(.010,.012,1.55,"#6e4e30",0,-.24,0));return g;},
    bow(){const g=new THREE.Group();g.add(bend([[.07,-1.02,0],[.0,-.62,0],[-.018,-.1,0],[-.045,.45,0],[-.02,.86,0],[.07,1.14,0]],.013,"#3a1f16"),bend([[.07,-1.02,0],[.07,1.14,0]],.0025,"#e9dfc4",1));for(const y of [-.55,-.3,.2,.5,.75])g.add(rod(.0175,.0175,.035,"#a3303a",y<-.2?-.004:y<.3?-.03:-.036,y,0,7));return g;}
  };
  // 随身の太刀と胡籙(矢を盛る具)
  function arms_(){const g=new THREE.Group();g.add(bend([[.215,.98,.24],[.235,.90,.05],[.245,.86,-.18],[.235,.85,-.46]],.018,"#1b1213",16,.35),bend([[.205,1.045,.37],[.215,.98,.24]],.015,"#e6dcc6",4),rod(.034,.034,.010,"#b08a3c",.213,.985,.245,12,.35));g.children[2].rotation.x=1.05;for(const z of [.10,-.10])g.add(rod(.022,.022,.05,"#b08a3c",.238,z>0?.915:.870,z,8,.4));
    const q=new THREE.Group();q.add(slab(.20,.30,.07,"#2b1a14",0,0,0,.45),slab(.21,.018,.078,"#b08a3c",0,.13,0,.4));for(let i=0;i<9;i++){const x=(i-4)*.021,a=(i-4)*.055,r=rod(.0036,.0036,.66,"#cdb78a",x*1.7,.36,0,4);r.rotation.z=-a;q.add(r);const f=slab(.020,.12,.003,i%2?"#efe7d4":"#5b4632",x*1.7+Math.sin(a)*.27,.36+.27,0);f.rotation.z=-a;q.add(f);}q.position.set(-.10,1.06,-.215);q.rotation.z=.30;g.add(q);return g;}
  function make(kind,o={}){
    const k=KINDS[kind],fine=o.fine!==false,s=shape(kind,fine),g=new THREE.Group(),body=new THREE.Group(),q=s.q;
    const pal=o.colors?tinted(...o.colors):o.pal?PALS[o.pal]():k.lady?(k.pal==="lady"?lady:casual)(o.kasane):(PALS[kind]||PALS.keishi)(),mat=o.mat||clothMat(pal);g.add(body);g.name="wear-"+kind;
    const mesh=(geo,m)=>{const x=new THREE.Mesh(geo,m);x.castShadow=x.receiveShadow=true;body.add(x);return x;};
    mesh(s.cloth,mat);if(s.hair&&GENJI_HEADS.active)mesh(s.hair,GENJI_HEADS.hair(o.face));
    const pivot=new THREE.Object3D(),n=q.neck,hk=(o.headK||1)*k.head;pivot.position.set(...n);body.add(pivot);let head=null;
    if(o.face){head=GENJI_HEADS.make(o.face,{far:!fine,hat:o.hat});head.group.position.set(0,(k.up==null?.080:k.up-(o.headK>1?.018:0))*hk,.016+(k.fwd||0));head.group.scale.multiplyScalar(hk);pivot.add(head.group);}
    // 手
    const tint=k.lady||kind==="gejo"?"#fff2ea":"#fff6ee",put=(set,side)=>{const e=GRIP[set][side],w=q.wrist(side==="L"?1:-1),h=hand(e[0],V.add(w,e[3]),e[1],e[2],tint);if(h)body.add(h);return h;};
    let gripped=null;const fan=(open)=>once(open?"fanO":"fanC",()=>{const D=TSURE_FIGURES._dev,f=D[open?"nyFanOpen":"nyFanClosed"](D.Res(),"low");if(typeof ESTATE_INDOOR!=="undefined")f.traverse(x=>{if(x.isMesh)ESTATE_INDOOR.patch(x.material,true);});return f;}).clone();
    if(k.hand==="carry"){put("carry","L");put("carry","R");}
    else if(k.hand==="hold"){put("hold","L");put("hold","R");}
    else if(k.hand==="fan")put("hold","L");
    else if(k.hand==="tool"){put("down","L");gripped=put("grip","R");}
    else if(k.hand==="down"){put("down","L");}
    if(q.carry&&o.carry){const l=LOAD[o.carry]();l.position.set(...V.add(q.carry,[0,o.carry==="tray"?.030:-.020,.025]));body.add(l);}
    if(o.hold&&gripped){const t=LOAD[o.hold]();const w=q.wrist(-1);t.position.set(w[0]+.012,w[1]-.030,w[2]+.075);t.rotation.set(o.lean||0,0,o.tilt||0);body.add(t);}
    if(kind==="zuishin")body.add(arms_());
    if(k.fan==="closed"){const f=fan(false);f.position.set(-.083,.268,.290);f.rotation.set(0,-.74,.04);body.add(f);}
    if(k.fan==="up"){const f=fan(false);f.children[1].visible=false;f.position.set(k.fanAt[0],k.fanAt[1],k.fanAt[2]);f.rotation.set(.25,0,PI/2+.05);body.add(f);}
    if(k.fan==="open"){const f=fan(true);f.position.set(-.035,.468,.185);f.rotation.set(-.10,-.16,.10);body.add(f);const h=hand("fanR",[-.105,.455,.158],[.93,.25,.25],[-.25,0,.97],tint);if(h)body.add(h);}
    body.traverse(x=>{if(x.isMesh){x.castShadow=x.castShadow||fine;x.raycast=()=>{};x.userData.noAutoShadow=true;}});
    g.userData={pivot,head,mat,body,kind,standing:n[1]>1,stride:k.lady||kind==="gejo"?.035:kind==="aruji"?.03:.12,dispose(){mat.dispose();}};return g;
  }
  return {make,grip:kind=>shape(kind,false).q.wrist(-1),KINDS,openHands,shapes,bolt,KASANE,PALS,lady,casual,clothMat,pattern,seatedLady,standingLady,trunk,bust,base,set};
})();
