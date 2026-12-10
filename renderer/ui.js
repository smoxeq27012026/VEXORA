import*as T from 'three';
import{EffectComposer}from 'three/addons/postprocessing/EffectComposer.js';
import{RenderPass}from 'three/addons/postprocessing/RenderPass.js';
import{UnrealBloomPass}from 'three/addons/postprocessing/UnrealBloomPass.js';
import{OutputPass}from 'three/addons/postprocessing/OutputPass.js';
import{RoomEnvironment}from 'three/addons/environments/RoomEnvironment.js';
const fs=require('fs'),path=require('path');
const VX=window.VX,$=s=>document.querySelector(s),R=VX.R,vp=$('#vp'),app=$('#app');
// ---------- basic helpers: toast, context menu, dialogs, floating windows
const toast=VX.toast=(t,bad)=>{const d=document.createElement('div');d.className='toast'+(bad?' bad':'');d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),bad?6000:2200)};
let ctx=null;const closeMenu=()=>{ctx&&ctx.remove();ctx=null};
VX.menu=(x,y,items)=>{closeMenu();ctx=document.createElement('div');ctx.id='ctx';
 items.forEach(it=>{if(it==='-'){ctx.appendChild(document.createElement('hr'));return}if(it.head){const h=document.createElement('div');h.className='hd';h.textContent=it.head;ctx.appendChild(h);return}
  const d=document.createElement('div');d.className='mi'+(it.sub?' sub':'');d.textContent=it.label;if(it.off)d.style.opacity=.4;else d.onclick=()=>{closeMenu();it.fn()};ctx.appendChild(d)});
 document.body.appendChild(ctx);const r=ctx.getBoundingClientRect();ctx.style.left=Math.max(4,Math.min(x,innerWidth-r.width-4))+'px';ctx.style.top=Math.max(4,Math.min(y,innerHeight-r.height-4))+'px'};
addEventListener('pointerdown',e=>{if(ctx&&!ctx.contains(e.target))closeMenu()},true);addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});addEventListener('blur',closeMenu);
VX.ask=(title,val='',ok='OK',noInput)=>new Promise(res=>{const d=document.createElement('div');d.className='dlg';
 d.innerHTML='<div class="box"><h3></h3><div class="row ip"><input type="text" style="width:100%"></div><div class="row" style="justify-content:flex-end"><button class="no">Cancel</button><button class="ok on"></button></div></div>';
 d.querySelector('h3').textContent=title;const i=d.querySelector('input');i.value=val;d.querySelector('.ok').textContent=ok;if(noInput)d.querySelector('.ip').hidden=true;
 const done=v=>{d.remove();res(v)};d.querySelector('.ok').onclick=()=>done(noInput?true:(i.value.trim()||null));d.querySelector('.no').onclick=()=>done(null);
 i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')done(i.value.trim()||null);if(e.key==='Escape')done(null)};d.onpointerdown=e=>{if(e.target===d)done(null)};document.body.appendChild(d);i.focus();i.select()});
VX.confirm=async t=>!!(await VX.ask(t,'','Confirm',true));
let chT=null;VX.changed=()=>{clearTimeout(chT);chT=setTimeout(()=>VX.onSettings&&VX.onSettings(),500)};
VX.floating=(el,handle)=>handle.addEventListener('pointerdown',e=>{if(e.target.closest('button,input,select'))return;const fixed=getComputedStyle(el).position==='fixed',pr=fixed?{left:0,top:0}:el.offsetParent.getBoundingClientRect(),r=el.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
 el.style.right=el.style.bottom='auto';handle.setPointerCapture(e.pointerId);const mv=ev=>{el.style.left=Math.max(0,ev.clientX-dx-pr.left)+'px';el.style.top=Math.max(0,ev.clientY-dy-pr.top)+'px'};
 const up=()=>{handle.removeEventListener('pointermove',mv);handle.removeEventListener('pointerup',up);VX.changed()};handle.addEventListener('pointermove',mv);handle.addEventListener('pointerup',up)});
const winState=el=>({l:el.style.left,t:el.style.top,w:el.style.width,h:el.style.height,hidden:el.hidden});
const winApply=(el,s)=>{if(!el||!s)return;['l:left','t:top','w:width','h:height'].forEach(p=>{const[k,c]=p.split(':');if(s[k]){el.style[c]=s[k];if(c==='left'||c==='top')el.style.right=el.style.bottom='auto'}});el.hidden=!!s.hidden};
VX.winState=winState;VX.winApply=winApply;
// ---------- layout gutters (replace the old absolutely positioned splitters)
const lay={lw:230,rw:290,bh:170};const setLay=()=>{app.style.setProperty('--lw',lay.lw+'px');app.style.setProperty('--rw',lay.rw+'px');app.style.setProperty('--bh',lay.bh+'px')};
function gutter(id,axis,sign,key,min,max,def){const el=document.createElement('div');el.id=id;el.className='gutter';app.appendChild(el);
 el.addEventListener('dblclick',()=>{lay[key]=def;setLay();VX.changed()});
 el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('drag');const s0=axis==='x'?e.clientX:e.clientY,v0=lay[key];
  const mv=ev=>{const d=(axis==='x'?ev.clientX:ev.clientY)-s0;lay[key]=Math.round(Math.max(min,Math.min(max(),v0+sign*d)));setLay()};
  const up=()=>{el.classList.remove('drag');el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);VX.changed()};
  el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)})}
gutter('sl','x',1,'lw',150,()=>Math.min(520,innerWidth-lay.rw-420),230);gutter('sr','x',-1,'rw',230,()=>Math.min(580,innerWidth-lay.lw-420),290);gutter('bs','y',-1,'bh',90,()=>Math.max(120,innerHeight*.6),170);setLay();
// ---------- graphics quality + bloom
$('#panel-light').insertAdjacentHTML('beforeend','<div class="in"><h4>Graphics</h4><div class="row"><label>Quality</label><select id="qual"><option value="low">Low</option><option value="med">Medium</option><option value="high" selected>High</option></select></div><div class="row" style="color:var(--mu)">Affects only the viewport. Exported textures are never reduced.</div></div><div class="in"><h4>Bloom / Emission</h4><div class="row"><label style="width:auto"><input type="checkbox" id="bl_on"> Bloom</label></div><div class="row"><label>Threshold</label><input type="range" id="bl_thr" min="0" max="3" step=".05" value="1"></div><div class="row"><label>Strength</label><input type="range" id="bl_str" min="0" max="3" step=".05" value="1"></div><div class="row"><label>Radius</label><input type="range" id="bl_rad" min="0" max="1" step=".05" value=".4"></div><div class="row" style="color:var(--mu)">Glow is driven by the Emission channel. Raise Emission intensity (Material tab) above the threshold.</div></div>');
let composer=null,bloom=null;
const bloomOn=()=>$('#bl_on').checked;
function buildComposer(){const w=vp.clientWidth||800,h=vp.clientHeight||600;composer=new EffectComposer(R);composer.setPixelRatio(R.getPixelRatio());composer.setSize(w,h);composer.addPass(new RenderPass(VX.sc,VX.cam));
 bloom=new UnrealBloomPass(new T.Vector2(w,h),+$('#bl_str').value,+$('#bl_rad').value,+$('#bl_thr').value);composer.addPass(bloom);composer.addPass(new OutputPass())}
VX.render=()=>{if(bloomOn()){if(!composer)buildComposer();composer.render()}else R.render(VX.sc,VX.cam)};
new ResizeObserver(()=>{if(composer)composer.setSize(vp.clientWidth,vp.clientHeight)}).observe(vp);
[['bl_thr',v=>bloom&&(bloom.threshold=v)],['bl_str',v=>bloom&&(bloom.strength=v)],['bl_rad',v=>bloom&&(bloom.radius=v)]].forEach(([id,f])=>$('#'+id).oninput=e=>{f(+e.target.value);VX.changed()});
$('#bl_on').onchange=()=>VX.changed();
const Q={low:{pr:1,sh:512,an:2},med:{pr:Math.min(devicePixelRatio,1.5),sh:1024,an:4},high:{pr:Math.min(devicePixelRatio,2),sh:2048,an:8}};
function applyQuality(k){const q=Q[k]||Q.high;R.setPixelRatio(q.pr);VX.sun.shadow.mapSize.set(q.sh,q.sh);if(VX.sun.shadow.map){VX.sun.shadow.map.dispose();VX.sun.shadow.map=null}
 VX.meshes(VX.world).forEach(m=>(m.userData.Ls||[]).forEach(L=>L&&Object.values(L.tx).forEach(t=>{t.anisotropy=q.an;t.needsUpdate=true})));if(composer)composer.setPixelRatio(q.pr);VX.resize()}
$('#qual').onchange=e=>{applyQuality(e.target.value);VX.changed()};
// ---------- material tab: live preview + emission intensity
$('#panel-material').insertAdjacentHTML('afterbegin','<div class="in"><h4>Preview</h4><div id="matprev"></div><div class="row"><label>Shape</label><select id="mp_shape"><option>Sphere</option><option>Cube</option><option>Torus</option></select></div></div><div class="in"><h4>Surface</h4><div class="row"><label>Emission</label><input type="range" id="emi" min="0" max="20" step=".1" value="1"></div><div class="row" style="color:var(--mu)">Strength of the Emission map. Exported to Unity as an HDR emission colour.</div></div>');
const selMats=f=>VX.sel.flatMap(o=>VX.meshes(o)).forEach(m=>(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x&&x.isMeshStandardMaterial&&f(x)));
$('#emi').oninput=e=>selMats(x=>x.emissiveIntensity=+e.target.value);
let pr=null,ps,pc,pm,pk='';const PG={Sphere:()=>new T.SphereGeometry(1.2,48,32),Cube:()=>new T.BoxGeometry(1.7,1.7,1.7),Torus:()=>new T.TorusGeometry(.9,.38,24,64)};
function pInit(){pr=new T.WebGLRenderer({antialias:true,alpha:true});pr.setPixelRatio(1);pr.setSize(150,150);pr.toneMapping=T.ACESFilmicToneMapping;ps=new T.Scene();
 ps.environment=new T.PMREMGenerator(pr).fromScene(new RoomEnvironment(),.04).texture;pc=new T.PerspectiveCamera(35,1,.1,50);pc.position.set(0,0,4.6);
 const l=new T.DirectionalLight(0xffffff,2.2);l.position.set(2,3,4);ps.add(l);pm=new T.Mesh(PG.Sphere());ps.add(pm);$('#matprev').appendChild(pr.domElement)}
setInterval(()=>{if($('#panel-material').hidden)return;if(!pr)pInit();const m=VX.cm(),mat=m?(Array.isArray(m.material)?m.material[m.userData.slot||0]:m.material):null;
 if(pk!==$('#mp_shape').value){pk=$('#mp_shape').value;pm.geometry.dispose();pm.geometry=PG[pk]()}pm.visible=!!mat;if(mat){pm.material=mat;const e=$('#emi');if(document.activeElement!==e&&mat.emissiveIntensity!==undefined)e.value=mat.emissiveIntensity}pm.rotation.y+=.04;pr.render(ps,pc)},120);
// ---------- primitives (objects that start without any texture)
const PRIM={Cube:()=>new T.BoxGeometry(2,2,2),Sphere:()=>new T.SphereGeometry(1.2,48,32),Cylinder:()=>new T.CylinderGeometry(1,1,2.2,48),Plane:()=>new T.PlaneGeometry(3,3),Torus:()=>new T.TorusGeometry(1,.4,24,64)};
VX.addPrim=(n,quiet)=>{const g=PRIM[n]();g.clearGroups();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xffffff}));m.name=n;m.position.y=1.3;m.castShadow=m.receiveShadow=true;VX.world.add(m);
 const model={o:m,prim:n,path:null};VX.models().push(model);if(!quiet){VX.record({scene:true,kind:'add',o:m,parent:VX.world,index:VX.world.children.indexOf(m),model});VX.select(m)}return m};
// ---------- box select (drag a rectangle in the viewport, Shift adds)
let boxOn=false;const boxb=document.createElement('button');boxb.id='boxb';boxb.title='Box select (X)';
boxb.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M9 9h6v6H9z" stroke-dasharray="2 2"/></svg>';$('#top [data-m=paint]').after(boxb);
const setBox=v=>{boxOn=v;boxb.classList.toggle('on',v);R.domElement.style.cursor=v?'crosshair':''};boxb.onclick=()=>setBox(!boxOn);VX.setBox=setBox;
addEventListener('keydown',e=>{const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;if(e.key.toLowerCase()==='x'&&!e.ctrlKey)setBox(!boxOn)});
vp.addEventListener('pointerdown',e=>{if(!boxOn||e.button!==0||e.target!==R.domElement)return;e.stopPropagation();e.preventDefault();const x0=e.clientX,y0=e.clientY,add=e.shiftKey,b=document.createElement('div');b.id='selbox';document.body.appendChild(b);
 const mv=ev=>Object.assign(b.style,{left:Math.min(x0,ev.clientX)+'px',top:Math.min(y0,ev.clientY)+'px',width:Math.abs(ev.clientX-x0)+'px',height:Math.abs(ev.clientY-y0)+'px'});
 const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);b.remove();const a=Math.min(x0,ev.clientX),z=Math.max(x0,ev.clientX),c=Math.min(y0,ev.clientY),d=Math.max(y0,ev.clientY);
  if(z-a<4&&d-c<4){if(!add)VX.select(null);return}const rc=R.domElement.getBoundingClientRect(),hits=[];
  VX.world.children.forEach(o=>{const bx=new T.Box3().setFromObject(o);if(bx.isEmpty())return;const p=bx.getCenter(new T.Vector3()).project(VX.cam),px=rc.left+(p.x+1)/2*rc.width,py=rc.top+(1-p.y)/2*rc.height;if(p.z<1&&px>=a&&px<=z&&py>=c&&py<=d)hits.push(o)});
  if(!add)VX.select(hits[0]||null);else if(hits[0])VX.select(hits[0],true);hits.slice(1).forEach(o=>VX.select(o,true))};
 addEventListener('pointermove',mv);addEventListener('pointerup',up)},true);
// ---------- context menus (viewport / outliner / layers)
let rcd=null;vp.addEventListener('pointerdown',e=>{if(e.button===2)rcd=[e.clientX,e.clientY]},true);
vp.addEventListener('contextmenu',e=>{e.preventDefault();if(e.target!==R.domElement)return;if(rcd&&Math.hypot(e.clientX-rcd[0],e.clientY-rcd[1])>5)return;const h=VX.hit(e);
 if(h){let o=h.object;while(o.parent&&o.parent!==VX.world)o=o.parent;if(!VX.sel.includes(o))VX.select(o);
  VX.menu(e.clientX,e.clientY,[{head:o.name||'Object'},{label:'Frame (F)',fn:VX.frame},{label:'Duplicate',fn:()=>{VX.copySelection();VX.pasteSelection()}},{label:'Delete',fn:VX.del},'-',
   {head:'Mode'},{label:'Move',sub:1,fn:()=>VX.setMode('translate')},{label:'Rotate',sub:1,fn:()=>VX.setMode('rotate')},{label:'Scale',sub:1,fn:()=>VX.setMode('scale')},{label:'Select faces',sub:1,fn:()=>VX.setMode('face')},{label:'Paint',sub:1,fn:()=>VX.setMode('paint')},'-',
   {label:'Separate selected faces (P)',off:!VX.FS.set.size,fn:VX.separateSelectedFaces},{label:'Open UV window (U)',fn:VX.toggleUV}])}
 else VX.menu(e.clientX,e.clientY,[{head:'Add object'},...Object.keys(PRIM).map(n=>({label:n,sub:1,fn:()=>VX.addPrim(n)})),'-',{label:'Paste',fn:VX.pasteSelection},{label:'Select none',fn:()=>VX.select(null)},{label:'Toggle grid',fn:()=>VX.grid.visible=!VX.grid.visible}])});
$('#tree').addEventListener('contextmenu',e=>{const row=e.target.closest('.t');if(!row)return;e.preventDefault();let o=null;VX.rowOf.forEach((el,k)=>{if(el===row)o=k});if(!o)return;if(!VX.sel.includes(o))VX.select(o);
 VX.menu(e.clientX,e.clientY,[{head:o.name||o.type},{label:'Rename (F2)',fn:()=>row.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))},{label:'Frame',fn:VX.frame},{label:'Duplicate',fn:()=>{VX.copySelection();VX.pasteSelection()}},{label:'Delete',fn:VX.del}])});
const cloneC=c=>{const n=VX.mk();n.getContext('2d').drawImage(c,0,0);return n};
function layerOp(fn){const m=VX.cm();if(!m||!m.userData.L)return;const L=m.userData.L,b=VX.layerSnapshot(L);fn(L,m);VX.recordLayerChange(m,L,b);VX.compose(m);VX.lui()}
$('#layers').addEventListener('contextmenu',e=>{const row=e.target.closest('.t');if(!row)return;e.preventDefault();const m=VX.cm();if(!m||!m.userData.L)return;const L=m.userData.L,rows=[...$('#layers').children],i=L.layers.length-1-rows.indexOf(row);if(i<0||i>=L.layers.length)return;
 L.a=i;VX.lui();const l=L.layers[i],n=L.layers.length,swap=(a,b)=>layerOp(L=>{[L.layers[a],L.layers[b]]=[L.layers[b],L.layers[a]];L.a=b});
 VX.menu(e.clientX,e.clientY,[{head:l.name},{label:'Rename…',fn:async()=>{const v=await VX.ask('Layer name',l.name);if(v)layerOp(()=>{l.name=v})}},
  {label:'Duplicate',fn:()=>layerOp(L=>{const c={};VX.CH.forEach(k=>c[k]=cloneC(l.c[k]));L.layers.splice(i+1,0,{...l,name:l.name+' copy',c,mask:l.mask&&cloneC(l.mask)});L.a=i+1})},
  {label:l.mask?'Remove mask':'Add mask',fn:()=>layerOp(()=>{l.mask=l.mask?null:VX.mk('#fff')})},{label:l.vis?'Hide':'Show',fn:()=>layerOp(()=>{l.vis=!l.vis})},
  {label:'Move up',off:i>=n-1,fn:()=>swap(i,i+1)},{label:'Move down',off:i<=0,fn:()=>swap(i,i-1)},'-',{label:'Delete layer',off:n<2,fn:()=>layerOp(L=>{L.layers.splice(i,1);L.a=Math.max(0,i-1)})}])});
// ---------- custom brushes (any image: white = paint)
$('#shape').insertAdjacentHTML('beforeend','<option value="custom">Custom image</option>');
$('#shape').closest('.row').insertAdjacentHTML('afterend','<div class="row"><button id="brload">Load brush image…</button><input type="file" id="brf" accept="image/*" hidden></div>');
let brushA=null;const tint=new Map();
VX.customBrush=col=>{if(!brushA)return null;let c=tint.get(col);if(!c){if(tint.size>60)tint.clear();c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.drawImage(brushA,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,128,128);tint.set(col,c)}return c};
VX.setBrushImage=img=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,128,128);const d=g.getImageData(0,0,128,128),a=d.data;
 for(let i=0;i<a.length;i+=4){a[i+3]=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)*a[i+3]/255;a[i]=a[i+1]=a[i+2]=255}g.putImageData(d,0,0);brushA=c;tint.clear();$('#shape').value='custom';toast('Brush loaded (white paints, black is empty)')};
$('#brload').onclick=()=>$('#brf').click();
$('#brf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{VX.setBrushImage(await VX.loadImg(URL.createObjectURL(f)))}catch(err){toast('Brush image is broken or unsupported',1)}};
// ---------- UV window becomes a draggable floating window
const g0=document.createElement('div');g0.className='grab';VX.uvp.insertBefore(g0,VX.uvp.firstChild);VX.floating(VX.uvp,g0);
// ---------- Unity helper written next to every export
const CS=`// VEXORA importer. Copy into Assets/Editor, select the exported folder in the Project window, then run Assets > VEXORA > Create Materials.
using UnityEngine;
using UnityEditor;
using System.IO;
#if UNITY_RENDER_PIPELINE_UNIVERSAL
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
#endif
public class VexoraImporter {
  [System.Serializable] public class E { public string name, baseMap, metallicSmoothness, normalMap, occlusion, emission, height; public float emissionIntensity = 1f; public bool alphaClip; }
  [System.Serializable] public class W { public E[] items; }
  [System.Serializable] public class BL { public bool enabled; public float threshold = 1f, intensity = 1f, radius = 0.4f; }
  [System.Serializable] public class BF { public BL bloom; }
  [MenuItem("Assets/VEXORA/Create Materials")]
  static void Run() {
    string dir = AssetDatabase.GetAssetPath(Selection.activeObject);
    if (!AssetDatabase.IsValidFolder(dir)) { Debug.LogError("Select the exported folder first"); return; }
    string json = File.ReadAllText(Path.Combine(dir, "materials.json"));
    W w = JsonUtility.FromJson<W>("{" + '"' + "items" + '"' + ":" + json + "}");
    foreach (E e in w.items) {
      Material m = new Material(Shader.Find("Universal Render Pipeline/Lit"));
      Tex(m, dir, e.baseMap, "_BaseMap", true, false);
      if (Tex(m, dir, e.metallicSmoothness, "_MetallicGlossMap", false, false)) { m.EnableKeyword("_METALLICSPECGLOSSMAP"); m.SetFloat("_Metallic", 1f); m.SetFloat("_Smoothness", 1f); }
      if (Tex(m, dir, e.normalMap, "_BumpMap", false, true)) m.EnableKeyword("_NORMALMAP");
      if (Tex(m, dir, e.occlusion, "_OcclusionMap", false, false)) m.EnableKeyword("_OCCLUSIONMAP");
      if (Tex(m, dir, e.emission, "_EmissionMap", true, false)) {
        m.EnableKeyword("_EMISSION");
        m.SetColor("_EmissionColor", Color.white * Mathf.Max(0f, e.emissionIntensity));
        m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.BakedEmissive;
      }
      if (e.alphaClip) { m.SetFloat("_AlphaClip", 1f); m.EnableKeyword("_ALPHATEST_ON"); m.SetFloat("_Cutoff", 0.5f); }
      AssetDatabase.CreateAsset(m, dir + "/" + e.name + ".mat");
    }
#if UNITY_RENDER_PIPELINE_UNIVERSAL
    string bp = Path.Combine(dir, "vexora_bloom.json");
    if (File.Exists(bp)) {
      BF bf = JsonUtility.FromJson<BF>(File.ReadAllText(bp));
      if (bf != null && bf.bloom != null && bf.bloom.enabled) {
        VolumeProfile prof = ScriptableObject.CreateInstance<VolumeProfile>();
        AssetDatabase.CreateAsset(prof, dir + "/VexoraBloom.asset");
        Bloom b = prof.Add<Bloom>(true);
        b.threshold.Override(bf.bloom.threshold); b.intensity.Override(bf.bloom.intensity); b.scatter.Override(Mathf.Clamp01(bf.bloom.radius));
        AssetDatabase.AddObjectToAsset(b, prof);
      }
    }
#endif
    AssetDatabase.SaveAssets();
  }
  static bool Tex(Material m, string dir, string f, string prop, bool srgb, bool normal) {
    if (string.IsNullOrEmpty(f)) return false;
    string p = dir + "/" + f;
    TextureImporter ti = AssetImporter.GetAtPath(p) as TextureImporter;
    if (ti == null) return false;
    ti.sRGBTexture = srgb; if (normal) ti.textureType = TextureImporterType.NormalMap;
    ti.SaveAndReimport();
    m.SetTexture(prop, AssetDatabase.LoadAssetAtPath<Texture2D>(p));
    return true;
  }
}
`;
VX.exportExtras=(out,z)=>{const info={bloom:{enabled:bloomOn(),threshold:+$('#bl_thr').value,intensity:+$('#bl_str').value,radius:+$('#bl_rad').value}},j=JSON.stringify(info,null,2);
 fs.writeFileSync(path.join(out,'vexora_bloom.json'),j);z.file('vexora_bloom.json',j);fs.writeFileSync(path.join(out,'VexoraImporter.cs'),CS);z.file('VexoraImporter.cs',CS)};
// ---------- settings saved per project
VX.collectSettings=()=>({lay:{...lay},theme:document.documentElement.dataset.theme,quality:$('#qual').value,bloom:{on:bloomOn(),thr:+$('#bl_thr').value,str:+$('#bl_str').value,rad:+$('#bl_rad').value},uv:winState(VX.uvp),wins:VX.winStates?VX.winStates():{}});
VX.applySettings=s=>{if(!s)return;if(s.lay){Object.assign(lay,s.lay);setLay()}if(s.theme){document.documentElement.dataset.theme=s.theme}
 if(s.bloom){$('#bl_on').checked=!!s.bloom.on;$('#bl_thr').value=s.bloom.thr;$('#bl_str').value=s.bloom.str;$('#bl_rad').value=s.bloom.rad;if(bloom){bloom.threshold=s.bloom.thr;bloom.strength=s.bloom.str;bloom.radius=s.bloom.rad}}
 if(s.quality){$('#qual').value=s.quality;applyQuality(s.quality)}winApply(VX.uvp,s.uv);if(VX.applyWins)VX.applyWins(s.wins||{})};
document.querySelectorAll('[data-th]').forEach(b=>b.addEventListener('click',()=>VX.changed()));
applyQuality('high');window.__vexoraUI=true;
