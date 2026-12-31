/* 邸の人々の顔: 姉妹作「源氏物語」の頭(原型は「鴻門の会」の頭)を移し、一人ずつ違う顔にする。
   形は scripts/bake-genji-heads.js が GENJI_HEADS_DATA に収め、肌・眉・目・唇はここで人物ごとに描く。
   GENJI_HEADS.make(人物, {far}) は頭の群を返す(原点は両耳の間、正面 +Z、単位 m)。人形の頭には dress() で重ねる。?faces=0 で停止。
   出典: genjimonogatari / -koumonnokai- (同じ作者・MIT)、Blender Studio Human Base Meshes v1.2.0 (CC0)。 */
var GENJI_HEADS=(()=>{
  const NONE=/[?&]faces=0/.test(location.search),DETAIL=IS_TOUCH?.5:1,EYE_DETAIL=IS_TOUCH?.75:1,PI=Math.PI;
  /* ---- ここから源氏物語 stage3d-portraits.js の値と絵付け(単位 mm)。形を変える時は元の作品と揃える ---- */
  // 頬の半幅、顎先の高さ、目の高さ、片目の半幅、開き、目尻、眉の弧、鼻の高さ、口幅、髪際
  var roles = {
    youngGenji: [67,-64,11,15.2,5.8,1.4,3,11,17,64],
    sozu:       [74,-76,13,14.7,4.1,-1.0,3,16,23,80],
    infant:     [73,-51,1,12,5,0,1.8,5,12,65],
    kata1:      [72,-65,12,14,5.7,-1.3,2.8,10,18,67],
    kata2:      [65,-77,17,14.6,4.3,2.5,5.3,15,19,74],
    warawabe1:  [66,-59,9,13.4,5.5,-1.1,3,9,15,63],
    koui:       [68, -69, 11, 16.0, 7.9, .9, 3.0, 9, 15.5, 70], // 姫君: 源氏の値より目を大きく、口と鼻を小さくする
    fujitsubo:  [67, -71, 15, 15.4, 5.65, .55, 4.2, 12.6, 18.5, 73],
    kokiden:    [70, -71, 15, 15.3, 4.6, 3.5, 5.4, 14, 20, 74],
    haha:       [70, -73, 14, 13.7, 4.5,-1.6, 3.6, 14, 20, 71],
    myobu:      [67, -74, 14, 14.2, 5.1, 1.8, 4.4, 14, 19, 72],
    nyobo:      [72, -67, 13, 13.8, 5.2,-0.8, 3.1, 12, 19, 67],
    shonagon:   [72, -70, 15, 14.5, 4.9, 0.4, 3.1, 14, 21, 70],
    otona:      [68, -74, 14, 13.9, 4.7, 2.2, 4.1, 13, 19, 70],
    amagimi:    [69, -72, 14, 14.2, 4.4,-1.2, 3.5, 14, 20, 68],
    murasaki:   [67, -63,  9, 14.9, 6.3, -.35, 3.7, 10.6, 17, 66],
    inuki:      [71, -56,  7, 13.9, 6.0, 2.2, 3.1,  9, 16, 62],
    warawabe:   [70, -57,  7, 14.2, 6.1, 0.2, 3.7, 10, 16, 62],
    ichinomiya: [69, -60,  9, 14.4, 5.5, 1.8, 2.7, 10, 17, 63],
    wakamiya:   [72, -55,  3, 13.0, 6.9,-0.5, 2.1,  7, 14, 60],
    kata:       [69, -70, 14, 14.5, 5.4, 1.6, 4.0, 13, 18, 70]
  };
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function fade(a, b, v) { var t = clamp((v-a)/(b-a)); return t*t*(3-2*t); }
  function gauss(x, y) { return Math.exp(-x*x-y*y); }
  // 顎下から頬に至る三つの断面の半幅、目の間隔、眉の高さと太さ、分け目、鬢の長さ。
  var contours = {
    youngGenji: [28,42,53,29,15,1.24,4,-37],
    sozu:       [35,49,62,30,16,1.8,  0,0],
    koui:       [25,38,50,29.5,20.5,.72,-2,-124],
    fujitsubo:  [26,39,51,29,19,1.02,3,-148],
    kokiden:    [32,45,56,28,15,1.48,0,-91],
    haha:       [30,43,55,30,19,1.1,-6,-102],
    myobu:      [28,41,52,27,17,1.2, 7,-125],
    nyobo:      [31,46,59,31,16,.9,-10,-86],
    shonagon:   [34,48,61,29,15,1.35,8,-117],
    otona:      [28,42,56,31,18,1.16,-9,-100],
    amagimi:    [30,44,54,28,21,.92,0,-74],
    murasaki:   [26,39,52,28.5,17,.9,7,-98],
    inuki:      [32,46,58,30,15,1.23,-6,-73],
    warawabe:   [29,44,56,31,18,.9,1,-82],
    warawabe1:  [26,40,51,27,15,1.05,8,-60],
    ichinomiya: [30,43,55,28,16,1.23,0,-39],
    wakamiya:   [34,49,62,31,15,1.05,-14,-33],
    infant:     [36,53,65,31,16,.55,3,-15],
    kata:       [30,42,54,30,18,1,4,-119],
    kata1:      [33,47,58,28,15,1.3,-8,-87],
    kata2:      [24,38,51,28,20,.9,9,-145]
  };
  // 上・下瞼の曲率と頂点の偏り、虹彩半径、折れ込み、眼窩の深さ、
  // 鼻根幅、小鼻の間隔、鼻先の高さ、口角、唇の厚み、耳の半高、頬骨の位置。
  var features = {
    youngGenji: [.78,.65,-.16,.18,6.61,2.3,3.5,7.9,6.1,-14,-1.9,4.4,18,34],
    sozu:       [.58,.91,-.13,.23,5.8,4.6,5.5,11,8.1,-18,-1.1,4,23,38],
    infant:     [.47,.48,.1,-.08,7.2,1.3,1.2,6.8,4.4,-10,-.3,5,12,29],
    wakamiya:   [.54,.58,.09,-.18,7.35,1.5,2,7.3,5.1,-11,-1.7,4.7,15,31],
    murasaki:   [.65,.81,-.10,.23,6.56,2.9,3.55,7.25,5.3,-12,-1.6,4.9,17,33],
    inuki:      [.59,.79,.24,-.12,6.42,2.2,2.6,8,5.8,-12,-2.8,4.3,16,34],
    warawabe:   [.63,.57,-.22,.05,6.9,1.9,2.8,7.3,5.4,-14,-.9,5,17,33],
    warawabe1:  [.88,.68,.28,.15,6.3,2.7,2.9,7,5.6,-13,-1.9,4.5,16,31],
    ichinomiya: [.82,.73,.14,-.2,6.35,1.7,3.6,8.3,6.2,-15,-.7,4.1,18,34],
    koui:       [.60,.74,-.08,.16,7.75,2.2,2.6,6.2,4.4,-12,-4.4,6.3,19,33],
    fujitsubo:  [.69,.74,-.03,.2,6.6,2.9,4.2,7.35,5.65,-15,-1.5,5.4,20,34],
    kokiden:    [1.1,.71,-.31,.33,6,2,4.8,8.5,6.4,-17,-.4,5.8,21,37],
    haha:       [.61,1.05,.27,-.13,6.15,4.1,4.7,10.1,7.8,-18,-.8,4.8,21,34],
    myobu:      [.86,.65,-.32,.27,6.1,3.5,4.4,8.1,6.4,-18,-2.2,5,19,34],
    nyobo:      [.52,.83,-.06,-.23,6.5,2.4,3.3,9.5,7.2,-14,-2.5,5.2,20,32],
    shonagon:   [.67,.97,-.26,.13,6.21,3.8,4.5,9,7.4,-16,-1.7,4.4,22,36],
    otona:      [.94,.72,.3,-.18,5.94,2.9,4.6,8.7,6.7,-17,-1,5.2,20,36],
    amagimi:    [.57,1.15,-.18,.28,6,4.5,5,9.6,7.2,-19,-1.6,4.2,22,35],
    kata:       [.73,.84,.19,.07,6.38,2.3,3.7,8.5,6.3,-15,-1.4,5.3,19,35],
    kata1:      [.56,.67,-.28,.11,6.45,3,3.4,9.3,6.8,-14,-2.3,5.7,18,32],
    kata2:      [1.02,.68,.12,-.27,5.9,3.6,4.3,7.8,6,-18,-.6,4.7,21,36]
  };
  // 『鴻門の会』の portrait_form と EYE_FORMS の考え方を、襟まで続く断面に適用。
  // 6つの幅補正は額・こめかみ・頬骨・下頬・下顎角・顎先の順（片側 mm）。
  // 他の値は頬骨の張り、頬の窪み、顎先の投影、鼻根、鼻先、小鼻、上瞼と下瞼の開き、
  // まぶたのかぶり、目の下の厚み、左右差。小鼻は肌の陰影にも同じ位置を使う。
  function planes(widths,crest,hollow,chin,root,tip,ala,upper,lower,hood,bag,asym) {
    return {widths:widths,crest:crest,hollow:hollow,chin:chin,root:root,tip:tip,
      ala:ala,upper:upper,lower:lower,hood:hood,bag:bag,asym:asym};
  }
  var forms={
    youngGenji: planes([1,1,0,1,0,-1],1,.2,.9,.5,-.3,-.15,.98,.82,.5,.45,.18),
    koui:       planes([1,0,1,3,1,-2],.8,-1.5,-.6,-.5,-.7,-.4,1.02,.83,.35,.5,-.35),
    fujitsubo:  planes([0,-1,0,0,-1,-3],1.75,.35,1.1,.75,.1,-.1,.96,.88,.54,.36,.36),
    kokiden:    planes([0,-1,2,-1,3,3],3.4,2.6,2,2,1.4,.9,.82,.69,1.25,.4,-.7),
    haha:       planes([0,-1,-1,3,4,2],1.1,-1.5,.4,.2,1.5,1.35,.75,.99,1.6,1.65,.75),
    shonagon:   planes([0,1,0,2,3,4],.8,-1.9,1.6,-.6,.2,1.6,.84,.79,1.25,1.1,-.65),
    amagimi:    planes([0,-2,1,-3,-3,-1],2.7,3.3,-1,1.1,2,.6,.66,.92,1.95,2.1,-.85),
    sozu:       planes([0,-2,0,1,1,3],2.3,1.7,2,.8,2.3,2,.72,.93,2,2.2,.8),
    myobu:      planes([0,1,1,-1,-2,0],2.1,2,.5,1.6,.4,-.4,.89,.74,.9,.8,.6),
    nyobo:      planes([0,1,-1,2,0,1],.6,-2.1,-.7,-.5,-1,.65,1.1,.85,.45,.7,-.36),
    otona:      planes([0,0,-1,0,2,-1],1.6,1,1.8,1,1,.35,.78,.85,1.1,.8,.42),
    kata:       planes([0,0,0,-1,0,-2],1.5,.75,.8,.65,0,0,.85,.82,.6,.4,.2),
    kata1:      planes([1,1,1,2,1,2],1,-1.3,.4,-.75,-.8,.85,1.08,.72,.55,.35,.35),
    kata2:      planes([0,-1,0,-3,-2,-2],2.3,2.1,1,1.8,1.5,-.6,.75,.83,1.2,.8,-.5),
    infant:     planes([0,0,0,2,2,0],0,-2,-1,-.6,-.8,-.3,.95,.96,.25,.3,0),
    wakamiya:   planes([1,0,-1,2,1,0],.2,-2.2,-1,-.85,-.45,.45,.97,.97,.3,.45,.12),
    ichinomiya: planes([0,1,-1,0,3,3],1.25,.5,1.6,1.15,.25,.8,.84,.68,.95,.45,-.34),
    murasaki:   planes([1,0,1,1,-1,-2],1.15,-.85,.25,.05,-.32,-.32,1.03,.83,.42,.5,-.23),
    inuki:      planes([1,0,-1,1,1,1],.65,-1.45,-.6,-.8,-.4,.6,.93,.91,.6,.3,.37),
    warawabe:   planes([0,1,1,0,-1,-2],.8,-.5,0,.3,-.2,.22,1.1,.66,.5,.36,.17),
    warawabe1:  planes([0,0,0,1,1,3],.4,-1,.5,-.25,.6,.7,.77,.96,.7,.55,-.32)
  };
  // 目頭から目尻へ。顔の彫りと瞬きのテクスチャを同じ断面から求める。
  function lid(p,t,lower) {
    var f=p.f, a=lower?1:0;
    return .45*(1-t)+(lower?p.form.lower:-p.form.upper)*p.eh*Math.pow(Math.max(0,1-t*t),f[a])*(1+t*f[a+2]);
  }
  function profile(look) {
    var name=look.person || 'infant', v=look.variant || 0;
    var id=(v && roles[name+v]) ? name+v : name;
    var r=roles[id] || roles.kata, c=contours[id] || contours.kata;
    var kid=r[1]>=-64, infant=id==='infant', baby=id==='wakamiya'||infant;
    var bones=anatomy[id]||anatomy.kata, form=forms[id]||forms.kata;
    var face=(features[id]||features.kata).slice();
    face[8]+=form.ala;
    return {id:id,bones:bones,form:form,f:face,w:r[0],chin:r[1],ey:r[2],ex:c[3],ew:r[3],eh:r[4],tilt:r[5],arch:r[6],
      nose:r[7],lip:r[8],hair:r[9],kid:kid,baby:baby,infant:infant,monk:id==='sozu',
      old:look.role==='ama'||look.role==='matron'||id==='sozu',contour:c,part:c[6],cut:c[7],
      my:bones[10],ny:face[9]};
  }
  // 役ごとの下顎角、下顎幅、頬の幅と高さ、こめかみ幅、
  // オトガイ・口元・頬上部の前後位置、頬の厚み、首幅、口の高さ。
  // 正面と側面のランドマークを別々に指定する。単位は mm。
  var anatomy = {
    youngGenji: [-37,49,65, -7,64,60,67,69, 4,27,-30],
    sozu:       [-54,65,74, -6,70,64,66,68, 3,38,-41],
    infant:     [-36,58,70, -9,71,53,64,71, 7,25,-28],
    wakamiya:   [-38,59,71, -9,70,55,66,71, 6,26,-26],
    ichinomiya: [-42,56,67, -5,66,63,68,68, 3,29,-32],
    murasaki:   [-37,49,64, -3,65,59,66,71, 5,25,-30],
    inuki:      [-38,55,70,-10,69,58,68,69, 6,27,-27],
    warawabe:   [-33,48,67,-11,68,60,65,72, 5,26,-29],
    warawabe1:  [-41,50,63, -3,64,57,67,68, 3,26,-31],
    koui:       [-39,50,64, -4,66,60,67,71, 4,28,-34],
    fujitsubo:  [-41,48,64,  0,64,63,68,70, 3,29,-36],
    kokiden:    [-49,57,70,  4,65,65,66,71, 2,32,-36],
    haha:       [-47,55,68,-10,66,60,65,68, 4,32,-39],
    myobu:      [-42,48,66,  2,62,61,69,71, 3,28,-36],
    nyobo:      [-46,59,71,-12,69,59,67,70, 6,33,-32],
    shonagon:   [-53,62,71, -7,66,63,68,69, 4,34,-37],
    otona:      [-47,51,65,  1,64,65,66,68, 2,30,-40],
    amagimi:    [-50,52,67,  3,62,60,63,67, 1,29,-39],
    kata:       [-41,50,67, -5,65,63,68,70, 4,30,-33],
    kata1:      [-43,57,71, -8,69,58,66,69, 5,31,-31],
    kata2:      [-49,49,64,  4,61,64,67,71, 2,28,-41]
  };

  function canvas(w,h) {
    var c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
  }
  function texture(ctx) {
    var t=new THREE.CanvasTexture(ctx.canvas);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
  }
  // 肌の色と陰影。原点は目の間の少し下。顔の立体形状と同じ座標で描く。
  function paint(p) {
    var ctx=canvas(512*DETAIL,624*DETAIL), w=ctx.canvas.width,h=ctx.canvas.height;
    ctx.scale(w/180,h/220);ctx.translate(90,130);
    ctx.fillStyle=p.monk?'#dfb492':p.id==='amagimi'?'#e8c2ac':p.old?'#f4cebc':p.kid?'#ffe0d2':'#ffdece';ctx.fillRect(-90,-130,180,220);
    function shade(x,y,rx,ry,color) {
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      var g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    function path(s,color,width) {
      var v=new Path2D(s);
      if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke(v);}
      else {ctx.fillStyle=color;ctx.fill(v);}
    }
    // 襟の奥と顎下に落ちる影。首用の座標は顔の下端の外に取る。
    var shadow=ctx.createLinearGradient(0,76,0,86);
    shadow.addColorStop(0,'#79392700');shadow.addColorStop(.62,'#9c57442a');shadow.addColorStop(1,'#71302335');
    ctx.fillStyle=shadow;ctx.fillRect(-90,76,180,14);
    if(p.monk) {
      var stubble=ctx.createLinearGradient(0,-85,0,-54);
      stubble.addColorStop(0,'#4f403967');stubble.addColorStop(1,'#4f403900');
      ctx.fillStyle=stubble;ctx.fillRect(-90,-130,180,80);
    }
    shade(0,-p.ny-6,11,21,'#ffeedb8a');
    shade(0,-38,59,74,'#fff7ee95');
    shade(0,-p.ny+3,12,5,'#a950473b');
    shade(0,-p.ny-2,5,3,'#fff5df9a');
    shade(0,-p.my+7,13,4,'#983d3528');
    // 更衣、藤壺、若紫に共通する鼻根と唇の陰。若紫は頬の丸みを保つ。
    if(p.id==='koui'||p.id==='fujitsubo'||p.id==='murasaki'){
      shade(0,-p.ny-8,4,14,'#fff2df50');
      shade(0,-p.my+6,11,3.5,'#7e433426');
      [-1,1].forEach(function(side){
        shade(side*8,-p.ny-10,5,12,'#91493827');
        shade(side*(p.ex-6),-p.ey-4,14,8,'#6f3b3034');
        shade(side*34,-p.ey+12,18,7,'#fff6df35');
      });
    }
    if(p.id==='murasaki'){
      shade(0,-p.my-1,12,4,'#a7504932');
      shade(0,-p.ny+1,7,4,'#fff3df53');
    }
    if(!p.kid&&!p.monk){
      shade(0,-p.my+8,p.lip*.86,4.8,'#7b443324');
      shade(0,-p.ny+4,10,4.4,'#87433033');
      shade(0,-p.ny-13,4,17,'#fffbef52');
    }
    [-1,1].forEach(function(side){
      ctx.save();ctx.scale(side,1);
      shade(52,-p.ey+2,16,48,'#ba6c5123');
      shade(38,-p.ey+19,31,19,p.monk?'#ae6c4e28':p.baby?'#ff7c787a':p.old?'#d57a6842':p.id==='koui'?'#ff7f9290':'#ff889660');
      shade(p.f[8],-p.ny+2.6,p.f[7]*.36,1.47,p.kid||p.id==='koui'?'#8d453f70':'#8d453fb0');
      shade(p.f[7],-p.ny-12,6,15,'#96493636');
      shade(p.f[8]+4,-p.ny,3,5,'#ab645330');
      if(!p.kid&&!p.monk){
        shade(p.f[7]+2,-p.ny-14,7,18,'#82493831');
        shade(39,-p.my-8,21,23,'#924c3d20');
        shade(33,-p.ey+14,18,8,'#fff4df38');
      }
      ctx.translate(p.ex,-p.ey);
      shade(0,-4,25,12,'#9d454a54');
      if(!p.kid&&!p.monk){
        shade(-p.ew*.73,-4,10,9,'#66352c35');
        shade(0,p.eh+2,p.ew,2.7,'#fff3dc3a');
        shade(1,p.eh+4,p.ew,2.4,'#9b58461f');
      }
      if(p.monk) {
        path('M-10 -10 Q-2 -12 10 -9','#79514162',.6);
        path('M2 9 Q12 8 17 4','#79514155',.65);
        path('M-16 28 Q-8 32 -5 45','#79514138',.9);
      }
      if(p.form.bag>1) {
        shade(0,10,18,4,'#88514520');
        path('M-10 7 Q-3 12 9 9','#9356474b',.52);
      }
      if(p.old) {
        shade(3,7,15,3,'#8b514342');
        path('M-13 21 Q-9 25 -7 34','#8b504536',.72);
        path('M12 2 L19 4','#8e574844',.52);
        path('M5 6 Q10 6 15 3','#9e564750',.58);path('M13 0 L18 1','#9e564745',.48);}
      shade(0,4,19,6,'#c26c6048');
      ctx.save();ctx.translate(0,-p.contour[4]+side*p.form.asym);
      // 眉頭・眉山・眉尻を左右の目の幅から独立して描く。
      var brows={
        youngGenji:'M-15 0 Q4 -6 17 -2 Q7 -3 -9 2 Q-15 3 -15 0',
        sozu:'M-17 -3 Q-4 -2 3 -4 Q13 -5 20 4 Q12 0 5 0 Q-16 2 -17 -3',
        koui:'M-13 -2 C-4 -5 10 -7 18 1 Q9 -4 -9 0 Q-14 1 -13 -2',
        fujitsubo:'M-14 -1 C-5 -5 8 -8 18 -1 Q10 -5 5 -4 Q-2 -3 -11 1 Q-14 1 -14 -1',
        kokiden:'M-15 2 Q-3 -1 9 -6 Q14 -7 21 -3 L12 -4 Q-9 5 -15 2',
        haha:'M-17 -2 C-12 -3 -7 -5 -1 -5 Q11 -6 18 4 Q8 -3 -2 -2 Q-16 2 -17 -2',
        murasaki:'M-13 -1 C-5 -5 8 -6 16 0 Q9 -3 3 -2.5 Q-3 -2 -10 1 Q-13 1 -13 -1',
        wakamiya:'M-11 -1 Q-2 -4 12 0 Q7 -.6 -8 1.4 Q-12 1 -11 -1',
        ichinomiya:'M-15 0 L8 -4 Q14 -4 16 -2 Q7 -2 -9 3 Q-15 3 -15 0',
        inuki:'M-12 1 C-6 -1 3 -8 14 -2 Q6 -3 -7 3 Q-11 4 -12 1',
        amagimi:'M-13 -4 Q6 -9 14 2 Q6 -5 -7 -1 Q-15 0 -13 -4',
        shonagon:'M-16 -1 Q5 -4 17 1 Q10 0 -11 2 Q-16 2 -16 -1',
        myobu:'M-16 1 Q7 -7 19 -6 Q9 -4 -9 2 Q-16 4 -16 1',
        nyobo:'M-12 -3 Q10 -5 16 3 Q7 -2 -8 0 Q-14 1 -12 -3',
        kata:'M-16 0 C-9 -2 9 -6 18 0 Q10 -4 -13 2 Z',
        kata1:'M-13 -2 Q6 -6 16 2 Q9 -1 -11 1 Z',
        kata2:'M-16 1 Q6 -9 18 -3 Q7 -6 -10 2 Z',
        warawabe:'M-12 -2 Q6 -5 14 1 Q6 -2 -10 0 Z',
        warawabe1:'M-13 0 Q7 -6 13 -1 Q4 -3 -11 2 Z',
        infant:'M-9 -1 Q3 -3 9 0 Q3 -1 -9 0 Z',
        otona:'M-14 1 C-5 -3 4 -3 9 -5 Q18 -5 20 -2 C10 -5 -12 5 -14 1'
      };
      ctx.scale(1,p.contour[5]);

      // 眉頭を落としすぎると無表情でも怒って見えるため、外側へ穏やかに寝かす。
      var browSlope={youngGenji:.06,koui:.056,murasaki:.065,inuki:.118,ichinomiya:.09,kokiden:.095,fujitsubo:.07,myobu:.11,otona:.08};
      ctx.rotate(browSlope[p.id]||0);
      var arch=p.arch, shape=brows[p.id]||'M-14 -1 Q6 '+(-arch*2)+' 17 0 Q8 '+(-arch)+' -10 2 Q-14 2 -14 -1';
      var ink=p.monk?'#433a34cf':p.infant?'#99776f45':p.old?'#62443ea8':p.id==='murasaki'?'#573736b0':p.kid?'#69473fa5':'#4a3032c8';
      path(shape,ink);
      ctx.clip(new Path2D(shape));
      for(var h=0;h<38;h++){
        var bx=-19+h;
        path('M'+bx+' 3 q2 -5 '+(3+h*.16)+' -10','#351d2152',.34);
      }
      ctx.restore();ctx.restore();
    });
    return texture(ctx);
  }
  // まぶたの縁、虹彩、唇は曲面の座標を使う。瞬きの各段階では虹彩を固定し、上瞼だけを下ろす。
  function expressions(p) {
    var g=canvas(512*EYE_DETAIL,1024*EYE_DETAIL);g.scale(2/3*EYE_DETAIL,2/3*EYE_DETAIL);
    function line(s,c,w) {
      var path=new Path2D(s);
      if(w){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.stroke(path);}
      else{g.fillStyle=c;g.fill(path);}
    }
    for(var i=0;i<8;i++) {
      g.save();g.translate(384,i*192+96);g.scale(6,6);
      [-1,1].forEach(function(side){
        g.save();g.scale(side,1);g.translate(p.ex,0);
        var k=i/7, upper='',lower='',crease='', outer='';
        for(var j=0;j<=32;j++) {
          var t=j/16-1,x=t*p.ew, base=-p.tilt*t*.5, bottom=lid(p,t,true)+base;
          var y=(lid(p,t,false)+base)*(1-k)+k*bottom;
          upper+=(j?' L':'M')+x+' '+y;
          lower=' L'+x+' '+bottom+lower;
          if(j>=5&&j<=30)crease+=(j===5?'M':' L')+x+' '+(y-p.f[5]*(1-t*t*.57));
          if(j>=19)outer+=(j===19?'M':' L')+x+' '+bottom;
        }
        var aperture=upper+lower+' Z';
        if(i!==7) {
          line(crease,p.baby?'#894f4642':p.kid?'#894f4670':'#894f46af',p.old?.74:.53);
          line(outer,'#995a54b0',.56);
          g.save();g.clip(new Path2D(aperture));
          var sclera=g.createRadialGradient(0,2,2,0,2,p.ew);
          sclera.addColorStop(0,'#fffbf2');sclera.addColorStop(.7,'#f2e2d7');sclera.addColorStop(1,'#c98779');
          g.fillStyle=sclera;g.fillRect(-18,-12,36,25);
          g.translate(-1.22,-.42);
          var r=p.f[4]*(p.id==='murasaki'?1.06:p.id==='ichinomiya'?.93:p.id==='koui'?1.07:p.id==='kokiden'?.94:1), iris=g.createRadialGradient(0,1,1,0,0,r);
          iris.addColorStop(0,p.id==='koui'?'#24151b':'#372128');iris.addColorStop(.7,p.id==='koui'?'#5b3427':p.old?'#725042':p.id==='murasaki'?'#754632':p.id==='inuki'?'#915b39':'#814e35');iris.addColorStop(.92,'#402929');iris.addColorStop(1,'#221921');
          g.fillStyle=iris;g.beginPath();g.arc(0,0,r,0,PI*2);g.fill();
          for(var h=0;h<34;h++){
            g.rotate(PI/17);g.fillStyle=h%2?'#ffdb9850':'#240d145a';g.fillRect(r*.51,0,r*(.19+.16*Math.sin(h*7)),.19);
          }
          g.fillStyle='#1d141b';g.beginPath();g.arc(0,-.3,r*(p.kid||p.id==='koui'?.62:.55),0,PI*2);g.fill();
          g.translate(1.22,.42);line(upper,'#39212265',3.4);
          if((!p.kid&&!p.monk)||p.id==='murasaki'){
            // 上瞼が白目と虹彩に落とす影。閉じる途中も同じ輪郭で切り抜く。
            var shadow=g.createLinearGradient(0,-p.eh,0,p.eh);
            shadow.addColorStop(0,'#371d1a88');shadow.addColorStop(.64,'#56302918');shadow.addColorStop(1,'#69393000');
            g.fillStyle=shadow;g.fillRect(-18,-12,36,25);
          }
          g.fillStyle='#fffcf4';g.beginPath();g.ellipse(-1.22-side*2,-1.65,1.1,.87,.2,0,PI*2);g.fill();
          if(p.id==='koui'){ // 姫君: 瞳の光を大きく、下側をほのかに明るくする
            g.beginPath();g.ellipse(-1.22-side*2.1,-2.3,2.0,1.6,.2,0,PI*2);g.fill();var glow=g.createRadialGradient(-1.2,4.6,0,-1.2,4.6,5);glow.addColorStop(0,'#d9977a90');glow.addColorStop(1,'#d9977a00');g.fillStyle=glow;g.fillRect(-10,0,18,9);
          }
          g.fillStyle='#ffedcdb0';g.beginPath();g.arc(-1+side*2,2.4,.44,0,PI*2);g.fill();
          g.restore();
        }
        line(upper,p.infant?'#85564c':'#382124',p.monk||p.infant?.79:p.kid?.97:p.id==='koui'?1.75:1.19);
        if(p.id==='koui'){var tip=lid(p,1,false)-p.tilt*.5,lo=lid(p,1,true)-p.tilt*.5,ye=tip*(1-k)+k*lo;line('M'+(p.ew-3.2)+' '+(ye-1.6*(1-k))+' Q'+(p.ew-.6)+' '+(ye-.6)+' '+(p.ew+2.3)+' '+(ye-1.5),'#38212499',1.15);} // 目尻のまつげ
        g.restore();
      });
      g.restore();
    }
    return texture(g);
  }
  function lips(p) {
    var g=canvas(192,512);g.scale(.5,.5);
    for(var i=0;i<8;i++) {
      g.save();g.translate(192,64+i*128);g.scale(p.lip/18*6,p.f[11]);
      // 上唇の山の幅、高さ、谷の深さ、下唇の張り。口角は立体側と共通。
      var form={
        sozu:[8,2.7,2.2,8],youngGenji:[5,3.6,2.1,10],
        infant:[4,4.6,2.9,13],wakamiya:[4,3.8,2.5,12],ichinomiya:[7,3.3,2.8,9],
        murasaki:[4.4,4.2,2.2,11],inuki:[6,3.6,3,10],warawabe:[5,4,3,12],warawabe1:[4,3.6,2.1,9],
        kata:[6,4,2.9,10],kata1:[5,4.1,2.7,12],kata2:[7,3.5,2,9],
        koui:[4,4.5,2.3,12],fujitsubo:[4.8,4.25,2.25,11],kokiden:[6,4.3,2,11],
        haha:[7,3,2.6,9],shonagon:[7,3.7,3,11],amagimi:[8,2.8,2.5,8],
        nyobo:[5,3.9,3,13],myobu:[4,3.7,2.2,10],otona:[6,3.7,2,9]
      }[p.id]||[5,3.5,2.5,11];
      var d=i*.62, corner=p.f[10], peak=form[0], height=-form[1], valley=-form[2];
      function fill(s,c) {g.fillStyle=c;g.fill(new Path2D(s));}
      var left='M-18 '+corner, right=' 18 '+corner;
      var top=left+' C-12 -1 '+(-peak-3)+' '+height+' '+(-peak)+' '+height+
        ' Q-2 '+height+' 0 '+valley+' Q2 '+height+' '+peak+' '+height+
        ' C'+(peak+3)+' '+height+' 12 -1'+right+' Q0 3 -18 '+corner;
      var color=p.monk?['#ad7162','#d39280']:p.id==='murasaki'?['#b86f6a','#e39991']:p.kid?['#bd796b','#e29987']:
        p.id==='kokiden'?['#902e41','#c14e57']:p.old?['#9e5752','#c77a6c']:
        p.id==='koui'?['#c4566a','#ee8f98']:['#b45259','#de7779'];
      fill(top,color[0]);
      fill(left+' Q0 '+(d*2+form[3])+right+' Q0 2 -18 '+corner,color[1]);
      fill(left+' Q-4 -1 0 -.25 Q5 -1'+right+' Q0 '+(d*2+1.6)+' -18 '+corner,'#72343b');
      if(form[3]>=10)fill('M-5 '+(d+2.2)+' q5 1.8 10 0 q-4 3 -10 0','#ffdbbe65');
      g.restore();
    }
    return texture(g);
  }
  function silk() {
    var g=canvas(512,512);
    for(var x=0;x<512;x++){
      var k=Math.round(33+7*Math.sin(x*.16)+5*Math.cos(2.7*x)+4*Math.sin(x*.051));
      g.fillStyle='rgb('+k+','+(k-4)+','+(k+2)+')';g.fillRect(x,0,1,512);
    }
    var shine=g.createLinearGradient(0,0,0,512);
    shine.addColorStop(0,'#9d92b230');shine.addColorStop(.17,'#5b4b6300');shine.addColorStop(.27,'#b6a6bd28');shine.addColorStop(.4,'#554e6400');shine.addColorStop(1,'#14101955');
    g.fillStyle=shine;g.fillRect(0,0,512,512);
    return texture(g);
  }
  function manForm(slant, aperture, span, iris, brow, arch, weight, bridge, cheek, chin, smile) {
    return { slant: slant, aperture: aperture, span: span, iris: iris, brow: brow, arch: arch,
      weight: weight, bridge: bridge, cheek: cheek, chin: chin, smile: smile };
  }
  var COURT = [
    manForm(0.21, 1.04, 1.12, 0.51, 45, 6, 2.6, 4, -2, 1, -1),
    manForm(-0.09, 1.58, 0.96, 0.61, 44, 3, 4, -4, 5, -3, 2),
    manForm(0.02, 0.89, 1.04, 0.49, 42, 1, 3.6, 2, 2, 4, -2)
  ];
  var FEATURES = {
    genji: manForm(0.078, 1.49, 1.07, 0.65, 39.3, 4.8, 3.4, 1.4, 0.8, 3.0, 2.3),
    mikado: manForm(0.095, 1.18, 1.09, 0.55, 44, 2.8, 3.4, 2, 2, 0, 0),
    koremitsu: manForm(0.16, 1.48, 0.98, 0.56, 42, 5.6, 4, -2, 3, 2, 1.7),
    hijiri: manForm(-0.15, 1.05, 1.05, 0.52, 42, -2, 3, 3, -3, 1, 0.8)
  };
  // 「鴻門の会」の portrait_form と同じく、額・こめかみ・頬骨・頬・顎角・顎先の幅を別々に補間する。
  var BANDS = [0.085, 0.045, 0.005, -0.025, -0.047, -0.067];
  function manPlanes(face, widths, hollow, angle, ala, hood, bag) {
    Object.assign(face, { widths: widths, hollow: hollow, angle: angle, ala: ala, hood: hood, bag: bag });
  }
  manPlanes(FEATURES.genji,     [1, 1, 1.008, 0.98, 0.97, 0.92], 0.6, 0.8, -1.4, 0.3, 0.4);
  manPlanes(FEATURES.mikado,    [1, 1.01, 1.04, 1.06, 1.03, 1], 1.2, 1, -0.4, 1.2, 0.9);
  manPlanes(FEATURES.koremitsu, [1, 1.02, 1.05, 1.03, 1.06, 1.03], 1.4, 2, 1.4, 0.6, 0.3);
  manPlanes(FEATURES.hijiri,    [1, 0.99, 1.04, 0.98, 0.97, 1.04], 3, 0, -0.6, 2, 2.4);
  manPlanes(COURT[0], [1, 0.99, 1, 0.96, 0.95, 0.91], 2.5, -1, -1.3, 0.5, 0.3);
  manPlanes(COURT[1], [1, 1.04, 1.10, 1.13, 1.12, 1.10], -1.6, 0, 2, 0.8, 1.2);
  manPlanes(COURT[2], [1, 1.02, 1.02, 1.05, 1.09, 1.15], 2, 2.4, 0.4, 1.6, 1.4);
  function bandWidth(face, y) {
    var i = 1;
    while (i < BANDS.length - 1 && y < BANDS[i]) i++;
    return THREE.MathUtils.lerp(face.widths[i], face.widths[i-1], fade(BANDS[i], BANDS[i-1], y));
  }
  function bell(x, w) { return Math.exp(-x * x / (w * w)); }
  var COURT_LIFT = [0, 0.006, -0.005];
  var EYEG={};
  function irisGeoH(R, ir) {
    var k = 'h' + R + '|' + ir; if (EYEG[k]) return EYEG[k];
    var nr = 5, ns = 24, pos = [0, 0, R + 0.00035], uv = [0.5, 0.5], idx = [], i, j;
    for (j = 1; j <= nr; j++) for (i = 0; i < ns; i++) {
      var r = ir * j / nr, a = i / ns * PI * 2, x = r * Math.cos(a), y = r * Math.sin(a), f = r / ir;
      pos.push(x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) + 0.0001 + 0.00025 * (1 - f * f)); uv.push(0.5 + 0.5 * x / ir, 0.5 + 0.5 * y / ir);
    }
    for (i = 0; i < ns; i++) idx.push(0, 1 + i, 1 + (i + 1) % ns);
    for (j = 0; j < nr - 1; j++) for (i = 0; i < ns; i++) { var a0 = 1 + j * ns + i, b0 = 1 + j * ns + (i + 1) % ns; idx.push(a0, a0 + ns, b0 + ns, a0, b0 + ns, b0); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return (EYEG[k] = g);
  }
  /* キャッチライト：瞳の右上に小さな光（照明によらず見える。まぶたの半球より内なので、まばたきでは隠れる） */
  var CATCHM = null;
  /* ---- ここまで ---- */
  const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();
  const MAN={genji:{my:-.031,ratio:[1.025,1.038]},koremitsu:{my:-.029,ratio:[1.06,1.02]},mikado:{my:-.036,ratio:[1.05,1]},kandachime0:{my:-.036,ratio:[1.04,.965]},kandachime1:{my:-.030,ratio:[1.018,1]},kandachime2:{my:-.041,ratio:[1.036,.99]}};
  const manFace=id=>/^kandachime/.test(id)?COURT[+id.slice(-1)]:FEATURES[id];
  // 若い頭(young)と大人の頭(adult)の眼球。位置と半径は原型の値。
  const SOCKET={young:[{c:[-0.026104,0.027664,0.067275],r:0.00855,s:[1.36525,1,1]},{c:[0.026104,0.027664,0.067275],r:0.00855,s:[1.36525,1,1]}],adult:[{c:[-0.024417,0.02712,0.067225],r:0.00855,s:[1.1918,1,1]},{c:[0.024417,0.02712,0.067225],r:0.00855,s:[1.1918,1,1]}]};

  const parts=new Map(),geos=new Map(),mats=new Map();let loaded=false;
  async function unpack(){
    if(NONE||typeof GENJI_HEADS_DATA!=="string"||typeof DecompressionStream==="undefined")return false;
    const raw=atob(GENJI_HEADS_DATA),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const n=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),base=4+n+(4-n%4)%4;
    head.forEach(r=>{r.bytes=new Uint8Array(buf,base);parts.set(r.id+"|"+r.lod+"|"+r.kind,r);});parts.list=head;return loaded=true;
  }
  function decode(r){ // 値は成分ごとに隣との差、同じ並びの頭どうしは最初の一体との差で入っている
    if(r.out)return r.out;const out={},base=r.base!=null?decode(parts.list[r.base]):null;
    for(const [k,a] of Object.entries(r.a)){
      const b=r.bytes.subarray(a.at),wide=k==="idx"||a.t==="u16",val=i=>wide?b[i]|b[a.len+i]<<8:b[i];
      if(k==="idx"){const idx=new Uint16Array(a.len);let last=0;for(let i=0;i<a.len;i++){const z=val(i);last=(last+((z>>1)^-(z&1)))&0xffff;idx[i]=last;}out.idx=idx;continue;}
      const d=a.d,m=r.n,dst=new Float32Array(m*d),wrap=wide&&!a.diff?0xffff:255,span=a.diff||!wide?255:4095;
      for(let j=0;j<d;j++){let last=0;for(let i=0;i<m;i++){last=(last+val(j*m+i))&wrap;dst[i*d+j]=a.lo[j]+last/span*(a.hi[j]-a.lo[j])+(a.diff?base[k][i*d+j]:0);}}
      out[k]=dst;
    }
    if(!out.idx)out.idx=base.idx;return r.out=out;
  }
  function geometry(id,lod,kind){
    const key=id+"|"+lod+"|"+kind;if(geos.has(key))return geos.get(key);
    const r=parts.get(key);if(!r)return null;
    const d=decode(r),g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(d.pos,3));g.setIndex(new THREE.BufferAttribute(d.idx,1));
    if(d.nrm){for(let i=0;i<d.nrm.length;i+=3){const l=Math.hypot(d.nrm[i],d.nrm[i+1],d.nrm[i+2])||1;d.nrm[i]/=l;d.nrm[i+1]/=l;d.nrm[i+2]/=l;}g.setAttribute("normal",new THREE.BufferAttribute(d.nrm,3));}else g.computeVertexNormals();
    let uv=d.uv;const slim=kind==="skin"&&!/^(warawabe|ichinomiya)/.test(id);
    if(!uv&&kind==="skin"&&!d.col){uv=new Float32Array(r.n*2);for(let i=0;i<r.n;i++){const X=d.pos[i*3]*1000,Y=d.pos[i*3+1]*1000,Z=d.pos[i*3+2]*1000;let ty=Y+90;if(Y<-54)ty+=(14-ty)*fade(-54,-77,Y)*fade(67,32,Z);uv[i*2]=.5+X/180;uv[i*2+1]=ty/220;}}
    if(id==="koui")for(let i=0;i<d.pos.length;i+=3){ // 姫君: 目から下を詰めて顎を小さく、頬をふっくらさせる(絵の座標は上で決めてあるので、絵も一緒に動く)
      const y=d.pos[i+1]*1000,front=fade(-10,45,d.pos[i+2]*1000);d.pos[i+1]+=.0052*fade(-4,-62,y);if(kind==="skin"){d.pos[i]*=1+(.035*bell(y+22,20)-.05*bell(y+66,16))*front;}}
    if(slim)for(let i=0;i<d.pos.length;i+=3){const k=fade(-76,-106,d.pos[i+1]*1000);if(k){d.pos[i]*=1-(MAN[id]?.54:.42)*k;d.pos[i+2]=d.pos[i+2]*(1-(MAN[id]?.62:.5)*k)-(MAN[id]?.024:.012)*k;}} // 首の下は襟の中へ細くして納める
    if(uv)g.setAttribute("uv",new THREE.BufferAttribute(uv,2));if(d.col)g.setAttribute("color",new THREE.BufferAttribute(d.col,3));
    if(d.al){const c=new Float32Array(r.n*4).fill(1);for(let i=0;i<r.n;i++)c[i*4+3]=d.al[i];g.setAttribute("color",new THREE.BufferAttribute(c,4));}
    g.computeBoundingSphere();geos.set(key,g);return g;
  }
  const keep=(key,make)=>{if(!mats.has(key))mats.set(key,make());return mats.get(key);};
  const indoors=m=>{if(typeof ESTATE_INDOOR!=="undefined"&&ESTATE_INDOOR.patch)ESTATE_INDOOR.patch(m,true);return m;};

  /* 女性・子ども: 肌の絵に、瞬きの段ごとの目と唇を重ねる */
  function portraitSkin(id){return keep("skin|"+id,()=>{
    const m=/^(\D+)(\d)$/.exec(id),kid=/^(warawabe|ichinomiya)/.test(id),p=profile({person:m?m[1]:id,variant:m?+m[2]:0,role:id==="amagimi"?"ama":id==="haha"||id==="shonagon"?"matron":kid?"girl":"lady"});
    const mat=new THREE.MeshStandardMaterial({map:paint(p),roughness:.77,side:kid?THREE.DoubleSide:THREE.FrontSide,color:TONE[id]||0xffffff}),blink={value:0},eyes=expressions(p),lip=lips(p);
    mat.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,{eyePaint:{value:eyes},lipPaint:{value:lip},blink,heights:{value:new THREE.Vector2(p.ey,p.my)},landmarks:{value:new THREE.Vector3(p.ex,p.ey,p.chin)}});
      sh.vertexShader="varying vec3 localHead;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n localHead=position*1000.;");
      sh.fragmentShader="varying vec3 localHead;uniform sampler2D eyePaint,lipPaint;uniform float blink;uniform vec2 heights;uniform vec3 landmarks;\n"+sh.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
vec2 xy=vUv*vec2(180.,220.)-vec2(90.);float e=xy.y-heights.x,m=xy.y-heights.y;
vec4 eyes=texture2D(eyePaint,vec2(.5+xy.x/128.,1.-(floor(blink*7.+.5)+.5-e/32.)/8.));
vec4 lipc=texture2D(lipPaint,vec2(.5+xy.x/64.,1.-(.5-m*6./128.)/8.));
if(abs(e)<14.&&abs(xy.x)<60.)diffuseColor.rgb=mix(diffuseColor.rgb,pow(eyes.rgb,vec3(1.48)),eyes.a);
if(abs(m)<9.&&abs(xy.x)<26.)diffuseColor.rgb=mix(diffuseColor.rgb,pow(lipc.rgb,vec3(1.32)),lipc.a);`)
        .replace("#include <color_fragment>",`#include <color_fragment>
${kid?"":`vec3 h=localHead;vec2 orbit=(vec2(abs(h.x),h.y)-landmarks.xy-vec2(0.,4.))/vec2(18.,9.);
float recess=exp(-dot(orbit,orbit))*smoothstep(38.,58.,h.z),under=(1.-smoothstep(39.,63.,h.z))*smoothstep(-25.,8.,h.z)*exp(-pow(abs(h.y-landmarks.z+5.)/16.,2.));
diffuseColor.rgb*=vec3(1.)-vec3(.31,.36,.37)*under-vec3(.15,.20,.22)*recess;`}`)
        .replace("#include <aomap_fragment>","#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=.80+.20*normal.z;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.07,.05,.04)*max(0.,dot(normal,normalize(vViewPosition)));");
    };
    mat.customProgramCacheKey=()=>kid?"genji-kid":"genji-lady";mat.userData.blink=blink;return indoors(mat);});}
  const hairMat=id=>keep("hair|"+(HAIR[id]||"0"),()=>indoors(new THREE.MeshStandardMaterial({map:keep("silk",silk),roughness:.42,side:THREE.DoubleSide,color:HAIR[id]||0xfff4f2})));

  /* 男性: 頂点の色に、眉・唇・目の縁を顔の座標で描き足す */
  function manSkin(id){return keep("skin|"+id,()=>{
    const f=manFace(id),my=MAN[id].my,prince=id==="genji",mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,color:TONE[id]||0xffffff}),u={manBrow:{value:new THREE.Vector4(f.brow*.001,f.arch*.001,f.weight*.001,f.slant||0)},manMouth:{value:new THREE.Vector2(my,prince?1:0)}};
    mat.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,u);sh.vertexShader="varying vec3 vFace;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vFace=position;");
      sh.fragmentShader="varying vec3 vFace;uniform vec4 manBrow;uniform vec2 manMouth;\n"+sh.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
float xF=abs(vFace.x),tF=clamp((xF-.009)/.043,0.,1.),yF=manBrow.x+manBrow.y*sin(tF*2.55)-.0025*tF*tF;
float browF=(vFace.y-yF)/(manBrow.z*(1.-.55*tF));
float inkF=exp(-browF*browF)*smoothstep(0.,.15,tF)*(1.-smoothstep(.64,1.,tF))*smoothstep(.04,.06,vFace.z);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.018,.021),inkF*.92);
float lipF=exp(-pow(xF/.017,4.)-pow(abs(vFace.y-manMouth.x)/.005,2.))*smoothstep(.053,.069,vFace.z);
float eyeF=exp(-pow(abs(xF-.026)/.017,4.)-pow(abs(vFace.y-.031-manBrow.w*(xF-.026))/.004,2.))*smoothstep(.045,.060,vFace.z);
float foldF=exp(-pow(abs(xF-.025)/.016,4.)-pow(abs(vFace.y-.027-manBrow.w*(xF-.026))/.004,2.))*smoothstep(.047,.063,vFace.z);
float rimF=exp(-pow(abs(xF-.026)/.014,4.)-pow(abs(vFace.y-.032-.11*(xF-.026)+17.*(xF-.026)*(xF-.026))/.0015,2.))*smoothstep(.048,.063,vFace.z);diffuseColor.rgb*=1.-.42*manMouth.y*rimF;
diffuseColor.rgb*=vec3(1.,1.-.31*lipF,1.-.19*lipF)*(1.-eyeF*.49-foldF*.32);`)
        .replace("#include <aomap_fragment>","#include <aomap_fragment>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.07,.05,.045);");
    };
    mat.customProgramCacheKey=()=>"genji-man";return indoors(mat);});}
  const irisMat=()=>keep("iris",()=>{const c=canvas(64,64),g=c.createRadialGradient(32,32,0,32,32,32);[[0,"#0b0706"],[.42,"#120b09"],[.5,"#4a2c20"],[.82,"#5e3a29"],[1,"#1d1210"]].forEach(([t,k])=>g.addColorStop(t,k));c.fillStyle=g;c.fillRect(0,0,64,64);
    c.fillStyle="#fff";c.beginPath();c.arc(42,22,4.4,0,7);c.fill();return indoors(new THREE.MeshStandardMaterial({map:texture(c),roughness:.25}));});
  const lidMat=id=>keep("lid|"+id,()=>indoors(new THREE.MeshStandardMaterial({color:lin(MANTONE[id]).multiply(new THREE.Color(TONE[id]||0xffffff)).multiplyScalar(.82),roughness:.65})));
  const whiteMat=()=>keep("white",()=>indoors(new THREE.MeshStandardMaterial({color:lin("#cdbfae"),roughness:.48})));
  function manEyes(id,far){
    const f=manFace(id),grp=new THREE.Group(),lids=[],seg=far?10:22,young=id==="genji"||id==="koremitsu";
    for(const e of SOCKET[young?"young":"adult"]){
      const eg=new THREE.Group(),R=e.r;eg.position.set(e.c[0]*bandWidth(f,e.c[1]),e.c[1]-(id==="genji"?.00035:0),e.c[2]-.00032+(id==="genji"?.00025:0));
      eg.scale.set((e.s[0]||1)*f.span*1.09,(e.s[1]||1)*(1+(f.aperture-1)*.72),e.s[2]||1);eg.rotation.z=Math.sign(e.c[0])*Math.atan(f.slant);
      const ball=keep("ball|"+R+seg,()=>new THREE.SphereGeometry(R,seg,seg*.7|0));eg.add(new THREE.Mesh(ball,whiteMat()));
      const inner=new THREE.Mesh(ball,lidMat(id));inner.scale.set(id==="genji"?1.29:1.48,1.05,.84);inner.position.z=-.003;eg.add(inner);
      const ir=new THREE.Mesh(irisGeoH(R,R*f.iris*1.115),irisMat());ir.scale.x=1/Math.sqrt(eg.scale.x);ir.position.z=.00018;eg.add(ir);
      const lid=new THREE.Mesh(keep("lidg|"+R+seg,()=>new THREE.SphereGeometry(R*1.06,seg,8,0,PI*2,0,PI/2)),lidMat(id));lid.rotation.x=-.48;eg.add(lid);lids.push(lid);grp.add(eg);
    }
    grp.traverse(o=>{if(o.isMesh)o.castShadow=false;});grp.userData.lids=lids;return grp;
  }
  // 人物ごとの肌の色合い(元の絵に掛ける)と髪の色
  const TONE={shonagon:0xf4e4d8,haha:0xecd6c4,nyobo:0xfbf0ea,kata1:0xf7e9e0,warawabe:0xfaeadf,warawabe1:0xf4dfd0,ichinomiya:0xf0dccb,kandachime0:0xe6d6c6,koremitsu:0xdccbb8,kandachime1:0xf0e2d6};
  const MANTONE={genji:"#f0c6ad",koremitsu:"#e4c8ad",mikado:"#edc6ae",kandachime0:"#e2c2a4",kandachime1:"#dcb592",kandachime2:"#cfa683"};
  const HAIR={amagimi:0xffffff,haha:0xf2e6e0};
  const has=id=>loaded&&parts.has(id+"|0|skin");
  function make(id,o={}){
    const lod=o.far?1:0,g=new THREE.Group(),add=(kind,mat,cast=true)=>{const geo=geometry(id,lod,kind);if(!geo)return null;const m=new THREE.Mesh(geo,mat);m.castShadow=cast&&!o.far;m.receiveShadow=!o.far;m.userData.noAutoShadow=true;g.add(m);return m;};
    g.name="genji-head-"+id;let setBlink;
    if(MAN[id]){
      add("skin",manSkin(id));const eyes=manEyes(id,o.far);g.add(eyes);
      const shell=add("shell",keep("shell",()=>indoors(new THREE.MeshStandardMaterial({color:0x15110f,roughness:.55,vertexColors:true,transparent:true,side:THREE.DoubleSide}))),false);if(shell)shell.renderOrder=1;
      add("beard",keep("beard",()=>indoors(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}))),false);
      if(o.hat!==false)add("hat",keep("hat",()=>indoors(new THREE.MeshStandardMaterial({color:lin("#1a181b"),roughness:.6,side:THREE.DoubleSide}))));
      for(const c of g.children)c.position.y-=.014;const r=MAN[id].ratio;g.scale.set(r[0],r[1],1);setBlink=v=>{for(const l of eyes.userData.lids)l.rotation.x=-.48+1.1*v;};
    }else{const m=portraitSkin(id);add("skin",m);add("cap",hairMat(id));add("locks",hairMat(id));setBlink=v=>{m.userData.blink.value=v;};}
    g.traverse(x=>{x.raycast=()=>{};});return {group:g,setBlink,id};
  }

  /* ---- 人形(近づく前の人物・家来・子ども)の頭を差し替える ---- */
  const dolls=[],HIDDEN=9,at=new THREE.Vector3();let due=0,wait=0,scan=0;
  // o: {id, at:[x,y,z](頭の原点), scale, old:隠す網目, hat}
  function dress(pivot,o){if(NONE||!pivot||pivot.userData.genjiDoll)return null;const e=Object.assign({pivot,far:null,near:null,state:0,d:1/0},o);pivot.userData.genjiDoll=e;dolls.push(e);return e;}
  function put(e,lod){
    const k=lod?"far":"near";if(!e[k]){const h=make(e.id,{far:!!lod,hat:e.hat});h.group.position.set(...e.at);h.group.scale.multiplyScalar(e.scale||1);e[k]=h;e.pivot.add(h.group);h.group.visible=false;}
    return e[k];
  }
  function state(e,s){if(e.state===s)return;e.state=s;if(e.near)e.near.group.visible=s===2;if(e.far)e.far.group.visible=s===1;for(const m of e.old)m.layers.set(s?HIDDEN:0);}
  const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
  // だれがどの顔か。役の決まっている人は名指し、そのほかは順に割り当てて隣どうしが同じ顔にならないようにする。
  const WHO={aruji:"mikado",kita_no_kata:"fujitsubo",kodomo_e:"warawabe",kodomo_w:"ichinomiya",keishi:"kandachime1",menoto:"shonagon",myobu:"myobu",gejo:"haha",zuishin:"kandachime0",toneri:"koremitsu",genan:"kandachime2"};
  const pool=["nyobo","kata2","kata","otona","kata1","amagimi","kokiden"],court=["genji","kandachime0","kandachime2","koremitsu","kandachime1"],child=["warawabe1","warawabe","ichinomiya"],guard=["kandachime1","koremitsu","kandachime2","kandachime0"];let np=0,cp=0,kp=0,gp=0;
  const meshes=g=>{const a=[];g.traverse(o=>{if(o.isMesh)a.push(o);});return a;};
  function rigged(r){ // 装束の人形
    let face=null;for(let o=r.g;o&&!face;o=o.parent)face=o.userData.faceId;const id=face||WHO[r.g.userData.householdId]||WHO[r.g.parent?.userData.householdId]||(r.role==="himegimi"?"koui":r.prop==="shaku"||r.g.userData.wear?.role==="kikoshi"?court[cp++%court.length]:pool[np++%pool.length]),man=!!MAN[id];
    dress(r.head,{id,at:[0,(man?-.085:-.095)+(r.standing?0:.035),.012],scale:1.36,old:meshes(r.head)});
  }
  function plain(g){ // 家来・子ども・門番の人形
    const h=g.userData.headGroup,kind=g.userData.headKind,id=WHO[g.userData.householdId]||WHO[g.parent?.userData.householdId]||(kind==="child"?child[kp++%3]:kind==="guard"?guard[gp++%4]:kind==="nyobo"?pool[np++%pool.length]:"haha");
    dress(h,{id,at:kind==="child"?[0,-.02,.02]:kind==="low"?[0,.036,.015]:[0,-.035,.01],scale:kind==="child"?1.32:kind==="low"?1.3:1.46,old:meshes(h)});
  }
  function update(dt,t){
    if(!loaded||NONE)return;
    if(t>=scan){scan=t+1.5;if(typeof HEIAN_EXPRESSIONS!=="undefined")for(const r of HEIAN_EXPRESSIONS)if(r.head&&!r.head.userData.genjiDoll)rigged(r);
      if(typeof DOLL_HEADS!=="undefined")for(const g of DOLL_HEADS)if(!g.userData.headGroup.userData.genjiDoll)plain(g);
      for(let i=dolls.length-1;i>=0;i--){let p=dolls[i].pivot;while(p.parent)p=p.parent;if(p!==scene&&p.type!=="Scene")dolls[i].away=true;else dolls[i].away=false;}}
    if(t<due)return;due=t+.2;
    const lite=QUALITY.level>=2||!!window.LOW_POWER?.active,near=lite?2.2:IS_TOUCH?3.5:6,far=lite?18:IS_TOUCH?28:45;let made=0;
    dolls.sort((a,b)=>a.d-b.d);for(const e of dolls){ // 近い人から順に
      if(e.away||!e.old[0]||!seen(e.pivot)||e.covered){if(!e.covered&&e.state&&e.away)state(e,0);continue;}
      e.pivot.getWorldPosition(at);const d=e.d=at.distanceTo(camera.position),want=d<near*(e.state===2?1.15:1)?2:d<far*(e.state?1.1:1)?1:0;
      if(want===2&&!e.near){if(made)continue;put(e,0);made++;}if(want===1&&!e.far){if(made)continue;put(e,1);made++;}
      state(e,want);
    }
    if(made){due=t;renderer.shadowMap.needsUpdate=true;} // 残りは次のコマで続ける
  }
  // 彫刻の人物を見せている間は、人形の頭を引っ込める
  function cover(root,on){root.traverse(o=>{const e=o.userData.genjiDoll;if(e){e.covered=on;if(on){if(e.near)e.near.group.visible=false;if(e.far)e.far.group.visible=false;e.state=0;}}});}
  const ready=unpack().catch(err=>{console.warn("顔の形を開けないため、元の顔で表示します",err);return false;});
  return {ready,has,make,dress,adopt:rigged,update,cover,dolls,geos,mats,hair:hairMat,ids:()=>[...new Set((parts.list||[]).map(r=>r.id))],get active(){return loaded&&!NONE;}};
})();
