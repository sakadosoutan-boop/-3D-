/* 距離の場(SDF)で形を彫り、表面を網目にする小さな道具。scripts/bake-yokai.js から使う(ブラウザでは使わない)。
   piece = {vox:目の細かさ, k:つなぎの丸み, add:[部品], cut:[削る部品], disp(p):凹凸, paint(p,n,c):色の描き足し}
   部品は {d(x,y,z), c:中心, r:届く半径, col:[r,g,b], bone, gloss, glow, flex, k} */
const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255].map(lin);
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,fade=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=x-X,v=y-Y,w=z-Z,s=t=>t*t*(3-2*t),a=s(u),b=s(v),c=s(w);
  return mix(mix(mix(h3(X,Y,Z),h3(X+1,Y,Z),a),mix(h3(X,Y+1,Z),h3(X+1,Y+1,Z),a),b),mix(mix(h3(X,Y,Z+1),h3(X+1,Y,Z+1),a),mix(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),a),b),c)*2-1;}
const fbm=(x,y,z,o=3)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y,z);x=x*2.03+7;y=y*2.03+3;z=z*2.03+11;a*=.5;}return s;};
function rot(e){const [x,y,z]=e||[0,0,0],a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),f=Math.cos(z),g=Math.sin(z);
  return [c*f,-c*g,d, a*g+b*f*d,a*f-b*g*d,-b*c, b*g-a*f*d,b*f+a*g*d,a*c];} // XYZ順(three.js と同じ)
const inv=(m,x,y,z)=>[m[0]*x+m[3]*y+m[6]*z,m[1]*x+m[4]*y+m[7]*z,m[2]*x+m[5]*y+m[8]*z];
const P=(d,c,r,o)=>Object.assign({d,c,r,col:[1,1,1],bone:0,gloss:.3,glow:0,flex:0},o,o&&typeof o.col==="number"?{col:hex(o.col)}:{});
// 楕円体
function ell(c,r,e,o){const m=rot(e),[a,b,g]=typeof r==="number"?[r,r,r]:r,mn=Math.min(a,b,g);
  return P((x,y,z)=>{const [u,v,w]=inv(m,x-c[0],y-c[1],z-c[2]),k0=Math.hypot(u/a,v/b,w/g),k1=Math.hypot(u/a/a,v/b/b,w/g/g);return k1<1e-6?-mn:k0*(k0-1)/k1;},c,Math.max(a,b,g),o);}
// 太さの変わる棒。sq で断面をつぶす([幅,厚み]の倍率ではなく z 方向の倍率)
function cap(a,b,r1,r2,o){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=dx*dx+dy*dy+dz*dz||1e-9;
  return P((x,y,z)=>{const px=x-a[0],py=y-a[1],pz=z-a[2],t=clamp((px*dx+py*dy+pz*dz)/L);return Math.hypot(px-dx*t,py-dy*t,pz-dz*t)-(r1+(r2-r1)*t);},[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],Math.sqrt(L)/2+Math.max(r1,r2),o);}
// 曲がった房。点と太さの列
function strand(pts,rad,o){const out=[];for(let i=0;i<pts.length-1;i++){const f0=o&&o.flexTo?mix(o.flexFrom||0,o.flexTo,(i+.5)/(pts.length-1)):o&&o.flex||0;out.push(cap(pts[i],pts[i+1],rad[i],rad[i+1],Object.assign({},o,{flex:f0})));}return out;}
const bez=(a,b,c,d,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return [0,1,2].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k]);});
const taper=(n,r,tip=.12,pow=1)=>Array.from({length:n+1},(_,i)=>r*(tip+(1-tip)*Math.pow(1-i/n,pow)));
function box(c,h,e,rd,o){const m=rot(e);return P((x,y,z)=>{const [u,v,w]=inv(m,x-c[0],y-c[1],z-c[2]),a=Math.abs(u)-h[0]+rd,b=Math.abs(v)-h[1]+rd,g=Math.abs(w)-h[2]+rd;return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(g,0))+Math.min(Math.max(a,b,g),0)-rd;},c,Math.hypot(...h),o);}
function torus(c,R,r,e,o){const m=rot(e);return P((x,y,z)=>{const [u,v,w]=inv(m,x-c[0],y-c[1],z-c[2]);return Math.hypot(Math.hypot(u,v)-R,w)-r;},c,R+r,o);} // 輪は xy 面
const fn=(d,c,r,o)=>P(d,c,r,o);
// 左右対称: s=1 と s=-1 で同じ作り方をする
const both=f=>[1,-1].flatMap(s=>f(s));

const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
function field(piece,adds,cuts){ // 絞った部品だけの距離
  const k0=piece.k||.02;return (x,y,z)=>{let d=1e9;for(const p of adds){const v=p.d(x,y,z);d=d>1e8?v:smin(d,v,p.k||k0);}
    for(const p of cuts){d=-smin(-d,p.d(x,y,z),p.k||k0*.5);}
    return piece.disp&&d<.1?d-piece.disp(x,y,z):d;};}
function local(piece,x,y,z,R){ // 近くの部品だけに絞る
  const near=p=>Math.hypot(x-p.c[0],y-p.c[1],z-p.c[2])-p.r<R*3+.12;let best=1e9;const ds=[];for(const p of piece.add){if(!near(p))continue;const v=p.d(x,y,z);ds.push([p,v]);if(v<best)best=v;}
  const lim=best+2*R+(piece.kmax||.12);return {best,adds:ds.filter(([p,v])=>v<lim).map(q=>q[0]),cuts:(piece.cut||[]).filter(p=>near(p)&&p.d(x,y,z)<R*2+.1)};}
function bounds(piece){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of piece.add)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p.c[i]-p.r);hi[i]=Math.max(hi[i],p.c[i]+p.r);}return [lo.map(v=>v-.04),hi.map(v=>v+.04)];}
function mesh(piece){
  const h=piece.vox,B=8,[lo,hi]=piece.box||bounds(piece),n=lo.map((v,i)=>Math.ceil((hi[i]-v)/h/B)*B+1),R=h*B*.87;
  const val=new Map(),cellV=new Map(),pos=[],nrm=[],own=[];
  const blocks=[];for(let k=0;k<n[2]-1;k+=B)for(let j=0;j<n[1]-1;j+=B)for(let i=0;i<n[0]-1;i+=B){
    const x=lo[0]+(i+B/2)*h,y=lo[1]+(j+B/2)*h,z=lo[2]+(k+B/2)*h,L=local(piece,x,y,z,R);if(!L.adds.length||L.best>R*1.7+(piece.kmax||.12))continue;
    const f=field(piece,L.adds,L.cuts);if(Math.abs(f(x,y,z))>R*2.4+.03)continue;blocks.push([i,j,k,f]);}
  const S=B+1,key=(i,j,k)=>i+n[0]*(j+n[1]*k);
  const grid=new Float32Array(S*S*S),faces=[];
  const vert=new Map();
  for(const [bi,bj,bk,f] of blocks){
    let neg=0;for(let k=0;k<S;k++)for(let j=0;j<S;j++)for(let i=0;i<S;i++){const v=f(lo[0]+(bi+i)*h,lo[1]+(bj+j)*h,lo[2]+(bk+k)*h);grid[i+S*(j+S*k)]=v;if(v<0)neg++;}
    if(!neg||neg===S*S*S)continue;
    for(let k=0;k<B;k++)for(let j=0;j<B;j++)for(let i=0;i<B;i++){
      let sx=0,sy=0,sz=0,c=0;const g=(a,b,q)=>grid[i+a+S*(j+b+S*(k+q))];
      const e=(a,b,q,a2,b2,q2)=>{const u=g(a,b,q),v=g(a2,b2,q2);if(u<0===v<0)return;const t=u/(u-v);sx+=mix(a,a2,t);sy+=mix(b,b2,t);sz+=mix(q,q2,t);c++;};
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){e(0,a,b,1,a,b);e(a,0,b,a,1,b);e(a,b,0,a,b,1);}
      if(!c)continue;
      const x=lo[0]+(bi+i+sx/c)*h,y=lo[1]+(bj+j+sy/c)*h,z=lo[2]+(bk+k+sz/c)*h;
      let q=h*.35,gx=f(x+q,y,z)-f(x-q,y,z),gy=f(x,y+q,z)-f(x,y-q,z),gz=f(x,y,z+q)-f(x,y,z-q),l=Math.hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;
      const d=clamp(f(x,y,z),-h,h);vert.set(key(bi+i,bj+j,bk+k),pos.length/3);pos.push(x-gx*d,y-gy*d,z-gz*d);nrm.push(gx,gy,gz);own.push(f);
      const o=g(0,0,0)<0;if(o!==g(1,0,0)<0)faces.push([bi+i,bj+j,bk+k,0,o]);if(o!==g(0,1,0)<0)faces.push([bi+i,bj+j,bk+k,1,o]);if(o!==g(0,0,1)<0)faces.push([bi+i,bj+j,bk+k,2,o]);
    }
  }
  const idx=[];for(const [i,j,k,ax,o] of faces){const q=ax===0?[[0,0,0],[0,-1,0],[0,-1,-1],[0,0,-1]]:ax===1?[[0,0,0],[0,0,-1],[-1,0,-1],[-1,0,0]]:[[0,0,0],[-1,0,0],[-1,-1,0],[0,-1,0]];
    const v=q.map(([a,b,c])=>vert.get(key(i+a,j+b,k+c)));if(v.some(e=>e===undefined))continue;
    // 巻きは法線に合わせる
    const t=(a,b,c)=>{const A=[0,1,2].map(m=>pos[b*3+m]-pos[a*3+m]),C=[0,1,2].map(m=>pos[c*3+m]-pos[a*3+m]),N=[A[1]*C[2]-A[2]*C[1],A[2]*C[0]-A[0]*C[2],A[0]*C[1]-A[1]*C[0]],s=[0,1,2].reduce((s,m)=>s+N[m]*(nrm[a*3+m]+nrm[b*3+m]+nrm[c*3+m]),0);s>=0?idx.push(a,b,c):idx.push(a,c,b);};
    t(v[0],v[1],v[2]);t(v[0],v[2],v[3]);}
  // 色・骨・つや・光・揺れ
  const N=pos.length/3,col=new Float32Array(N*3),ext=new Float32Array(N*4),bone=new Uint8Array(N*2),wt=new Float32Array(N),s0=piece.colorBlend||.006,s1=piece.boneBlend||.035;
  for(let v=0;v<N;v++){
    const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],near=[];let dm=1e9;for(const p of piece.add){if(Math.hypot(x-p.c[0],y-p.c[1],z-p.c[2])-p.r>.25)continue;const d=p.d(x,y,z);near.push([p,d]);if(d<dm)dm=d;}
    let W=0;const c=[0,0,0],e=[0,0,0,1],bw=new Map();for(const [p,d] of near){const w=Math.exp(-(d-dm)/s0);W+=w;for(let i=0;i<3;i++)c[i]+=w*p.col[i];e[0]+=w*p.gloss;e[1]+=w*p.glow;e[2]+=w*p.flex;const b=Math.exp(-(d-dm)/s1);bw.set(p.bone,(bw.get(p.bone)||0)+b);}
    for(let i=0;i<3;i++){c[i]/=W;e[i]/=W;}
    for(const p of piece.cut||[]){if(p.col[0]===1&&p.col[1]===1)continue;const d=Math.abs(p.d(x,y,z)),t=1-fade(.002,p.edge||.012,d);if(t>0){for(let i=0;i<3;i++)c[i]=mix(c[i],p.col[i],t);e[0]=mix(e[0],p.gloss,t);e[1]=mix(e[1],p.glow,t);}}
    const nn=[nrm[v*3],nrm[v*3+1],nrm[v*3+2]],out={c,gloss:e[0],glow:e[1],flex:e[2],fade:1};if(piece.paint)piece.paint([x,y,z],nn,out);
    for(let i=0;i<3;i++)col[v*3+i]=out.c[i];ext[v*4]=out.gloss;ext[v*4+1]=out.glow;ext[v*4+2]=out.flex;ext[v*4+3]=out.fade;
    const top=[...bw].sort((a,b)=>b[1]-a[1]);bone[v*2]=top[0][0];bone[v*2+1]=(top[1]||top[0])[0];wt[v]=top[1]?top[0][1]/(top[0][1]+top[1][1]):1;
  }
  return {pos:Float32Array.from(pos),nrm:Float32Array.from(nrm),idx:Uint32Array.from(idx),col,ext,bone,wt,n:N};
}
// 全部の部品から、くぼみの陰を求める
function occlude(m,pieces,step=.05){
  const all=(x,y,z)=>{let d=1e9;for(const pc of pieces){if(pc.noShade)continue;let q=1e9;for(const p of pc.add){const b=Math.hypot(x-p.c[0],y-p.c[1],z-p.c[2])-p.r;if(b>q||b>.6)continue;const v=p.d(x,y,z);if(v<q)q=v;}
    for(const p of pc.cut||[]){const b=Math.hypot(x-p.c[0],y-p.c[1],z-p.c[2])-p.r;if(b<-q)q=Math.max(q,-p.d(x,y,z));}if(q<d)d=q;}return d;};
  for(let v=0;v<m.n;v++){let o=0,w=1;for(let i=1;i<=4;i++){const t=step*i*(.6+.25*i),x=m.pos[v*3]+m.nrm[v*3]*t,y=m.pos[v*3+1]+m.nrm[v*3+1]*t,z=m.pos[v*3+2]+m.nrm[v*3+2]*t;o+=w*Math.max(0,1-all(x,y,z)/t);w*=.72;}
    const a=clamp(1-o*.36),g=m.ext[v*4+1];for(let i=0;i<3;i++)m.col[v*3+i]*=mix(mix(.16,1,a),1,g);}
}
module.exports={hex,lin,mix,clamp,fade,hash,noise,fbm,rot,ell,cap,strand,bez,taper,box,torus,fn,both,smin,mesh,occlude};
