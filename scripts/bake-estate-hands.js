/* 散策の人物の手を前もって彫り、軽くして src/app/estate-hands-data.js に収める(装束は estate-wear.js がその場で仕立てる)。
   使い方: npm install --no-save meshoptimizer && node scripts/bake-estate-hands.js && npm run build:app
   TSURE_FIGURES の手の形を変えた時に実行する。 */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),OUT=path.join(root,'src/app/estate-hands-data.js');
(async()=>{
  const {MeshoptSimplifier:S}=await import(process.env.MESHOPT||'meshoptimizer');await S.ready;
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL});const page=await browser.newPage({viewport:{width:320,height:200}});
  page.on('pageerror',e=>{throw e;});
  await page.addInitScript(()=>{window.__SHINDEN_BENCH_PAUSE=true;window.SHINDEN_ONLINE_CONFIG={enabled:false};});
  await page.goto(pathToFileURL(path.join(root,'寝殿造り3D探訪_統合版.html')).href);await page.waitForFunction(()=>typeof TSURE_FIGURES!=='undefined',null,{timeout:90000});
  const parts=new Map();
  const HANDS={hold:['makeNyobo',{pose:'gaze',attire:'uchiki'}],fan:['makeNyobo',{pose:'fan',attire:'uchiki'}],carry:['makeNyobo',{pose:'carry'}],man:['makeRoujin',{pose:'walk',variant:'estate',headParams:{skin:0xd9ad8a,skinRed:0xc08a70}}]};
  for(const [name,spec] of Object.entries(HANDS)){
    const got=await page.evaluate(([name,make,o])=>{
      const c=TSURE_FIGURES._dev.GEO_CACHE;c.baked.clear();for(const k of [...c.keys()])c.delete(k);TSURE_FIGURES._dev.setFine(.5);c.use(true);TSURE_FIGURES[make](Object.assign({quality:'medium',head:{group:new THREE.Group(),setBlink(){}}},o)).userData.dispose();c.use(false);TSURE_FIGURES._dev.setFine(1);
      const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);};
      return [...c.keys()].filter(k=>/\|h[LR]\|/.test(k)).map(key=>{const p=c.get(key),a={},none=[];for(const [k,v] of Object.entries(p)){if(v&&v.BYTES_PER_ELEMENT)a[k]=[v.constructor.name,b64(v)];else if(v===null)none.push(k);}return {key:name+/\|h([LR])\|/.exec(key)[1],n:p.n,a,none};});
    },[name,...spec]);
    for(const p of got){for(const k in p.a){const b=Buffer.from(p.a[k][1],'base64');p.a[k]=new globalThis[p.a[k][0]](b.buffer.slice(b.byteOffset,b.byteOffset+b.length));}parts.set(p.key,p);}
    console.log(name,got.length,'parts');
  }
  await browser.close();
  const head=[],chunks=[];let at=0,before=0,after=0;
  const push=buf=>{const here=at;chunks.push(buf);at+=buf.length;const pad=(4-at%4)%4;if(pad){chunks.push(Buffer.alloc(pad));at+=pad;}return here;};
  for(const p of parts.values()){
    const n=p.n,face=/^(head|nyAhead)\|/.test(p.key),hand=true,hair=!!p.a.dir;
    const keep=face?.42:hand?.30:hair?.22:.17,limit=face?.0025:.006;
    // 布の重ねの色の段(lam)と陰の濃淡(col)が崩れないよう、減らす時の重みに入れる。
    const cols=[['nrm',3,face?.6:.35],['col',3,.5]];if(p.a.lam)cols.push(['lam',1,.35]);if(p.a.fw)cols.push(['fw',1,1]);
    const w=cols.flatMap(([,d,v])=>Array(d).fill(v)),st=w.length,at_=new Float32Array(n*st);let o=0;
    for(const [k,d] of cols){for(let i=0;i<n;i++)for(let j=0;j<d;j++)at_[i*st+o+j]=p.a[k][i*d+j];o+=d;}
    const idx=Uint32Array.from(p.a.idx),target=Math.max(300,Math.round(idx.length*keep/4/3)*3);
    const [small]=S.simplifyWithAttributes(idx,p.a.pos,3,at_,st,w,null,target,limit*8,[]);
    before+=idx.length/3;after+=small.length/3;
    const map=new Map(),order=[];const re=small.map(i=>{if(!map.has(i)){map.set(i,order.length);order.push(i);}return map.get(i);});const m=order.length;
    if(m>65535)throw Error('頂点が多すぎる: '+p.key);
    const rec={key:p.key,n:m,a:{},none:p.none};
    const put=(k,d,t,opt={})=>{const src=p.a[k],same=k==='col'&&order.every(i=>src[i*3]===src[i*3+1]&&src[i*3]===src[i*3+2]),D=same?1:d,span=t==='u16'?65535:255,A=t==='u16'?new Uint16Array(m*D):new Uint8Array(m*D),lo=[],hi=[];
      for(let j=0;j<D;j++){const v=order.map(i=>opt.sq?Math.sqrt(Math.max(0,src[i*d+j])):src[i*d+j]);const a=Math.min(...v.slice(0,1),v.reduce((x,y)=>Math.min(x,y),Infinity)),b=v.reduce((x,y)=>Math.max(x,y),-Infinity);lo.push(a);hi.push(b);let last=0;
        v.forEach((x,i)=>{const q=b>a?Math.round((x-a)/(b-a)*span):0;A[j*m+i]=(q-last)&span;last=q;});}
      const buf=Buffer.from(A.buffer);rec.a[k]={t,d:D,lo,hi,at:push(buf),len:buf.length,...opt,...(same?{same:1}:{})};};
    put('pos',3,'u16');put('nrm',3,'u8',{unit:1});put('col',3,'u8',{sq:1});
    if(p.a.lam)put('lam',1,'u16');if(p.a.dir)put('dir',3,'u8',{unit:1});if(p.a.hs)put('hs',2,'u16');if(p.a.uv)put('uv',2,'u16');if(p.a.fw)put('fw',1,'u8');
    const D=new Uint16Array(re.length);let last=0;re.forEach((v,i)=>{D[i]=(v-last)&0xffff;last=v;});const b=Buffer.from(D.buffer);rec.a.idx={t:'u16',at:push(b),len:b.length};
    head.push(rec);
  }
  const h=Buffer.from(JSON.stringify(head)),len=Buffer.alloc(4);len.writeUInt32LE(h.length);
  const all=Buffer.concat([len,h,Buffer.alloc((4-h.length%4)%4),...chunks]),gz=zlib.gzipSync(all,{level:9});
  fs.writeFileSync(OUT,'/* scripts/bake-estate-hands.js が作る。手で編集しない。 */\nvar ESTATE_HANDS_DATA="'+gz.toString('base64')+'";\n');
  console.log({parts:head.length,before,after,raw:all.length,base64:gz.length*4/3|0});
})().catch(e=>{console.error(e);process.exit(1);});
