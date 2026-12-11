// Projection decals (like URP Decal Projector): the decal is projected along the surface normal and baked into the
// UV textures of every face inside the projector box, so it never stretches. Preview first, then Accept / Cancel.
import{bake}from './decalcore.js';
const fs=require('fs'),path=require('path');
const VX=window.VX,T=VX.T,$=s=>document.querySelector(s),S=VX.S;
$('#panel-paint').insertAdjacentHTML('beforeend',`<div class="in" id="decalbox"><h4>Decals / Stickers</h4>
<div class="row"><button id="dc_load">Load decal…</button><button id="dc_tool" title="Click on the model to place, drag to move">Place decal</button><input type="file" id="dc_file" accept="image/*" hidden></div>
<div class="row"><select id="dc_gen"><option value="">Generate decal…</option><option>Bullet hole</option><option>Scratch</option><option>Weld seam</option><option>Rivet</option><option>Crack</option><option>Stain</option></select></div>
<div class="row"><img id="dc_prev" alt="" style="width:64px;height:64px;object-fit:contain;background:#111;border-radius:6px"><span id="dc_name" style="color:var(--mu);flex:1;overflow:hidden;text-overflow:ellipsis">No decal loaded</span></div>
<div class="row" id="dc_acts" hidden><button id="dc_ok" class="on">Accept (Enter)</button><button id="dc_no">Cancel (Esc)</button></div>
<div class="row"><label>Size %</label><input type="range" id="dc_size" min="2" max="100" value="22"></div>
<div class="row"><label>Rotation</label><input type="range" id="dc_rot" min="0" max="360" value="0"></div>
<div class="row"><label>Opacity</label><input type="range" id="dc_op" min=".05" max="1" step=".05" value="1"></div>
<div class="row"><label>Depth %</label><input type="range" id="dc_dep" min="5" max="300" value="70"></div>
<div class="row"><label>Max angle</label><input type="range" id="dc_ang" min="20" max="89" value="75"></div>
<div class="row"><label>Wear</label><input type="range" id="dc_wear" min="0" max="1" step=".02" value="0"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="dc_nm"> Wear mask from Nodes (target “decalmask”)</label></div>
<div class="row"><label>Random</label><label style="width:auto"><input type="checkbox" id="dc_rr"> rotation</label><label style="width:auto"><input type="checkbox" id="dc_rs"> size</label></div>
<div class="row"><label>Relief</label><select id="dc_hs"><option value="alpha">Raised (from alpha)</option><option value="luma">From brightness</option><option value="file">From height image</option><option value="none">None</option></select></div>
<div class="row"><label>Height</label><input type="range" id="dc_hv" min="0" max="1" step=".05" value=".6"></div>
<div class="row"><label>Normal</label><input type="range" id="dc_nv" min="0" max="8" step=".1" value="3"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="dc_ro"> Roughness</label><input type="range" id="dc_rv" min="0" max="1" step=".05" value=".5"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="dc_mo"> Metallic</label><input type="range" id="dc_mv" min="0" max="1" step=".05" value="0"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="dc_em"> Emissive (decal colours glow)</label></div>
<div class="row" style="color:var(--mu)">Optional files next to an image: <i>name_height.png</i>, <i>name_normal.png</i>. Accepted decals land in the “Decals” layer; erase or mask them there.</div></div>`);
let img=null,hImg=null,nImg=null,gen=null,on=false,P=null,pkey='',PL=null,bakeRaf=0,dragging=false;
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const size=s=>[s.naturalWidth||s.width,s.naturalHeight||s.height];
const fromPath=p=>{const ext=path.extname(p).slice(1).toLowerCase(),b=fs.readFileSync(p);if(!b.length)throw new Error('empty file');return VX.loadImg(URL.createObjectURL(new Blob([b],{type:'image/'+(ext==='jpg'?'jpeg':ext)})))};
function setOn(v){if(!v)cancel();on=v;$('#dc_tool').classList.toggle('on',v);VX.R.domElement.style.cursor=v?'crosshair':'';if(v&&VX.setBox)VX.setBox(false)}
function ready(name){P=null;if(img.src)$('#dc_prev').src=img.src;else $('#dc_prev').src=img.toDataURL();$('#dc_name').textContent=name;setOn(true);VX.toast('Decal ready: click on the model, drag to move, then Accept')}
const check=i=>{if(!i||!size(i)[0]||!size(i)[1])throw new Error('broken image')};
VX.decal={usePath:async p=>{try{const i=await fromPath(p);check(i);img=i;gen=null;hImg=nImg=null;const d=path.dirname(p),b=path.basename(p,path.extname(p));
  for(const e of['.png','.jpg','.jpeg']){const h=path.join(d,b+'_height'+e),n=path.join(d,b+'_normal'+e);if(!hImg&&fs.existsSync(h))hImg=await fromPath(h);if(!nImg&&fs.existsSync(n))nImg=await fromPath(n)}
  if(hImg&&$('#dc_hs').value==='alpha')$('#dc_hs').value='file';ready(path.basename(p))}catch(e){VX.toast('Decal image is broken or unsupported: '+(e.message||''),1)}},
 setImage:(i,name)=>{check(i);img=i;gen=null;hImg=nImg=null;ready(name||'decal')},isOn:()=>on};
$('#dc_load').onclick=()=>$('#dc_file').click();
$('#dc_file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const i=await VX.loadImg(URL.createObjectURL(f));check(i);img=i;gen=null;hImg=nImg=null;ready(f.name)}catch(err){VX.toast('Decal image is broken or unsupported',1)}};
$('#dc_tool').onclick=()=>{if(!img&&!on){VX.toast('Load or generate a decal first',1);return}setOn(!on)};
// ---------- procedural decals (albedo with alpha + matching height)
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const GD={
 'Bullet hole':r=>{const N=256,A=cv(N),H=cv(N),a=A.getContext('2d'),h=H.getContext('2d');h.fillStyle='#808080';h.fillRect(0,0,N,N);
  let g=a.createRadialGradient(128,128,6,128,128,92);g.addColorStop(0,'rgba(8,6,5,1)');g.addColorStop(.32,'rgba(14,11,9,1)');g.addColorStop(.4,'rgba(70,62,54,.95)');g.addColorStop(.7,'rgba(40,34,28,.4)');g.addColorStop(1,'rgba(40,34,28,0)');a.fillStyle=g;a.beginPath();a.arc(128,128,92,0,7);a.fill();
  g=h.createRadialGradient(128,128,4,128,128,34);g.addColorStop(0,'#101010');g.addColorStop(.8,'#202020');g.addColorStop(1,'#b8b8b8');h.fillStyle=g;h.beginPath();h.arc(128,128,34,0,7);h.fill();h.strokeStyle='#c8c8c8';h.lineWidth=6;h.beginPath();h.arc(128,128,37,0,7);h.stroke();
  for(let i=0;i<11;i++){const an=r()*6.283,len=45+r()*70;[[a,'rgba(15,12,10,.85)'],[h,'#5a5a5a']].forEach(([g2,c])=>{g2.strokeStyle=c;g2.lineWidth=1.4+r();g2.beginPath();g2.moveTo(128+Math.cos(an)*30,128+Math.sin(an)*30);const mx=128+Math.cos(an+.2)*len*.6,my=128+Math.sin(an+.2)*len*.6;g2.quadraticCurveTo(mx,my,128+Math.cos(an)*len,128+Math.sin(an)*len);g2.stroke()})}return{A,H}},
 'Scratch':r=>{const W=256,Hh=64,A=cv(W,Hh),H=cv(W,Hh),a=A.getContext('2d'),h=H.getContext('2d');h.fillStyle='#808080';h.fillRect(0,0,W,Hh);
  for(let i=0;i<5;i++){const y0=14+r()*36,y1=y0+(r()-.5)*14,w=.8+r()*1.8,x0=8+r()*30,x1=W-8-r()*30;[[a,'rgba(215,215,215,'+(.45+r()*.4)+')'],[h,'#4a4a4a']].forEach(([g,c])=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(W/2,(y0+y1)/2+(r()-.5)*10,x1,y1);g.stroke()})}return{A,H}},
 'Weld seam':r=>{const W=256,Hh=64,A=cv(W,Hh),H=cv(W,Hh),a=A.getContext('2d'),h=H.getContext('2d');h.fillStyle='#808080';h.fillRect(0,0,W,Hh);
  for(let i=0;i<22;i++){const x=14+i*10.5,y=32+Math.sin(i*.7)*2;a.strokeStyle='rgba(120,112,100,.95)';a.lineWidth=7;a.beginPath();a.arc(x,y,14,Math.PI*1.1,Math.PI*1.9);a.stroke();a.strokeStyle='rgba(190,180,160,.5)';a.lineWidth=2;a.beginPath();a.arc(x,y-2,13,Math.PI*1.2,Math.PI*1.8);a.stroke();h.strokeStyle='#e0e0e0';h.lineWidth=7;h.beginPath();h.arc(x,y,14,Math.PI*1.1,Math.PI*1.9);h.stroke()}
  const g=a.createLinearGradient(0,0,0,Hh);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(60,50,40,.35)');g.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=g;a.fillRect(0,0,W,Hh);return{A,H}},
 'Rivet':()=>{const N=128,A=cv(N),H=cv(N),a=A.getContext('2d'),h=H.getContext('2d');h.fillStyle='#808080';h.fillRect(0,0,N,N);
  let g=a.createRadialGradient(50,48,4,64,64,46);g.addColorStop(0,'#d9d9d9');g.addColorStop(.6,'#8d9096');g.addColorStop(1,'#3a3d42');a.fillStyle=g;a.beginPath();a.arc(64,64,44,0,7);a.fill();
  g=h.createRadialGradient(64,64,2,64,64,44);g.addColorStop(0,'#f0f0f0');g.addColorStop(.7,'#c0c0c0');g.addColorStop(1,'#808080');h.fillStyle=g;h.beginPath();h.arc(64,64,44,0,7);h.fill();return{A,H}},
 'Crack':r=>{const N=256,A=cv(N),H=cv(N),a=A.getContext('2d'),h=H.getContext('2d');h.fillStyle='#808080';h.fillRect(0,0,N,N);
  const br=(x,y,an,len,w,d)=>{if(len<8||d>5)return;const x2=x+Math.cos(an)*len,y2=y+Math.sin(an)*len;[[a,'rgba(10,8,8,.92)'],[h,'#303030']].forEach(([g,c])=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()});
   br(x2,y2,an+(r()-.5)*.7,len*.8,w*.8,d+1);if(r()<.7)br(x2,y2,an+(r()<.5?-1:1)*(.5+r()*.6),len*.6,w*.6,d+1)};
  for(let i=0;i<3;i++)br(128,128,r()*6.283,50+r()*30,3.2,0);return{A,H}},
 'Stain':r=>{const N=256,A=cv(N),H=cv(N),a=A.getContext('2d'),h=H.getContext('2d');h.fillStyle='#808080';h.fillRect(0,0,N,N);a.filter='blur(7px)';
  for(let k=0;k<3;k++){a.fillStyle=`rgba(${58+k*12},${42+k*9},${28+k*6},${.28+k*.14})`;a.beginPath();const n=18,R0=62-k*14;for(let i=0;i<=n;i++){const an=i/n*6.283,rr=R0*(.72+r()*.5);const x=128+Math.cos(an)*rr,y=128+Math.sin(an)*rr;i?a.lineTo(x,y):a.moveTo(x,y)}a.closePath();a.fill()}a.filter='none';return{A,H}}};
$('#dc_gen').onchange=e=>{const n=e.target.value;if(!n)return;e.target.value='';const o=GD[n](rng(Math.floor(Math.random()*1e6)));img=o.A;gen={height:o.H};hImg=nImg=null;$('#dc_hs').value='file';ready(n)};
// ---------- decal channel data
function prep(){const ids=['dc_hs','dc_hv','dc_nv','dc_ro','dc_rv','dc_mo','dc_mv','dc_em'],key=ids.map(i=>{const e=$('#'+i);return e.type==='checkbox'?e.checked:e.value}).join('|')+(gen?'g':'')+(hImg?'h':'')+(nImg?'n':'');if(P&&pkey===key&&P.src===img)return P;
 const[w0,h0]=size(img),k=Math.min(1,512/Math.max(w0,h0)),w=Math.max(2,Math.round(w0*k)),h=Math.max(2,Math.round(h0*k)),N=w*h;
 const rd=s=>{const c=cv(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0,w,h);return g.getImageData(0,0,w,h).data};
 const A=rd(img),hv=new Float32Array(N),hs=$('#dc_hs').value,str=+$('#dc_hv').value,gl=i=>(A[i*4]*.3+A[i*4+1]*.59+A[i*4+2]*.11)/255;
 const hsrc=gen?gen.height:hImg;
 if(hs==='file'&&hsrc){const d=rd(hsrc);for(let i=0;i<N;i++)hv[i]=.5+((d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255-.5)*str*2}
 else if(hs==='luma')for(let i=0;i<N;i++)hv[i]=.5+(gl(i)-.5)*str;else if(hs==='alpha')for(let i=0;i<N;i++)hv[i]=.5+A[i*4+3]/255*str*.5;else hv.fill(.5);
 const gray=f=>{const o=new Uint8ClampedArray(N*4);for(let i=0;i<N;i++){const v=f(i);o[i*4]=o[i*4+1]=o[i*4+2]=v;o[i*4+3]=255}return o},ch={albedo:{a:A,w,h}};
 if(hs!=='none'&&(hs!=='file'||hsrc))ch.height={a:gray(i=>Math.max(0,Math.min(1,hv[i]))*255),w,h};
 if(nImg)ch.normal={a:rd(nImg),w,h};
 else if(ch.height&&+$('#dc_nv').value>0){const ns=+$('#dc_nv').value*4,Hh=(x,y)=>hv[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))],o=new Uint8ClampedArray(N*4);
  for(let i=0;i<N;i++){const x=i%w,y=(i/w)|0,nx=-(Hh(x+1,y)-Hh(x-1,y))*ns,ny=(Hh(x,y+1)-Hh(x,y-1))*ns,l=Math.hypot(nx,ny,1);o[i*4]=(nx/l*.5+.5)*255;o[i*4+1]=(ny/l*.5+.5)*255;o[i*4+2]=(1/l*.5+.5)*255;o[i*4+3]=255}ch.normal={a:o,w,h}}
 if($('#dc_ro').checked){const v=+$('#dc_rv').value*255;ch.rough={a:gray(()=>v),w,h}}
 if($('#dc_mo').checked){const v=+$('#dc_mv').value*255;ch.metal={a:gray(()=>v),w,h}}
 if($('#dc_em').checked)ch.emis={a:A,w,h};pkey=key;return P={src:img,w,h,ch}}
// ---------- placement with live preview
const vnz=(x,y,s)=>{const hs=(a,b)=>{let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=hs(ix,iy),b=hs(ix+1,iy),c=hs(ix,iy+1),d=hs(ix+1,iy+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const st=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a||1e-6)));return t*t*(3-2*t)};
function wearFn(){const w=+$('#dc_wear').value;let nm=null;if($('#dc_nm').checked&&VX.nodes&&VX.nodes.evalTarget){const c=VX.nodes.evalTarget('decalmask',128);if(c){const d=c.getContext('2d').getImageData(0,0,128,128).data;nm=(u,v)=>{const x=Math.min(127,Math.max(0,u*128|0)),y=Math.min(127,Math.max(0,v*128|0)),i=(y*128+x)*4;return(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255*d[i+3]/255}}}
 if(!w&&!nm)return null;const seed=PL?PL.seed:1;return(u,v)=>{let f=1;if(w>0){const n=vnz(u*7,v*7,seed)*.6+vnz(u*23,v*23,seed+3)*.4;f=st(w*.8-.15,w*.8+.12,n)}if(nm)f*=nm(u,v);return f}}
function begin(h){cancel();const m=h.object,L=VX.ensure(m,h.face.materialIndex||0);if(!L)return false;const before=VX.layerSnapshot(L),tmp=VX.newLayer('Decal preview');tmp.tmp=true;L.layers.push(tmp);L.a=L.layers.length-1;
 m.updateMatrixWorld(true);const pa=m.geometry.attributes.position,wp=new Float32Array(pa.count*3),v=new T.Vector3();for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m.matrixWorld);wp[i*3]=v.x;wp[i*3+1]=v.y;wp[i*3+2]=v.z}
 const diam=new T.Box3().setFromObject(m).getSize(new T.Vector3()).length()||1;
 PL={m,L,before,tmp,wp,diam,rect:null,seed:Math.floor(Math.random()*999),rr:$('#dc_rr').checked?Math.random()*360:0,rs:$('#dc_rs').checked?.75+Math.random()*.5:1,P0:null,N:null};$('#dc_acts').hidden=false;lui_();return true}
const lui_=()=>VX.lui();
function moveTo(h){if(!PL)return;PL.P0=[h.point.x,h.point.y,h.point.z];const n=h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize();PL.N=n;rebake()}
function rebake(){if(bakeRaf)return;bakeRaf=requestAnimationFrame(()=>{bakeRaf=0;doBake()})}
function doBake(){if(!PL||!PL.P0||!img)return;const{m,L,tmp}=PL,dec=prep(),Nw=PL.N.clone(),F=Nw.clone().negate(),camUp=new T.Vector3().setFromMatrixColumn(VX.cam.matrixWorld,1);
 let up=camUp.sub(F.clone().multiplyScalar(camUp.dot(F)));if(up.lengthSq()<1e-6)up.set(1,0,0).sub(F.clone().multiplyScalar(F.x));up.normalize();up.applyAxisAngle(F,((+$('#dc_rot').value+PL.rr)%360)*Math.PI/180);
 const right=new T.Vector3().crossVectors(F,up).normalize();up=new T.Vector3().crossVectors(right,F).normalize();
 const sx=(+$('#dc_size').value/100)*PL.diam*PL.rs,sy=sx*dec.h/dec.w,depth=sx*(+$('#dc_dep').value/100),cosMax=Math.cos(+$('#dc_ang').value*Math.PI/180),g=m.geometry,ix=g.index?g.index.array:null;
 const r=bake({pos:PL.wp,uv:g.attributes.uv.array,idx:ix,S,P0:PL.P0,F:F.toArray(),Rt:right.toArray(),Up:up.toArray(),sx,sy,depth,cosMax,op:+$('#dc_op').value,dec:{ch:dec.ch},wear:wearFn()});
 const old=PL.rect;let box=old?old.slice():null;
 if(old)VX.CH.forEach(k=>tmp.c[k].getContext('2d').clearRect(old[0],old[1],old[2],old[3]));
 if(r){Object.keys(r.buf).forEach(k=>tmp.c[k].getContext('2d').putImageData(new ImageData(r.buf[k],r.rect[2],r.rect[3]),r.rect[0],r.rect[1]));const[x,y,w,h]=r.rect;if(box){const x0=Math.min(box[0],x),y0=Math.min(box[1],y),x1=Math.max(box[0]+box[2],x+w),y1=Math.max(box[1]+box[3],y+h);box=[x0,y0,x1-x0,y1-y0]}else box=r.rect.slice();PL.rect=r.rect.slice()}else PL.rect=null;
 m.userData.L=L;if(box)VX.compose(m,VX.CH,box)}
function accept(){if(!PL)return;const{m,L,tmp,before,rect}=PL;PL=null;$('#dc_acts').hidden=true;const i=L.layers.indexOf(tmp);if(i>=0)L.layers.splice(i,1);
 if(rect){let dl=L.layers.find(l=>l.name==='Decals');if(!dl){dl=VX.newLayer('Decals');L.layers.push(dl)}L.a=L.layers.indexOf(dl);
  VX.beginStroke(m,VX.CH.map(k=>({c:dl.c[k],ch:k})));VX.touch(rect);VX.CH.forEach(k=>dl.c[k].getContext('2d').drawImage(tmp.c[k],rect[0],rect[1],rect[2],rect[3],rect[0],rect[1],rect[2],rect[3]));VX.endStroke();
  VX.recordLayerChange(m,L,before);m.userData.L=L;VX.compose(m,VX.CH,rect);VX.toast('Decal applied to the Decals layer')}
 else{L.a=Math.max(0,L.layers.length-1);m.userData.L=L;VX.compose(m);VX.toast('Nothing to apply there: the decal did not touch any face',1)}VX.lui()}
function cancel(){if(!PL)return;const{m,L,tmp,rect}=PL;PL=null;$('#dc_acts').hidden=true;const i=L.layers.indexOf(tmp);if(i>=0)L.layers.splice(i,1);L.a=Math.max(0,Math.min(L.a,L.layers.length-1));m.userData.L=L;VX.compose(m,VX.CH,rect||undefined);VX.lui()}
$('#dc_ok').onclick=accept;$('#dc_no').onclick=cancel;
document.querySelectorAll('#decalbox input,#decalbox select').forEach(el=>el.addEventListener('input',()=>{P=null;rebake()}));
addEventListener('keydown',e=>{const t=e.target;if(t&&(t.tagName==='INPUT'&&!['checkbox','range','color','button'].includes(t.type)||t.tagName==='TEXTAREA'))return;
 if(e.key==='Enter'&&PL){e.preventDefault();accept()}else if(e.key==='Escape'&&on){if(PL)cancel();else setOn(false)}});
VX.hooks.push({save:()=>cancel()});
VX.vp=document.querySelector('#vp');
VX.vp.addEventListener('pointerdown',e=>{if(!on||e.button!==0||e.target!==VX.R.domElement)return;e.stopPropagation();e.preventDefault();if(!img)return;const h=VX.hit(e);if(!h||!h.uv)return;
 if(!PL||PL.m!==h.object){if(!begin(h))return;if(VX.cm()!==h.object)VX.select(h.object)}moveTo(h);dragging=true;
 let raf=0,ev2=null;const mv=ev=>{ev2=ev;if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const hh=VX.hit(ev2);if(hh&&hh.uv&&hh.object===PL?.m)moveTo(hh)})};
 const up=()=>{dragging=false;removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)},true);
