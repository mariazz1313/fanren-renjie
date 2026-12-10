/* map3d.js — 地图的"立体"视图。
   用和平面图同一份数据（陆地轮廓、地貌、势力范围、山脉、标点）生成一块可以拖动旋转的地形：
   海岸向内缓缓抬高，山脉处隆起，其余起伏是随机生成的，只为好看，不代表真实地势。
   绘图组件 three.js 在点"立体"时才从网上加载；没联网就留在平面图。 */
(function(){
'use strict';
const A=window.APP; if(!A||!A.mapGeo) return;
const THREE_URL='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const $=s=>document.querySelector(s);
let loading=null, live=null;
function loadThree(){ if(window.THREE) return Promise.resolve(); if(loading) return loading;
  loading=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=THREE_URL; s.onload=()=>res(); s.onerror=()=>{ loading=null; rej(new Error('net')); }; document.head.appendChild(s); }); return loading; }

function blur(a,w,h,r,n){ let s=a, t=new Float32Array(a.length); for(let p=0;p<(n||2);p++){
    for(let y=0;y<h;y++){ let acc=0; const o=y*w; for(let x=-r;x<=r;x++) acc+=s[o+Math.min(w-1,Math.max(0,x))]; for(let x=0;x<w;x++){ t[o+x]=acc/(2*r+1); acc+=s[o+Math.min(w-1,x+r+1)]-s[o+Math.max(0,x-r)]; } }
    const u=new Float32Array(a.length); for(let x=0;x<w;x++){ let acc=0; for(let y=-r;y<=r;y++) acc+=t[Math.min(h-1,Math.max(0,y))*w+x]; for(let y=0;y<h;y++){ u[y*w+x]=acc/(2*r+1); acc+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]; } }
    s=u; } return s; }
const hash=(x,y)=>{ let n=Math.sin(x*127.1+y*311.7)*43758.5453; return n-Math.floor(n); };
function vnoise(x,y){ const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi, u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  return (hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-v)+(hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*v; }
const fbm=(x,y)=>vnoise(x,y)*.5+vnoise(x*2.1,y*2.1)*.27+vnoise(x*4.3,y*4.3)*.15+vnoise(x*8.7,y*8.7)*.08;

function build(box){ const T=window.THREE, M=A.FR.map, G=A.mapGeo(M), W=M.w, H=M.h, S=100, RW=900, RH=Math.round(900*H/W), sc=RW/W;
  const css=getComputedStyle(document.documentElement), tok=n=>(css.getPropertyValue(n)||'').trim()||'#888888', C=n=>new T.Color(tok(n));
  const raster=draw=>{ const c=document.createElement('canvas'); c.width=RW; c.height=RH; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,RW,RH); x.scale(sc,sc); draw(x); return x.getImageData(0,0,RW,RH).data; };
  const poly=(x,pts)=>{ x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.closePath(); x.fill(); };
  const chan=(d,k)=>{ const a=new Float32Array(RW*RH); for(let i=0;i<a.length;i++) a[i]=d[i*4+k]/255; return a; };
  const main=G.lands.filter(L=>L.L.type==='land'), isles=G.lands.filter(L=>L.L.type!=='land');
  const land=chan(raster(x=>{ x.fillStyle='#fff'; main.forEach(L=>poly(x,L.pts)); }),0), slope=blur(land,RW,RH,9,2);
  const tyD=raster(x=>{ G.terrs.forEach(t=>{ x.fillStyle=t.T.type==='desert'?'#f00':t.T.type==='steppe'?'#0f0':'#00f'; poly(x,t.pts); }); });
  const des=blur(chan(tyD,0),RW,RH,2,1), ste=blur(chan(tyD,1),RW,RH,2,1), ice=blur(chan(tyD,2),RW,RH,2,1);
  const zoD=raster(x=>{ G.zones.forEach(z=>{ x.fillStyle=A.MAPTONE[z.Z.tone]||A.MAPTONE.a; poly(x,z.pts); }); });
  const ridge=blur(chan(raster(x=>{ x.lineCap='round'; x.lineJoin='round'; (M.ranges||[]).forEach(R=>{ const g=Math.round(255*Math.min(1,Math.max(.36,(R.size||9)/10))); x.strokeStyle='rgb('+g+','+g+','+g+')'; x.lineWidth=Math.max(13,(R.size||9)*3.4); x.beginPath(); R.pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); }); }),0),RW,RH,3,2);
  const samp=(a,mx,my)=>{ const fx=Math.min(RW-1.001,Math.max(0,mx*sc)), fy=Math.min(RH-1.001,Math.max(0,my*sc)), x=fx|0, y=fy|0, u=fx-x, v=fy-y, o=y*RW+x; return (a[o]*(1-u)+a[o+1]*u)*(1-v)+(a[o+RW]*(1-u)+a[o+RW+1]*u)*v; };
  const sm=t=>t*t*(3-2*t);
  function hAt(mx,my){ const l=samp(land,mx,my), s=samp(slope,mx,my);
    if(l<.5) return -.04-.3*(1-Math.min(1,s*2));
    const t=sm(Math.min(1,Math.max(0,(s-.5)*2))), n=fbm(mx/230,my/230), flat=Math.max(samp(des,mx,my),samp(ste,mx,my))*.75+samp(ice,mx,my)*.5;
    return .06+.26*t+samp(ridge,mx,my)*(1.9+1.3*vnoise(mx/55,my/55))+Math.max(0,n-.34)*1.7*t*(1-flat)+vnoise(mx/26,my/26)*.07; }
  /* 地形网格 */
  const GX=480, GY=Math.round(480*H/W), pos=new Float32Array((GX+1)*(GY+1)*3), colr=new Float32Array(pos.length), idx=[];
  const cLand=C('--land'), cDes=C('--desert'), cSte=C('--steppe'), cIce=C('--ice'), cSea=C('--sea'), cRock=new T.Color(tok('--coast')), cSnow=new T.Color('#f3f5f2'), cDeep=C('--sea-ink'), c=new T.Color(), z=new T.Color();
  for(let j=0,k=0;j<=GY;j++) for(let i=0;i<=GX;i++,k+=3){ const mx=i/GX*W, my=j/GY*H, y=hAt(mx,my); pos[k]=(mx-W/2)/S; pos[k+1]=y; pos[k+2]=(my-H/2)/S;
    if(y<0){ c.copy(cSea).lerp(cDeep,Math.min(.5,-y*1.3)); }
    else { c.copy(cLand); const d=samp(des,mx,my), s=samp(ste,mx,my), ic=samp(ice,mx,my); if(d>.02) c.lerp(cDes,Math.min(1,d)); if(s>.02) c.lerp(cSte,Math.min(1,s)); if(ic>.02) c.lerp(cIce,Math.min(1,ic));
      const o=(Math.min(RH-1,my*sc|0))*RW+Math.min(RW-1,mx*sc|0); if(zoD[o*4]+zoD[o*4+1]+zoD[o*4+2]>30){ z.setRGB(zoD[o*4]/255,zoD[o*4+1]/255,zoD[o*4+2]/255); c.lerp(z,.3); }
      if(y>.7) c.lerp(cRock,Math.min(.5,(y-.7)*.55)); if(y>1.9) c.lerp(cSnow,Math.min(.85,(y-1.9)*1.2));
      const g=.94+hash(i,j)*.1; c.multiplyScalar(g); }
    colr[k]=c.r; colr[k+1]=c.g; colr[k+2]=c.b; }
  for(let j=0;j<GY;j++) for(let i=0;i<GX;i++){ const a=j*(GX+1)+i, b=a+1, d=a+GX+1, e=d+1; idx.push(a,d,b,b,d,e); }
  const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.BufferAttribute(pos,3)); geo.setAttribute('color',new T.BufferAttribute(colr,3)); geo.setIndex(idx); geo.computeVertexNormals();
  const scene=new T.Scene(); scene.background=C('--sea');
  const uv=new Float32Array((GX+1)*(GY+1)*2); for(let j=0,k=0;j<=GY;j++) for(let i=0;i<=GX;i++,k+=2){ uv[k]=i/GX; uv[k+1]=1-j/GY; } geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  const tmat=new T.MeshLambertMaterial({vertexColors:true}), terrain=new T.Mesh(geo,tmat); scene.add(terrain); let onPaint=null;
  if(A.FR.mapimg) new T.TextureLoader().load(A.FR.mapimg.src,tx=>{ tx.minFilter=T.LinearMipmapLinearFilter; tx.anisotropy=8; tmat.map=tx; tmat.vertexColors=false; tmat.needsUpdate=true; water.material.opacity=.16; scene.background=new T.Color(A.FR.mapimg.sea); if(onPaint) onPaint(); },undefined,()=>{});
  const water=new T.Mesh(new T.PlaneGeometry(W/S*3,H/S*3),new T.MeshBasicMaterial({color:cSea,transparent:true,opacity:.8})); water.rotation.x=-Math.PI/2; water.position.y=0; scene.add(water);
  scene.add(new T.HemisphereLight(0xffffff,0x8c9c93,.6)); const sun=new T.DirectionalLight(0xfff1d6,.52); sun.position.set(-12,13,-7); scene.add(sun);
  const P=(mx,my,dy)=>new T.Vector3((mx-W/2)/S,Math.max(0,hAt(mx,my))+(dy||0),(my-H/2)/S);
  /* 小岛：平面图里的小圆岛，这里用小土丘表示 */
  const isleMat=new T.MeshLambertMaterial({color:cLand});
  for(const L of isles){ let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const p of L.pts){ x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); }
    const r=Math.max(4,(x1-x0+y1-y0)/4)/S, m=new T.Mesh(new T.ConeGeometry(r,r*.5,14),isleMat); m.position.set(((x0+x1)/2-W/2)/S,r*.2,((y0+y1)/2-H/2)/S); scene.add(m); }
  /* 河流、方位不明的虚线框 */
  const lineOf=(pts,color,dash)=>{ const g=new T.BufferGeometry().setFromPoints(pts), l=new T.Line(g,dash?new T.LineDashedMaterial({color,dashSize:.22,gapSize:.16}):new T.LineBasicMaterial({color})); if(dash) l.computeLineDistances(); scene.add(l); return l; };
  for(const R of (M.rivers||[])){ const pts=[]; for(let i=0;i<R.pts.length-1;i++){ const a=R.pts[i],b=R.pts[i+1]; for(let k=0;k<12;k++){ const t=k/12; pts.push(P(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.035)); } } const l=R.pts[R.pts.length-1]; pts.push(P(l[0],l[1],.035)); lineOf(pts,cDeep); }
  const edge=(poly,color,dy,op)=>{ const pts=[]; for(let i=0;i<=poly.length;i++){ const a=poly[i%poly.length], b=poly[(i+1)%poly.length]; for(let k=0;k<3;k++){ const t=k/3; pts.push(P(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,dy)); } } const l=lineOf(pts,color); l.material.transparent=true; l.material.opacity=op; l.renderOrder=5; };
  const cBorder=new T.Color('#2f2618'); for(const C of (M.countries||[])) edge(C.poly,cBorder,.03,.22);
  for(const B of (M.blocs||[])) for(const p of B.polys){ edge(p,new T.Color('#1d1710'),.045,.5); }
  for(const C of (M.states||[])) edge(C.poly,cBorder,.025,.45);
  for(const B of (M.boxes||[])){ const q=(x,y)=>new T.Vector3((x-W/2)/S,.03,(y-H/2)/S); lineOf([q(B.x,B.y),q(B.x+B.w,B.y),q(B.x+B.w,B.y+B.h),q(B.x,B.y+B.h),q(B.x,B.y)],cRock,true); }
  /* 文字和标点 */
  const fHead=tok('--f-head'), fBrand=tok('--f-brand'), ink=tok('--ink'), ink2=tok('--ink-2'), card=tok('--card'), seaInk=tok('--sea-ink'), red=tok('--cinnabar'), gold=tok('--gold');
  const labels=[], picks=[];
  function sprite(text,o){ const px=o.px, pad=6, cv=document.createElement('canvas'), x=cv.getContext('2d'), font=`${o.weight||600} ${px*2}px ${o.brand?fBrand:fHead}`; x.font=font; const w=Math.ceil(x.measureText(text).width)+pad*4, h=px*2+pad*4; cv.width=w; cv.height=h;
    const y=cv.getContext('2d'); y.font=font; y.textBaseline='middle'; y.textAlign='center'; y.lineJoin='round'; if(o.halo!==false){ y.strokeStyle=card; y.lineWidth=px*.5; y.globalAlpha=.85; y.strokeText(text,w/2,h/2); y.globalAlpha=1; } y.fillStyle=o.color; y.fillText(text,w/2,h/2);
    const tx=new T.CanvasTexture(cv); tx.minFilter=T.LinearFilter; const sp=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthTest:false,opacity:o.opacity||1})); sp.renderOrder=10; sp.userData={wpx:w/2,hpx:h/2,min:o.min||0,max:o.max||999}; return sp; }
  for(const t of (M.texts||[])){ if(t.cls==='hint') continue; const big=t.cls==='big', sea=t.cls==='sea';
    const sp=sprite(t.t,{px:big?30:sea?19:t.cls==='zone'?15:14,brand:big,color:sea?seaInk:big?ink2:ink2,weight:big?400:600,min:t.min||0,max:big?(t.max||999)*1.6:999,opacity:big?.9:1}); sp.position.copy(P(t.x,t.y,big?.9:.35)); scene.add(sp); labels.push(sp); }
  const pinGeo=new T.SphereGeometry(.05,10,8), pinMat={sect:new T.MeshBasicMaterial({color:red}),city:new T.MeshBasicMaterial({color:ink}),site:new T.MeshBasicMaterial({color:gold}),gate:new T.MeshBasicMaterial({color:red})};
  for(const m of (M.marks||[])){ const p=P(m.x,m.y,.06), pin=new T.Mesh(pinGeo,pinMat[m.t||'sect']||pinMat.sect); pin.position.copy(p); pin.userData={mark:m,min:m.min||0,max:m.max||999,pin:1}; scene.add(pin); labels.push(pin);
    const sp=sprite(m.name,{px:13,color:ink,min:m.min||0,max:m.max||999}); sp.center.set(.5,-.25); sp.position.copy(p); sp.userData.mark=m; scene.add(sp); labels.push(sp); picks.push(sp,pin); }
  /* —— 地标小模型 —— */
  const anim=[]; const L=(c,o)=>new T.MeshLambertMaterial(Object.assign({color:c},o||{}));
  const mWall=L('#d8ccb0'), mRoof=L('#7c3a2c'), mGold=L('#c9a24a'), mDark=L('#3b332d'), mIce=L('#e4f4fb',{transparent:true,opacity:.92}), mIce2=L('#a9d6ea'), mRock=L('#8d8370'), mJade=L('#5f8f78');
  const mesh=(g,m,x,y,z)=>{ const o=new T.Mesh(g,m); o.position.set(x||0,y||0,z||0); return o; };
  const roof=(r,h)=>new T.ConeGeometry(r,h,4,1);
  function pagoda(n,w){ const g=new T.Group(); let y=0; for(let i=0;i<n;i++){ const r=w*(1-i*.13); g.add(mesh(new T.CylinderGeometry(r*.62,r*.68,r*.55,8),mWall,0,y+r*.27,0)); const rf=mesh(roof(r*1.05,r*.42),mRoof,0,y+r*.72,0); rf.rotation.y=Math.PI/4; g.add(rf); y+=r*.78; } g.add(mesh(new T.ConeGeometry(w*.08,w*.5,6),mGold,0,y+w*.2,0)); return g; }
  function city(w){ const g=new T.Group(), t=w*.08, h=w*.16;
    for(const [x,z,sx,sz] of [[0,-w/2,w,t],[0,w/2,w,t],[-w/2,0,t,w],[w/2,0,t,w]]) g.add(mesh(new T.BoxGeometry(sx,h,sz),mWall,x,h/2,z));
    for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ g.add(mesh(new T.CylinderGeometry(t*.9,t*.9,h*1.6,8),mWall,x*w/2,h*.8,z*w/2)); const r=mesh(roof(t*1.5,t*1.4),mRoof,x*w/2,h*1.6+t*.7,z*w/2); r.rotation.y=Math.PI/4; g.add(r); }
    g.add(mesh(new T.BoxGeometry(w*.34,h*1.4,w*.26),mWall,0,h*.7,0)); const r2=mesh(roof(w*.3,w*.16),mRoof,0,h*1.4+w*.08,0); r2.rotation.y=Math.PI/4; g.add(r2); return g; }
  const MAKERS={
    tower:w=>{ const g=new T.Group(); g.add(mesh(new T.ConeGeometry(w*.75,w*1.1,9),mRock,0,w*.55,0)); for(let i=0;i<6;i++){ const y=w*(.12+i*.16), r=w*(.7-i*.11); const ring=mesh(new T.CylinderGeometry(r*.98,r*1.02,w*.05,18,1,true),mWall,0,y,0); g.add(ring); const rr=mesh(new T.CylinderGeometry(r*1.06,r*1.06,w*.018,18),mRoof,0,y+w*.03,0); g.add(rr); }
      const top=pagoda(2,w*.18); top.position.y=w*1.02; g.add(top); return g; },
    palace:w=>{ const g=new T.Group(), b=new T.Group(); b.add(mesh(new T.CylinderGeometry(w*.45,w*.2,w*.22,8),mRock,0,0,0)); b.add(mesh(new T.BoxGeometry(w*.5,w*.2,w*.36),mWall,0,w*.21,0)); const r=mesh(roof(w*.46,w*.24),mGold,0,w*.43,0); r.rotation.y=Math.PI/4; b.add(r);
      g.add(b); const glow=mesh(new T.RingGeometry(w*.35,w*.55,32),new T.MeshBasicMaterial({color:'#9fd8ff',transparent:true,opacity:.35,side:T.DoubleSide}),0,-w*.55,0); glow.rotation.x=-Math.PI/2; g.add(glow);
      anim.push(t=>{ b.position.y=w*.55+Math.sin(t/900)*w*.08; b.rotation.y=t/9000; }); return g; },
    portal:w=>{ const g=new T.Group(); const r1=mesh(new T.TorusGeometry(w*.5,w*.06,10,40),new T.MeshBasicMaterial({color:'#b9a2ff'}),0,w*.7,0); const r2=mesh(new T.TorusGeometry(w*.36,w*.035,8,36),new T.MeshBasicMaterial({color:'#7fe0ff'}),0,w*.7,0);
      const disc=mesh(new T.CircleGeometry(w*.46,32),new T.MeshBasicMaterial({color:'#3b2b6e',transparent:true,opacity:.55,side:T.DoubleSide}),0,w*.7,0); g.add(r1,r2,disc); anim.push(t=>{ r1.rotation.y=t/1400; r2.rotation.x=t/1100; r2.rotation.y=-t/1700; disc.rotation.y=t/1400; }); return g; },
    city:w=>city(w),
    ice:w=>{ const g=new T.Group(); [[0,0,1.2],[.35,.15,.8],[-.3,.2,.85],[.12,-.32,.7],[-.2,-.28,.6]].forEach(([x,z,k])=>g.add(mesh(new T.ConeGeometry(w*.13*k,w*.9*k,6),k>1?mIce:mIce2,x*w,w*.45*k,z*w))); return g; },
    peak:w=>{ const g=new T.Group(); g.add(mesh(new T.ConeGeometry(w*.5,w*1.5,7),mRock,0,w*.75,0)); const t=pagoda(1,w*.22); t.position.y=w*1.38; g.add(t); return g; },
    crater:w=>{ const g=new T.Group(); for(let i=0;i<9;i++){ const a=i/9*Math.PI*2; g.add(mesh(new T.ConeGeometry(w*.14,w*.42,5),mDark,Math.cos(a)*w*.42,w*.18,Math.sin(a)*w*.42)); }
      const fog=mesh(new T.CircleGeometry(w*.38,24),new T.MeshBasicMaterial({color:'#5b2a6e',transparent:true,opacity:.5}),0,w*.06,0); fog.rotation.x=-Math.PI/2; g.add(fog); anim.push(t=>{ fog.material.opacity=.35+.2*Math.sin(t/700); }); return g; },
    pagoda:w=>pagoda(5,w*.3),
    temple:w=>{ const g=new T.Group(); g.add(mesh(new T.CylinderGeometry(w*.42,w*.46,w*.12,16),mWall,0,w*.06,0)); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; g.add(mesh(new T.CylinderGeometry(w*.03,w*.03,w*.32,6),mWall,Math.cos(a)*w*.32,w*.28,Math.sin(a)*w*.32)); }
      g.add(mesh(new T.SphereGeometry(w*.34,16,10,0,Math.PI*2,0,Math.PI/2),mJade,0,w*.42,0)); g.add(mesh(new T.ConeGeometry(w*.05,w*.25,6),mGold,0,w*.86,0)); return g; }
  };
  const LM=[['天星城','tower',.95],['虚天殿','palace',.8],['空间节点','portal',.9],['晋京','city',.75],['阗天城','city',.42],['冰城·小极宫','ice',.7],['昆吾山','peak',.7],['坠魔谷','crater',.45],['落云宗','pagoda',.3],['黄枫谷','pagoda',.26],['天澜圣殿','temple',.5]];
  for(const [nm,kind,w] of LM){ const m=(M.marks||[]).find(x=>x.name===nm); if(!m||!MAKERS[kind]) continue; const g=MAKERS[kind](w); const p=P(m.x,m.y,0); g.position.copy(p); if(kind==='palace'||kind==='portal') g.position.y=Math.max(p.y,0); scene.add(g); }
  return {scene,labels,picks,W,H,S,hAt,anim,painted(f){ onPaint=f; }}; }

function open(box){ if(live) return; const T=window.THREE, M=A.FR.map, svg=$('#mapsvg'), tip=$('#maptip');
  const cv=document.createElement('canvas'); cv.id='map3d'; cv.setAttribute('aria-label','人界立体示意地图'); box.insertBefore(cv,box.firstChild);
  let renderer; try{ renderer=new T.WebGLRenderer({canvas:cv,antialias:true}); }catch(e){ cv.remove(); throw e; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  const REDUCE=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  const B=build(box); B.painted(()=>{ need=true; kick(); }); const cam=new T.PerspectiveCamera(38,1,.1,400), D0=36;
  const st={az:-.3,pol:.9,dist:D0,tx:0,tz:1.6}, goal=Object.assign({},st); let raf=0, alive=true, need=true;
  const fit=()=>{ const w=box.clientWidth, h=box.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); need=true; };
  function frame(){ raf=0; if(!alive) return; if(!cv.isConnected){ close(true); return; }
    if(B.anim.length&&!REDUCE){ const t=performance.now(); for(const f of B.anim) f(t); need=true; }
    let moving=false; for(const k in st){ const d=goal[k]-st[k]; if(Math.abs(d)>1e-4){ st[k]+=d*.16; moving=true; } else st[k]=goal[k]; }
    if(moving||need){ need=false; const sp=Math.sin(st.pol), y=Math.cos(st.pol)*st.dist; cam.position.set(st.tx+Math.sin(st.az)*sp*st.dist,y,st.tz+Math.cos(st.az)*sp*st.dist); cam.lookAt(st.tx,0,st.tz);
      const k=D0/st.dist*Math.min(1,box.clientWidth/820), wpp=2*Math.tan(cam.fov*Math.PI/360)/box.clientHeight;
      for(const o of B.labels){ const u=o.userData; o.visible=k>=u.min&&k<=u.max; if(!o.visible) continue; const d=cam.position.distanceTo(o.position);
        if(u.pin){ const s=d*wpp*4.2/.05; o.scale.setScalar(Math.max(.4,s)); } else o.scale.set(u.wpx*d*wpp,u.hpx*d*wpp,1); }
      renderer.render(B.scene,cam); }
    if(moving||(B.anim.length&&!REDUCE)) kick(); }
  const kick=()=>{ if(!raf&&alive) raf=requestAnimationFrame(frame); };
  const clamp=()=>{ goal.pol=Math.min(1.42,Math.max(.12,goal.pol)); goal.dist=Math.min(70,Math.max(1.6,goal.dist)); goal.tx=Math.min(B.W/B.S/2,Math.max(-B.W/B.S/2,goal.tx)); goal.tz=Math.min(B.H/B.S/2,Math.max(-B.H/B.S/2,goal.tz)); };
  const pan=(dx,dy)=>{ const k=goal.dist*.0016, c=Math.cos(goal.az), s=Math.sin(goal.az); goal.tx-=(dx*c+dy*s)*k; goal.tz-=(-dx*s+dy*c)*k; };
  const ptr=new Map(); let moved=0, pinch=0;
  cv.addEventListener('pointerdown',ev=>{ ptr.set(ev.pointerId,[ev.clientX,ev.clientY,ev.button,ev.shiftKey]); moved=0; if(ptr.size===2){ const p=[...ptr.values()]; pinch=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]); } try{ cv.setPointerCapture(ev.pointerId); }catch(e){} });
  cv.addEventListener('pointermove',ev=>{ const a=ptr.get(ev.pointerId); if(!a) return; const dx=ev.clientX-a[0], dy=ev.clientY-a[1]; a[0]=ev.clientX; a[1]=ev.clientY; moved+=Math.abs(dx)+Math.abs(dy);
    if(ptr.size===1){ if(a[2]===2||a[3]) pan(dx,dy); else { goal.az-=dx*.0052; goal.pol-=dy*.0042; } }
    else if(ptr.size===2){ const p=[...ptr.values()], d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]); if(pinch) goal.dist*=pinch/d; pinch=d; pan(dx*.5,dy*.5); }
    clamp(); kick(); });
  const up=ev=>{ const a=ptr.get(ev.pointerId); ptr.delete(ev.pointerId); if(ptr.size<2) pinch=0; if(a&&moved<6&&ev.type==='pointerup') pick(ev); };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up); cv.addEventListener('contextmenu',ev=>ev.preventDefault());
  cv.addEventListener('wheel',ev=>{ ev.preventDefault(); goal.dist*=ev.deltaY<0?.84:1.19; clamp(); kick(); },{passive:false});
  const ray=new T.Raycaster(), v2=new T.Vector2();
  function pick(ev){ const r=cv.getBoundingClientRect(); v2.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1); ray.setFromCamera(v2,cam); const hit=ray.intersectObjects(B.picks.filter(o=>o.visible))[0];
    if(!hit){ tip.hidden=true; return; } const m=hit.object.userData.mark, e=A.NAME.get(m.place||m.name); tip.hidden=false;
    tip.innerHTML=`<b>${A.esc(m.name)}</b>`+(e?`${A.esc(A.CATS[e._cat].label)} · 首见第${e.st.first}章`:'')+(m.q?' · <span style="color:var(--cinnabar)">位置为示意，原文未写明方位</span>':'')+`<br>${A.esc(m.note||(e?e.summary.slice(0,72)+'…':''))}`+(e?` <a class="ln" href="#${e.id}">看条目</a>`:''); }
  function view(id){ const v=(M.views||[]).find(x=>x.id===id); if(!v) return; const [x,y,w,h]=v.box; goal.tx=(x+w/2-B.W/2)/B.S; goal.tz=(y+h/2-B.H/2)/B.S+(id==='world'?1.6:h/B.S*.05); goal.dist=id==='world'?D0:Math.max(2.6,Math.max(w,h*1.5)/B.S*.98); goal.pol=id==='world'?.9:.82; clamp(); kick(); }
  const onClick=ev=>{ const b=ev.target.closest('[data-view]'); if(b&&live) view(b.dataset.view); const zb=ev.target.closest('[data-zoom]'); if(zb&&live){ goal.dist/=+zb.dataset.zoom; clamp(); kick(); } };
  document.addEventListener('click',onClick,true);
  const ro=new ResizeObserver(()=>{ fit(); kick(); }); ro.observe(box);
  function close(silent){ if(!alive) return; alive=false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('click',onClick,true); try{ renderer.dispose(); B.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }catch(e){} cv.remove(); live=null; if(!silent&&svg) svg.style.display=''; }
  if(svg) svg.style.display='none'; tip.hidden=true; live={close,view,state:goal,kick};
  fit(); const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches; if(!reduce){ st.pol=.2; st.dist=D0*1.15; st.az=0; } else Object.assign(st,goal); kick(); }

function setDim(d){ const box=$('#mapbox'); if(!box) return; const note=$('#dimnote');
  const press=v=>document.querySelectorAll('[data-dim]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dim===v)));
  if(d==='2'){ if(live) live.close(); press('2'); if(note) note.textContent=''; return; }
  if(note) note.textContent='正在准备立体地形…'; press('3');
  loadThree().then(()=>new Promise(r=>setTimeout(r,30))).then(()=>{ if(!$('#mapbox')) return; open($('#mapbox')); if(note) note.textContent='拖动旋转，滚轮或双指缩放，按住 Shift 拖动（或双指）平移。起伏按海岸和山脉生成，只是示意。'; })
    .catch(e=>{ press('2'); if(live) live.close(); if(note) note.textContent=e&&e.message==='net'?'立体视图要联网加载绘图组件，现在没连上，先看平面图。':'这台设备画不了立体视图，先看平面图。'; }); }
document.addEventListener('click',ev=>{ const b=ev.target.closest('[data-dim]'); if(b) setDim(b.dataset.dim); });
window.MAP3D={set:setDim,get live(){ return live; }};
})();
