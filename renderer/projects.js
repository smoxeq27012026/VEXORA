// Projects (folder based), start launcher, assets explorer with folders / reload / grid+list / context menus.
const fs=require('fs'),path=require('path'),{ipcRenderer}=require('electron'),{pathToFileURL}=require('url');
const VX=window.VX,$=s=>document.querySelector(s),META='project.vexora.json',SCENE='scene.tsproj',THUMB='thumbnail.jpg';
const I=p=>`<svg viewBox="0 0 24 24"><path d="${p}"/></svg>`;
const IC={up:'M12 19V5M5 12l7-7 7 7',re:'M21 12a9 9 0 1 1-3-6.7M21 4v5h-5',nf:'M3 7h6l2 2h10v10H3zM12 12v5M9.5 14.5h5',imp:'M12 3v12M7 10l5 5 5-5M4 21h16',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',list:'M4 6h16M4 12h16M4 18h16',dir:'M3 7h6l2 2h10v10H3z',home:'M3 11l9-8 9 8M5 10v10h14V10',root:'M3 7h6l2 2h10v10H3z'};
let REG=[];try{REG=JSON.parse(localStorage.getItem('vexora.recent')||'[]')}catch(e){}
const saveReg=()=>localStorage.setItem('vexora.recent',JSON.stringify(REG.slice(0,40)));
const bump=(dir,name)=>{REG=REG.filter(r=>r.path!==dir);REG.unshift({path:dir,name,opened:Date.now()});saveReg()};
const readMeta=dir=>{try{return JSON.parse(fs.readFileSync(path.join(dir,META),'utf8'))}catch(e){return null}};
let P=null;
VX.resolvePath=p=>path.isAbsolute(p)||!P?p:path.join(P.dir,p);
// ---------- saving (scene + settings + thumbnail)
function shot(){try{(VX.render||(()=>VX.R.render(VX.sc,VX.cam)))();const s=VX.R.domElement,c=document.createElement('canvas');c.width=320;c.height=200;const g=c.getContext('2d'),k=Math.max(320/s.width,200/s.height),w=s.width*k,h=s.height*k;g.fillStyle='#14171b';g.fillRect(0,0,320,200);g.drawImage(s,(320-w)/2,(200-h)/2,w,h);
 fs.writeFileSync(path.join(P.dir,THUMB),Buffer.from(c.toDataURL('image/jpeg',.82).split(',')[1],'base64'))}catch(e){}}
function save(withShot){if(!P)return false;try{VX.saveProject(path.join(P.dir,SCENE));P.meta.modified=Date.now();P.meta.settings=VX.collectSettings();P.meta.objects=VX.models().length;
 fs.writeFileSync(path.join(P.dir,META),JSON.stringify(P.meta,null,2));if(withShot)shot();return true}catch(e){VX.toast('Save failed: '+e.message,1);return false}}
VX.hooks.push({save:prj=>{if(!P)return;prj.models.forEach(m=>{if(m.path&&m.path.startsWith(P.dir))m.path=path.relative(P.dir,m.path)})}});
VX.onSettings=()=>{if(!P)return;try{P.meta.settings=VX.collectSettings();fs.writeFileSync(path.join(P.dir,META),JSON.stringify(P.meta,null,2))}catch(e){}};
$('#save').addEventListener('click',e=>{if(!P)return;e.stopImmediatePropagation();if(save(true))VX.toast('Project saved')},true);
addEventListener('keydown',e=>{if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();if(P){if(save(true))VX.toast('Project saved')}else $('#save').click()}});
addEventListener('beforeunload',()=>{if(P)save(true)});
let lastAuto=Date.now();setInterval(()=>{const mn=(VX.prefs&&VX.prefs.autosave)||0;if(!mn||!P||!L.hidden||Date.now()-lastAuto<mn*60000)return;lastAuto=Date.now();if(save(false))VX.toast('Autosaved')},15000);
VX.projectApi={get:()=>P,save:()=>{if(save(true))VX.toast('Project saved')},show:()=>P&&ipcRenderer.invoke('show-item',path.join(P.dir,META)),rename:n=>{if(!P)return;P.meta.name=n;save(false);document.title='VEXORA — '+n;bump(P.dir,n)},home:()=>$('#homeb').click()};
// ---------- open / create
async function openProject(dir){const meta=readMeta(dir);if(!meta){VX.toast('This folder is not a VEXORA project',1);return}
 P={dir,meta};VX.projectPath=path.join(dir,SCENE);VX.newScene();const sp=VX.projectPath;
 try{if(fs.existsSync(sp))await VX.loadProject(sp);else VX.hooks.forEach(h=>h.load&&h.load({}))}catch(e){VX.toast('Scene was only partly loaded: '+e.message,1)}
 VX.applySettings(meta.settings);AX.setRoot(path.join(dir,'Assets'));bump(dir,meta.name);L.hidden=true;document.title='VEXORA — '+meta.name}
function createProject(name,parent){const dir=path.join(parent,name.replace(/[\\/:*?"<>|]/g,'_').trim());if(fs.existsSync(dir)&&fs.readdirSync(dir).length)throw new Error('That folder already exists and is not empty');
 ['Assets/Models','Assets/Textures','Assets/Decals','Assets/Brushes','Exports'].forEach(d=>fs.mkdirSync(path.join(dir,d),{recursive:true}));
 fs.writeFileSync(path.join(dir,META),JSON.stringify({name,created:Date.now(),modified:Date.now(),version:1,settings:null},null,2));return dir}
// ---------- launcher
const L=document.createElement('div');L.id='launch';
L.innerHTML=`<div class="lside"><div class="lbrand">VEXORA</div>
<div class="lnav"><button id="ln">${I('M12 5v14M5 12h14')}New project</button><button id="lo">${I(IC.dir)}Open project folder…</button><button id="lskip">${I('M5 12h14M13 6l6 6-6 6')}Continue without project</button></div>
<div class="lhead"><span style="flex:1">Recent</span><input type="text" id="lq" placeholder="Search" style="max-width:130px"><button id="lv" title="List / grid"></button></div><div class="list" id="llist"></div></div>
<div class="lmain"><div class="llogo">vexora</div><div class="lcomp" id="lnew"><input type="text" id="lname" value="Untitled Project" placeholder="Project name"><div class="lrow2"><input type="text" id="lloc"><button id="lbrowse">Browse…</button><button id="lcreate">Create project</button></div></div>
<div class="lfoot">A project is a folder with the scene, settings, a preview image, Assets/ and Exports/. Press Reload in the Assets panel after changing files in Explorer.</div></div>`;
document.body.appendChild(L);
let lview=localStorage.getItem('vexora.lview')||'list',defBase='';
const setLv=()=>{$('#lv').innerHTML=I(lview==='grid'?IC.list:IC.grid);$('#llist').classList.toggle('rows',lview==='list');localStorage.setItem('vexora.lview',lview)};
$('#lv').onclick=()=>{lview=lview==='grid'?'list':'grid';setLv()};
async function projects(){const out=new Map();REG.forEach(r=>out.set(r.path,r));try{const b=defBase;if(b&&fs.existsSync(b))fs.readdirSync(b).forEach(n=>{const d=path.join(b,n);if(!out.has(d)&&fs.existsSync(path.join(d,META)))out.set(d,{path:d,name:n})})}catch(e){}
 return [...out.values()].map(r=>({...r,meta:readMeta(r.path)})).filter(r=>r.meta).sort((a,b)=>(b.meta.modified||0)-(a.meta.modified||0))}
async function fill(){const q=$('#lq').value.toLowerCase(),box=$('#llist');box.innerHTML='';const list=(await projects()).filter(p=>p.meta.name.toLowerCase().includes(q));
 if(!list.length){box.innerHTML='<div style="color:var(--mu)">No projects yet. Create one with “New project”.</div>';return}
 list.forEach((p,i)=>{const tp=path.join(p.path,THUMB),has=fs.existsSync(tp),c=document.createElement('div');c.className='pcard';c.style.setProperty('--i',i);
  c.innerHTML=`<div class="th" style="${has?`background-image:url('${pathToFileURL(tp).href}?t=${p.meta.modified}')`:''}">${has?'':'No preview'}</div><div class="ti"><b></b><span class="pp"></span><span>${new Date(p.meta.modified||Date.now()).toLocaleString()}${p.meta.objects!=null?' · '+p.meta.objects+' objects':''}</span></div><div class="act"><button title="Show in folder">${I(IC.dir)}</button><button title="Remove from list">&#10005;</button></div>`;
  c.querySelector('b').textContent=p.meta.name;c.querySelector('.pp').textContent=p.path;
  const [b1,b2]=c.querySelectorAll('.act button');b1.onclick=e=>{e.stopPropagation();ipcRenderer.invoke('show-item',path.join(p.path,META))};b2.onclick=e=>{e.stopPropagation();REG=REG.filter(r=>r.path!==p.path);saveReg();fill()};
  c.onclick=()=>openProject(p.path);box.appendChild(c)})}
async function showLauncher(){L.hidden=false;await fill()}
$('#lq').oninput=fill;$('#ln').onclick=()=>{$('#lname').focus();$('#lname').select()};
$('#lbrowse').onclick=async()=>{const d=await ipcRenderer.invoke('pick-dir');if(d)$('#lloc').value=d};
$('#lcreate').onclick=async()=>{const name=$('#lname').value.trim();if(!name)return VX.toast('Enter a project name',1);try{const dir=createProject(name,$('#lloc').value);await openProject(dir)}catch(e){VX.toast(e.message,1)}};
$('#lo').onclick=async()=>{const d=await ipcRenderer.invoke('pick-dir');if(d)await openProject(d)};
$('#lskip').onclick=()=>{P=null;VX.projectPath=null;L.hidden=true;document.title='VEXORA'};
$('#top').insertAdjacentHTML('afterbegin',`<button id="homeb" title="Projects">${I(IC.home)}</button>`);
$('#homeb').onclick=async()=>{if(P)save(true);P=null;VX.projectPath=null;await showLauncher()};
// ---------- assets explorer
const AX={root:null,cwd:null,view:localStorage.getItem('vexora.aview')||'grid',sel:null,set:new Set(),thumbs:new Map(),
 setRoot(d){try{fs.mkdirSync(d,{recursive:true})}catch(e){}AX.root=AX.cwd=d;render()}};
const MODEL=['.obj','.fbx','.glb','.gltf','.blend'],IMG=['.png','.jpg','.jpeg','.webp','.bmp','.tif','.tiff'];
const box0=$('#B .in');box0.innerHTML=`<div class="ax-bar"><button id="ax_up" title="Up">${I(IC.up)}</button><span class="ax-path" id="ax_path" style="direction:ltr"></span><button id="ax_re" title="Reload (rescan this folder)">${I(IC.re)}</button><button id="ax_nf" title="New folder">${I(IC.nf)}</button><button id="ax_imp" title="Import files into this folder">${I(IC.imp)}</button><button id="ax_v" title="Grid / list"></button><button id="ax_root" title="Choose another folder">${I(IC.root)}</button><input type="text" id="ax_q" placeholder="Filter"></div><div id="assets" class="ax-grid"></div><input type="file" id="ax_f" multiple hidden>`;
const imgFromPath=p=>{const ext=path.extname(p).slice(1).toLowerCase(),b=fs.readFileSync(p);if(!b.length)throw new Error('empty file');return VX.loadImg(URL.createObjectURL(new Blob([b],{type:'image/'+(ext==='jpg'?'jpeg':ext)}))).then(i=>{if(!i.naturalWidth)throw new Error('broken image');return i})};
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(0)+' KB':(n/1048576).toFixed(1)+' MB';
async function thumb(p,el){const st=fs.statSync(p),key=p+st.mtimeMs;let u=AX.thumbs.get(key);if(!u){try{const i=await imgFromPath(p),c=document.createElement('canvas');c.width=c.height=96;const k=Math.min(96/i.naturalWidth,96/i.naturalHeight),w=i.naturalWidth*k,h=i.naturalHeight*k;c.getContext('2d').drawImage(i,(96-w)/2,(96-h)/2,w,h);u=c.toDataURL('image/png');AX.thumbs.set(key,u)}catch(e){el.textContent='broken';el.style.color='#e07080';return}}
 el.textContent='';el.style.backgroundImage=`url(${u})`}
function render(){const box=$('#assets');box.className=AX.view==='grid'?'ax-grid':'ax-list';$('#ax_v').innerHTML=I(AX.view==='grid'?IC.list:IC.grid);box.innerHTML='';
 if(!AX.cwd||!fs.existsSync(AX.cwd)){$('#ax_path').textContent='No folder';box.innerHTML='<div style="color:var(--mu);padding:8px">Create or open a project, or choose a folder with the folder button.</div>';return}
 $('#ax_path').textContent=path.relative(path.dirname(AX.root),AX.cwd)||path.basename(AX.root);$('#ax_up').disabled=AX.cwd===AX.root;
 const q=$('#ax_q').value.toLowerCase();let items=[];try{items=fs.readdirSync(AX.cwd,{withFileTypes:true}).filter(d=>!d.name.startsWith('.')&&d.name.toLowerCase().includes(q))}catch(e){}
 items.sort((a,b)=>(b.isDirectory()-a.isDirectory())||a.name.localeCompare(b.name));let nimg=0;
 items.forEach(d=>{const p=path.join(AX.cwd,d.name),ext=path.extname(d.name).toLowerCase(),dir=d.isDirectory(),mo=MODEL.includes(ext),im=IMG.includes(ext);if(!dir&&!mo&&!im)return;
  const it=document.createElement('div');it.className='ax-it'+(AX.set.has(p)?' sel':'');it.draggable=!dir;it.dataset.p=p;let size='';if(!dir)try{size=fmt(fs.statSync(p).size)}catch(e){}
  it.innerHTML=`<div class="im">${dir?I(IC.dir):ext.slice(1).toUpperCase()}</div><span title="${d.name}"></span><button class="axm" title="More actions">&#8943;</button>${AX.view==='list'?`<em>${size}</em>`:''}`;it.querySelector('span').textContent=d.name;const imEl=it.querySelector('.im');
  if(im&&nimg++<150)thumb(p,imEl);
  if(mo&&ext!=='.blend'){const g=document.createElement('img');g.style.cssText='max-width:100%;max-height:100%';g.onload=()=>{imEl.childNodes[0]&&imEl.childNodes[0].nodeType===3&&imEl.childNodes[0].remove()};imEl.appendChild(g);VX.renderAssetPreview(p,g)}
  it.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey){AX.set.has(p)?AX.set.delete(p):AX.set.add(p)}else AX.set=new Set([p]);AX.sel=p;box.querySelectorAll('.ax-it').forEach(x=>x.classList.toggle('sel',AX.set.has(x.dataset.p)))};it.querySelector('.axm').onclick=ev=>{ev.stopPropagation();AX.set=new Set([p]);AX.sel=p;const r=ev.target.getBoundingClientRect();menu({clientX:r.left,clientY:r.bottom+2},p,dir,mo,im)};
  it.ondblclick=()=>act(p,dir?'open':mo?'load':'layer');it.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();if(!AX.set.has(p))AX.set=new Set([p]);AX.sel=p;box.querySelectorAll('.ax-it').forEach(x=>x.classList.toggle('sel',AX.set.has(x.dataset.p)));menu(e,p,dir,mo,im)};
  it.ondragstart=e=>{e.dataTransfer.setData('text/vexora-path',p);e.dataTransfer.effectAllowed='copy'};box.appendChild(it)})}
const CHN=[['Albedo','albedo'],['Metallic','metal'],['Roughness','rough'],['Emission','emis'],['Normal','normal'],['Ambient occlusion','ao'],['Height','height'],['Layer mask','mask']];
async function act(p,what,ch){try{
 if(what==='open'){AX.cwd=p;render();return}if(what==='load'){await VX.loadPath(p);return}
 if(what==='layer'){if(!VX.cm()){VX.toast('Select a mesh first',1);return}VX.applyImg(await imgFromPath(p),ch||VX.ch(),true,path.basename(p));VX.toast('Added as new layer');return}
 if(what==='decal'){await VX.decal.usePath(p);return}
 if(what==='brush'){VX.setBrushImage(await imgFromPath(p));return}
 if(what==='node'){VX.nodes.addImage(p);return}
 if(what==='texbrush'){VX.texBrush.useImage(await imgFromPath(p),path.basename(p));return}
 if(what==='matbrush'){const maps={};for(const f of fs.readdirSync(p)){if(!IMG.includes(path.extname(f).toLowerCase()))continue;const k=VX.keyOfName(f);if(k&&!maps[k]){try{maps[k]=await imgFromPath(path.join(p,f))}catch(e){VX.toast(f+' is broken',1)}}}if(!Object.keys(maps).length){VX.toast('No images named basecolor / height / normal / roughness … in that folder',1);return}VX.texBrush.setMaps(maps,path.basename(p));return}
 }catch(e){VX.toast(path.basename(p)+': '+(e.message||'cannot be read'),1)}}
function menu(e,p,dir,mo,im){const n=path.basename(p),base=[{label:'Show in folder',fn:()=>ipcRenderer.invoke('show-item',p)},{label:'Rename…',fn:async()=>{const v=await VX.ask('New name',n);if(v&&v!==n){try{fs.renameSync(p,path.join(path.dirname(p),v));render()}catch(x){VX.toast(x.message,1)}}}},
  {label:AX.set.size>1&&AX.set.has(p)?'Delete '+AX.set.size+' items…':'Delete…',fn:()=>delSel(AX.set.has(p)?[...AX.set]:[p])}];
 if(dir)return VX.menu(e.clientX,e.clientY,[{head:n},{label:'Open',fn:()=>act(p,'open')},{label:'Use as material brush (basecolor / height / normal…)',fn:()=>act(p,'matbrush')},'-',...base]);
 if(mo)return VX.menu(e.clientX,e.clientY,[{head:n},{label:'Add to scene',fn:()=>act(p,'load')},'-',...base]);
 VX.menu(e.clientX,e.clientY,[{head:n},{label:'Apply as new layer (current channel)',fn:()=>act(p,'layer')},...CHN.map(([t,c])=>({label:t,sub:1,fn:()=>act(p,'layer',c)})),'-',{label:'Use as decal (projected)',fn:()=>act(p,'decal')},{label:'Use as texture brush',fn:()=>act(p,'texbrush')},{label:'Use as brush',fn:()=>act(p,'brush')},{label:'Add to node graph',fn:()=>act(p,'node')},'-',...base])}
async function delSel(list){if(!list.length)return;const nm=list.length===1?'“'+path.basename(list[0])+'”':list.length+' items';if(!(await VX.confirm('Delete '+nm+' permanently?')))return;list.forEach(q=>{try{fs.rmSync(q,{recursive:true,force:true})}catch(x){VX.toast(x.message,1)}});AX.set=new Set();render()}
let axHover=false;{const ab=$('#assets').parentElement;ab.addEventListener('mouseenter',()=>axHover=true);ab.addEventListener('mouseleave',()=>axHover=false)}
addEventListener('keydown',e=>{const t=e.target;if(t&&(t.tagName==='INPUT'&&!['checkbox','range','color','button'].includes(t.type)||t.tagName==='TEXTAREA'))return;if(e.key==='Delete'&&axHover&&AX.set.size){e.preventDefault();e.stopPropagation();delSel([...AX.set])}},true);
$('#ax_up').onclick=()=>{if(AX.cwd&&AX.cwd!==AX.root){AX.cwd=path.dirname(AX.cwd);render()}};
$('#ax_re').onclick=()=>{AX.thumbs.clear();render();VX.toast('Assets reloaded')};
$('#ax_v').onclick=()=>{AX.view=AX.view==='grid'?'list':'grid';localStorage.setItem('vexora.aview',AX.view);render()};
$('#ax_q').oninput=render;
$('#ax_root').onclick=async()=>{const d=await ipcRenderer.invoke('pick-dir');if(d)AX.setRoot(d)};
$('#ax_nf').onclick=async()=>{if(!AX.cwd)return;const v=await VX.ask('Folder name','New folder');if(v){try{fs.mkdirSync(path.join(AX.cwd,v));render()}catch(e){VX.toast(e.message,1)}}};
function copyIn(files){if(!AX.cwd)return VX.toast('Open a project or choose a folder first',1);let n=0;[...files].forEach(f=>{if(!f.path)return;try{let t=path.join(AX.cwd,path.basename(f.path)),k=1;while(fs.existsSync(t))t=path.join(AX.cwd,path.basename(f.path,path.extname(f.path))+'_'+k++ +path.extname(f.path));fs.copyFileSync(f.path,t);n++}catch(e){VX.toast(e.message,1)}});if(n){render();VX.toast(n+' file(s) imported')}}
$('#ax_imp').onclick=()=>$('#ax_f').click();$('#ax_f').onchange=e=>{copyIn(e.target.files);e.target.value=''};
const abox=$('#assets');['dragenter','dragover'].forEach(n=>abox.addEventListener(n,e=>{e.preventDefault()}));abox.addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer.files.length)copyIn(e.dataTransfer.files)});
abox.addEventListener('contextmenu',e=>{e.preventDefault();VX.menu(e.clientX,e.clientY,[{label:'New folder',fn:()=>$('#ax_nf').click()},{label:'Import files…',fn:()=>$('#ax_imp').click()},{label:'Reload',fn:()=>$('#ax_re').click()}])});
$('#vp').addEventListener('drop',e=>{const p=e.dataTransfer.getData('text/vexora-path');if(!p)return;const ext=path.extname(p).toLowerCase();if(MODEL.includes(ext))act(p,'load');else if(IMG.includes(ext))act(p,'layer')});
// ---------- start
(async()=>{try{defBase=path.join(await ipcRenderer.invoke('docs-path'),'VEXORA Projects');$('#lloc').value=defBase}catch(e){}setLv();render();await showLauncher()})();
