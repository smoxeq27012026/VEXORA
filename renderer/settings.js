// Settings popup (editor + project) and persistent preferences.
const{webFrame}=require('electron');
const VX=window.VX,$=s=>document.querySelector(s),prefs=VX.prefs;
const savePrefs=()=>{try{localStorage.setItem('vexora.prefs',JSON.stringify(prefs))}catch(e){}};
try{webFrame.setZoomFactor(prefs.zoom||1)}catch(e){}
$('#top').insertAdjacentHTML('beforeend','<button id="setb" title="Settings (Ctrl+,)"><svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button>');
const row=(l,c)=>`<div class="srow"><label>${l}</label><div>${c}</div></div>`,chk=(id,t,v)=>`<label class="schk"><input type="checkbox" id="${id}" ${v?'checked':''}> ${t}</label>`;
const SC=[['Ctrl+Z / Ctrl+Y','Undo / redo (paint, UV, layers, nodes, scene)'],['Q W E R','Select / move / rotate / scale'],['V · B','Face select · Paint'],['X','Box select'],['U','UV window'],['N','Node editor'],['F','Frame selection'],['Alt (hold)','Erase while painting'],['Enter / Esc','Accept / cancel decal'],['Delete','Delete object (or asset when the mouse is over Assets)'],['Ctrl+S','Save project'],['Ctrl+,','Settings'],['F2','Rename'],['P','Action menu'],['Shift+click','Add to selection']];
const TABS={
 Editor:()=>`${row('Theme','<button data-set-th="dark">Dark</button><button data-set-th="gray">Gray</button><button data-set-th="light">Light</button>')}${row('Interface size','<input type="range" id="s_zoom" min="80" max="140" value="'+Math.round((prefs.zoom||1)*100)+'"> <span id="s_zoomv"></span>')}
  ${row('Autosave (minutes, 0 = off)','<input type="number" id="s_auto" min="0" max="60" value="'+prefs.autosave+'">')}${row('Undo steps','<input type="range" id="s_undo" min="50" max="1000" step="10" value="'+prefs.undo+'"> <span id="s_undov"></span>')}`,
 Viewport:()=>`${row('Quality','<select id="s_q"><option value="low">Low</option><option value="med">Medium</option><option value="high">High</option></select>')}${row('Bloom',chk('s_bl','Enabled',$('#bl_on').checked))}
  ${row('Bloom threshold','<input type="range" id="s_blt" min="0" max="3" step=".05" value="'+$('#bl_thr').value+'">')}${row('Bloom strength','<input type="range" id="s_bls" min="0" max="3" step=".05" value="'+$('#bl_str').value+'">')}
  ${row('Shadows',chk('s_sh','Enabled',VX.R.shadowMap.enabled))}${row('Grid',chk('s_gr','Visible',VX.grid.visible))}${row('Field of view','<input type="range" id="s_fov" min="25" max="90" value="'+VX.cam.fov+'">')}
  <div class="shint">Quality only changes how the viewport is drawn. Exported textures are never reduced.</div>`,
 Painting:()=>`${row('Eraser',chk('s_alt','Hold Alt to erase while painting',prefs.alt))}${row('Base layer',chk('s_wb','Warn when erasing the Base layer',prefs.warnBase))}
  <div class="shint">Tips: paint on a separate layer to keep erasing non-destructive. “Brush fill → Texture / material” paints with any texture or generated material. Face-limited painting uses a cached mask, so large selections stay fast.</div>`,
 Project:()=>{const P=VX.projectApi&&VX.projectApi.get();return P?`${row('Name','<input type="text" id="s_pn" value="'+P.meta.name.replace(/"/g,'&quot;')+'">')}${row('Folder','<span class="smono">'+P.dir+'</span> <button id="s_show">Show in folder</button>')}
  ${row('Export',chk('s_cs','Include Unity importer script (VexoraImporter.cs)',prefs.cs!==false))}<div class="srow"><label></label><div><button id="s_save" class="on">Save now</button><button id="s_home">Close project</button></div></div>`:
  '<div class="shint">No project is open (scratch mode). Use the home button in the toolbar to create or open a project.</div>'+row('Export',chk('s_cs','Include Unity importer script (VexoraImporter.cs)',prefs.cs!==false))},
 Shortcuts:()=>'<table class="skeys">'+SC.map(([k,v])=>`<tr><td><kbd>${k}</kbd></td><td>${v}</td></tr>`).join('')+'</table>'};
const BIND={
 Editor(d){d.querySelectorAll('[data-set-th]').forEach(b=>b.onclick=()=>document.querySelector('[data-th='+b.dataset.setTh+']').click());
  const z=d.querySelector('#s_zoom'),zv=d.querySelector('#s_zoomv');zv.textContent=z.value+'%';z.oninput=()=>zv.textContent=z.value+'%';z.onchange=()=>{prefs.zoom=z.value/100;try{webFrame.setZoomFactor(prefs.zoom)}catch(e){}savePrefs()};
  d.querySelector('#s_auto').onchange=e=>{prefs.autosave=Math.max(0,Math.min(60,+e.target.value||0));savePrefs()};
  const u=d.querySelector('#s_undo'),uv=d.querySelector('#s_undov');uv.textContent=u.value;u.oninput=()=>uv.textContent=u.value;u.onchange=()=>{prefs.undo=+u.value;VX.undoLimit=prefs.undo;savePrefs()}},
 Viewport(d){const q=d.querySelector('#s_q');q.value=$('#qual').value;q.onchange=()=>{$('#qual').value=q.value;$('#qual').dispatchEvent(new Event('change'))};
  d.querySelector('#s_bl').onchange=e=>{$('#bl_on').checked=e.target.checked;$('#bl_on').dispatchEvent(new Event('change'))};
  [['s_blt','bl_thr'],['s_bls','bl_str']].forEach(([a,b])=>d.querySelector('#'+a).oninput=e=>{$('#'+b).value=e.target.value;$('#'+b).dispatchEvent(new Event('input'))});
  d.querySelector('#s_sh').onchange=e=>{VX.R.shadowMap.enabled=e.target.checked;VX.sc.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)})};
  d.querySelector('#s_gr').onchange=e=>{VX.grid.visible=e.target.checked};d.querySelector('#s_fov').oninput=e=>{VX.cam.fov=+e.target.value;VX.cam.updateProjectionMatrix()}},
 Painting(d){d.querySelector('#s_alt').onchange=e=>{prefs.alt=e.target.checked;savePrefs()};d.querySelector('#s_wb').onchange=e=>{prefs.warnBase=e.target.checked;savePrefs()}},
 Project(d){const cs=d.querySelector('#s_cs');if(cs)cs.onchange=e=>{prefs.cs=e.target.checked;savePrefs()};const A=VX.projectApi;if(!A||!A.get())return;
  d.querySelector('#s_pn').onchange=e=>{const v=e.target.value.trim();if(v)A.rename(v)};d.querySelector('#s_show').onclick=()=>A.show();d.querySelector('#s_save').onclick=()=>A.save();d.querySelector('#s_home').onclick=()=>{close();A.home()}},
 Shortcuts(){}};
let dlg=null,cur='Editor';
function close(){dlg&&dlg.remove();dlg=null}
function open(tab){close();cur=tab||cur;dlg=document.createElement('div');dlg.className='dlg';dlg.id='setdlg';
 dlg.innerHTML='<div class="setwin"><div class="setnav"><h3>Settings</h3></div><div class="setbody"></div><button class="setx" title="Close (Esc)">&#10005;</button></div>';
 const nav=dlg.querySelector('.setnav'),body=dlg.querySelector('.setbody');
 Object.keys(TABS).forEach(t=>{const b=document.createElement('button');b.textContent=t;b.className=t===cur?'on':'';b.onclick=()=>open(t);nav.appendChild(b)});
 body.innerHTML='<h3>'+cur+'</h3>'+TABS[cur]();BIND[cur](body);dlg.querySelector('.setx').onclick=close;dlg.onpointerdown=e=>{if(e.target===dlg)close()};document.body.appendChild(dlg)}
$('#setb').onclick=()=>open();
addEventListener('keydown',e=>{if(e.ctrlKey&&e.key===','){e.preventDefault();open()}if(e.key==='Escape'&&dlg){e.stopPropagation();close()}},true);
VX.openSettings=open;
