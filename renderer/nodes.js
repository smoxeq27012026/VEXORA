// Node editor: procedural textures, randomizers, scatter (stickers), mixing and masks.
// "Apply to layer" bakes the Output nodes into a new layer (channels + optional mask) with undo.
const fs=require('fs'),path=require('path');
const VX=window.VX,$=s=>document.querySelector(s),S=VX.S,HDR=26,ROW=22,W=176;
const COL={src:'#2d3a33',tex:'#3b342a',op:'#2a3444',out:'#43303a'};
const R=(k,min,max,step,v)=>({k,t:'r',min,max,step,v});
const NT={
 color:{t:'Color',c:'src',in:[],ps:[{k:'col',t:'c',v:'#b5651d'}]},
 image:{t:'Image',c:'src',in:[],ps:[{k:'path',t:'f',v:''}]},
 noise:{t:'Noise',c:'tex',in:[],ps:[R('scale',1,64,1,8),R('seed',0,99,1,1),R('contrast',.5,6,.1,2)]},
 random:{t:'Randomizer',c:'tex',in:[],ps:[R('cells',2,128,1,16),R('seed',0,99,1,1),{k:'color',t:'b',v:false}]},
 gradient:{t:'Gradient',c:'tex',in:[],ps:[R('angle',0,360,1,90)]},
 checker:{t:'Checker',c:'tex',in:[],ps:[R('tiles',2,32,1,8)]},
 scatter:{t:'Scatter',c:'tex',in:['Image'],ps:[R('count',1,400,1,40),R('size',2,80,1,14),R('vary',0,1,.05,.5),R('rotate',0,360,1,360),R('minOp',0,1,.05,.6),R('seed',0,99,1,3)]},
 mix:{t:'Mix',c:'op',in:['A','B','Mask'],ps:[{k:'mode',t:'s',o:['normal','multiply','add','screen','overlay','difference'],v:'normal'},R('fac',0,1,.05,1)]},
 invert:{t:'Invert',c:'op',in:['In'],ps:[]},
 levels:{t:'Levels',c:'op',in:['In'],ps:[R('bright',0,2,.05,1),R('contrast',0,3,.05,1)]},
 threshold:{t:'Threshold',c:'op',in:['In'],ps:[R('level',0,1,.01,.5),R('soft',0,.5,.01,.05)]},
 blur:{t:'Blur',c:'op',in:['In'],ps:[R('radius',0,40,1,4)]},
 normal:{t:'Height to Normal',c:'op',in:['Height'],ps:[R('strength',0,10,.1,3)]},
 output:{t:'Output',c:'out',out:false,in:['In'],ps:[{k:'target',t:'s',o:['albedo','metal','rough','emis','normal','ao','height','mask','decalmask'],v:'albedo'}]}};
let G={nodes:[],links:[],nid:1,view:{x:30,y:30,z:1}},selNode=0;
const snapG=()=>JSON.stringify({nodes:G.nodes,links:G.links,nid:G.nid});let gb=snapG();
function commit(){const a=snapG();if(a===gb)return;const b=gb;gb=a;VX.record({scene:true,kind:'custom',undo:()=>setG(b),redo:()=>setG(a)})}
function setG(s){const o=JSON.parse(s);G.nodes=o.nodes;G.links=o.links;G.nid=o.nid;gb=s;selNode=0;if(!win.hidden)render();VX.changed()}const thumbs=new Map(),imgCache=new Map();
// ----- evaluation (resolution independent: N is the canvas size)
const C=N=>{const c=document.createElement('canvas');c.width=c.height=N;return c};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hs=(x,y,s)=>{let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const vn=(x,y,p,s)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),m=a=>((a%p)+p)%p,a=hs(m(ix),m(iy),s),b=hs(m(ix+1),m(iy),s),c=hs(m(ix),m(iy+1),s),d=hs(m(ix+1),m(iy+1),s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const lum=(q,i)=>q[i]*.3+q[i+1]*.59+q[i+2]*.11;
function getImg(p){if(!p)return null;if(imgCache.has(p))return imgCache.get(p);imgCache.set(p,null);
 try{const ext=path.extname(p).slice(1).toLowerCase(),b=fs.readFileSync(p);VX.loadImg(URL.createObjectURL(new Blob([b],{type:'image/'+(ext==='jpg'?'jpeg':ext)}))).then(i=>{imgCache.set(p,i);refresh()}).catch(()=>VX.toast('Image node: broken or unsupported image '+path.basename(p),1))}catch(e){VX.toast('Image node: cannot read '+path.basename(p),1)}return null}
const filt=(N,s,f)=>{const c=C(N),g=c.getContext('2d');if(s){g.filter=f;g.drawImage(s,0,0)}return c};
const px=(N,s,fn)=>{const c=C(N),g=c.getContext('2d',{willReadFrequently:true});if(s){g.drawImage(s,0,0);const d=g.getImageData(0,0,N,N);fn(d.data,N);g.putImageData(d,0,0)}return c};
const EV={
 color:(n,N)=>{const c=C(N),g=c.getContext('2d');g.fillStyle=n.p.col;g.fillRect(0,0,N,N);return c},
 image:(n,N)=>{const c=C(N),i=getImg(n.p.path);if(i)c.getContext('2d').drawImage(i,0,0,N,N);return c},
 noise:(n,N)=>{const c=C(N),g=c.getContext('2d'),d=g.createImageData(N,N),sc=Math.round(n.p.scale),sd=n.p.seed|0,ct=+n.p.contrast;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0,a=.5,f=sc,t=0;for(let o=0;o<3;o++){v+=a*vn(x/N*f,y/N*f,f,sd+o*17);t+=a;a*=.5;f*=2}v=Math.max(0,Math.min(1,(v/t-.5)*ct+.5))*255;const i=(y*N+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);return c},
 random:(n,N)=>{const c=C(N),g=c.getContext('2d'),d=g.createImageData(N,N),k=Math.round(n.p.cells),sd=n.p.seed|0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const cx=Math.floor(x/N*k),cy=Math.floor(y/N*k),i=(y*N+x)*4;if(n.p.color){d.data[i]=hs(cx,cy,sd)*255;d.data[i+1]=hs(cx,cy,sd+1)*255;d.data[i+2]=hs(cx,cy,sd+2)*255}else d.data[i]=d.data[i+1]=d.data[i+2]=hs(cx,cy,sd)*255;d.data[i+3]=255}g.putImageData(d,0,0);return c},
 gradient:(n,N)=>{const c=C(N),g=c.getContext('2d'),a=n.p.angle*Math.PI/180,dx=Math.cos(a)*N/2,dy=Math.sin(a)*N/2,gr=g.createLinearGradient(N/2-dx,N/2-dy,N/2+dx,N/2+dy);gr.addColorStop(0,'#000');gr.addColorStop(1,'#fff');g.fillStyle=gr;g.fillRect(0,0,N,N);return c},
 checker:(n,N)=>{const c=C(N),g=c.getContext('2d'),k=Math.round(n.p.tiles),s=N/k;g.fillStyle='#fff';g.fillRect(0,0,N,N);g.fillStyle='#000';for(let i=0;i<k;i++)for(let j=0;j<k;j++)if((i+j)%2)g.fillRect(i*s,j*s,s+1,s+1);return c},
 scatter:(n,N,inp)=>{const c=C(N),g=c.getContext('2d'),src=inp(0);if(!src)return c;const r=rng(n.p.seed|0),sz=n.p.size/100*N;
  for(let i=0;i<n.p.count;i++){const x=r()*N,y=r()*N,s=sz*(1-n.p.vary*r()*.8),a=(r()-.5)*n.p.rotate*Math.PI/180,op=n.p.minOp+(1-n.p.minOp)*r();
   for(const ox of[-N,0,N])for(const oy of[-N,0,N]){const X=x+ox,Y=y+oy;if(X<-s||X>N+s||Y<-s||Y>N+s)continue;g.save();g.globalAlpha=op;g.translate(X,Y);g.rotate(a);g.drawImage(src,-s/2,-s/2,s,s);g.restore()}}return c},
 mix:(n,N,inp)=>{const c=C(N),g=c.getContext('2d'),A=inp(0),B=inp(1),M=inp(2);if(A)g.drawImage(A,0,0);
  if(B){let L=B;if(M){L=C(N);const lg=L.getContext('2d');lg.drawImage(B,0,0);const m=px(N,M,q=>{for(let i=0;i<q.length;i+=4){q[i+3]=lum(q,i)*q[i+3]/255;q[i]=q[i+1]=q[i+2]=255}});lg.globalCompositeOperation='destination-in';lg.drawImage(m,0,0)}
   g.globalAlpha=n.p.fac;g.globalCompositeOperation={normal:'source-over',multiply:'multiply',add:'lighter',screen:'screen',overlay:'overlay',difference:'difference'}[n.p.mode];g.drawImage(L,0,0)}return c},
 invert:(n,N,inp)=>filt(N,inp(0),'invert(1)'),
 levels:(n,N,inp)=>filt(N,inp(0),`brightness(${n.p.bright}) contrast(${n.p.contrast})`),
 blur:(n,N,inp)=>filt(N,inp(0),`blur(${n.p.radius*N/1024}px)`),
 threshold:(n,N,inp)=>px(N,inp(0),q=>{const t=n.p.level*255,s=Math.max(.5,n.p.soft*255);for(let i=0;i<q.length;i+=4){const v=Math.max(0,Math.min(1,(lum(q,i)-(t-s))/(2*s)))*255;q[i]=q[i+1]=q[i+2]=v;q[i+3]=255}}),
 normal:(n,N,inp)=>{const s=inp(0);if(!s)return C(N);const c=C(N),g=c.getContext('2d',{willReadFrequently:true}),h=C(N).getContext('2d',{willReadFrequently:true});h.drawImage(s,0,0);const q=h.getImageData(0,0,N,N).data,o=g.createImageData(N,N),k=n.p.strength/255*4,H=(x,y)=>lum(q,(((y+N)%N)*N+((x+N)%N))*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const nx=-(H(x+1,y)-H(x-1,y))*k,ny=(H(x,y+1)-H(x,y-1))*k,l=Math.hypot(nx,ny,1),i=(y*N+x)*4;o.data[i]=(nx/l*.5+.5)*255;o.data[i+1]=(ny/l*.5+.5)*255;o.data[i+2]=(1/l*.5+.5)*255;o.data[i+3]=255}g.putImageData(o,0,0);return c},
 output:(n,N,inp)=>inp(0)};
function ev(id,N,memo){if(memo.has(id))return memo.get(id);memo.set(id,null);const n=G.nodes.find(x=>x.id===id);if(!n)return null;
 const inp=i=>{const l=G.links.find(l=>l.b===id&&l.i===i);return l?ev(l.a,N,memo):null},r=EV[n.type](n,N,inp);memo.set(id,r);return r}
// ----- window + DOM
const win=document.createElement('div');win.className='fwin';win.id='nodewin';win.hidden=true;win.style.cssText='left:300px;top:110px;width:800px;height:500px';
win.innerHTML='<div class="fh"><b>Nodes</b><button id="nd_add">+ Add</button><button id="nd_tpl">Templates</button><button id="nd_apply" class="on" title="Bake the Output nodes into a new layer">Apply to layer</button><button id="nd_clear">Clear</button><button id="nd_x" title="Close">&#10005;</button></div><div class="nbody"><div class="nworld"><svg><g id="nd_w"></g><path id="nd_tmp" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"></path></svg></div></div>';
document.body.appendChild(win);VX.floating(win,win.querySelector('.fh'));
const body=win.querySelector('.nbody'),world=win.querySelector('.nworld'),wg=win.querySelector('#nd_w'),tmp=win.querySelector('#nd_tmp');
const setView=()=>world.style.transform=`translate(${G.view.x}px,${G.view.y}px) scale(${G.view.z})`;
const wpos=e=>{const r=body.getBoundingClientRect();return[(e.clientX-r.left-G.view.x)/G.view.z,(e.clientY-r.top-G.view.y)/G.view.z]};
const outPos=n=>[n.x+W,n.y+HDR+11],inPos=(n,i)=>[n.x,n.y+HDR+ROW*i+11];
const bez=(a,b)=>{const d=Math.max(40,Math.abs(b[0]-a[0])*.5);return`M${a[0]},${a[1]} C${a[0]+d},${a[1]} ${b[0]-d},${b[1]} ${b[0]},${b[1]}`};
function wires(){wg.innerHTML='';G.links.forEach(l=>{const a=G.nodes.find(n=>n.id===l.a),b=G.nodes.find(n=>n.id===l.b);if(!a||!b)return;const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',bez(outPos(a),inPos(b,l.i)));p.setAttribute('fill','none');p.setAttribute('stroke','#7d838c');p.setAttribute('stroke-width','2');wg.appendChild(p)})}
let tT=null;const refresh=()=>{clearTimeout(tT);tT=setTimeout(drawThumbs,120)};
function drawThumbs(){if(win.hidden)return;const memo=new Map();G.nodes.forEach(n=>{const cv=thumbs.get(n.id);if(!cv)return;const r=ev(n.id,64,memo),g=cv.getContext('2d');g.clearRect(0,0,64,64);if(r)g.drawImage(r,0,0)})}
function add(type,x,y,p){const t=NT[type],n={id:G.nid++,type,x,y,p:Object.fromEntries(t.ps.map(q=>[q.k,q.v]))};Object.assign(n.p,p||{});G.nodes.push(n);return n}
const link=(a,b,i=0)=>G.links.push({a:a.id,b:b.id,i});
const reaches=(from,to)=>{if(from===to)return true;return G.links.some(l=>l.a===from&&reaches(l.b,to))};
function nodeEl(n){const t=NT[n.type],e=document.createElement('div');e.className='nn'+(selNode===n.id?' sel':'');e.style.left=n.x+'px';e.style.top=n.y+'px';e.dataset.id=n.id;
 let h=`<div class="nh" style="background:${COL[t.c]}">${t.t}<i title="Delete node">&#10005;</i></div>`;
 for(let r=0;r<Math.max(1,t.in.length);r++)h+=`<div class="nr">${t.in[r]?`<i class="sk in" data-i="${r}" data-n="${n.id}"></i>${t.in[r]}`:''}${r===0&&t.out!==false?`<i class="sk out" data-n="${n.id}"></i>`:''}</div>`;
 h+='<div class="np"></div>';e.innerHTML=h;const np=e.querySelector('.np');
 t.ps.forEach(p=>{const row=document.createElement('div');row.className='row';const lb=document.createElement('label');lb.textContent=p.k;row.appendChild(lb);let el;
  if(p.t==='r'){el=document.createElement('input');el.type='range';Object.assign(el,{min:p.min,max:p.max,step:p.step});el.value=n.p[p.k];el.oninput=()=>{n.p[p.k]=+el.value;refresh()}}
  else if(p.t==='c'){el=document.createElement('input');el.type='color';el.value=n.p[p.k];el.oninput=()=>{n.p[p.k]=el.value;refresh()}}
  else if(p.t==='b'){el=document.createElement('input');el.type='checkbox';el.checked=!!n.p[p.k];el.onchange=()=>{n.p[p.k]=el.checked;refresh()}}
  else if(p.t==='s'){el=document.createElement('select');p.o.forEach(o=>{const op=document.createElement('option');op.textContent=o;el.appendChild(op)});el.value=n.p[p.k];el.onchange=()=>{n.p[p.k]=el.value;refresh()}}
  else{el=document.createElement('button');el.textContent=n.p.path?path.basename(n.p.path):'Choose…';el.onclick=()=>{const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=()=>{const file=f.files[0];if(file&&file.path){n.p.path=file.path;el.textContent=file.name;imgCache.delete(file.path);refresh();commit()}};f.click()}}
  row.appendChild(el);np.appendChild(row);if(el.tagName!=='BUTTON')el.addEventListener('change',commit)});
 if(t.out!==false){const c=document.createElement('canvas');c.width=c.height=64;e.appendChild(c);thumbs.set(n.id,c)}return e}
function render(){world.querySelectorAll('.nn').forEach(e=>e.remove());thumbs.clear();G.nodes.forEach(n=>world.appendChild(nodeEl(n)));wires();setView();refresh()}
const select=id=>{selNode=id;world.querySelectorAll('.nn').forEach(x=>x.classList.toggle('sel',+x.dataset.id===id))};
// ----- interaction
body.addEventListener('pointerdown',e=>{
 const sk=e.target.closest('.sk');
 if(sk){e.stopPropagation();e.preventDefault();let from=null;
  if(sk.classList.contains('out'))from=+sk.dataset.n;else{const i=G.links.findIndex(l=>l.b===+sk.dataset.n&&l.i===+sk.dataset.i);if(i<0)return;from=G.links[i].a;G.links.splice(i,1);wires()}
  const a=G.nodes.find(n=>n.id===from),mv=ev=>tmp.setAttribute('d',bez(outPos(a),wpos(ev)));
  const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);tmp.setAttribute('d','');const t=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.sk.in');
   if(t&&+t.dataset.n!==from&&!reaches(+t.dataset.n,from)){G.links=G.links.filter(l=>!(l.b===+t.dataset.n&&l.i===+t.dataset.i));G.links.push({a:from,b:+t.dataset.n,i:+t.dataset.i})}wires();refresh();commit();VX.changed()};
  mv(e);addEventListener('pointermove',mv);addEventListener('pointerup',up);return}
 const nh=e.target.closest('.nh');
 if(nh){const el=nh.parentElement,id=+el.dataset.id,n=G.nodes.find(x=>x.id===id);e.stopPropagation();e.preventDefault();
  if(e.target.tagName==='I'){G.nodes=G.nodes.filter(x=>x.id!==id);G.links=G.links.filter(l=>l.a!==id&&l.b!==id);render();commit();VX.changed();return}
  select(id);const[x0,y0]=wpos(e),nx=n.x,ny=n.y,mv=ev=>{const[x,y]=wpos(ev);n.x=Math.round(nx+x-x0);n.y=Math.round(ny+y-y0);el.style.left=n.x+'px';el.style.top=n.y+'px';wires()};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);commit();VX.changed()};addEventListener('pointermove',mv);addEventListener('pointerup',up);return}
 if(e.target.closest('.nn')||e.button===2)return;
 const sx=e.clientX,sy=e.clientY,vx=G.view.x,vy=G.view.y;body.style.cursor='grabbing';const mv=ev=>{G.view.x=vx+ev.clientX-sx;G.view.y=vy+ev.clientY-sy;setView()};
 const up=()=>{body.style.cursor='';removeEventListener('pointermove',mv);removeEventListener('pointerup',up);VX.changed()};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
body.addEventListener('wheel',e=>{e.preventDefault();const r=body.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,z0=G.view.z,z=Math.max(.35,Math.min(2,z0*(e.deltaY<0?1.12:.89)));G.view.x=mx-(mx-G.view.x)/z0*z;G.view.y=my-(my-G.view.y)/z0*z;G.view.z=z;setView()},{passive:false});
body.addEventListener('contextmenu',e=>{e.preventDefault();const sk=e.target.closest('.sk.in');if(sk){G.links=G.links.filter(l=>!(l.b===+sk.dataset.n&&l.i===+sk.dataset.i));wires();refresh();commit();return}const[x,y]=wpos(e);addMenu(e.clientX,e.clientY,x,y)});
function addMenu(cx,cy,x,y){const grp=[['Sources','src'],['Textures','tex'],['Operations','op'],['Output','out']],items=[];
 grp.forEach(([h,c])=>{items.push({head:h});Object.keys(NT).filter(k=>NT[k].c===c).forEach(k=>items.push({label:NT[k].t,sub:1,fn:()=>{const n=add(k,Math.round(x),Math.round(y));render();select(n.id);commit();VX.changed()}}))});VX.menu(cx,cy,items)}
const center=()=>[(body.clientWidth/2-G.view.x)/G.view.z-60,(body.clientHeight/2-G.view.y)/G.view.z-60];
$('#nd_add').onclick=e=>{const r=e.target.getBoundingClientRect(),[x,y]=center();addMenu(r.left,r.bottom+4,x,y)};
const TPL={
 'Dirt overlay (colour + noise mask)':()=>{const c=add('color',20,20,{col:'#4a3320'}),o1=add('output',480,20,{target:'albedo'}),n=add('noise',20,150,{scale:6,contrast:3.5}),t=add('threshold',250,150,{level:.55,soft:.08}),o2=add('output',480,150,{target:'mask'});link(c,o1);link(n,t);link(t,o2)},
 'Roughness variation':()=>{const n=add('noise',20,20,{scale:12,contrast:1.6}),l=add('levels',250,20,{bright:1,contrast:1.2}),o=add('output',480,20,{target:'rough'});link(n,l);link(l,o)},
 'Scattered stickers (pick an image)':()=>{const i=add('image',20,20),s=add('scatter',250,20),a=add('output',480,20,{target:'albedo'}),b=add('output',480,150,{target:'height'});link(i,s);link(s,a);link(s,b)},
 'Random tint per tile':()=>{const r=add('random',20,20,{cells:12,color:true}),m=add('mix',250,20,{mode:'multiply'}),c=add('color',20,150,{col:'#ffffff'}),o=add('output',480,20,{target:'albedo'});link(c,m,0);link(r,m,1);link(m,o)}};
$('#nd_tpl').onclick=e=>{const r=e.target.getBoundingClientRect();VX.menu(r.left,r.bottom+4,Object.keys(TPL).map(k=>({label:k,fn:()=>{TPL[k]();render();commit();VX.changed()}})))};
$('#nd_clear').onclick=async()=>{if(G.nodes.length&&!(await VX.confirm('Remove all nodes?')))return;G.nodes=[];G.links=[];render();commit();VX.changed()};
$('#nd_x').onclick=()=>toggle(false);
function toggle(v){win.hidden=v===undefined?!win.hidden:!v;if(!win.hidden){if(!G.nodes.length){TPL['Dirt overlay (colour + noise mask)']();gb=snapG()}render()}$('#nodeb')&&$('#nodeb').classList.toggle('on',!win.hidden);VX.changed()}
// ----- bake into the active mesh
$('#nd_apply').onclick=()=>{const m=VX.cm();if(!m){VX.toast('Select a mesh first',1);return}const outs=G.nodes.filter(n=>n.type==='output'&&n.p.target!=='decalmask');if(!outs.length){VX.toast('Add an Output node',1);return}
 VX.toast('Baking graph…');setTimeout(()=>{const L=VX.ensure(m);if(!L)return;const before=VX.layerSnapshot(L),l=VX.newLayer('Nodes'),memo=new Map();let done=0;
  outs.forEach(o=>{const src=ev(o.id,S,memo);if(!src)return;const t=o.p.target;
   if(t==='mask'){const mc=VX.mk(),g=mc.getContext('2d');g.drawImage(src,0,0);const d=g.getImageData(0,0,S,S),q=d.data;for(let i=0;i<q.length;i+=4){q[i+3]=lum(q,i)*q[i+3]/255;q[i]=q[i+1]=q[i+2]=255}g.putImageData(d,0,0);l.mask=mc}
   else l.c[t].getContext('2d').drawImage(src,0,0);done++});
  if(!done){VX.toast('Outputs have no input connected',1);return}L.layers.push(l);L.a=L.layers.length-1;VX.recordLayerChange(m,L,before);VX.compose(m);VX.lui();VX.toast('Applied: new layer "Nodes"')},30)};
// ----- toolbar button, hotkey, project data
$('#top #uvb').insertAdjacentHTML('beforebegin','<button id="nodeb" title="Node editor (N)"><svg viewBox="0 0 24 24"><path d="M3 5h7v5H3zM14 14h7v5h-7zM10 8h2a2 2 0 0 1 2 2v4"/></svg></button>');
$('#nodeb').onclick=()=>toggle();addEventListener('keydown',e=>{const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'))return;if(e.key.toLowerCase()==='n'&&!e.ctrlKey)toggle()});
VX.hooks.push({save:prj=>{prj.nodes=JSON.parse(JSON.stringify(G))},load:prj=>{if(prj.nodes&&prj.nodes.nodes){G=prj.nodes;selNode=0;if(!win.hidden)render()}else{G={nodes:[],links:[],nid:1,view:{x:30,y:30,z:1}}}gb=snapG()}});
VX.winStates=()=>({nodes:VX.winState(win)});VX.applyWins=w=>{if(w.nodes)VX.winApply(win,w.nodes);if(!win.hidden)render();$('#nodeb').classList.toggle('on',!win.hidden)};
VX.nodes={evalTarget:(t,N)=>{const o=G.nodes.find(x=>x.type==='output'&&x.p.target===t);return o?ev(o.id,N,new Map()):null},addImage:p=>{win.hidden=false;const[x,y]=center(),n=add('image',Math.round(x),Math.round(y),{path:p});render();select(n.id);$('#nodeb').classList.add('on')},toggle};
