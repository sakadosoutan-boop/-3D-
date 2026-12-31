/* 夜の物の怪の形(scripts/yokai/*.js)を彫り、軽くして src/app/yokai-forms-data.js に収める。
   使い方: npm install --no-save meshoptimizer && node scripts/bake-yokai.js && npm run build:app
   一体だけ試す時: node scripts/bake-yokai.js oni --out /tmp/x.js */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const K=require('./yokai/sculpt.js'),root=path.resolve(__dirname,'..');
const args=process.argv.slice(2),oi=args.indexOf('--out'),OUT=oi>=0?args.splice(oi,2)[1]:path.join(root,'src/app/yokai-forms-data.js'),FAST=args.includes('--fast');
const NAMES=args.filter(a=>!a.startsWith('--')).length?args.filter(a=>!a.startsWith('--')):['oni','kappa','chochin','yuki','onryo','hannya'];
(async()=>{
  const {MeshoptSimplifier:S}=await import(process.env.MESHOPT||'meshoptimizer');await S.ready;
  const head=[],chunks=[];let at=0;const push=b=>{const here=at;chunks.push(b);at+=b.length;return here;};
  for(const name of NAMES){
    const t0=Date.now(),model=require('./yokai/'+name+'.js')(K),meshes=[];
    for(const pc of model.pieces){if(FAST)pc.vox*=1.5;const m=K.mesh(pc);K.occlude(m,model.pieces,model.shade||.05);m.pc=pc;meshes.push(m);}
    const rec={name,bones:model.bones,lods:[]};
    for(const lod of [0,1]){
      let n=0,tris=[],A={pos:[],nrm:[],col:[],ext:[],bw:[]};
      for(const m of meshes){
        const share=m.pc.tris[lod];if(!share)continue;
        const cw=m.pc.colW||.5,w=[.35,.35,.35,cw,cw,cw,.2,.3,.3,.3],st=w.length,at_=new Float32Array(m.n*st);
        for(let i=0;i<m.n;i++){for(let j=0;j<3;j++){at_[i*st+j]=m.nrm[i*3+j];at_[i*st+3+j]=Math.sqrt(m.col[i*3+j]);}for(let j=0;j<4;j++)at_[i*st+6+j]=m.ext[i*4+j];}
        const [small]=S.simplifyWithAttributes(m.idx,m.pos,3,at_,st,w,null,Math.min(m.idx.length,share*3),.2,m.pc.prune===false?[]:['Prune']);
        const map=new Map();for(const i of small){if(!map.has(i)){map.set(i,n++);for(let j=0;j<3;j++){A.pos.push(m.pos[i*3+j]);A.nrm.push(m.nrm[i*3+j]);A.col.push(m.col[i*3+j]);}for(let j=0;j<4;j++)A.ext.push(m.ext[i*4+j]);A.bw.push(m.bone[i*2],m.bone[i*2+1],m.wt[i]);}tris.push(map.get(i));}
      }
      if(!n)continue; // 遠景の形を持たないもの(怨霊)
      // 並べ替え: 使う順に番号を振ると差が小さくなる
      const q={n,a:{}},delta=(vals,k,bits)=>{const m=vals.length/k,b=Buffer.alloc(m*k*(bits>8?2:1)),mask=(1<<bits)-1;for(let j=0;j<k;j++){let last=0;for(let i=0;i<m;i++){const v=vals[i*k+j],d=(v-last)&mask;last=v;const o=j*m+i;b[o]=d&255;if(bits>8)b[m*k+o]=d>>8;}}return b;};
      const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];A.pos.forEach((v,i)=>{lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v);});q.lo=lo.map(v=>+v.toFixed(5));q.hi=hi.map(v=>+v.toFixed(5));
      q.a.pos=push(delta(A.pos.map((v,i)=>Math.round(K.clamp((v-q.lo[i%3])/(q.hi[i%3]-q.lo[i%3]))*4095)),3,16));
      q.a.nrm=push(delta(A.nrm.map(v=>Math.round(K.clamp(v*.5+.5)*255)),3,8));
      q.a.col=push(delta(A.col.map(v=>Math.round(Math.sqrt(K.clamp(v))*255)),3,8));
      q.a.ext=push(delta(A.ext.map(v=>Math.round(K.clamp(v)*255)),4,8));
      if(model.bones)q.a.bw=push(delta(A.bw.map((v,i)=>i%3===2?Math.round(v*255):v),3,8));
      const zig=[];let last=0;for(const i of tris){const d=i-last;zig.push(d<0?-d*2-1:d*2);last=i;}const ib=Buffer.alloc(zig.length*2);zig.forEach((v,i)=>{ib[i]=v&255;ib[zig.length+i]=v>>8;});q.m=zig.length;q.a.idx=push(ib);
      rec.lods.push(q);console.log(name,'lod'+lod,'三角形',tris.length/3,'頂点',n);
    }
    console.log(name,'元の三角形',meshes.reduce((s,m)=>s+m.idx.length/3,0)|0,((Date.now()-t0)/1000).toFixed(1)+'秒');head.push(rec);
  }
  const js=Buffer.from(JSON.stringify(head)),pad=(4-js.length%4)%4,len=Buffer.alloc(4);len.writeUInt32LE(js.length+pad);
  const gz=zlib.gzipSync(Buffer.concat([len,js,Buffer.alloc(pad,32),...chunks]),{level:9});
  fs.writeFileSync(OUT,'/* scripts/bake-yokai.js が作った夜の物の怪の形。手で直さない。 */\nvar YOKAI_FORMS_DATA="'+gz.toString('base64')+'";\n');
  console.log('収めた大きさ',(fs.statSync(OUT).size/1024).toFixed(0)+'KB');
})().catch(e=>{console.error(e);process.exit(1);});
