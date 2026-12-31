/* 見どころ: その季節・その時刻に、その場所から見て初めて出会える眺めを集める。
   散策中に実際にその眺めの前で足を止めると記録し、古文とのつながりを一言で伝える。記録は「発見ログ」に並ぶ。 */
var ESTATE_SIGHTS=(()=>{
  const off={update(){},render(){},list:[],active:false,seen:new Set()};
  if(APP.map==="kamakura")return off;
  const KEY="shinden3d-sights-v1",S="spring",N="summer",A="autumn",W="winter",ALL=[S,N,A,W];
  const at=new THREE.Vector3(),dir=new THREE.Vector3(),to=new THREE.Vector3();
  const eye=()=>player.pos,flat=(x,z)=>Math.hypot(x-eye().x,z-eye().z);
  const facing=(x,y,z,min)=>to.set(x-camera.position.x,y-camera.position.y,z-camera.position.z).normalize().dot(dir)>min;
  // 木や花: 近くで見上げた時
  const near=(roots,r,h,min=.82)=>roots.some(o=>{o.getWorldPosition(at);return flat(at.x,at.z)<r&&facing(at.x,at.y+h,at.z,min);});
  const inside=()=>_footstepSurface(eye().x,eye().z).indoor;
  const ahead=d=>{const l=Math.hypot(dir.x,dir.z)||1;return [eye().x+dir.x/l*d,eye().z+dir.z/l*d];};
  // 水に映る物: 目と光を結ぶ反射の点が、池の上にあるか
  const mirrored=(x,y,z)=>{const h=camera.position.y+.05,t=h/(h+y);const px=camera.position.x+(x-camera.position.x)*t,pz=camera.position.z+(z-camera.position.z)*t;return inPond(px,pz)&&facing(px,0,pz,.9);};
  const list=[
    {id:"akebono",name:"春の山ぎは",se:[S],ti:["dawn"],hint:"春の朝、庭に出て東の空を眺める。",test:()=>!inside()&&dir.x>.72&&dir.y>-.12&&dir.y<.55,
      text:"『枕草子』の書き出しは「春はあけぼの」。日が昇る前後に、山に接した空が白んでいく時間のことです。",scene:["makura_haru",0]},
    {id:"ume",name:"梅のたより",se:[S],ti:["dawn","day"],hint:"春の朝か昼、寝殿の西側で梅の木を見上げる。",test:()=>near(SEASONAL.ume,9,2.4),
      text:"『万葉集』では、桜より梅を詠んだ歌の方が多く残っています。香りで訪れを知らせる花として愛されました。",scene:["okagami_michizane",9]},
    {id:"sakura",name:"花の盛り",se:[S],ti:["dawn","day","dusk"],hint:"春、南庭の東寄りで桜を見上げる。",test:()=>near(SEASONAL.sakura,11,3.4),
      text:"平安時代の和歌では、ただ「花」とだけ言えば、多くは桜を指すようになりました。"},
    {id:"fuji",name:"藤波",se:[S,N],ti:["dawn","day","dusk"],hint:"春か夏、西の対のそばの藤棚へ。",test:()=>near(SEASONAL.fuji,9,2.4),
      text:"風にそよぐ藤の花房を波に見立てて、「藤波」と詠みました。藤原氏ともゆかりの深い花です。"},
    {id:"hasu",name:"池の蓮",se:[N],ti:["dawn","day"],hint:"夏の朝か昼、南の池の汀で水面を眺める。",test:()=>near(SEASONAL.hasu.children.filter(o=>o.isGroup),13,.1,.88),
      text:"蓮は極楽浄土の花。平安時代の後期には、浄土の池を庭に写そうとする寺院の庭園も造られました。"},
    {id:"suzumi",name:"釣殿の夕涼み",se:[N],ti:["day","dusk"],hint:"夏の昼か夕方、池に張り出した釣殿に立って水を眺める。",test:()=>{const p=eye();if(Math.abs(Math.abs(p.x)-35)>4.2||Math.abs(p.z-34.5)>4.2)return false;const [x,z]=ahead(9);return inPond(x,z)||inPond(...ahead(14));},
      text:"『源氏物語』常夏の巻は、暑い日に光源氏が東の釣殿で涼む場面から始まります。"},
    {id:"hotaru",name:"蛍の飛びちがう夜",se:[N],ti:["night"],hint:"夏の夜、南の池の西側へ。",test:()=>fireflies.visible!==false&&flat(-12,38)<20&&facing(-12,1.2,38,.8),
      text:"「闇もなほ、蛍の多く飛びちがひたる」。『枕草子』は、月のない夏の夜も蛍がよいと言います。",scene:["makura_haru",4]},
    {id:"momiji",name:"紅葉の盛り",se:[A],ti:["dawn","day","dusk"],hint:"秋、庭の端に立つ楓を見上げる。",test:()=>near(SEASONAL.maples,11,3),
      text:"「もみじ」は、草木が色づくという意味の古い動詞「もみつ」から生まれた言葉です。"},
    {id:"susuki",name:"夕日の尾花",se:[A],ti:["dusk"],hint:"秋の夕方、寝殿の階段の東寄りから、西日を背にした薄を眺める。",test:()=>dir.x<-.2&&[[2.5,14],[6,15.5],[-3,15],[-30,20],[30,22]].some(([x,z])=>flat(x,z)<8&&facing(x,1.3,z,.8)),
      text:"薄の穂を「尾花」と呼びます。秋の七草の一つで、夕風になびく姿がよく歌に詠まれました。",scene:["makura_haru",7]},
    {id:"tsuki",name:"池に映る月",se:ALL,ti:["night"],hint:"月の出た夜、池の東か南の汀から、北西の水面を見下ろす。",test:()=>moonMesh.visible&&mirrored(camera.position.x+MOON_SKY_DIRECTION.x*300,MOON_SKY_DIRECTION.y*300,camera.position.z+MOON_SKY_DIRECTION.z*300),
      text:"貴族たちは空の月だけでなく、池に映る月も楽しみました。舟を浮かべて眺めることもありました。"},
    {id:"kagaribi",name:"水の上の篝火",se:ALL,ti:["night"],hint:"夜、池の汀から、水に揺れる篝火の影を見る。",test:()=>eye().z>29&&KAGARIBI.some(k=>flat(k.x,k.z)<46&&mirrored(k.x,1.7,k.z)),
      text:"『源氏物語』には「篝火」という名の巻があります。夜の庭を照らす火に、思いを重ねて歌を詠み交わします。"},
    {id:"ame",name:"軒の雨",se:ALL,ti:["dawn","day","dusk","night"],hint:"雨の降る時、簀子に立って軒の外を眺める。",test:()=>rainFall.visible&&WALK_SOUND.place(eye().x,eye().z)==="eaves"&&!_footstepSurface(...ahead(6)).indoor,
      text:"和歌の「ながめ」は、「長雨」と、物思いにふける「眺め」とを重ねた言葉です。",scene:["makura_haru",6]},
    {id:"yuki",name:"御簾の向こうの雪",se:[W],ti:["dawn","day","dusk"],hint:"冬、寝殿の中から南の雪の庭を眺める。",test:()=>Math.abs(eye().x)<14&&eye().z>-9&&eye().z<9.5&&inside()&&dir.z>.72&&dir.y>-.45,
      text:"「香炉峰の雪いかならむ」と問われた清少納言は、御簾を高く上げて庭の雪を見せました。『枕草子』の名場面です。"},
    {id:"tsuru",name:"汀の鶴",se:[W],ti:["dawn","day","dusk"],hint:"冬、池の西側の汀に立つ鳥を探す。",test:()=>flat(-19,40)<20&&facing(-19,1.2,40,.92),
      text:"歌の中では、鶴を「たづ」と呼びました。長寿のしるしとして、祝いの歌にもよく登場します。"},
    {id:"hioke",name:"火桶のぬくもり",se:[W],ti:["dawn","night"],hint:"冬の朝か夜、室内の火桶に火をおこして、そばで眺める。",test:()=>gimmicks.braziers.some(b=>{if(!b.lit)return false;b.g.getWorldPosition(at);return flat(at.x,at.z)<3.2&&facing(at.x,at.y+.3,at.z,.8);}),
      text:"「冬はつとめて」。『枕草子』は、火を急いでおこして炭を運ぶ寒い朝を、冬らしいと言います。",scene:["makura_haru",13]}
  ];
  const ids=new Set(list.map(s=>s.id)),seen=new Set();
  try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(v))v.forEach(i=>ids.has(i)&&seen.add(i));}catch(_){}
  const JA={spring:"春",summer:"夏",autumn:"秋",winter:"冬",dawn:"朝",day:"昼",dusk:"夕",night:"夜"};
  const when=s=>(s.se.length===4?"四季":s.se.map(x=>JA[x]).join("・"))+"　"+(s.ti.length===4?"いつでも":s.ti.map(x=>JA[x]).join("・"));
  const suits=s=>s.se.includes(APP.season)&&s.ti.includes(APP.time);
  const card=document.createElement("div");card.id="sightCard";card.setAttribute("role","status");document.body.appendChild(card);
  let wait=0,held=null,since=0,hide=0;
  // 出ている間は、ほかの短い知らせを重ねない
  function show(on){card.classList.toggle("show",on);document.body.classList.toggle("sight-open",on);}
  function record(s){
    if(seen.has(s.id))return;seen.add(s.id);try{localStorage.setItem(KEY,JSON.stringify([...seen]));}catch(_){}
    card.textContent="";const add=(c,t)=>{const e=document.createElement("div");e.className=c;e.textContent=t;card.appendChild(e);};
    add("sight-k",`見どころ　${seen.size} / ${list.length}`);add("sight-n",s.name);add("sight-t",s.text);
    show(true);clearTimeout(hide);hide=setTimeout(()=>show(false),9000);
    if(typeof beep==="function"){beep(660,.12,"sine",.05);setTimeout(()=>beep(880,.2,"sine",.045),130);}
  }
  function update(t){
    if(t<wait)return;wait=t+.25;
    if(APP.mode!=="walk"||APP.view!=="fp"||APP.codexOpen){held=null;if(card.classList.contains("show")&&APP.mode!=="walk")show(false);return;}
    if(card.classList.contains("show"))return; // 一つずつ味わう
    camera.getWorldDirection(dir);
    let hit=null;for(const s of list)if(!seen.has(s.id)&&suits(s)){let ok=false;try{ok=s.test();}catch(_){}if(ok){hit=s;break;}}
    if(hit!==held){held=hit;since=t;return;}
    if(hit&&t-since>1.1){held=null;record(hit);} // 通り過ぎただけでは数えない
  }
  // その季節・時刻に合わせて散策へ戻る
  function set(s){
    const se=s.se.includes(APP.season)?APP.season:s.se[0],ti=s.ti.includes(APP.time)?APP.time:s.ti[0];
    closeCodex();if(APP.mode!=="walk")enterMode("walk");
    if(se!==APP.season)applySeason(se);if(ti!==APP.time)setTime(ti);
    if(typeof AUTO_TIME!=="undefined")AUTO_TIME._last=performance.now();
    toast(s.hint,6000);
  }
  function render(){
    const page=document.getElementById("discoverPage");if(!page)return;
    let box=document.getElementById("sightBox");
    if(!box){box=document.createElement("section");box.id="sightBox";page.prepend(box);}
    box.textContent="";const h=document.createElement("h4");h.textContent=`季節と時刻の見どころ　${seen.size} / ${list.length}`;box.appendChild(h);
    const p=document.createElement("p");p.textContent="その眺めの前で足を止めると、ここに残ります。";box.appendChild(p);
    const grid=document.createElement("div");grid.className="sight-grid";box.appendChild(grid);
    // 今の季節・時刻で会える眺めを先に並べる
    const rank=s=>seen.has(s.id)?2:suits(s)?0:1;
    for(const s of list.slice().sort((a,b)=>rank(a)-rank(b))){
      const got=seen.has(s.id),c=document.createElement("div");c.className="sight-item"+(got?" got":"");
      const add=(k,t)=>{const e=document.createElement("div");e.className=k;e.textContent=t;c.appendChild(e);return e;};
      add("sight-k",when(s));add("sight-n",got?s.name:"まだ見ていない眺め");add("sight-t",got?s.text:s.hint);
      const b=document.createElement("button");b.type="button";
      if(!got){b.textContent="この季節・時刻にする";b.onclick=()=>set(s);c.appendChild(b);}
      else if(s.scene&&typeof SAIGEN_LINKS!=="undefined"){b.textContent="古文の再現で見る";b.onclick=()=>SAIGEN_LINKS.open(...s.scene);c.appendChild(b);}
      grid.appendChild(c);
    }
  }
  return {update,render,list,seen,record,suits,set,active:true};
})();
