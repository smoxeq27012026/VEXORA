// Decals / stickers: transparent images stamped into a "Decals" layer. They write albedo, height, normal,
// roughness, metallic and emission, so everything is part of the exported textures.
const fs=require('fs'),path=require('path');
const VX=window.VX,$=s=>document.querySelector(s),S=VX.S;
$('#panel-paint').insertAdjacentHTML('beforeend',`<div class="in" id="decalbox"><h4>Decals / Stickers</h4>
<div class="row"><button id="dc_load">Load decal…</button><button id="dc_tool" title="Click on the model or in the UV window to place">Place decal</button><input type="file" id="dc_file" accept="image/*" hidden></div>
<div class="row"><img id="dc_prev" alt="" style="width:64px;height:64px;object-fit:contain;background:#111;border-radius:6px"><span id="dc_name" style="color:var(--mu);flex:1;overflow:hidden;text-overflow:ellipsis">No decal loaded</span></div>
<div class="row"><label>Size</label><input type="range" id="dc_size" min="20" max="900" value="260"></div>
<div class="row"><label>Rotation</label><input type="range" id="dc_rot" min="0" max="360" value="0"></div>
<div class="row"><label>Opacity</label><input type="range" id="dc_op" min=".05" max="1" step=".05" value="1"></div>
<div class="row"><label>Random</label><label style="width:auto"><input type="checkbox" id="dc_rr"> rotation</label><label style="width:auto"><input type="checkbox" id="dc_rs"> size</label></div>
<div class="row"><label>Relief</label><select id="dc_hs"><option value="alpha">Raised (from alpha)</option><option value="luma">From brightness</option><option value="file">From _height file</option><option value="none">None</option></select></div>
<div class="row"><label>Height</label><input type="range" id="dc_hv" min="0" max="1" step=".05" value=".6"></div>
<div class="row"><label>Normal</label><input type="range" id="dc_nv" min="0" max="8" step=".1" value="3"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="dc_ro"> Roughness</label><input type="range" id="dc_rv" min="0" max="1" step=".05" value=".5"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="dc_mo"> Metallic</label><input type="range" id="dc_mv" min="0" max="1" step=".05" value="0"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="dc_em"> Emissive (decal colours glow)</label></div>
<div class="row" style="color:var(--mu)">Optional files next to the image: <i>name_height.png</i>, <i>name_normal.png</i>.</div></div>`);
let img=null,hImg=null,nImg=null,on=false,P=null,pkey='';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const fromPath=p=>{const ext=path.extname(p).slice(1).toLowerCase(),b=fs.readFileSync(p);if(!b.length)throw new Error('empty file');return VX.loadImg(URL.createObjectURL(new Blob([b],{type:'image/'+(ext==='jpg'?'jpeg':ext)})))};
function setOn(v){on=v;$('#dc_tool').classList.toggle('on',v);VX.R.domElement.style.cursor=v?'crosshair':'';VX.uc.style.cursor=v?'crosshair':'';if(v&&VX.setBox)VX.setBox(false)}
function ready(name){P=null;$('#dc_prev').src=img.src;$('#dc_name').textContent=name;setOn(true);VX.toast('Decal ready: click on the model or the UV window')}
function check(i){if(!i||!i.naturalWidth||!i.naturalHeight)throw new Error('broken image')}
VX.decal={usePath:async p=>{try{const i=await fromPath(p);check(i);img=i;hImg=nImg=null;const d=path.dirname(p),b=path.basename(p,path.extname(p));
  for(const e of ['.png','.jpg','.jpeg']){const h=path.join(d,b+'_height'+e),n=path.join(d,b+'_normal'+e);if(!hImg&&fs.existsSync(h))hImg=await fromPath(h);if(!nImg&&fs.existsSync(n))nImg=await fromPath(n)}
  if(hImg&&$('#dc_hs').value==='alpha')$('#dc_hs').value='file';ready(path.basename(p))}catch(e){VX.toast('Decal image is broken or unsupported: '+(e.message||''),1)}},
 setImage:(i,name)=>{check(i);img=i;hImg=nImg=null;ready(name||'decal')},isOn:()=>on};
$('#dc_load').onclick=()=>$('#dc_file').click();
$('#dc_file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const i=await VX.loadImg(URL.createObjectURL(f));check(i);img=i;hImg=nImg=null;ready(f.name)}catch(err){VX.toast('Decal image is broken or unsupported',1)}};
$('#dc_tool').onclick=()=>{if(!img&&!on){VX.toast('Load a decal first',1);return}setOn(!on)};
document.querySelectorAll('#decalbox input,#decalbox select').forEach(el=>el.addEventListener('input',()=>{P=null}));
addEventListener('keydown',e=>{if(e.key==='Escape'&&on)setOn(false)});
// decal -> per-channel canvases (all use the sticker's alpha)
function prep(){const ids=['dc_hs','dc_hv','dc_nv','dc_ro','dc_rv','dc_mo','dc_mv','dc_em'],key=ids.map(i=>{const e=$('#'+i);return e.type==='checkbox'?e.checked:e.value}).join('|');if(P&&pkey===key)return P;
 const w0=img.naturalWidth,h0=img.naturalHeight,k=Math.min(1,512/Math.max(w0,h0)),w=Math.max(2,Math.round(w0*k)),h=Math.max(2,Math.round(h0*k)),A=cv(w,h),ag=A.getContext('2d',{willReadFrequently:true});ag.drawImage(img,0,0,w,h);
 const ad=ag.getImageData(0,0,w,h).data,N=w*h,al=new Uint8Array(N),lum=new Float32Array(N),hv=new Float32Array(N),hs=$('#dc_hs').value,str=+$('#dc_hv').value;
 for(let i=0;i<N;i++){al[i]=ad[i*4+3];lum[i]=(ad[i*4]*.3+ad[i*4+1]*.59+ad[i*4+2]*.11)/255}
 const gray=im=>{const c=cv(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);return g.getImageData(0,0,w,h).data};
 if(hs==='file'&&hImg){const d=gray(hImg);for(let i=0;i<N;i++)hv[i]=.5+((d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255-.5)*str}
 else if(hs==='luma')for(let i=0;i<N;i++)hv[i]=.5+(lum[i]-.5)*str;else if(hs==='alpha')for(let i=0;i<N;i++)hv[i]=.5+al[i]/255*str*.5;else hv.fill(.5);
 const make=fn=>{const c=cv(w,h),g=c.getContext('2d'),d=g.createImageData(w,h);for(let i=0;i<N;i++){const q=fn(i);d.data[i*4]=q[0];d.data[i*4+1]=q[1];d.data[i*4+2]=q[2];d.data[i*4+3]=al[i]}g.putImageData(d,0,0);return c},out={albedo:A};
 if(hs!=='none'&&(hs!=='file'||hImg))out.height=make(i=>{const v=Math.max(0,Math.min(1,hv[i]))*255;return[v,v,v]});
 if(nImg){const c=cv(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(nImg,0,0,w,h);const d=g.getImageData(0,0,w,h);for(let i=0;i<N;i++)d.data[i*4+3]=al[i];g.putImageData(d,0,0);out.normal=c}
 else if(out.height&&+$('#dc_nv').value>0){const ns=+$('#dc_nv').value*4,H=(x,y)=>hv[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))];
  out.normal=make(i=>{const x=i%w,y=(i/w)|0,nx=-(H(x+1,y)-H(x-1,y))*ns,ny=(H(x,y+1)-H(x,y-1))*ns,l=Math.hypot(nx,ny,1);return[(nx/l*.5+.5)*255,(ny/l*.5+.5)*255,(1/l*.5+.5)*255]})}
 if($('#dc_ro').checked){const v=+$('#dc_rv').value*255;out.rough=make(()=>[v,v,v])}
 if($('#dc_mo').checked){const v=+$('#dc_mv').value*255;out.metal=make(()=>[v,v,v])}
 if($('#dc_em').checked)out.emis=A;pkey=key;return P=out}
function place(m,x,y,slot){if(!img){VX.toast('Load a decal first',1);return}const L=VX.ensure(m,slot);if(!L)return;const p=prep();
 const size=+$('#dc_size').value*($('#dc_rs').checked?.7+Math.random()*.6:1),rot=(+$('#dc_rot').value+($('#dc_rr').checked?Math.random()*360:0))*Math.PI/180,op=+$('#dc_op').value,w=p.albedo.width,h=p.albedo.height,sc=size/Math.max(w,h);
 let before=null;if(!L.layers[L.a].name.startsWith('Decals')){before=VX.layerSnapshot(L);L.layers.push(VX.newLayer('Decals'));L.a=L.layers.length-1}
 const l=L.layers[L.a],r=Math.ceil(size*.75+4),rx=Math.max(0,Math.floor(x-r)),ry=Math.max(0,Math.floor(y-r)),rw=Math.min(S-rx,r*2),rh=Math.min(S-ry,r*2);if(rw<=0||rh<=0)return;
 const chs=Object.keys(p),rec=chs.map(k=>({c:l.c[k],b:l.c[k].getContext('2d').getImageData(rx,ry,rw,rh)}));
 chs.forEach(k=>{const g=l.c[k].getContext('2d');g.save();g.globalAlpha=op;g.translate(x,y);g.rotate(rot);g.scale(sc,sc);g.drawImage(p[k],-w/2,-h/2);g.restore()});
 rec.forEach(q=>q.a=q.c.getContext('2d').getImageData(rx,ry,rw,rh));if(before)VX.recordLayerChange(m,L,before);
 const apply=key=>{rec.forEach(q=>q.c.getContext('2d').putImageData(q[key],rx,ry));m.userData.L=L;VX.compose(m,chs);VX.lui()};
 VX.record({scene:true,kind:'custom',undo:()=>apply('b'),redo:()=>apply('a')});VX.compose(m,chs);VX.lui()}
VX.vp=document.querySelector('#vp');
VX.vp.addEventListener('pointerdown',e=>{if(!on||e.button!==0||e.target!==VX.R.domElement)return;e.stopPropagation();e.preventDefault();const h=VX.hit(e);if(!h||!h.uv)return;if(VX.cm()!==h.object)VX.select(h.object);place(h.object,h.uv.x*S,(1-h.uv.y)*S,h.face.materialIndex||0)},true);
VX.uvp.addEventListener('pointerdown',e=>{if(!on||e.button!==0||e.target!==VX.uc)return;e.stopPropagation();e.preventDefault();const m=VX.cm();if(!m||!m.geometry.attributes.uv)return;const[cx,cy]=VX.cxy(e),t=VX.c2t(cx,cy);place(m,t[0],t[1])},true);
