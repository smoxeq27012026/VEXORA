// Paint core: tile-based stroke undo, face-limited brushes without slow clip paths, texture/material brush,
// Alt eraser and a procedural texture generator.
const VX=window.VX,$=s=>document.querySelector(s),S=VX.S,CH=VX.CH;
let prefs={autosave:3,undo:300,zoom:1,alt:true,warnBase:true,cs:true};try{Object.assign(prefs,JSON.parse(localStorage.getItem('vexora.prefs')||'{}'))}catch(e){}
VX.prefs=prefs;VX.undoLimit=prefs.undo;VX.alt=false;
addEventListener('keydown',e=>{if(e.key==='Alt'&&prefs.alt){VX.alt=true;VX.R.domElement.style.cursor='not-allowed'}});
addEventListener('keyup',e=>{if(e.key==='Alt'){VX.alt=false;VX.R.domElement.style.cursor=''}});addEventListener('blur',()=>{VX.alt=false});
// ---------- tile based undo for strokes: only the touched 128px tiles are stored
const TS=128,NT=S/TS;let ST=null;
VX.beginStroke=(m,items)=>{endStroke();ST={m,s:m.userData.slot||0,items,saved:new Map()};return true};
VX.touch=rect=>{if(!ST)return;const x0=Math.max(0,Math.floor(rect[0]/TS)),y0=Math.max(0,Math.floor(rect[1]/TS)),x1=Math.min(NT-1,Math.floor((rect[0]+rect[2])/TS)),y1=Math.min(NT-1,Math.floor((rect[1]+rect[3])/TS));
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const key=ty*100+tx;if(!ST.saved.has(key))ST.saved.set(key,ST.items.map(it=>it.c.getContext('2d').getImageData(tx*TS,ty*TS,TS,TS)))}};
function endStroke(){if(!ST)return;const s=ST;ST=null;if(!s.saved.size)return;const after=new Map();
 s.saved.forEach((arr,key)=>after.set(key,s.items.map(it=>it.c.getContext('2d').getImageData((key%100)*TS,((key/100)|0)*TS,TS,TS))));
 const apply=src=>{src.forEach((arr,key)=>arr.forEach((img,i)=>s.items[i].c.getContext('2d').putImageData(img,(key%100)*TS,((key/100)|0)*TS)));s.m.userData.slot=s.s;s.m.userData.L=s.m.userData.Ls[s.s];VX.compose(s.m);VX.lui()};
 VX.record({scene:true,kind:'custom',undo:()=>apply(s.saved),redo:()=>apply(after)})}
VX.endStroke=endStroke;addEventListener('pointerup',endStroke,true);
// ---------- helpers
const lum=(q,i)=>q[i]*.3+q[i+1]*.59+q[i+2]*.11,cnv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function seamless(c){const N=c.width,g=c.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,N,N),o=g.createImageData(N,N),H=N>>1;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const w=(1-Math.abs(2*x/N-1))*(1-Math.abs(2*y/N-1)),i=(y*N+x)*4,j=(((y+H)%N)*N+(x+H)%N)*4;for(let k=0;k<4;k++)o.data[i+k]=d.data[i+k]*w+d.data[j+k]*(1-w)}g.putImageData(o,0,0)}
function normalFrom(h,N,str){const g=h.getContext('2d',{willReadFrequently:true}),q=g.getImageData(0,0,N,N).data,c=cnv(N),cg=c.getContext('2d'),o=cg.createImageData(N,N),k=str/255*4,H=(x,y)=>q[(((y+N)%N)*N+((x+N)%N))*4];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const nx=-(H(x+1,y)-H(x-1,y))*k,ny=(H(x,y+1)-H(x,y-1))*k,l=Math.hypot(nx,ny,1),i=(y*N+x)*4;o.data[i]=(nx/l*.5+.5)*255;o.data[i+1]=(ny/l*.5+.5)*255;o.data[i+2]=(1/l*.5+.5)*255;o.data[i+3]=255}cg.putImageData(o,0,0);return c}
VX.seamless=seamless;VX.normalFrom=normalFrom;
// ---------- face mask: rasterised once, used instead of a slow complex clip path
const MK={path:null,c:null};
function faceMask(){const FS=VX.FS;if(!FS.path)return null;if(MK.path!==FS.path){MK.path=FS.path;MK.c=MK.c||VX.mk();const g=MK.c.getContext('2d');g.clearRect(0,0,S,S);g.fillStyle='#fff';g.fill(FS.path)}return MK.c}
let toldBase=false;
VX.snapHook=m=>{const l=VX.al(m);
 if(TB.on()){const chs=Object.keys(TB.tiles).map(k=>({c:k==='mask'?l.mask:l.c[k],ch:k}));return VX.beginStroke(m,chs)}
 const ch=VX.ch();let c=VX.target(m);if(!c&&ch==='mask'){l.mask=VX.mk('#fff');c=l.mask;VX.lui()}if(!c)return false;
 if(VX.ers()&&m.userData.L.layers[0]===l&&prefs.warnBase&&!toldBase){toldBase=true;VX.toast('Erasing the Base layer makes it transparent. Paint on a separate layer to keep erasing non-destructive.',1)}
 return VX.beginStroke(m,[{c,ch}])};
// ---------- texture / material brush
const TB={mode:'color',src:{},tiles:{},pats:{},name:'',on(){return $('#tb_mode').value==='tex'&&Object.keys(this.tiles).length>0}};
$('#panel-paint').insertAdjacentHTML('beforeend',`<div class="in" id="tbbox"><h4>Brush fill</h4>
<div class="row"><label>Fill</label><select id="tb_mode"><option value="color">Colour / value</option><option value="tex">Texture / material</option></select></div>
<div id="tb_opts" hidden><div class="row"><button id="tb_load">Load images…</button><button id="tb_gen" title="Procedural textures">Generate…</button><input type="file" id="tb_file" accept="image/*" multiple hidden></div>
<div class="row"><span id="tb_name" style="color:var(--mu);flex:1;overflow:hidden;text-overflow:ellipsis">No texture yet</span></div>
<div class="row"><label>Tile px</label><input type="range" id="tb_tile" min="32" max="1024" step="8" value="256"></div>
<div class="row"><label>Rotate</label><input type="range" id="tb_rot" min="0" max="360" value="0"></div>
<div class="row"><label style="width:auto"><input type="checkbox" id="tb_seam" checked> Seamless</label><label style="width:auto"><input type="checkbox" id="tb_der" checked> Relief from brightness</label></div>
<div class="row"><label>Relief</label><input type="range" id="tb_rel" min="0" max="1" step=".05" value=".5"></div>
<div class="row" style="color:var(--mu)">Load one image, or several named basecolor / height / normal / roughness / metallic / ao / emission. Hold Alt to erase.</div></div></div>`);
$('#tb_mode').onchange=()=>{$('#tb_opts').hidden=$('#tb_mode').value!=='tex'};
function rebuild(){TB.tiles={};TB.pats={};const seam=$('#tb_seam').checked&&!TB.noSeam,der=$('#tb_der').checked,rel=+$('#tb_rel').value;
 for(const k in TB.src){const s=TB.src[k];if(!(s.naturalWidth||s.width))continue;const c=cnv(512);c.getContext('2d',{willReadFrequently:true}).drawImage(s,0,0,512,512);if(seam&&k!=='normal')seamless(c);TB.tiles[k]=c}
 if(der&&TB.tiles.albedo&&!TB.src.height){const a=TB.tiles.albedo.getContext('2d').getImageData(0,0,512,512).data,c=cnv(512),g=c.getContext('2d'),o=g.createImageData(512,512);
  for(let i=0;i<a.length;i+=4){const v=Math.max(0,Math.min(255,128+(lum(a,i)-128)*rel*2.2));o.data[i]=o.data[i+1]=o.data[i+2]=v;o.data[i+3]=255}g.putImageData(o,0,0);TB.tiles.height=c;
  if(!TB.src.normal&&rel>0)TB.tiles.normal=normalFrom(c,512,rel*6)}
 const pg=cnv(2).getContext('2d');for(const k in TB.tiles)TB.pats[k]=pg.createPattern(TB.tiles[k],'repeat');
 const ks=Object.keys(TB.tiles);$('#tb_name').textContent=ks.length?TB.name+' ('+ks.join(', ')+')':'No texture yet'}
['tb_seam','tb_der','tb_rel'].forEach(id=>$('#'+id).addEventListener('change',rebuild));
VX.texBrush={on:()=>TB.on(),setMaps(maps,name,o={}){TB.src=maps;TB.name=name||'texture';TB.noSeam=!!o.noSeam;$('#tb_mode').value='tex';$('#tb_opts').hidden=false;rebuild();VX.toast('Texture brush ready: '+(name||'texture'))},
 useImage(img,name){this.setMaps({albedo:img},name)}};
const KEYS=[['albedo',/base|albedo|diffuse|colou?r|_d\b/i],['height',/height|disp|bump/i],['normal',/normal|nrm|_n\b/i],['rough',/rough/i],['metal',/metal/i],['ao',/\bao\b|occlusion|_ao/i],['emis',/emis|glow/i]];
VX.keyOfName=n=>{for(const[k,re]of KEYS)if(re.test(n))return k;return null};
$('#tb_load').onclick=()=>$('#tb_file').click();
$('#tb_file').onchange=async e=>{const fl=[...e.target.files];e.target.value='';const maps={};let first=null;
 for(const f of fl){try{const i=await VX.loadImg(URL.createObjectURL(f));if(!i.naturalWidth)throw 0;const k=VX.keyOfName(f.name)||(fl.length===1?'albedo':null);if(k)maps[k]=i;first=first||f.name}catch(err){VX.toast(f.name+' is broken or unsupported',1)}}
 if(Object.keys(maps).length)VX.texBrush.setMaps(maps,fl.length>1?'material':first);else if(fl.length)VX.toast('Name the files basecolor / height / normal / roughness …',1)};
// ---------- brush engine hook: texture brush and face-limited colour brush
VX.stampHook=(m,x,y)=>{const tex=TB.on(),FS=VX.FS,lim=$('#lim').checked&&FS.m===m&&FS.path;if(!tex&&!lim)return false;
 const r=+$('#size').value,h=+$('#hard').value,as=+$('#asp').value,op=+$('#alpha').value,er=VX.ers(),R=Math.ceil(r*1.5+3),sz=R*2,ang=+$('#ang2').value*Math.PI/180,l=VX.al(m),
  chs=tex?Object.keys(TB.tiles):[VX.ch()],P=VX.mirPos(x,y,ang);let X0=1e9,Y0=1e9,X1=-1e9,Y1=-1e9;
 const pos=P.map(q=>{const x0=Math.round(q[0]-R),y0=Math.round(q[1]-R);X0=Math.min(X0,x0);Y0=Math.min(Y0,y0);X1=Math.max(X1,x0+sz);Y1=Math.max(Y1,y0+sz);return[x0,y0,q[2]]});
 VX.touch([X0,Y0,X1-X0,Y1-Y0]);const mask=lim?faceMask():null,col=tex?'#fff':VX.color(),tile=+$('#tb_tile').value/512,trot=+$('#tb_rot').value;
 if(!scr||scr.width<sz){scr=cnv(sz);fpc=cnv(sz)}const fg=fpc.getContext('2d'),tg=scr.getContext('2d');
 pos.forEach(([x0,y0,an])=>{fg.setTransform(1,0,0,1,0,0);fg.globalCompositeOperation='source-over';fg.clearRect(0,0,fpc.width,fpc.height);fg.save();fg.translate(R,R);fg.rotate(an);fg.scale(1,as);VX.brushShape(fg,r,h,col);fg.restore();
  if(mask){fg.globalCompositeOperation='destination-in';fg.drawImage(mask,x0,y0,sz,sz,0,0,sz,sz);fg.globalCompositeOperation='source-over'}
  chs.forEach(k=>{let src=fpc;
   if(tex&&!er){tg.setTransform(1,0,0,1,0,0);tg.globalCompositeOperation='source-over';tg.clearRect(0,0,scr.width,scr.height);tg.drawImage(fpc,0,0);tg.globalCompositeOperation='source-in';const pt=TB.pats[k];pt.setTransform(new DOMMatrix().translate(-x0,-y0).rotate(trot).scale(tile));tg.fillStyle=pt;tg.fillRect(0,0,sz,sz);src=scr}
   const cv=k==='mask'?(l.mask||(l.mask=VX.mk('#fff'))):l.c[k],g=cv.getContext('2d');g.save();g.globalCompositeOperation=er?'destination-out':'source-over';g.globalAlpha=op;g.drawImage(src,0,0,sz,sz,x0,y0,sz,sz);g.restore()})});
 VX.markDirty(m,chs.includes('mask')?CH:chs,[X0,Y0,X1-X0,Y1-Y0]);return true};
let scr=null,fpc=null;
// ---------- procedural texture generator (Material tab)
const hs=(x,y,s)=>{let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const vn=(x,y,px,py,s)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),mx=a=>((a%px)+px)%px,my=a=>((a%py)+py)%py,a=hs(mx(ix),my(iy),s),b=hs(mx(ix+1),my(iy),s),c=hs(mx(ix),my(iy+1),s),d=hs(mx(ix+1),my(iy+1),s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(u,v,f,s,o=4)=>{let t=0,a=.5,q=0;for(let i=0;i<o;i++){t+=a*vn(u*f,v*f,f,f,s+i*17);q+=a;a*=.5;f*=2}return t/q};
const st=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a||1e-6)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function vor(u,v,f,s){const x=u*f,y=v*f,ix=Math.floor(x),iy=Math.floor(y);let d=9;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=ix+i,cy=iy+j,wx=((cx%f)+f)%f,wy=((cy%f)+f)%f,px=cx+hs(wx,wy,s),py=cy+hs(wx,wy,s+7);d=Math.min(d,Math.hypot(px-x,py-y))}return d}
// each generator returns per texel: a=[r,g,b,alpha], r=[rough,alpha], h=[height,alpha], m=[metal,alpha] (values 0..255)
const GEN={
 'Rust':{scale:5,amount:.55,fn:(u,v,p)=>{const n=fbm(u,v,p.scale,p.seed),n2=fbm(u,v,p.scale*3,p.seed+5),m=st(1-p.amount-.12,1-p.amount+.12,n),c=hex(p.col);return{a:[mix(112,c[0]*(.7+n2*.6),m),mix(116,c[1]*(.7+n2*.6),m),mix(120,c[2]*(.7+n2*.6),m),255],r:[(.55+.4*m)*255,255],h:[(.5-.18*m+(n2-.5)*.1*m)*255,255],m:[(1-m)*255,255]}},col:'#8a4620'},
 'Dirt / grime':{scale:6,amount:.5,fn:(u,v,p)=>{const n=fbm(u,v,p.scale,p.seed),m=st(1-p.amount-.2,1-p.amount+.15,n)*.9,c=hex(p.col);return{a:[c[0],c[1],c[2],m*255],r:[.95*255,m*255],h:[128,0],m:[0,m*255]}},col:'#3d2e1f'},
 'Paint chipping':{scale:8,amount:.35,fn:(u,v,p)=>{const n=fbm(u,v,p.scale,p.seed),n2=fbm(u,v,p.scale*4,p.seed+3),chip=st(1-p.amount-.05,1-p.amount+.05,n*.7+n2*.3),c=hex(p.col);return{a:[c[0],c[1],c[2],(1-chip)*255],r:[.5*255,(1-chip)*255],h:[.6*255,(1-chip)*255],m:[255,chip*255]}},col:'#2f6f5a'},
 'Brushed metal':{scale:1,amount:.5,fn:(u,v,p)=>{const s=vn(u*3,v*220,3,220,p.seed)*.6+vn(u*7,v*400,7,400,p.seed+1)*.4,g=150+(s-.5)*70*p.amount*2;return{a:[g,g,g*1.02,255],r:[(.3+.3*s)*255,255],h:[(.5+(s-.5)*.1)*255,255],m:[255,255]}},col:'#999999'},
 'Concrete':{scale:6,amount:.6,fn:(u,v,p)=>{const n=fbm(u,v,p.scale,p.seed)*.6+fbm(u,v,p.scale*6,p.seed+2)*.4,pit=st(.72,.8,fbm(u,v,90,p.seed+4)),g=(108+n*70)*(1-pit*.5);return{a:[g,g,g*.98,255],r:[(.82+.12*n)*255,255],h:[(.5+(n-.5)*.35-pit*.2)*255,255],m:[0,255]}},col:'#808080'},
 'Skin / leather pores':{scale:28,amount:.6,fn:(u,v,p)=>{const d=vor(u,v,Math.round(p.scale),p.seed),pore=1-st(0,.22,d),t=fbm(u,v,6,p.seed+9),c=hex(p.col),k=.85+t*.3-pore*.18*p.amount*1.5;return{a:[c[0]*k,c[1]*k,c[2]*k,255],r:[(.55+.15*pore)*255,255],h:[(.5-pore*.35*p.amount*1.6+(t-.5)*.1)*255,255],m:[0,255]}},col:'#c89a82'},
 'Fabric weave':{scale:24,amount:.6,fn:(u,v,p)=>{const f=Math.round(p.scale),a=Math.sin(u*f*Math.PI*2),b=Math.sin(v*f*Math.PI*2),chk=(Math.floor(u*f)+Math.floor(v*f))&1,o=chk?a:b,t=fbm(u,v,40,p.seed),c=hex(p.col),k=.78+.22*o*o+(t-.5)*.15;return{a:[c[0]*k,c[1]*k,c[2]*k,255],r:[.85*255,255],h:[(.5+.25*o*o*p.amount*1.6)*255,255],m:[0,255]}},col:'#5a6a8a'},
 'Wood grain':{scale:6,amount:.6,fn:(u,v,p)=>{const w=fbm(u,v,3,p.seed,3)*3,r=.5+.5*Math.sin((v*p.scale+w)*Math.PI*2),n=fbm(u,v,60,p.seed+1),c=hex(p.col),k=.75+.45*r*p.amount*1.4+(n-.5)*.2;return{a:[c[0]*k,c[1]*k,c[2]*k,255],r:[(.55+.15*r)*255,255],h:[(.5+(r-.5)*.08+(n-.5)*.05)*255,255],m:[0,255]}},col:'#8a5a30'}};
$('#panel-material').insertAdjacentHTML('beforeend',`<div class="in" id="genbox"><h4>Generate texture</h4>
<div class="row"><label>Type</label><select id="g_type">${Object.keys(GEN).map(k=>`<option>${k}</option>`).join('')}</select></div>
<div class="row"><label>Scale</label><input type="range" id="g_scale" min="1" max="64" step="1" value="5"></div>
<div class="row"><label>Amount</label><input type="range" id="g_amt" min="0" max="1" step=".05" value=".55"></div>
<div class="row"><label>Seed</label><input type="range" id="g_seed" min="0" max="99" step="1" value="1"></div>
<div class="row"><label>Colour</label><input type="color" id="g_col" value="#8a4620"><canvas id="g_prev" width="96" height="96" style="margin-left:auto;border-radius:6px;background:#111"></canvas></div>
<div class="row"><button id="g_layer" class="on" title="Bake into a new layer of the selected mesh">Add as layer</button><button id="g_brush" title="Paint with it using the texture brush">Use as brush</button></div></div>`);
const gp=()=>({scale:+$('#g_scale').value,amount:+$('#g_amt').value,seed:+$('#g_seed').value,col:$('#g_col').value,seedN:+$('#g_seed').value});
function genMaps(N,type){const G=GEN[type],p=Object.assign(gp(),{}),A=cnv(N),R=cnv(N),H=cnv(N),M=cnv(N),ctx=[A,R,H,M].map(c=>c.getContext('2d')),id=ctx.map(g=>g.createImageData(N,N));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=G.fn(x/N,y/N,p),i=(y*N+x)*4;
  id[0].data[i]=o.a[0];id[0].data[i+1]=o.a[1];id[0].data[i+2]=o.a[2];id[0].data[i+3]=o.a[3];
  [['r',1],['h',2],['m',3]].forEach(([k,j])=>{const v=Math.max(0,Math.min(255,o[k][0]));id[j].data[i]=id[j].data[i+1]=id[j].data[i+2]=v;id[j].data[i+3]=o[k][1]})}
 ctx.forEach((g,i)=>g.putImageData(id[i],0,0));return{albedo:A,rough:R,height:H,metal:M}}
function preview(){const t=$('#g_type').value,m=genMaps(96,t),g=$('#g_prev').getContext('2d');g.clearRect(0,0,96,96);g.drawImage(m.albedo,0,0)}
$('#g_type').onchange=()=>{const G=GEN[$('#g_type').value];$('#g_scale').value=G.scale;$('#g_amt').value=G.amount;$('#g_col').value=G.col;preview()};
['g_scale','g_amt','g_seed','g_col'].forEach(id=>$('#'+id).addEventListener('change',preview));setTimeout(preview,200);
$('#g_layer').onclick=()=>{const m=VX.cm();if(!m){VX.toast('Select a mesh first',1);return}VX.toast('Generating…');setTimeout(()=>{const L=VX.ensure(m);if(!L)return;const before=VX.layerSnapshot(L),t=$('#g_type').value,mp=genMaps(S,t),l=VX.newLayer(t);
 ['albedo','rough','height','metal'].forEach(k=>l.c[k].getContext('2d').drawImage(mp[k],0,0));l.c.normal.getContext('2d').drawImage(normalFrom(mp.height,S,3),0,0);
 const nc=l.c.normal.getContext('2d'),a=mp.height.getContext('2d').getImageData(0,0,S,S).data,d=nc.getImageData(0,0,S,S);for(let i=3;i<d.data.length;i+=4)d.data[i]=a[i];nc.putImageData(d,0,0);
 L.layers.push(l);L.a=L.layers.length-1;VX.recordLayerChange(m,L,before);VX.compose(m);VX.lui();VX.toast('Added layer “'+t+'”')},30)};
$('#g_brush').onclick=()=>{VX.toast('Generating…');setTimeout(()=>{const t=$('#g_type').value,mp=genMaps(512,t);mp.normal=normalFrom(mp.height,512,3);VX.texBrush.setMaps(mp,t,{noSeam:true})},30)};
$('#tb_gen').onclick=()=>{document.querySelector('[data-inspector=material]')?.click();$('#genbox').scrollIntoView({block:'center'})};
