/* 姉妹作「源氏物語」の人物の頭を取り出し、軽くして src/app/genji-heads-data.js に収める。
   形の元: 「源氏物語」(genjimonogatari) stage3d-portraits.js / stage3d-hd.js(同じ作者・MIT)。その原型は「鴻門の会」が整えた
   Blender Studio Human Base Meshes v1.2.0(CC0)。
   使い方: git clone https://github.com/sakadosoutan-boop/genjimonogatari ../genjimonogatari
           npm install --no-save meshoptimizer && GENJI_REPO=../genjimonogatari node scripts/bake-genji-heads.js && npm run build:app */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),SRC=path.resolve(process.env.GENJI_REPO||path.join(root,'../genjimonogatari'),'src'),OUT=path.join(root,'src/app/genji-heads-data.js');
const WOMEN={koui:'lady',fujitsubo:'lady',kokiden:'lady',haha:'matron',myobu:'lady',nyobo:'lady',shonagon:'matron',otona:'lady',amagimi:'ama',kata:'lady',kata1:'lady',kata2:'lady',
  warawabe:'girl',warawabe1:'girl',ichinomiya:'girl'};
const MEN={genji:['young','#f0c6ad'],koremitsu:['young','#e4c8ad'],mikado:['adult','#edc6ae'],kandachime0:['adult','#e2c2a4'],kandachime1:['adult','#dcb592'],kandachime2:['adult','#cfa683']};
// 三角形の目安 [近景, 遠景]
const GOAL={skin:[7600,1300],cap:[2600,700],locks:[4200,500],shell:[1600,400],beard:[2600,400],hat:[1100,400]};
// 網目の並びが同じ頭どうしは、減らし方と三角形の並びを最初の一体と共有し、位置はその頭との差で収める。
const FAMILY=(o,kind)=>kind==='cap'?(o.role==='girl'?null:'cap'):kind==='skin'?(o.role==='girl'?'girl':['young','adult'].includes(o.role)?o.role:'woman'):null;
(async()=>{
  const {MeshoptSimplifier:S}=await import(process.env.MESHOPT||'meshoptimizer');await S.ready;
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL});const page=await browser.newPage();page.on('pageerror',e=>{throw e;});
  await page.setContent('<!doctype html><body></body>');
  for(const f of ['vendor/three.min.js','js/core.js','data/chars.js','data/stage-spec.js','js/stage3d-kit.js','js/stage3d-portraits.js','js/stage3d-hd-assets.js','js/stage3d-hd.js'])await page.addScriptTag({path:path.join(SRC,f)});
  const pull=(id,look,q,hat)=>page.evaluate(([id,look,q,hat])=>{
    const h=GENJI.S3H._buildHead(look,q),P=[];
    const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);};
    const join=(list,keys)=>{let n=0,m=0;for(const g of list){n+=g.attributes.position.count;m+=g.index.count;}const a={};for(const [k,d] of keys)a[k]=new Float32Array(n*d);const idx=new Uint32Array(m);let vo=0,io=0;
      for(const g of list){const c=g.attributes.position.count;for(const [k,d,name] of keys){const src=g.attributes[name];if(src)for(let i=0;i<c;i++)for(let j=0;j<d;j++)a[k][(vo+i)*d+j]=src.array[i*src.itemSize+j];}for(let i=0;i<g.index.count;i++)idx[io+i]=g.index.array[i]+vo;vo+=c;io+=g.index.count;}
      const out={n,a:{}};for(const k in a)out.a[k]=b64(a[k]);out.idx=b64(idx);return out;};
    const put=(kind,list,keys)=>P.push(Object.assign({kind},join(list,keys)));
    const kids=h.g.children.filter(o=>o.isMesh).map(o=>o.geometry),pos=['pos',3,'position'],nrm=['nrm',3,'normal'],uv=['uv',2,'uv'],col=['col',3,'color'];
    if(h.blink){ // 女性と子ども: 肌(顔・目または耳)と髪(殻・毛束)
      const face=h.skin.material,skin=h.g.children.filter(o=>o.material===face).map(o=>o.geometry),hair=h.g.children.filter(o=>o.isMesh&&o.material!==face).map(o=>o.geometry);
      put('skin',skin,look.role==='girl'?[pos,nrm,uv]:[pos,nrm]);put('cap',hair.slice(0,1),[pos,uv]);put('locks',hair.slice(1),[pos,uv]);
    }else{
      put('skin',[h.skin.geometry],[pos,nrm,col]);
      const shell=h.g.children.find(o=>o.isMesh&&o.geometry.attributes.color&&o.geometry.attributes.color.itemSize===4);
      if(shell)put('shell',[shell.geometry],[pos,nrm,uv,['al',1,'fade']].slice(0,3)),P[P.length-1].al=b64(Float32Array.from({length:shell.geometry.attributes.color.count},(_,i)=>shell.geometry.attributes.color.array[i*4+3]));
      if(look.beard){const g=h.g.children.find(o=>o.isMesh&&o.material.roughness===.85);if(g)put('beard',[g.geometry],[pos,nrm,col]);}
      if(hat){const g=GENJI.S3H._HFig.prototype._eboshi.call({seed:hat});put('hat',[g],[pos,nrm]);}
    }
    return P;
  },[id,look,q,hat]);
  const head=[],chunks=[],family=new Map();let at=0;const tot=[0,0];
  const push=buf=>{const here=at;chunks.push(buf);at+=buf.length;const pad=(4-at%4)%4;if(pad){chunks.push(Buffer.alloc(pad));at+=pad;}return here;};
  const f32=b=>{const q=Buffer.from(b,'base64');return new Float32Array(q.buffer.slice(q.byteOffset,q.byteOffset+q.length));};
  const jobs=[...Object.entries(WOMEN).map(([id,role])=>[id,{role}]),...Object.entries(MEN).map(([id,[role,tone]])=>[id,{role,tone,beard:id==='mikado',hair:'male',cheek:.06,hat:1}])];
  let seed=3;
  for(const [id,o] of jobs){
    const m=/^(\D+)(\d)$/.exec(id),look={role:o.role,person:m?m[1]:id,variant:m?+m[2]:0,tone:o.tone||'#f0d8c8',child:0,beard:o.beard,hair:o.hair,cheek:o.cheek};if(o.hat)seed+=2;
    for(const lod of [0,1]){
      for(const part of await pull(id,look,lod?'low':'high',o.hat?seed:0)){
        const src={};for(const k in part.a)src[k]=f32(part.a[k]);if(part.al)src.al=f32(part.al);const ib=Buffer.from(part.idx,'base64'),idx=new Uint32Array(ib.buffer.slice(ib.byteOffset,ib.byteOffset+ib.length)),n=part.n;
        const cols=src.nrm?[['nrm',3,.5]]:[];if(src.uv&&1)cols.push(['uv',2,part.kind==='skin'?.5:.02]);if(src.col)cols.push(['col',3,.4]);if(src.al)cols.push(['al',1,.3]);
        const st=cols.reduce((s,c)=>s+c[1],0),attr=new Float32Array(n*st);let off=0;for(const [k,d] of cols){for(let i=0;i<n;i++)for(let j=0;j<d;j++)attr[i*st+off+j]=src[k][i*d+j];off+=d;}
        const fam=FAMILY(o,part.kind),fk=fam&&fam+lod+part.kind+n,base=fk&&family.get(fk);let order,re;
        if(base){order=base.order;re=null;}
        else{
          const goal=Math.min(idx.length,GOAL[part.kind][lod]*3),[small]=S.simplifyWithAttributes(idx,src.pos,3,attr,st,cols.flatMap(([,d,w])=>Array(d).fill(w)),null,goal,.05,[]);
          const map=new Map();order=[];re=small.map(i=>{if(!map.has(i)){map.set(i,order.length);order.push(i);}return map.get(i);});
          if(fk)family.set(fk,{order,src,at:head.length,tris:re.length/3});
        }
        const N=order.length;tot[lod]+=re?re.length/3:base.tris;
        const rec={id,lod,kind:part.kind,n:N,a:{},...(base?{base:base.at}:{})};
        const put=(k,d,t,val)=>{const span=t==='u16'?4095:255,A=new Uint16Array(N*d),lo=[],hi=[],diff=base&&val!=='own',S0=src[k];if(diff){src[k]=Float32Array.from(S0,(v,i)=>v-base.src[k][i]);t='u8';}
          const span2=diff?255:span;
          for(let j=0;j<d;j++){let a=1/0,b=-1/0;for(const i of order){const v=src[k][i*d+j];if(v<a)a=v;if(v>b)b=v;}lo.push(+a.toFixed(6));hi.push(+b.toFixed(6));let last=0;order.forEach((i,v)=>{const q=b>a?Math.max(0,Math.min(span,Math.round((src[k][i*d+j]-lo[j])/(hi[j]-lo[j])*span2))):0;A[j*N+v]=(q-last)&(span2>255?0xffff:255);last=q;});}
          // 二バイトの値は上位と下位を分けて並べる(よく縮む)。
          const buf=Buffer.alloc(t==='u16'?A.length*2:A.length);A.forEach((v,i)=>{buf[i]=v&255;if(t==='u16')buf[A.length+i]=v>>8;});src[k]=S0;rec.a[k]={t,d,lo,hi,at:push(buf),len:A.length,...(diff?{diff:1}:{})};};
        put('pos',3,'u16');if(src.nrm)put('nrm',3,'u8');if(src.uv)put('uv',2,part.kind==='skin'?'u16':'u8');if(src.col)put('col',3,'u8');if(src.al)put('al',1,'u8');
        if(re){const D=Buffer.alloc(re.length*2);let last=0;re.forEach((v,i)=>{const e=(v-last)&0xffff;const z=((e<<1)^(e&0x8000?0xffff:0))&0xffff;D[i]=z&255;D[re.length+i]=z>>8;last=v;});rec.a.idx={at:push(D),len:re.length};}
        head.push(rec);
      }
    }
    console.log(id,head.filter(r=>r.id===id).map(r=>r.kind+r.lod+':'+(r.a.idx?r.a.idx.len/3:'='+r.base)).join(' '));
  }
  await browser.close();
  const h=Buffer.from(JSON.stringify(head)),len=Buffer.alloc(4);len.writeUInt32LE(h.length);
  const all=Buffer.concat([len,h,Buffer.alloc((4-h.length%4)%4),...chunks]),gz=zlib.gzipSync(all,{level:9});
  fs.writeFileSync(OUT,'/* scripts/bake-genji-heads.js が作る。手で編集しない。形の元: 源氏物語・鴻門の会(同じ作者・MIT)、原型は Blender Studio Human Base Meshes v1.2.0(CC0)。 */\nvar GENJI_HEADS_DATA="'+gz.toString('base64')+'";\n');
  console.log({heads:jobs.length,near:tot[0],far:tot[1],raw:all.length,base64:gz.length*4/3|0});
})().catch(e=>{console.error(e);process.exit(1);});
