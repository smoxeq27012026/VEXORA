import*as T from 'three';
import{OrbitControls}from 'three/addons/controls/OrbitControls.js';
import{TransformControls}from 'three/addons/controls/TransformControls.js';
import{OBJLoader}from 'three/addons/loaders/OBJLoader.js';
import{FBXLoader}from 'three/addons/loaders/FBXLoader.js';
import{GLTFLoader}from 'three/addons/loaders/GLTFLoader.js';
import{RoomEnvironment}from 'three/addons/environments/RoomEnvironment.js';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{ipcRenderer}=require('electron'),JSZip=require('jszip');
const $=s=>document.querySelector(s),S=1024;
const IC={open:'M3 7h6l2 2h10v10H3z',select:'M5 3l14 8-6 2-2 6z',translate:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',rotate:'M21 12a9 9 0 1 1-3-6.7M21 4v5h-5',scale:'M4 20h16M4 20V4M4 20L20 4M14 4h6v6',paint:'M18 3l3 3-9 9-4 1 1-4zM5 19c2 0 3-1 3-3',face:'M4 4h16v16H4zM4 4l16 16',export:'M12 3v12M7 10l5 5 5-5M4 21h16',up:'M12 19V5M5 12l7-7 7 7',refresh:'M20 7v5h-5M4 17v-5h5M5.6 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.4-3',del:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',mesh:'M12 3l8 4v10l-8 4-8-4V7z',grp:'M3 7h6l2 2h10v10H3z',img:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',save:'M5 3h12l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7',load:'M12 15V3M7 8l5-5 5 5M4 21h16',undo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',redo:'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',uv:'M4 4h16v16H4zM4 12h16M12 4v16'};
const ic=n=>`<svg viewBox="0 0 24 24"><path d="${IC[n]}"/></svg>`;
// ---- scene
const vp=$('#vp'),R=new T.WebGLRenderer({antialias:true});vp.appendChild(R.domElement);
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;
const sc=new T.Scene();sc.background=new T.Color(0x1d1f23);
sc.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const cam=new T.PerspectiveCamera(50,1,.01,5000);cam.position.set(4,3,5);
const oc=new OrbitControls(cam,R.domElement);oc.enableDamping=true;
const sun=new T.DirectionalLight(0xffffff,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,far:60});sun.shadow.bias=-.0004;
const amb=new T.HemisphereLight(0xffffff,0x444444,.6);
const grid=new T.GridHelper(40,40,0x666a73,0x33363c);
const ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({opacity:.35}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
const world=new T.Group();sc.add(sun,amb,grid,ground,world);
const tc=new TransformControls(cam,R.domElement);sc.add(tc.getHelper());let transformBefore=null;tc.addEventListener('dragging-changed',e=>{oc.enabled=!e.value;if(e.value){const o=tc.object;transformBefore=o?{o,p:o.position.toArray(),r:o.rotation.toArray(),s:o.scale.toArray()}:null}else if(transformBefore){const b=transformBefore,o=b.o,a={p:o.position.toArray(),r:o.rotation.toArray(),s:o.scale.toArray()};if(JSON.stringify(b.p)!==JSON.stringify(a.p)||JSON.stringify(b.r)!==JSON.stringify(a.r)||JSON.stringify(b.s)!==JSON.stringify(a.s))record({scene:true,kind:'transform',o,b,a});transformBefore=null}});
let models=[];
function addDefault(){const m=new T.Mesh(new T.TorusKnotGeometry(1,.35,200,32),new T.MeshStandardMaterial());m.name='TorusKnot';m.position.y=1.6;m.castShadow=m.receiveShadow=true;world.add(m);models.push({o:m,def:true})}
addDefault();
function resize(){const w=vp.clientWidth,h=vp.clientHeight;R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(vp);
const meshes=(o,a=[])=>{o.traverse(c=>c.isMesh&&!c.userData.skip&&a.push(c));return a};
// ---- layers / materials
const CH=['albedo','metal','rough','emis','normal','ao','height'],BASE={albedo:'#ffffff',metal:'#000000',rough:'#808080',emis:'#000000',normal:'#8080ff',ao:'#ffffff',height:'#808080'};
const mk=f=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});if(f){g.fillStyle=f;g.fillRect(0,0,S,S)}return c};
const newLayer=(name,base,col)=>{const c={};CH.forEach(k=>c[k]=mk(base?(k==='albedo'&&col?col:BASE[k]):null));return{name,c,mask:null,op:1,bl:'source-over',vis:true}};
const tmp=mk();
function compose(m,chs=CH){const L=m.userData.L;chs.forEach(k=>{const g=L.fin[k].getContext('2d');g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,S,S);
 L.layers.forEach(l=>{if(!l.vis)return;let s=l.c[k];if(l.mask){const t=tmp.getContext('2d');t.globalCompositeOperation='source-over';t.clearRect(0,0,S,S);t.drawImage(s,0,0);t.globalCompositeOperation='destination-in';t.drawImage(l.mask,0,0);s=tmp}
 g.globalAlpha=l.op;g.globalCompositeOperation=l.bl;g.drawImage(s,0,0)});g.globalAlpha=1;g.globalCompositeOperation='source-over';L.tx[k].needsUpdate=true})}
function ensure(m,s){const arr=Array.isArray(m.material),Ls=m.userData.Ls||(m.userData.Ls=[]);s=arr?(s??m.userData.slot??0):0;m.userData.slot=s;
 if(Ls[s])return m.userData.L=Ls[s];if(!m.geometry.attributes.uv){alert('Mesh has no UVs: '+m.name);return null}
 const old=arr?m.material[s]:m.material,col='#'+(old.color?old.color.getHexString():'ffffff');
 const L={layers:[newLayer('Base',1,col)],a:0,fin:{},tx:{}};
 const sourceMaps={albedo:old.map,metal:old.metalnessMap,rough:old.roughnessMap,emis:old.emissiveMap,normal:old.normalMap,ao:old.aoMap,height:old.bumpMap||old.displacementMap};CH.forEach(k=>{const tex=sourceMaps[k],img=tex&&(tex.image||tex.source?.data);if(img)try{const g=L.layers[0].c[k].getContext('2d');g.clearRect(0,0,S,S);g.drawImage(img,0,0,S,S)}catch(e){}})
 CH.forEach(k=>{L.fin[k]=mk();const t=new T.CanvasTexture(L.fin[k]);if(k==='albedo'||k==='emis')t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;L.tx[k]=t});
 const mat=new T.MeshStandardMaterial({name:old.name||('Slot '+s),map:L.tx.albedo,metalnessMap:L.tx.metal,roughnessMap:L.tx.rough,emissiveMap:L.tx.emis,emissive:0xffffff,normalMap:L.tx.normal,aoMap:L.tx.ao,aoMapIntensity:+$('#aoi').value,bumpMap:L.tx.height,bumpScale:+$('#bump').value,metalness:1,roughness:1});
 if(arr){const x=m.material.slice();x[s]=mat;m.material=x}else m.material=mat;
 Ls[s]=L;m.userData.L=L;compose(m);ui();return L}
const cm=()=>{for(let i=sel.length;i--;){const x=meshes(sel[i])[0];if(x)return x}};
const al=m=>m.userData.L.layers[m.userData.L.a];
function lui(){const d=$('#layers');d.innerHTML='';const m=cm(),sm=$('#slot'),n=m&&Array.isArray(m.material)?m.material.length:0;sm.parentElement.style.display=n>1?'flex':'none';
 if(n>1){sm.innerHTML=m.material.map((x,i)=>`<option value="${i}">${i}: ${x.name||'Material'}</option>`).join('');sm.value=m.userData.slot||0}if(!m||!m.userData.L){d.innerHTML='<div class="t" style="color:var(--mu)">Select a mesh, then paint or add a layer</div>';return}
 const L=m.userData.L;L.layers.map((l,i)=>i).reverse().forEach(i=>{const l=L.layers[i],e=document.createElement('div');e.className='t'+(i===L.a?' s':'');e.style.cssText='display:flex;gap:6px;align-items:center';
 e.innerHTML=`<span class="eye" style="opacity:${l.vis?1:.3}">${ic('eye')}</span><span style="flex:1">${l.name}</span>${l.mask?'<b>M</b>':''}`;
 e.querySelector('.eye').onclick=ev=>{ev.stopPropagation();const before=layerSnapshot(L);l.vis=!l.vis;recordLayerChange(m,L,before);compose(m);lui()};e.onclick=()=>{L.a=i;lui();$('#lop').value=l.op;$('#lbl').value=l.bl};d.appendChild(e)})}
$('#slot').onchange=e=>{const m=cm();if(!m)return;m.userData.slot=+e.target.value;m.userData.L=m.userData.Ls?.[m.userData.slot];lui()};
$('#ladd').onclick=()=>{const m=cm();if(!m)return;const L=ensure(m);if(!L)return;const before=layerSnapshot(L);L.layers.push(newLayer('Layer '+L.layers.length));L.a=L.layers.length-1;recordLayerChange(m,L,before);lui()};
$('#lmask').onclick=()=>{const m=cm(),L=m&&ensure(m);if(!L)return;const before=layerSnapshot(L);al(m).mask=mk('#fff');$('#ch').value='mask';recordLayerChange(m,L,before);lui()};
$('#ldel').onclick=()=>{const m=cm();if(!m||!m.userData.L)return;const L=m.userData.L;if(L.layers.length<2)return;const before=layerSnapshot(L);L.layers.splice(L.a,1);L.a=Math.max(0,L.a-1);recordLayerChange(m,L,before);compose(m);lui()};
let layerControlBefore=null;$('#lop').onpointerdown=()=>{const m=cm(),L=m?.userData.L;layerControlBefore=m&&L?{m,L,s:layerSnapshot(L)}:null};$('#lop').onchange=e=>{const m=cm(),L=m?.userData.L;if(m&&L){al(m).op=+e.target.value;if(layerControlBefore)recordLayerChange(m,L,layerControlBefore.s);layerControlBefore=null;compose(m)}};
$('#lbl').onfocus=()=>{const m=cm(),L=m?.userData.L;layerControlBefore=m&&L?{m,L,s:layerSnapshot(L)}:null};$('#lbl').onchange=e=>{const m=cm(),L=m?.userData.L;if(m&&L){al(m).bl=e.target.value;if(layerControlBefore)recordLayerChange(m,L,layerControlBefore.s);layerControlBefore=null;compose(m)}};
// ---- selection
let sel=[],mode='select',boxes=[],rowOf=new Map();
function select(o,add){if(!o)sel=[];else if(add)sel=sel.includes(o)?sel.filter(x=>x!==o):[...sel,o];else sel=[o];ui()}
function ui(){rowOf.clear();boxes.forEach(b=>sc.remove(b));boxes=sel.map(o=>{const b=new T.BoxHelper(o,0x4f8cff);sc.add(b);return b});
 if(sel.length&&['translate','rotate','scale'].includes(mode)){tc.attach(sel[sel.length-1]);tc.setMode(mode)}else tc.detach();
 const t=$('#tree');t.innerHTML='';(function walk(o,d){o.children.forEach(c=>{if(c.userData.skip||c.isLight)return;const e=document.createElement('div');e.className='t'+(sel.includes(c)?' s':'');e.style.paddingLeft=6+d*14+'px';
 e.innerHTML=`<span style="display:inline-flex;gap:6px;align-items:center">${ic(c.isMesh?'mesh':'grp')}${c.name||c.type}</span>`;rowOf.set(c,e);e.onclick=ev=>{if(!ev.shiftKey&&sel.length===1&&sel[0]===c)return;select(c,ev.shiftKey)};e.ondblclick=()=>rename(c);t.appendChild(e);walk(c,d+1)})})(world,0);
 const m=$('#mats');m.innerHTML='';meshes(world).forEach(x=>{const n=Array.isArray(x.material)?x.material.length:1;for(let s=0;s<n;s++){const L=x.userData.Ls?.[s],e=document.createElement('div');e.className='t'+(sel.includes(x)&&(x.userData.slot||0)===s?' s':'');
 const preview=document.createElement('img');preview.className='material-thumb';try{if(L)preview.src=L.fin.albedo.toDataURL();else{const im=x.material[s]?.map?.image;if(im){const cv=document.createElement('canvas');cv.width=cv.height=64;cv.getContext('2d').drawImage(im,0,0,64,64);preview.src=cv.toDataURL()}}}catch(err){}const label=document.createElement('span');label.textContent=(L?'● ':'○ ')+(x.name||'mesh')+(n>1?' ['+s+'] '+(x.material[s].name||''):'')+(L?' ('+L.layers.length+' layers)':'');e.append(preview,label);e.onclick=ev=>{select(x,ev.shiftKey);x.userData.slot=s;x.userData.L=L;lui()};m.appendChild(e)}});
 document.querySelectorAll('#top button[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===mode));const tr=sel.length===1?sel[0]:null;['tx','ty','tz'].forEach((id,i)=>{const el=$('#'+id);if(el)el.value=tr?tr.position.toArray()[i].toFixed(3):''});lui()}
function rename(c){const e=rowOf.get(c);if(!e)return;const i=document.createElement('input');i.type='text';i.value=c.name||'';e.innerHTML='';e.appendChild(i);i.focus();i.select();let done=0;
 const ok=()=>{if(done)return;done=1;const before=c.name||'',after=i.value.trim()||before;if(after!==before){c.name=after;record({scene:true,kind:'rename',o:c,before,after})}ui()};i.onblur=ok;i.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter')ok();if(ev.key==='Escape'){i.value='';ok()}};i.onclick=ev=>ev.stopPropagation()}
function setMode(m){mode=m;ui()}
// ---- face selection
const FS={m:null,set:new Set(),path:null,ov:null};
function facesUpdate(){const m=FS.m;if(FS.ov){FS.ov.parent&&FS.ov.parent.remove(FS.ov);FS.ov.geometry.dispose();FS.ov=null}FS.path=null;if(!m||!FS.set.size)return;
 const g=m.geometry,pos=g.attributes.position,uv=g.attributes.uv,ix=g.index,P=[],p2=new Path2D();
 FS.set.forEach(f=>{for(let k=0;k<3;k++){const v=ix?ix.getX(3*f+k):3*f+k;P.push(pos.getX(v),pos.getY(v),pos.getZ(v));if(uv){const x=uv.getX(v)*S,y=(1-uv.getY(v))*S;k?p2.lineTo(x,y):p2.moveTo(x,y)}}p2.closePath()});
 const og=new T.BufferGeometry();og.setAttribute('position',new T.Float32BufferAttribute(P,3));
 const ov=new T.Mesh(og,new T.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));ov.userData.skip=true;ov.raycast=()=>{};m.add(ov);FS.ov=ov;FS.path=p2}
function pickFace(h,add){if(FS.m!==h.object){FS.set.clear();facesUpdate();FS.m=h.object}if(!add)FS.set.clear();const f=h.faceIndex;FS.set.has(f)?FS.set.delete(f):FS.set.add(f);facesUpdate()}
// ---- toolbar
const top=$('#top'),B=(id,i,t,l='')=>`<button id="${id}" title="${t}">${ic(i)}${l}</button>`;
top.innerHTML=B('open','open','Open model (.obj .fbx .glb .gltf .blend)','Open')+B('save','save','Save project')+B('load','load','Load project')+B('project-home','grp','Back to Projects')+'<span style="width:10px"></span>';
[['select','Select (Q)','select'],['translate','Move (G / W)','translate'],['rotate','Rotate (R / E)','rotate'],['scale','Scale (S)','scale'],['face','Face select (V)','face'],['paint','Paint (B)','paint']].forEach(([m,t,i])=>{
 const b=document.createElement('button');b.dataset.m=m;b.title=t;b.innerHTML=ic(i);b.onclick=()=>setMode(m);top.appendChild(b)});
top.insertAdjacentHTML('beforeend','<span class="sp"></span>'+B('uvb','uv','2D texture view (U)')+B('undo','undo','Undo (Ctrl+Z)')+B('redo','redo','Redo (Ctrl+Y)')+B('del','del','Delete')+B('exp2','export','Export for Unity (folder + zip)','Export Unity'));
$('#open').onclick=()=>$('#of').click();$('#project-home').onclick=()=>ipcRenderer.invoke('project:back-to-launcher');$('#undo').onclick=undo;$('#redo').onclick=redo;$('#uvb').onclick=toggleUV;$('#del').onclick=del;
function del(){const items=sel.filter(o=>o.parent).map(o=>({o,parent:o.parent,index:o.parent.children.indexOf(o),model:models.find(x=>x.o===o)||null}));if(!items.length)return;items.forEach(x=>x.parent.remove(x.o));record({scene:true,kind:'delete',items});models=models.filter(x=>x.o.parent);sel=[];ui()}
function frame(){if(!sel.length)return;const b=new T.Box3();sel.forEach(o=>b.expandByObject(o));const c=b.getCenter(new T.Vector3()),r=b.getSize(new T.Vector3()).length()||2;oc.target.copy(c);cam.position.copy(c).add(cam.position.clone().sub(oc.target).normalize().multiplyScalar(r*1.6))}
const KM={q:'select',w:'translate',g:'translate',e:'rotate',r:'rotate',s:'scale',v:'face',b:'paint'};
addEventListener('keydown',e=>{const tag=e.target?.tagName;if((tag==='INPUT'&&e.target.type!=='checkbox')||tag==='TEXTAREA'||e.target?.isContentEditable)return;const k=e.key.toLowerCase();
 if(e.ctrlKey&&k==='z'){e.preventDefault();return e.shiftKey?redo():undo()}if(e.ctrlKey&&k==='y'){e.preventDefault();return redo()}if(e.ctrlKey&&k==='c'){if(sel.length){e.preventDefault();copySelection()}return}if(e.ctrlKey&&k==='v'){if(clipboard.length){e.preventDefault();pasteSelection()}return}if(e.ctrlKey&&k==='x'){if(sel.length){e.preventDefault();copySelection();del()}return}if(k==='escape'){$('#action-menu').hidden=true;return}if(k==='p'){const r=$('#action-menu');r.hidden=!r.hidden;return}if(k==='f2'&&sel.length)return rename(sel[sel.length-1]);if(k==='u')toggleUV();if(KM[k])setMode(KM[k]);if(k==='f')frame();if(e.key==='Delete')del()});
// ---- loading
const fit=o=>{const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),m=Math.max(s.x,s.y,s.z)||1;o.scale.multiplyScalar(3/m);b.setFromObject(o);o.position.y-=b.min.y;meshes(o).forEach(x=>x.castShadow=x.receiveShadow=true)};
function modelLoadingManager(src){
 const manager=new T.LoadingManager();if(!src)return manager;
 const root=path.dirname(src),index=new Map();let visited=0;
 const addFile=f=>{const key=path.basename(f).toLowerCase();let a=index.get(key);if(!a)index.set(key,a=[]);a.push(f)};
 const scan=(dir,depth=0)=>{if(depth>6||visited>50000)return;let entries;try{entries=fs.readdirSync(dir,{withFileTypes:true})}catch(e){return}
  entries.sort((a,b)=>a.name.localeCompare(b.name));
  entries.filter(e=>e.isFile()&&/\.(png|jpe?g|bmp|tif|tiff|webp)$/i.test(e.name)).forEach(e=>{visited++;addFile(path.join(dir,e.name))});
  entries.filter(e=>e.isDirectory()&&!e.name.startsWith('.')&&!['node_modules','$RECYCLE.BIN','System Volume Information'].includes(e.name)).forEach(e=>scan(path.join(dir,e.name),depth+1));
 };
 const roots=[...new Set([root,adir].filter(Boolean))];roots.forEach(dir=>scan(dir));
 manager.setURLModifier(url=>{try{const u=new URL(url);if(u.protocol==='file:'){const p=fileURLToPath(u);if(fs.existsSync(p))return url;const hits=index.get(path.basename(p).toLowerCase());if(hits&&hits.length)return pathToFileURL(hits[0]).href}}catch(e){}return url});
 return manager;
}
async function loadBuf(name,buf,src){models=models.filter(x=>{if(x.def)world.remove(x.o);return!x.def});
 const ext=name.split('.').pop().toLowerCase(),ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);let o;
 const resourcePath=src?pathToFileURL(path.dirname(src)+path.sep).href:'',manager=modelLoadingManager(src);
 if(ext==='obj')o=new OBJLoader(manager).parse(buf.toString());else if(ext==='fbx')o=new FBXLoader(manager).parse(ab,resourcePath);
 else o=await new Promise((ok,no)=>new GLTFLoader(manager).parse(ext==='gltf'?buf.toString():ab,resourcePath,g=>ok(g.scene),no));
 const importedMeshes=meshes(o);if(!importedMeshes.length)throw new Error('Файл не содержит отображаемых Mesh-объектов. Проверьте формат и экспорт модели.');
 if(ext==='fbx')importedMeshes.forEach(m=>{if(m.geometry&&!m.geometry.attributes.normal)m.geometry.computeVertexNormals();const mats=Array.isArray(m.material)?m.material:[m.material];mats.forEach(mat=>{if(mat&&mat.isMaterial){mat.side=T.DoubleSide;mat.needsUpdate=true}});if(m.geometry){m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere()}});
 o.name=name;fit(o);world.add(o);models.push({o,path:src});ui();return o}
function blendToGlb(p){const{execFileSync}=require('child_process'),out=path.join(require('os').tmpdir(),'ts_'+Date.now()+'.glb');let exe='blender';const base='C:\\Program Files\\Blender Foundation';
 try{exe=path.join(base,fs.readdirSync(base).sort().pop(),'blender.exe')}catch(e){}
 execFileSync(exe,['-b',p,'--python-expr',`import bpy;bpy.ops.export_scene.gltf(filepath=r'${out}',export_format='GLB')`],{timeout:180000});return out}
async function loadPath(p){try{const n=path.basename(p);if(/\.blend$/i.test(n)){const g=blendToGlb(p);return await loadBuf(n+'.glb',fs.readFileSync(g),p)}return await loadBuf(n,fs.readFileSync(p),p)}
 catch(e){alert('Load error: '+e.message+(/blend/i.test(p)?'\n(.blend needs Blender installed)':''))}}
$('#of').onchange=async e=>{for(const f of e.target.files){if(f.path)await loadPath(f.path)}e.target.value=''};
// VEXORA_DROP_HANDLERS: allow importing model files by dropping them into the viewport.
['dragenter','dragover'].forEach(n=>vp.addEventListener(n,e=>{e.preventDefault();e.stopPropagation();vp.classList.add('drop-active')}));
['dragleave','drop'].forEach(n=>vp.addEventListener(n,e=>{e.preventDefault();e.stopPropagation();vp.classList.remove('drop-active')}));
vp.addEventListener('drop',async e=>{for(const f of e.dataTransfer.files){const p=f.path;if(p&&/\\.(obj|fbx|glb|gltf|blend)$/i.test(p))await loadPath(p)}});
// ---- assets
let adir=null,assetRoot=null,activeProject=null;
function assetFiles(dir){try{return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))}catch(e){return[]}}
function ls(){
 const box=$('#assets');box.innerHTML='';
 const bar=document.createElement('div');bar.style.cssText='grid-column:1/-1;display:flex;align-items:center;gap:6px;min-width:0;margin-bottom:4px';
 const crumb=document.createElement('span');crumb.style.cssText='color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1';crumb.textContent=assetRoot&&adir?path.relative(assetRoot,adir)||'Assets':'No project Assets folder';
 const up=document.createElement('button');up.innerHTML=ic('up');up.title='Up one folder';up.setAttribute('aria-label','Up one folder');up.disabled=!adir||!assetRoot||path.resolve(adir)===path.resolve(assetRoot);up.onclick=()=>{if(up.disabled)return;const p=path.dirname(adir);if(p===assetRoot||p.startsWith(assetRoot+path.sep))adir=p;ls()};
 const home=document.createElement('button');home.textContent='Assets';home.title='Assets root';home.onclick=()=>{adir=assetRoot;ls()};const refresh=document.createElement('button');refresh.innerHTML=ic('refresh');refresh.title='Refresh assets';refresh.setAttribute('aria-label','Refresh assets');refresh.onclick=()=>{assetPreviewCache.clear();previewCount=0;ls()};bar.append(crumb,up,home,refresh);box.appendChild(bar);
 if(!adir||!fs.existsSync(adir)){const e=document.createElement('div');e.style.cssText='grid-column:1/-1;color:var(--mu);padding:12px';e.textContent='Project Assets folder is unavailable.';box.appendChild(e);return}
 const entries=assetFiles(adir);
 if(!entries.length){const e=document.createElement('div');e.style.cssText='grid-column:1/-1;border:1px dashed var(--line);border-radius:8px;padding:18px;text-align:center;color:var(--mu)';e.innerHTML='<div style="font-size:22px;margin-bottom:6px">▱</div><b>This folder is empty</b><div style="margin-top:4px">Add models, textures or other resources to this folder.</div>';box.appendChild(e);return}
 entries.forEach(entry=>{
  const p=path.join(adir,entry.name),ext=path.extname(entry.name).toLowerCase();
  if(entry.isDirectory()){const count=assetFiles(p).length,d=document.createElement('button');d.className='asset-card';const thumb=document.createElement('div');thumb.className='asset-thumb';thumb.innerHTML='<span style="font-size:28px">▰</span><small>FOLDER</small>';const name=document.createElement('span');name.className='asset-name';name.textContent=entry.name;const meta=document.createElement('small');meta.style.color='var(--mu)';meta.textContent=count?count+' item(s)':'Empty folder';d.append(thumb,name,meta);d.title=p;d.onclick=()=>{adir=p;ls()};box.appendChild(d);return}
  const mo=['.obj','.fbx','.glb','.gltf','.blend'].includes(ext),im=['.png','.jpg','.jpeg','.webp','.bmp','.tif','.tiff'].includes(ext);if(!mo&&!im)return;
  const d=document.createElement('button');d.className='asset-card';const thumb=document.createElement('div');thumb.className='asset-thumb';
  if(im){const img=document.createElement('img');img.src=pathToFileURL(p).href;img.onerror=()=>{thumb.textContent='IMG'};thumb.appendChild(img)}
  else if(ext==='.blend'){thumb.innerHTML='<span>BLEND</span><small>3D</small>'}
  else{const img=document.createElement('img');img.alt='3D preview';img.className='model-preview';img.onerror=()=>{img.remove();const fallback=document.createElement('span');fallback.textContent='3D';thumb.appendChild(fallback)};thumb.appendChild(img);const badge=document.createElement('small');badge.textContent=ext.slice(1).toUpperCase();thumb.appendChild(badge);renderAssetPreview(p,img)}
  const name=document.createElement('span');name.className='asset-name';name.textContent=entry.name;d.append(thumb,name);d.title=p;d.onclick=()=>mo?loadPath(p):loadImg(URL.createObjectURL(new Blob([fs.readFileSync(p)]))).then(i=>applyImg(i,$('#ch').value));box.appendChild(d);
 });
}
$('#odir').onclick=async()=>{if(activeProject){adir=assetRoot;ls();return}const d=await ipcRenderer.invoke('pick-dir');if(d){adir=d;assetRoot=d;ls()}};
// VEXORA_ASSET_DROP: copy files and folders from the OS into the current Assets folder.
const assetPanel=$('#assets');
function uniqueAssetDestination(name){const ext=path.extname(name),base=path.basename(name,ext);let out=path.join(adir,name),n=1;while(fs.existsSync(out)){out=path.join(adir,base+' ('+(n++)+')'+ext)}return out}
['dragenter','dragover'].forEach(type=>assetPanel.addEventListener(type,e=>{e.preventDefault();e.stopPropagation();assetPanel.classList.add('asset-drop-active')}));
['dragleave','drop'].forEach(type=>assetPanel.addEventListener(type,e=>{e.preventDefault();e.stopPropagation();assetPanel.classList.remove('asset-drop-active')}));
assetPanel.addEventListener('drop',e=>{if(!adir||!assetRoot)return;const rel=path.relative(assetRoot,adir);if(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))return;let copied=0;for(const file of e.dataTransfer.files){const src=file.path;if(!src||!fs.existsSync(src))continue;try{const stat=fs.statSync(src),dest=uniqueAssetDestination(path.basename(src));if(path.resolve(src)===path.resolve(dest))continue;if(stat.isDirectory()){if(path.resolve(src)===path.resolve(adir)||path.resolve(adir).startsWith(path.resolve(src)+path.sep))continue;fs.cpSync(src,dest,{recursive:true,errorOnExist:true,force:false})}else fs.copyFileSync(src,dest,fs.constants.COPYFILE_EXCL);copied++}catch(err){console.warn('Asset copy skipped:',src,err.message)}}assetPreviewCache.clear();previewCount=0;ls();if(copied)console.info('VEXORA: imported '+copied+' asset item(s).')});

const assetPreviewCache=new Map();let previewRenderer=null,previewQueue=Promise.resolve(),previewCount=0;
function renderAssetPreview(p,img){if(assetPreviewCache.has(p)){img.src=assetPreviewCache.get(p);return}if(previewCount++>32)return;previewQueue=previewQueue.then(async()=>{try{const ext=path.extname(p).toLowerCase();if(ext==='.blend')return;const buf=fs.readFileSync(p),ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),manager=new T.LoadingManager(),resourcePath=pathToFileURL(path.dirname(p)+path.sep).href;let o;
 if(ext==='.obj')o=new OBJLoader(manager).parse(buf.toString());else if(ext==='.fbx')o=new FBXLoader(manager).parse(ab,resourcePath);else if(ext==='.gltf'||ext==='.glb')o=await new Promise((ok,no)=>new GLTFLoader(manager).parse(ext==='.gltf'?buf.toString():ab,resourcePath,g=>ok(g.scene),no));else return;
 if(!o)return;if(!previewRenderer){previewRenderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});previewRenderer.setPixelRatio(1);previewRenderer.setSize(128,88,false);previewRenderer.setClearColor(0x20242b,0);previewRenderer.toneMapping=T.ACESFilmicToneMapping}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,128/88,.01,1000);scene.add(new T.HemisphereLight(0xffffff,0x39404a,2));const key=new T.DirectionalLight(0xffffff,2.5);key.position.set(3,5,4);scene.add(key);o.traverse(x=>{if(x.isMesh){x.castShadow=false;x.receiveShadow=false;const mats=Array.isArray(x.material)?x.material:[x.material];mats.forEach(m=>{if(m&&m.isMaterial){m.side=T.DoubleSide;m.needsUpdate=true}})}});let box=new T.Box3().setFromObject(o),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),max=Math.max(size.x,size.y,size.z)||1,scale=1.65/max;o.position.sub(center);o.scale.multiplyScalar(scale);scene.add(o);camera.position.set(2.7,1.8,3.2).normalize().multiplyScalar(3.4);camera.lookAt(0,0,0);previewRenderer.render(scene,camera);const url=previewRenderer.domElement.toDataURL('image/png');assetPreviewCache.set(p,url);img.src=url;scene.remove(o);o.traverse(x=>{if(x.isMesh){x.geometry?.dispose();(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>m?.dispose?.())}})}catch(e){img.parentElement?.classList.add('preview-failed')}}).catch(()=>{})}
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
function applyImg(src,ch){sel.flatMap(o=>meshes(o)).forEach(m=>{const L=ensure(m);if(!L||!snap(m))return;const l=L.layers[L.a],c=ch==='mask'?(l.mask||(l.mask=mk('#fff'))):l.c[ch],g=c.getContext('2d');g.clearRect(0,0,S,S);g.drawImage(src,0,0,S,S);
 if(ch==='mask'){const d=g.getImageData(0,0,S,S),a=d.data;for(let i=0;i<a.length;i+=4){a[i+3]=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)*a[i+3]/255;a[i]=a[i+1]=a[i+2]=255}g.putImageData(d,0,0)}compose(m,ch==='mask'?CH:[ch])});lui()}
$('#imp').onclick=()=>$('#impf').click();
$('#impf').onchange=async e=>{const f=e.target.files[0];if(f)applyImg(await loadImg(URL.createObjectURL(f)),$('#ch').value);e.target.value=''};
// ---- painting
const U=[],Rd=[];function record(entry){Rd.length=0;U.push(entry);if(U.length>100)U.shift()}
function target(m){const l=al(m),ch=$('#ch').value;return ch==='mask'?l.mask:l.c[ch]}
function snap(m){const c=target(m);if(!c){alert('This layer has no mask: press + Mask');return false}record({m,c,s:m.userData.slot||0,ch:$('#ch').value,d:c.getContext('2d').getImageData(0,0,S,S)});return true}
function snapMany(m,channels){const L=ensure(m);if(!L)return false;const items=channels.map(ch=>{const c=L.layers[0].c[ch];return{m,c,ch,s:m.userData.slot||0,d:c.getContext('2d').getImageData(0,0,S,S)}});record({multi:true,items});return true}
function swap(a,b){const u=a.pop();if(!u)return;if(u.scene){const undoing=a===U;const addAt=x=>{x.parent.add(x.o);x.parent.children.splice(x.parent.children.indexOf(x.o),1);x.parent.children.splice(Math.max(0,Math.min(x.index,x.parent.children.length)),0,x.o)};if(u.kind==='delete'){u.items.forEach(x=>{if(undoing){addAt(x);if(x.model&&!models.some(m=>m.o===x.o))models.push(x.model)}else{x.parent.remove(x.o);models=models.filter(m=>m.o!==x.o)}})}else if(u.kind==='add'){if(undoing){u.parent.remove(u.o);models=models.filter(m=>m.o!==u.o)}else{addAt(u);if(u.model&&!models.some(m=>m.o===u.o))models.push(u.model)}}else if(u.kind==='transform'){const v=undoing?u.b:u.a;u.o.position.fromArray(v.p);u.o.rotation.fromArray(v.r);u.o.scale.fromArray(v.s);u.o.updateMatrixWorld(true)}else if(u.kind==='layerState'){restoreLayerSnapshot(u.m,u.L,undoing?u.before:u.after)}else if(u.kind==='rename'){u.o.name=undoing?u.before:u.after}else if(u.kind==='separate'){if(undoing){u.original.geometry=u.before;u.parent.remove(u.created)}else{u.original.geometry=u.after;addAtParent(u.parent,u.created,u.index+1)}}ui();b.push(u);return}if(u.multi){const items=[];u.items.forEach(x=>{const g=x.c.getContext('2d');items.push({...x,d:g.getImageData(0,0,S,S)});g.putImageData(x.d,0,0);compose(x.m,[x.ch])});b.push({multi:true,items});lui();return}if(u.uv){const A=u.m.geometry.attributes.uv;b.push({...u,d:A.array.slice()});A.array.set(u.d);A.needsUpdate=true;u.m.userData.wp=null;if(FS.m===u.m)facesUpdate();return}const g=u.c.getContext('2d');b.push({...u,d:g.getImageData(0,0,S,S)});g.putImageData(u.d,0,0);u.m.userData.slot=u.s;u.m.userData.L=u.m.userData.Ls[u.s];compose(u.m,u.ch==='mask'?CH:[u.ch]);lui()}
function undo(){swap(U,Rd)}function redo(){swap(Rd,U)}
function layerSnapshot(L){return{layers:L.layers.map(l=>({...l,c:l.c,mask:l.mask})),a:L.a}}
function restoreLayerSnapshot(m,L,s){L.layers=s.layers.map(l=>({...l}));L.a=Math.max(0,Math.min(s.a,L.layers.length-1));m.userData.L=L;compose(m);lui()}
function recordLayerChange(m,L,before){record({scene:true,kind:'layerState',m,L,before,after:layerSnapshot(L)})}
let clipboard=[];function cloneForClipboard(src){const o=src.clone(true),skip=[];o.traverse(x=>{if(x.userData?.skip){skip.push(x);return}if(x.isMesh){x.geometry=x.geometry.clone();x.material=Array.isArray(x.material)?x.material.map(m=>m.clone()):x.material.clone();x.userData={...x.userData};delete x.userData.L;delete x.userData.Ls;delete x.userData.wp}});skip.forEach(x=>x.parent&&x.parent.remove(x));return o}
function copySelection(){clipboard=sel.map(cloneForClipboard)}function pasteSelection(){if(!clipboard.length)return;const made=clipboard.map(src=>{const o=cloneForClipboard(src);o.position.x+=.25;o.position.z+=.25;world.add(o);record({scene:true,kind:'add',o,parent:world,index:world.children.indexOf(o)});return o});select(made[0]);if(made.length>1)made.slice(1).forEach(o=>select(o,true));}
function addAtParent(parent,o,index){parent.add(o);parent.children.splice(parent.children.indexOf(o),1);parent.children.splice(Math.max(0,Math.min(index,parent.children.length)),0,o)}
function separateSelectedFaces(){const m=FS.m;if(!m||FS.m!==cm()||!FS.set.size)return;const src=m.geometry,attrs=src.attributes,idx=src.index,faceCount=(idx?idx.count:attrs.position.count)/3,chosen=[...FS.set].filter(i=>i>=0&&i<faceCount).sort((a,b)=>a-b);if(!chosen.length)return;const selected=new Set(chosen),materialFor=f=>{const g=src.groups.find(x=>f*3>=x.start&&f*3<x.start+x.count);return g?.materialIndex||0};
 const build=list=>{const g=new T.BufferGeometry(),out={};Object.keys(attrs).forEach(k=>out[k]=[]);const groups=[];let lastMat=-1,start=0;list.forEach((f,n)=>{const mi=materialFor(f);if(mi!==lastMat){if(n)groups.push({start,count:n*3-start,materialIndex:lastMat});lastMat=mi;start=n*3}for(let k=0;k<3;k++){const vi=idx?idx.getX(f*3+k):f*3+k;Object.keys(attrs).forEach(key=>{const a=attrs[key];for(let z=0;z<a.itemSize;z++)out[key].push(a.array[vi*a.itemSize+z])})}});if(list.length)groups.push({start,count:list.length*3-start,materialIndex:lastMat});Object.keys(out).forEach(k=>{const a=attrs[k];g.setAttribute(k,new T.BufferAttribute(new a.array.constructor(out[k]),a.itemSize,a.normalized))});groups.forEach(x=>g.addGroup(x.start,x.count,x.materialIndex));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g};
 const before=src,after=build(Array.from({length:faceCount},(_,i)=>i).filter(i=>!selected.has(i))),part=build(chosen),created=m.clone(false);created.geometry=part;created.name=(m.name||'Mesh')+'_Separated';created.userData={};const parent=m.parent,index=parent.children.indexOf(m);m.geometry=after;addAtParent(parent,created,index+1);record({scene:true,kind:'separate',original:m,created,parent,before,after,index});FS.set.clear();facesUpdate();select(created);}
$('#action-separate').onclick=()=>{$('#action-menu').hidden=true;separateSelectedFaces()};$('#action-menu-close').onclick=()=>$('#action-menu').hidden=true;
const ch_=()=>$('#ch').value,ers=()=>$('#erase').checked!==(ch_()==='mask'&&+$('#val').value<.5);
function color(){const c=ch_();if(c==='albedo')return $('#col').value;if(c==='mask')return'#fff';const v=Math.round($('#val').value*255);return`rgb(${v},${v},${v})`}
function fade(c){if(/^#[0-9a-f]{3,8}$/i.test(c)){let h=c.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');if(h.length===4)h=h.slice(0,3).split('').map(x=>x+x).join('');if(h.length>=6){const n=h.slice(0,6);return 'rgba('+parseInt(n.slice(0,2),16)+','+parseInt(n.slice(2,4),16)+','+parseInt(n.slice(4,6),16)+',0)'}}const m=/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(c);return m?'rgba('+m[1]+','+m[2]+','+m[3]+',0)':'rgba(255,255,255,0)'}
function brushShape(g,r,h,col){const shape=$('#shape').value;g.fillStyle=col;if(shape==='sq'){g.fillRect(-r,-r,2*r,2*r);return}if(shape==='spray'||shape==='dots'||shape==='chalk'){const n=shape==='spray'?Math.max(28,r*2):shape==='dots'?Math.max(12,r):Math.max(45,r*3);const baseAlpha=g.globalAlpha;for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*r,s=shape==='chalk'?Math.random()*2.2+1:Math.random()*1.8+.6;g.globalAlpha=baseAlpha*(.55+Math.random()*.4);g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,s,0,Math.PI*2);g.fill()}return}if(shape==='star'){for(let i=0;i<18;i++){const a=i*Math.PI/9,d=r*(.25+Math.random()*.7);g.fillRect(Math.cos(a)*d,Math.sin(a)*d,Math.max(1,r*.035),Math.max(1,r*.035))}return}if(shape==='line'){g.lineWidth=Math.max(1,r*.22);g.lineCap='round';g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.strokeStyle=col;g.stroke();return}const gr=g.createRadialGradient(0,0,r*h,0,0,r);gr.addColorStop(0,col);gr.addColorStop(1,fade(col));g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill()}
function mirPos(x,y,a){const k=$('#mir').value,P=[[x,y,a]];if(k==='uvx'||k==='uvxy')P.push([S-x,y,-a]);if(k==='uvy'||k==='uvxy')P.push([x,S-y,-a]);if(k==='uvxy')P.push([S-x,S-y,a]);return P}
function stamp(m,x,y){const g=target(m).getContext('2d'),r=+$('#size').value,h=+$('#hard').value,col=color(),as=+$('#asp').value;g.save();
 if($('#lim').checked&&FS.m===m&&FS.path)g.clip(FS.path);g.globalCompositeOperation=ers()?'destination-out':'source-over';g.globalAlpha=+$('#alpha').value;
 mirPos(x,y,+$('#ang2').value*Math.PI/180).forEach(([px,py,an])=>{g.save();g.translate(px,py);g.rotate(an);g.scale(1,as);brushShape(g,r,h,col);g.restore()});
 g.restore();compose(m,ch_()==='mask'?CH:[ch_()])}
let painting=false,last=null,downXY=null,downAxis=false;
function paintAt(h){const m=h.object,s=h.face.materialIndex||0;if(Array.isArray(m.material)&&s!==(m.userData.slot||0)){if(!ensure(m,s)||!snap(m))return;last=null;lui()}if(!last)lastM=null;paintXY(m,h.uv.x*S,(1-h.uv.y)*S);if($('#m3').checked){const r=mirHit(h);if(r)paintXY(m,r.uv.x*S,(1-r.uv.y)*S,1)}}
let lastM=null;
function paintXY(m,x,y,mr){let l=mr?lastM:last;if(l&&l.m===m){const dx=x-l.x,dy=y-l.y,d=Math.hypot(dx,dy),st=Math.max(2,+$('#size').value*.25);if(d<S/4)for(let i=st;i<d;i+=st)stamp(m,l.x+dx*i/d,l.y+dy*i/d)}stamp(m,x,y);l={m,x,y};if(mr)lastM=l;else last=l}
function mirHit(h){const m=h.object,p=m.worldToLocal(h.point.clone());p.x=-p.x;const n=h.face.normal.clone();n.x=-n.x;const wp=m.localToWorld(p),wn=n.transformDirection(m.matrixWorld);ray.set(wp.clone().addScaledVector(wn,.5),wn.clone().negate());const r=ray.intersectObject(m,false)[0];return r&&r.uv?r:null}
$('#fill').onclick=()=>{const m=FS.m;if(!m||!FS.path)return alert('Select faces first (Face mode, V)');if(!ensure(m)||!snap(m))return;const g=target(m).getContext('2d');g.save();g.clip(FS.path);g.globalCompositeOperation=ers()?'destination-out':'source-over';g.globalAlpha=+$('#alpha').value;g.fillStyle=color();g.fillRect(0,0,S,S);g.restore();compose(m,ch_()==='mask'?CH:[ch_()])};
const ray=new T.Raycaster(),nd=new T.Vector2(),dom=R.domElement;
function hit(e){const r=dom.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(nd,cam);return ray.intersectObjects(world.children,true).find(h=>h.object.isMesh)}
dom.addEventListener('pointerdown',e=>{if(e.button!==0)return;downXY=[e.clientX,e.clientY];downAxis=!!tc.axis;
 if(mode==='paint'){const h=hit(e);if(h&&ensure(h.object,h.face.materialIndex||0)&&snap(h.object)){painting=true;oc.enabled=false;last=null;paintAt(h)}}},true);
dom.addEventListener('pointermove',e=>{if(!painting)return;const h=hit(e);if(h&&h.object===last?.m)paintAt(h)});
addEventListener('pointerup',e=>{if(painting){painting=false;oc.enabled=true;last=null;return}
 if(!downXY||downAxis||mode==='paint'||e.target!==dom){downXY=null;return}
 if(Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])<4){const h=hit(e);if(mode==='face'){if(h){select(h.object);pickFace(h,e.shiftKey)}else{FS.set.clear();facesUpdate()}}else select(h?h.object:null,e.shiftKey)}downXY=null});
// ---- procedural PBR decal library (UV-space, exported with material maps)
const decalDefs=[
 ['Weld bead','weld','#aeb8c4',.82,.38,.78],['Brushed scratches','scratch','#a8adb5',.72,.62,.34],['Rust patch','rust','#9b542b',.08,.88,.68],['Hazard stripe','hazard','#f2bd32',.18,.72,.48],['Warning label','label','#e8d9a8',.12,.78,.22],['Rivets','rivets','#8d969f',.9,.3,.72],['Vent grille','grille','#59616a',.82,.42,.3],['Paint chips','chips','#b8c0c8',.65,.58,.52],['Emission strip','emissive','#8deaff',.25,.45,.12],['Cracked coating','crack','#b6b8bb',.35,.76,.58]
];
function drawDecal(ctx,type,color){
 const g=ctx;g.save();g.translate(S/2,S/2);
 if(type==='weld'){g.lineCap='round';for(let i=-5;i<=5;i++){g.strokeStyle=i%2?'#e1e7ed':'#727d89';g.lineWidth=i===0?22:5;g.beginPath();g.moveTo(-210,i*3+Math.sin(i)*4);g.bezierCurveTo(-90,i*3-18,90,i*3+18,210,i*3);g.stroke()}g.strokeStyle='#d5dce3';g.lineWidth=5;g.beginPath();g.moveTo(-205,-5);g.lineTo(205,-5);g.stroke()}
 else if(type==='scratch'){g.strokeStyle=color;for(let i=0;i<38;i++){g.globalAlpha=.25+(i%5)*.12;g.lineWidth=1+i%3;g.beginPath();let x=-220+(i*37)%440,y=-85+(i*23)%170;g.moveTo(x,y);g.lineTo(x+35+(i%4)*18,y-8+(i%3)*7);g.stroke()}}
 else if(type==='rust'){let gr=g.createRadialGradient(0,0,10,0,0,180);gr.addColorStop(0,'#a85b2e');gr.addColorStop(.65,'#75452f');gr.addColorStop(1,'rgba(90,45,20,0)');g.fillStyle=gr;g.beginPath();g.ellipse(0,0,210,125,0,0,Math.PI*2);g.fill();for(let i=0;i<100;i++){g.fillStyle=i%2?'#c17a3e':'#553b2d';g.globalAlpha=.3;g.beginPath();g.arc(Math.sin(i*9)*170,Math.cos(i*13)*90,2+i%8,0,7);g.fill()}}
 else if(type==='hazard'||type==='label'){g.fillStyle=type==='hazard'?'#f2bd32':'#d8d1b7';g.fillRect(-220,-72,440,144);g.save();g.beginPath();g.rect(-220,-72,440,144);g.clip();if(type==='hazard'){g.fillStyle='#24282e';for(let x=-260;x<300;x+=64){g.beginPath();g.moveTo(x,-72);g.lineTo(x+38,-72);g.lineTo(x-70,72);g.lineTo(x-108,72);g.fill()}}else{g.fillStyle='#252a31';g.font='bold 54px sans-serif';g.textAlign='center';g.fillText('WARNING',0,18);g.font='20px sans-serif';g.fillText('VEXORA  •  INDUSTRIAL',0,48)}g.restore()}
 else if(type==='rivets'){for(let x=-180;x<=180;x+=90)for(let y=-55;y<=55;y+=110){g.fillStyle='#555e68';g.beginPath();g.arc(x+3,y+4,22,0,7);g.fill();let gr=g.createRadialGradient(x-7,y-8,2,x,y,23);gr.addColorStop(0,'#f1f3f5');gr.addColorStop(.45,'#9da7b2');gr.addColorStop(1,'#414953');g.fillStyle=gr;g.beginPath();g.arc(x,y,20,0,7);g.fill();g.strokeStyle='#424a54';g.lineWidth=3;g.beginPath();g.moveTo(x-8,y);g.lineTo(x+8,y);g.stroke()}}
 else if(type==='grille'){g.fillStyle='#454c55';g.fillRect(-220,-85,440,170);g.strokeStyle='#aab2bc';g.lineWidth=7;for(let x=-210;x<=210;x+=28){g.beginPath();g.moveTo(x,-80);g.lineTo(x,80);g.stroke()}g.strokeRect(-220,-85,440,170)}
 else if(type==='chips'||type==='crack'){g.strokeStyle=type==='crack'?'#343a42':color;g.fillStyle=type==='crack'?'#747b84':color;for(let i=0;i<45;i++){let x=Math.sin(i*12.3)*200,y=Math.cos(i*7.7)*95;g.globalAlpha=.45+(i%4)*.12;g.beginPath();if(type==='crack'){g.moveTo(x,y);g.lineTo(x+18,y-22);g.lineTo(x+8,y-42);g.lineTo(x+35,y-65);g.lineWidth=3;g.stroke()}else{g.ellipse(x,y,5+i%14,3+i%7,i,0,7);g.fill()}}}
 else if(type==='emissive'){g.shadowColor=color;g.shadowBlur=28;g.fillStyle=color;g.fillRect(-215,-13,430,26);g.shadowBlur=0;g.fillRect(-215,-4,430,8)}
 g.restore();
}
function renderDecalLibrary(){const box=$('#decals');box.innerHTML='';decalDefs.forEach(([name,type,col,metal,rough,height])=>{const b=document.createElement('button');b.className='asset-card';const cv=document.createElement('canvas');cv.width=128;cv.height=72;cv.style.cssText='width:100%;height:64px;background:#252a31;border-radius:6px';const cg=cv.getContext('2d');cg.save();cg.scale(.14,.14);cg.translate(0,0);drawDecal(cg,type,col);cg.restore();const label=document.createElement('span');label.className='asset-name';label.textContent=name;b.append(cv,label);b.onclick=()=>applyDecal(type,name,col,metal,rough,height);box.append(b)})}
function applyDecal(type,name,col,metal,rough,height){
 const m=cm();if(!m)return alert('Select a mesh and material slot first.');const L=ensure(m);if(!L)return;if(!snapMany(m,['albedo','metal','rough','height','emis']))return;
 const layer=newLayer('Decal · '+name,0);L.layers.push(layer);L.a=L.layers.length-1;
 const paint=(ch,fn)=>{const g=layer.c[ch].getContext('2d');g.save();fn(g);g.restore()};
 paint('albedo',g=>drawDecal(g,type,col));
 ['metal','rough','height'].forEach(ch=>paint(ch,g=>{const v=ch==='metal'?metal:ch==='rough'?rough:height;g.fillStyle='rgb('+Math.round(v*255)+','+Math.round(v*255)+','+Math.round(v*255)+')';g.fillRect(0,0,S,S);g.globalCompositeOperation='destination-in';const mask=mk();drawDecal(mask.getContext('2d'),type,'#fff');g.drawImage(mask,0,0)}));
 if(type==='emissive')paint('emis',g=>drawDecal(g,type,col));
 recordLayerChange(m,L,{layers:L.layers.slice(0,-1).map(l=>({...l})),a:L.a-1});compose(m);ui();lui();
}
$('#lib-mats').onclick=()=>{$('#mats').hidden=false;$('#decals').hidden=true;$('#lib-mats').classList.add('on');$('#lib-decals').classList.remove('on')};
$('#lib-decals').onclick=()=>{$('#mats').hidden=true;$('#decals').hidden=false;$('#lib-decals').classList.add('on');$('#lib-mats').classList.remove('on');renderDecalLibrary()};
\n// ---- presets & generators
function fillBase(m,k,v){const g=m.userData.L.layers[0].c[k].getContext('2d');g.fillStyle=v;g.fillRect(0,0,S,S)}
const card=(n,sw,fn)=>{const d=document.createElement('div');d.className='card';d.innerHTML=`<div style="height:30px;border-radius:6px;background:${sw};margin-bottom:6px"></div>${n}`;d.onclick=fn;$('#pre').appendChild(d)};
const brushPresets=[['Soft','rd',.12,.8],['Hard','rd',.9,1],['Square','sq',1,1],['Spray','spray',.4,.8],['Dots','dots',.7,.9],['Chalk','chalk',.35,.8],['Star','star',1,.9],['Line','line',1,1]];brushPresets.forEach(([n,shape,hard,alpha])=>{const b=document.createElement('button');b.className='brush-preset';b.innerHTML=`<canvas width="64" height="42"></canvas><span>${n}</span>`;const g=b.querySelector('canvas').getContext('2d');g.fillStyle='#20242b';g.fillRect(0,0,64,42);g.save();g.translate(32,21);g.fillStyle='#dce7ff';if(shape==='spray'||shape==='dots'||shape==='chalk'){for(let i=0;i<55;i++){const a=i*2.399,d=(i%11)*1.5;g.globalAlpha=.35+(i%5)*.12;g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,shape==='chalk'?1.5:1.2,0,7);g.fill()}}else if(shape==='sq')g.fillRect(-15,-10,30,20);else if(shape==='line'){g.lineWidth=5;g.beginPath();g.moveTo(-22,0);g.lineTo(22,0);g.strokeStyle='#dce7ff';g.stroke()}else if(shape==='star'){for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillRect(Math.cos(a)*13,Math.sin(a)*13,2,2)}}else{const gr=g.createRadialGradient(0,0,2,0,0,19);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,19,0,7);g.fill()}g.restore();b.onclick=()=>{$('#shape').value=shape;$('#hard').value=hard;$('#alpha').value=alpha;document.querySelectorAll('.brush-preset').forEach(x=>x.classList.toggle('on',x===b))};$('#brush-presets').appendChild(b)});
[['Gold','#ffcc55',1,.25],['Steel','#b8bcc4',1,.35],['Copper','#c46a3a',1,.3],['Plastic','#3a7bd5',0,.4],['Rubber','#1c1c1c',0,.9],['Wood','#8b5a2b',0,.7]].forEach(([n,c,mt,rg])=>card(n,c,()=>sel.flatMap(o=>meshes(o)).forEach(m=>{if(!ensure(m)||!snapMany(m,['albedo','metal','rough']))return;fillBase(m,'albedo',c);const a=Math.round(mt*255),b=Math.round(rg*255);fillBase(m,'metal',`rgb(${a},${a},${a})`);fillBase(m,'rough',`rgb(${b},${b},${b})`);compose(m);lui()})));
const GEN={Noise:()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=255}g.putImageData(d,0,0);const o=mk();o.getContext('2d').drawImage(c,0,0,S,S);return o},
 Checker:()=>{const o=mk('#fff'),g=o.getContext('2d');g.fillStyle='#000';for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)g.fillRect(i*128,j*128,128,128);return o},
 Bricks:()=>{const o=mk('#555'),g=o.getContext('2d');g.fillStyle='#fff';for(let r=0;r<16;r++)for(let c=-1;c<8;c++)g.fillRect(c*128+(r%2?64:0)+4,r*64+4,120,56);return o},
 Gradient:()=>{const o=mk(),g=o.getContext('2d'),gr=g.createLinearGradient(0,0,0,S);gr.addColorStop(0,'#000');gr.addColorStop(1,'#fff');g.fillStyle=gr;g.fillRect(0,0,S,S);return o}};
Object.keys(GEN).forEach(n=>card(n+' → channel','linear-gradient(90deg,#222,#ddd)',()=>applyImg(GEN[n](),ch_())));
// ---- project
const saveProjectTo=async p=>{
 const prj={models:models.map(x=>({path:x.path||null,def:!!x.def,p:x.o.position.toArray(),r:x.o.rotation.toArray().slice(0,3),s:x.o.scale.toArray()})),meshes:{}};
 prj.names=meshes(world).map(m=>m.name);meshes(world).forEach((m,i)=>{(m.userData.Ls||[]).forEach((L,s)=>{if(L)(prj.meshes[i]=prj.meshes[i]||{})[s]=L.layers.map(l=>({n:l.name,op:l.op,bl:l.bl,vis:l.vis,c:Object.fromEntries(CH.map(k=>[k,l.c[k].toDataURL()])),mask:l.mask&&l.mask.toDataURL()}))})});
 fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(prj));
};
$('#save').onclick=async()=>{const p=activeProject?.scenePath||await ipcRenderer.invoke('save-file');if(!p)return;await saveProjectTo(p);if(activeProject)await ipcRenderer.invoke('project:capture-preview')};
const loadProjectFrom=async p=>{const prj=JSON.parse(fs.readFileSync(p,'utf8'));
 world.clear();models=[];sel=[];FS.m=null;FS.set.clear();FS.ov=null;FS.path=null;
 for(const x of prj.models||[]){if(x.def)addDefault();else if(x.path)await loadPath(x.path);const o=models[models.length-1]?.o;if(o){o.position.fromArray(x.p||[0,0,0]);o.rotation.set(...(x.r||[0,0,0]));o.scale.fromArray(x.s||[1,1,1])}}
 const ms=meshes(world),ix=Object.keys(prj.meshes||{});
 ms.forEach((x,i)=>prj.names&&prj.names[i]&&(x.name=prj.names[i]));
 for(const i of ix){const m=ms[i];if(!m)continue;let P=prj.meshes[i];if(Array.isArray(P))P={0:P};
  for(const s of Object.keys(P)){const L=ensure(m,+s);if(!L)continue;L.layers=[];
   for(const d of P[s]){const l=newLayer(d.n);l.op=d.op;l.bl=d.bl;l.vis=d.vis;
    for(const k of CH){if(d.c[k])l.c[k].getContext('2d').drawImage(await loadImg(d.c[k]),0,0);else if(!L.layers.length){const g=l.c[k].getContext('2d');g.fillStyle=BASE[k];g.fillRect(0,0,S,S)}}
    if(d.mask){l.mask=mk();l.mask.getContext('2d').clearRect(0,0,S,S);l.mask.getContext('2d').drawImage(await loadImg(d.mask),0,0)}L.layers.push(l)}
   L.a=0;compose(m)}}
 ui()};
$('#load').onclick=async()=>{const p=await ipcRenderer.invoke('open-file');if(p)await loadProjectFrom(p)};
window.addEventListener('beforeunload',()=>{if(activeProject)try{const p=activeProject.scenePath;const prj={models:models.map(x=>({path:x.path||null,def:!!x.def,p:x.o.position.toArray(),r:x.o.rotation.toArray().slice(0,3),s:x.o.scale.toArray()})),meshes:{}};prj.names=meshes(world).map(m=>m.name);meshes(world).forEach((m,i)=>{(m.userData.Ls||[]).forEach((L,s)=>{if(L)(prj.meshes[i]=prj.meshes[i]||{})[s]=L.layers.map(l=>({n:l.name,op:l.op,bl:l.bl,vis:l.vis,c:Object.fromEntries(CH.map(k=>[k,l.c[k].toDataURL()])),mask:l.mask&&l.mask.toDataURL()}))})});fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(prj))}catch(e){console.error('Project autosave failed',e)}});
ipcRenderer.invoke('project:get-active').then(async p=>{if(!p)return;activeProject=p;assetRoot=p.assetsPath||path.join(p.path,'Assets');adir=assetRoot;ls();if(fs.existsSync(p.scenePath))await loadProjectFrom(p.scenePath)}).catch(e=>console.error('Project startup failed',e));
// ---- lighting / theme
const L_=(id,fn)=>$('#'+id).oninput=e=>fn(+e.target.value);
const eachMat=f=>meshes(world).forEach(m=>(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x&&x.isMeshStandardMaterial&&f(x)));
L_('bump',v=>eachMat(x=>x.bumpMap&&(x.bumpScale=v)));L_('aoi',v=>eachMat(x=>x.aoMap&&(x.aoMapIntensity=v)));
L_('sun',v=>sun.intensity=v);L_('amb',v=>amb.intensity=v);L_('env',v=>sc.environmentIntensity=v);L_('exp',v=>R.toneMappingExposure=v);
L_('ang',v=>{const a=v*Math.PI/180;sun.position.set(Math.cos(a)*8,8,Math.sin(a)*8)});sun.position.set(Math.cos(.7)*8,8,Math.sin(.7)*8);
document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{document.documentElement.dataset.theme=b.dataset.th;sc.background=new T.Color({dark:0x1d1f23,gray:0x3a3c40,light:0xcfd2d8}[b.dataset.th])});
// ---- Unity export
$('#exp2').onclick=async()=>{const ms=meshes(world).flatMap((m,mi)=>(m.userData.Ls||[]).map((L,s)=>L&&{m,L,s,mi}).filter(Boolean));if(!ms.length)return alert('Paint or apply a material first');
 const dir=await ipcRenderer.invoke('pick-dir');if(!dir)return;const out=path.join(dir,'VEXORA_Export');fs.mkdirSync(out,{recursive:true});const z=new JSZip(),meta=[];
 const put=(n,c)=>{const b=Buffer.from(c.toDataURL('image/png').split(',')[1],'base64');fs.writeFileSync(path.join(out,n),b);z.file(n,b)};
 ms.forEach(({m,L,s,mi})=>{const n=(m.name||'mesh').replace(/[^\w-]/g,'_')+'_'+mi+(s?'s'+s:''),f=L.fin;
  put(n+'_BaseMap.png',f.albedo);put(n+'_Metallic.png',f.metal);put(n+'_Roughness.png',f.rough);put(n+'_Emission.png',f.emis);put(n+'_Normal.png',f.normal);put(n+'_Occlusion.png',f.ao);put(n+'_Height.png',f.height);
  const pk=mk(),g=pk.getContext('2d'),a=f.metal.getContext('2d').getImageData(0,0,S,S),b=f.rough.getContext('2d').getImageData(0,0,S,S),o=g.createImageData(S,S);
  for(let k=0;k<o.data.length;k+=4){o.data[k]=a.data[k];o.data[k+3]=255-b.data[k+1]}g.putImageData(o,0,0);put(n+'_MetallicSmoothness.png',pk);
  meta.push({object:m.name,baseMap:n+'_BaseMap.png',metallicSmoothness:n+'_MetallicSmoothness.png',normalMap:n+'_Normal.png',emission:n+'_Emission.png',occlusion:n+'_Occlusion.png',height:n+'_Height.png',shader:'Universal Render Pipeline/Lit'})});
 const j=JSON.stringify(meta,null,2);fs.writeFileSync(path.join(out,'materials.json'),j);z.file('materials.json',j);
 fs.writeFileSync(path.join(dir,'VEXORA_Export.zip'),await z.generateAsync({type:'nodebuffer'}));
 alert('Exported folder + ZIP to '+dir+'\nUnity: Metallic Map = *_MetallicSmoothness (sRGB off), Normal = *_Normal (Texture Type: Normal map).')};
const uvp=$('#uvp'),uc=$('#uvc'),ug=uc.getContext('2d'),D=520,V={z:1,ox:0,oy:0};let um='paint',us='vert',ut='move',cur=null,pan=null;
const US={c:new Set(),km:null,drag:null,box:null,m:null};
function toggleUV(){uvp.hidden=!uvp.hidden}$('#uvx').onclick=toggleUV;
const tt=()=>D/2*(1-V.z),t2c=(x,y)=>[x*D/S*V.z+tt()+V.ox,y*D/S*V.z+tt()+V.oy],c2t=(cx,cy)=>[(cx-tt()-V.ox)/V.z*S/D,(cy-tt()-V.oy)/V.z*S/D];
const cxy=e=>{const r=uc.getBoundingClientRect();return[(e.clientX-r.left)*D/r.width,(e.clientY-r.top)*D/r.height]};
function setUM(){document.querySelectorAll('[data-um]').forEach(b=>b.classList.toggle('on',b.dataset.um===um));document.querySelectorAll('[data-us]').forEach(b=>b.classList.toggle('on',b.dataset.us===us));document.querySelectorAll('[data-ut]').forEach(b=>b.classList.toggle('on',b.dataset.ut===ut));
 $('#rp').style.display=um==='paint'?'flex':'none';$('#re').style.display=$('#rn').style.display=um==='edit'?'flex':'none'}
document.querySelectorAll('[data-um],[data-us],[data-ut]').forEach(b=>b.onclick=()=>{if(b.dataset.um)um=b.dataset.um;if(b.dataset.us){us=b.dataset.us;US.c.clear()}if(b.dataset.ut)ut=b.dataset.ut;setUM()});
[['uc_col','col'],['uc_size','size'],['uc_ang','ang2']].forEach(([x,y])=>{const A=$('#'+x),Z=$('#'+y);A.oninput=()=>Z.value=A.value;Z.addEventListener('input',()=>A.value=Z.value)});
function mirPos2(){}
// --- UV data helpers
const em=()=>{const m=cm();return m&&m.geometry.attributes.uv?m:null},uvA=m=>m.geometry.attributes.uv,allIds=m=>Array.from({length:uvA(m).count},(_,i)=>i);
function uvGeo(m){const g=m.geometry;if(US.m!==m){US.c.clear();US.m=m;US.km=null}if(g.index){const n=g.toNonIndexed();g.dispose();m.geometry=n;US.c.clear();US.km=null;m.userData.wp=null;if(FS.m===m)facesUpdate()}}
function km(m){if(US.km)return US.km;const p=m.geometry.attributes.position,u=uvA(m),K=[],M=new Map();for(let i=0;i<u.count;i++){const k=Math.round(p.getX(i)*1e4)+','+Math.round(p.getY(i)*1e4)+','+Math.round(p.getZ(i)*1e4)+'|'+Math.round(u.getX(i)*1e4)+','+Math.round(u.getY(i)*1e4);K[i]=k;let l=M.get(k);if(!l)M.set(k,l=[]);l.push(i)}return US.km={K,M}}
function aff(m){if(!$('#ustk').checked)return[...US.c];const{K,M}=km(m),s=new Set();US.c.forEach(i=>(M.get(K[i])||[i]).forEach(j=>s.add(j)));return[...s]}
function med(m,ids){const u=uvA(m);let a=0,b=0;ids.forEach(i=>{a+=u.getX(i);b+=u.getY(i)});return[a/ids.length,b/ids.length]}
function uvSnap(m){record({uv:true,m,d:uvA(m).array.slice()})}
function done(m){uvA(m).needsUpdate=true;m.userData.wp=null;US.km=null;if(FS.m===m)facesUpdate();nums()}
function nums(){const m=em();if(!m||!US.c.size||um!=='edit'||m.geometry.index)return;const[a,b]=med(m,aff(m));$('#un').value=a.toFixed(3);$('#vn').value=b.toFixed(3)}
const inTri=(x,y,[a,b,c])=>{const s=(p,q,r)=>(p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]),p=[x,y],d1=s(p,a,b),d2=s(p,b,c),d3=s(p,c,a);return!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))};
function hitC(m,cx,cy){const u=uvA(m);let best=-1,bd=100;for(let i=0;i<u.count;i++){const[x,y]=t2c(u.getX(i)*S,(1-u.getY(i))*S),d=(x-cx)**2+(y-cy)**2;if(d<bd){bd=d;best=i}}return best}
function hitF(m,cx,cy){const u=uvA(m),[x,y]=c2t(cx,cy);let r=-1;for(let f=0;f<u.count/3;f++)if(inTri(x,y,[0,1,2].map(k=>[u.getX(3*f+k)*S,(1-u.getY(3*f+k))*S])))r=f;return r}
function startDrag(m,cx,cy){uvSnap(m);const ids=aff(m),u=uvA(m);US.drag={ids,o:ids.map(i=>[u.getX(i),u.getY(i)]),pv:med(m,ids),s:[cx,cy]}}
function dragTo(m,cx,cy){const d=US.drag,u=uvA(m),[pcx,pcy]=t2c(d.pv[0]*S,(1-d.pv[1])*S),[sx,sy]=d.s,[pu,pv]=d.pv;
 const an=Math.atan2(cy-pcy,cx-pcx)-Math.atan2(sy-pcy,sx-pcx),sc_=Math.hypot(cx-pcx,cy-pcy)/Math.max(1e-3,Math.hypot(sx-pcx,sy-pcy)),du=(cx-sx)/(V.z*D),dv=-(cy-sy)/(V.z*D),c=Math.cos(an),s=Math.sin(an);
 d.ids.forEach((i,k)=>{const[x,y]=d.o[k],rx=x-pu,ry=y-pv;u.setXY(i,...(ut==='move'?[x+du,y+dv]:ut==='rot'?[pu+rx*c+ry*s,pv-rx*s+ry*c]:[pu+rx*sc_,pv+ry*sc_]))});u.needsUpdate=true;m.userData.wp=null}
function boxSel(m){const[a,b,c,d]=US.box,x0=Math.min(a,c),x1=Math.max(a,c),y0=Math.min(b,d),y1=Math.max(b,d),u=uvA(m),In=(x,y)=>{const p=t2c(x*S,(1-y)*S);return p[0]>=x0&&p[0]<=x1&&p[1]>=y0&&p[1]<=y1};
 if(us==='vert')for(let i=0;i<u.count;i++){if(In(u.getX(i),u.getY(i)))US.c.add(i)}else for(let f=0;f<u.count/3;f++)if(In((u.getX(3*f)+u.getX(3*f+1)+u.getX(3*f+2))/3,(u.getY(3*f)+u.getY(3*f+1)+u.getY(3*f+2))/3))for(let k=0;k<3;k++)US.c.add(3*f+k)}
function editDown(m,e,cx,cy){uvGeo(m);US.km=null;const hid=us==='vert'?hitC(m,cx,cy):hitF(m,cx,cy);
 if(hid>=0){const cs=us==='vert'?[hid]:[3*hid,3*hid+1,3*hid+2];
  if(e.shiftKey){const has=cs.every(c=>US.c.has(c));cs.forEach(c=>has?US.c.delete(c):US.c.add(c));nums();return}
  if(!aff(m).includes(cs[0])){US.c.clear();cs.forEach(c=>US.c.add(c))}startDrag(m,cx,cy)}else{if(!e.shiftKey)US.c.clear();US.box=[cx,cy,cx,cy]}nums()}
// numeric / buttons
const withSel=f=>{const m=em();if(m){uvGeo(m);f(m)}};
$('#un').onchange=$('#vn').onchange=()=>withSel(m=>{if(!US.c.size)return;const ids=aff(m),[a,b]=med(m,ids),nu=+$('#un').value,nv=+$('#vn').value,u=uvA(m);uvSnap(m);ids.forEach(i=>u.setXY(i,u.getX(i)+nu-a,u.getY(i)+nv-b));done(m)});
const xf=fn=>withSel(m=>{const ids=US.c.size?aff(m):allIds(m),p=med(m,ids),u=uvA(m);uvSnap(m);ids.forEach(i=>u.setXY(i,...fn(u.getX(i)-p[0],u.getY(i)-p[1],p)));done(m)});
$('#sap').onclick=()=>{const s=+$('#sn').value||1;xf((x,y,p)=>[p[0]+x*s,p[1]+y*s])};
$('#rap').onclick=()=>{const a=(+$('#rn_').value||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);xf((x,y,p)=>[p[0]+x*c-y*s,p[1]+x*s+y*c])};
$('#uall').onclick=()=>withSel(m=>{US.c=new Set(allIds(m));nums()});
$('#ulink').onclick=()=>withSel(m=>{if(!US.c.size)return;const{K,M}=km(m),fs_=new Set(),q=[];US.c.forEach(i=>{const f=i/3|0;if(!fs_.has(f)){fs_.add(f);q.push(f)}});
 while(q.length){const f=q.pop();for(let k=0;k<3;k++)(M.get(K[3*f+k])||[]).forEach(j=>{const g=j/3|0;if(!fs_.has(g)){fs_.add(g);q.push(g)}})}fs_.forEach(f=>{for(let k=0;k<3;k++)US.c.add(3*f+k)})});
$('#udet').onclick=()=>withSel(m=>{if(!US.c.size)return;const u=uvA(m);uvSnap(m);US.c.forEach(i=>u.setXY(i,u.getX(i)+.03,u.getY(i)-.03));done(m)});
$('#ufit').onclick=()=>withSel(m=>{const ids=US.c.size?aff(m):allIds(m),u=uvA(m);let x0=9e9,y0=9e9,x1=-9e9,y1=-9e9;ids.forEach(i=>{x0=Math.min(x0,u.getX(i));x1=Math.max(x1,u.getX(i));y0=Math.min(y0,u.getY(i));y1=Math.max(y1,u.getY(i))});
 const w=x1-x0,h=y1-y0,s=1/Math.max(w,h,1e-6);uvSnap(m);ids.forEach(i=>u.setXY(i,(u.getX(i)-x0)*s+(1-w*s)/2,(u.getY(i)-y0)*s+(1-h*s)/2));done(m)});
// --- drawing
function wp(m){if(m.userData.wp)return m.userData.wp;const p=new Path2D(),u=m.geometry.attributes.uv,ix=m.geometry.index,n=ix?ix.count:u.count;
 for(let i=0;i<n;i+=3){for(let k=0;k<3;k++){const v=ix?ix.getX(i+k):i+k,x=u.getX(v)*S,y=(1-u.getY(v))*S;k?p.lineTo(x,y):p.moveTo(x,y)}p.closePath()}return m.userData.wp=p}
function editOverlay(m){const u=uvA(m),A=new Set(aff(m)),n=u.count;ug.fillStyle='rgba(255,140,30,.45)';ug.beginPath();
 for(let f=0;f<n/3;f++)if(A.has(3*f)&&A.has(3*f+1)&&A.has(3*f+2)){for(let k=0;k<3;k++){const x=u.getX(3*f+k)*S,y=(1-u.getY(3*f+k))*S;k?ug.lineTo(x,y):ug.moveTo(x,y)}ug.closePath()}ug.fill();
 const r=3*S/D/V.z;if(us==='vert'&&n<40000){ug.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<n;i++)ug.fillRect(u.getX(i)*S-r/2,(1-u.getY(i))*S-r/2,r,r)}
 ug.fillStyle='#ffb020';A.forEach(i=>ug.fillRect(u.getX(i)*S-r,(1-u.getY(i))*S-r,2*r,2*r))}
function cursor(){const r=+$('#size').value*D/S*V.z,a=+$('#ang2').value*Math.PI/180,as=+$('#asp').value,sq=$('#shape').value==='sq';
 mirPos(cur[0],cur[1],a).forEach(([x,y,an])=>{const[cx,cy]=t2c(x,y);ug.save();ug.translate(cx,cy);ug.rotate(an);ug.scale(1,as);ug.beginPath();sq?ug.rect(-r,-r,2*r,2*r):ug.arc(0,0,r,0,7);ug.globalAlpha=.35;ug.fillStyle=color();ug.fill();ug.globalAlpha=1;ug.lineWidth=1.5;ug.strokeStyle='#fff';ug.stroke();ug.beginPath();ug.moveTo(0,0);ug.lineTo(r,0);ug.stroke();ug.restore()})}
function drawUV(){if(uvp.hidden)return;const m=cm();ug.setTransform(1,0,0,1,0,0);ug.fillStyle='#17191e';ug.fillRect(0,0,D,D);
 if(!m||!m.geometry.attributes.uv){ug.fillStyle='#8a8f99';ug.fillText(m?'Mesh has no UVs':'Select a mesh',12,20);return}
 const L=m.userData.L,k=CH.includes(ch_())?ch_():'albedo',mat=Array.isArray(m.material)?m.material[m.userData.slot||0]:m.material,textureFor={albedo:mat?.map,metal:mat?.metalnessMap,rough:mat?.roughnessMap,emis:mat?.emissiveMap,normal:mat?.normalMap,ao:mat?.aoMap,height:mat?.bumpMap||mat?.displacementMap},tex=textureFor[k],source=L?L.fin[k]:(tex?.image||tex?.source?.data||null);ug.setTransform(V.z,0,0,V.z,tt()+V.ox,tt()+V.oy);if(source){for(let ty=-3;ty<=3;ty++)for(let tx=-3;tx<=3;tx++)ug.drawImage(source,tx*D,ty*D,D,D)}else{ug.fillStyle='#262a31';for(let ty=-3;ty<=3;ty++)for(let tx=-3;tx<=3;tx++){ug.fillRect(tx*D,ty*D,D,D);ug.strokeStyle='rgba(255,255,255,.07)';ug.strokeRect(tx*D,ty*D,D,D)}}
 ug.save();ug.scale(D/S,D/S);ug.lineWidth=S/D/V.z;ug.strokeStyle=um==='edit'?'rgba(255,255,255,.6)':'rgba(255,255,255,.3)';ug.stroke(wp(m));
 if(FS.m===m&&FS.path&&um==='paint'){ug.fillStyle='rgba(255,122,26,.45)';ug.fill(FS.path)}
 if(um==='edit'&&!m.geometry.index)editOverlay(m);ug.restore();ug.setTransform(1,0,0,1,0,0);
 if(um==='paint'&&cur)cursor();if(US.box){const b=US.box;ug.strokeStyle='#4f8cff';ug.lineWidth=1;ug.strokeRect(b[0],b[1],b[2]-b[0],b[3]-b[1])}}
// --- events
uc.addEventListener('pointerdown',e=>{uc.setPointerCapture(e.pointerId);if(e.button!==0){pan=[e.clientX,e.clientY,V.ox,V.oy];return}
 const m=cm();if(!m||!m.geometry.attributes.uv)return;const[cx,cy]=cxy(e);
 if(um==='paint'){if(!ensure(m)||!snap(m))return;painting=true;last=null;lastM=null;paintXY(m,...c2t(cx,cy))}else editDown(m,e,cx,cy)});
uc.addEventListener('pointermove',e=>{const[cx,cy]=cxy(e);cur=um==='paint'?c2t(cx,cy):null;const m=cm();
 if(pan){V.ox=pan[2]+e.clientX-pan[0];V.oy=pan[3]+e.clientY-pan[1]}
 else if(um==='paint'&&painting&&(e.buttons&1)&&m)paintXY(m,...cur);
 else if(um==='edit'&&m){if(US.drag)dragTo(m,cx,cy);else if(US.box){US.box[2]=cx;US.box[3]=cy}}});
uc.addEventListener('pointerup',()=>{const m=cm();if(US.box&&m){boxSel(m);US.box=null;nums()}if(US.drag){US.drag=null;US.km=null;if(m&&FS.m===m)facesUpdate();nums()}pan=null;painting=false;last=null});
uc.addEventListener('pointerleave',()=>cur=null);
uc.addEventListener('wheel',e=>{e.preventDefault();const[cx,cy]=cxy(e),old=V.z,next=Math.min(32,Math.max(.08,old*(e.deltaY<0?1.15:.87))),px=(cx-tt()-V.ox)/old,py=(cy-tt()-V.oy)/old;V.z=next;V.ox=cx-px*next-tt();V.oy=cy-py*next-tt()},{passive:false});uc.oncontextmenu=e=>e.preventDefault();setUM();
document.querySelectorAll('[data-inspector]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-inspector]').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('#R section[id^="panel-"]').forEach(x=>x.hidden=x.id!=='panel-'+b.dataset.inspector)});
$('#transform-apply').onclick=()=>{const o=sel.length===1?sel[0]:null;if(!o)return;const b={p:o.position.toArray(),r:o.rotation.toArray(),s:o.scale.toArray()};o.position.set(+$('#tx').value||0,+$('#ty').value||0,+$('#tz').value||0);const a={p:o.position.toArray(),r:o.rotation.toArray(),s:o.scale.toArray()};record({scene:true,kind:'transform',o,b,a});ui()};$('#frame').onclick=frame;
setMode('select');resize();
(function loop(){requestAnimationFrame(loop);oc.update();boxes.forEach(b=>b.update());R.render(sc,cam);drawUV()})();
window.__vexoraStarted=true;
