// Layer panel: readable rows (thumbnail, name, blend/opacity, mask badge), drag to reorder, visibility and a "more" menu.
const VX=window.VX,$=s=>document.querySelector(s);
const EYE='<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>';
const BL={'source-over':'Normal',multiply:'Multiply',screen:'Screen',overlay:'Overlay',lighten:'Lighten',darken:'Darken','color-dodge':'Dodge','color-burn':'Burn'};
const cloneC=c=>{const n=VX.mk();n.getContext('2d').drawImage(c,0,0);return n};
function layerOp(fn){const m=VX.cm();if(!m||!m.userData.L)return;const L=m.userData.L,b=VX.layerSnapshot(L);fn(L,m);VX.recordLayerChange(m,L,b);VX.compose(m);VX.lui()}
VX.layerOp=layerOp;
function openMenu(x,y,i){const m=VX.cm();if(!m||!m.userData.L)return;const L=m.userData.L,l=L.layers[i],n=L.layers.length;if(!l)return;
 const swap=(a,b)=>layerOp(L=>{[L.layers[a],L.layers[b]]=[L.layers[b],L.layers[a]];L.a=b});
 VX.menu(x,y,[{head:l.name},{label:'Rename…',fn:async()=>{const v=await VX.ask('Layer name',l.name);if(v)layerOp(()=>{l.name=v})}},
  {label:'Duplicate',fn:()=>layerOp(L=>{const c={};VX.CH.forEach(k=>c[k]=cloneC(l.c[k]));L.layers.splice(i+1,0,{...l,name:l.name+' copy',c,mask:l.mask&&cloneC(l.mask)});L.a=i+1})},
  {label:l.mask?'Remove mask':'Add mask',fn:()=>layerOp(()=>{l.mask=l.mask?null:VX.mk('#fff')})},
  {label:l.vis?'Hide':'Show',fn:()=>layerOp(()=>{l.vis=!l.vis})},
  {label:'Clear layer',fn:()=>layerOp(()=>{VX.CH.forEach(k=>l.c[k].getContext('2d').clearRect(0,0,VX.S,VX.S))})},
  {label:'Move up',off:i>=n-1,fn:()=>swap(i,i+1)},{label:'Move down',off:i<=0,fn:()=>swap(i,i-1)},
  {label:'Merge down',off:i<=0,fn:()=>layerOp(L=>{const b=L.layers[i-1];VX.CH.forEach(k=>{const g=b.c[k].getContext('2d');let s=l.c[k];if(l.mask){const t=cloneC(s),tg=t.getContext('2d');tg.globalCompositeOperation='destination-in';tg.drawImage(l.mask,0,0);s=t}g.save();g.globalAlpha=l.op;g.globalCompositeOperation=l.bl;g.drawImage(s,0,0);g.restore()});L.layers.splice(i,1);L.a=i-1})},
  '-',{label:'Delete layer',off:n<2,fn:()=>layerOp(L=>{L.layers.splice(i,1);L.a=Math.max(0,i-1)})}])}
VX.layersUI=(d,m,L)=>{d.innerHTML='';const n=L.layers.length;let dragFrom=-1;
 for(let i=n-1;i>=0;i--){const l=L.layers[i],row=document.createElement('div');row.className='lrow'+(i===L.a?' sel':'')+(l.vis?'':' off');row.draggable=true;
  row.innerHTML=`<span class="eye" title="Show / hide">${EYE}</span><canvas class="lth" width="36" height="36"></canvas><div class="ln"><b></b><span></span></div>${l.mask?'<i class="lmk" title="Has a mask">M</i>':''}<button class="lmore" title="More actions">&#8943;</button>`;
  row.querySelector('b').textContent=l.name;row.querySelector('.ln span').textContent=(BL[l.bl]||l.bl)+' · '+Math.round(l.op*100)+'%'+(l.tmp?' · preview':'');
  try{row.querySelector('canvas').getContext('2d').drawImage(l.c.albedo,0,0,36,36)}catch(e){}
  row.querySelector('.eye').onclick=e=>{e.stopPropagation();layerOp(()=>{l.vis=!l.vis})};
  row.querySelector('.lmore').onclick=e=>{e.stopPropagation();const r=e.target.getBoundingClientRect();openMenu(r.left,r.bottom+2,i)};
  row.onclick=()=>{L.a=i;VX.lui();$('#lop').value=l.op;$('#lbl').value=l.bl};
  row.ondblclick=async e=>{if(e.target.closest('.eye,.lmore'))return;const v=await VX.ask('Layer name',l.name);if(v)layerOp(()=>{l.name=v})};
  row.oncontextmenu=e=>{e.preventDefault();L.a=i;openMenu(e.clientX,e.clientY,i)};
  row.ondragstart=e=>{dragFrom=i;e.dataTransfer.setData('text/x-layer',String(i));e.dataTransfer.effectAllowed='move'};
  row.ondragover=e=>{if(dragFrom<0)return;e.preventDefault();row.classList.add('dragover')};row.ondragleave=()=>row.classList.remove('dragover');
  row.ondrop=e=>{e.preventDefault();row.classList.remove('dragover');if(dragFrom<0||dragFrom===i)return;const from=dragFrom;dragFrom=-1;layerOp(L=>{const[x]=L.layers.splice(from,1);L.layers.splice(i,0,x);L.a=i})};
  d.appendChild(row)}};
