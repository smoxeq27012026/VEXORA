// OpenCode look: tidy toolbar (grouped, no scrolling), project title, viewport colours that follow the theme.
const VX=window.VX,T=VX.T,$=s=>document.querySelector(s),top=$('#top');
const sep=()=>{const s=document.createElement('i');s.className='tsep';return s};
['[data-m=select]','#nodeb','#undo','#exp2'].forEach(q=>{const el=top.querySelector(q);if(el)top.insertBefore(sep(),el)});
const title=document.createElement('span');title.id='ptitle';const home=$('#homeb');if(home)home.after(title);
setInterval(()=>{const P=VX.projectApi&&VX.projectApi.get(),t=P?P.meta.name:'';if(title.textContent!==t)title.textContent=t},400);
const BG={dark:0x171717,gray:0x262627,light:0xdcdcdc};
const setBg=()=>VX.sc.background=new T.Color(BG[document.documentElement.dataset.theme]||BG.dark);
new MutationObserver(setBg).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});setBg();
VX.grid.material.transparent=true;VX.grid.material.opacity=.45;
