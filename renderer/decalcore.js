// Pure projection-decal baking (no DOM, no three.js): rasterises mesh triangles in UV space and, for every texel,
// projects its 3D position into the decal box. Result: correct, non-stretched decals across any surface.
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a||1e-6)));return t*t*(3-2*t)};
function samp(a,w,h,u,v,o){u=Math.max(0,Math.min(1,u))*w-.5;v=Math.max(0,Math.min(1,v))*h-.5;const x0=Math.max(0,Math.floor(u)),y0=Math.max(0,Math.floor(v)),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),fx=Math.max(0,u-x0),fy=Math.max(0,v-y0);
 for(let c=0;c<4;c++){const t=a[(y0*w+x0)*4+c]*(1-fx)+a[(y0*w+x1)*4+c]*fx,b=a[(y1*w+x0)*4+c]*(1-fx)+a[(y1*w+x1)*4+c]*fx;o[c]=t*(1-fy)+b*fy}}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function bake(o){
 const{pos,uv,idx,S,P0,F,Rt,Up,sx,sy,depth,cosMax,op,dec,wear}=o,hx=sx/2,hy=sy/2,N=[-F[0],-F[1],-F[2]],n=idx?idx.length:pos.length/3,tris=[];
 let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;const V=[[0,0,0],[0,0,0],[0,0,0]],D=[[0,0,0],[0,0,0],[0,0,0]];
 for(let t=0;t<n;t+=3){const ix=[idx?idx[t]:t,idx?idx[t+1]:t+1,idx?idx[t+2]:t+2];let ox=0,oy=0,oz=0,px=0,py=0,pz=0;
  for(let k=0;k<3;k++){const i=ix[k]*3,v=V[k];v[0]=pos[i];v[1]=pos[i+1];v[2]=pos[i+2];const d=D[k];d[0]=v[0]-P0[0];d[1]=v[1]-P0[1];d[2]=v[2]-P0[2];const x=dot(d,Rt),y=dot(d,Up),z=dot(d,F);
   if(x<-hx)ox++;if(x>hx)px++;if(y<-hy)oy++;if(y>hy)py++;if(z<-depth*.3)oz++;if(z>depth)pz++}
  if(ox===3||px===3||oy===3||py===3||oz===3||pz===3)continue;
  const e1=[V[1][0]-V[0][0],V[1][1]-V[0][1],V[1][2]-V[0][2]],e2=[V[2][0]-V[0][0],V[2][1]-V[0][1],V[2][2]-V[0][2]];
  let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];const l=Math.hypot(nx,ny,nz);if(l<1e-12)continue;nx/=l;ny/=l;nz/=l;
  const nd=nx*N[0]+ny*N[1]+nz*N[2];if(nd<=.02||nd<cosMax-.2)continue;
  const u=[uv[ix[0]*2],uv[ix[1]*2],uv[ix[2]*2]],vv=[uv[ix[0]*2+1],uv[ix[1]*2+1],uv[ix[2]*2+1]];
  for(let k=0;k<3;k++){const X=u[k]*S,Y=(1-vv[k])*S;minx=Math.min(minx,X);maxx=Math.max(maxx,X);miny=Math.min(miny,Y);maxy=Math.max(maxy,Y)}
  const du1=u[1]-u[0],dv1=vv[1]-vv[0],du2=u[2]-u[0],dv2=vv[2]-vv[0],det=du1*dv2-du2*dv1;let T=[1,0,0],B=[0,1,0];
  if(Math.abs(det)>1e-12){T=[(e1[0]*dv2-e2[0]*dv1)/det,(e1[1]*dv2-e2[1]*dv1)/det,(e1[2]*dv2-e2[2]*dv1)/det];B=[(e2[0]*du1-e1[0]*du2)/det,(e2[1]*du1-e1[1]*du2)/det,(e2[2]*du1-e1[2]*du2)/det];
   const lt=Math.hypot(...T)||1,lb=Math.hypot(...B)||1;T=T.map(x=>x/lt);B=B.map(x=>x/lb)}
  tris.push({ix,u,v:vv,nd,nf:[nx,ny,nz],T,B,P:[V[0].slice(),V[1].slice(),V[2].slice()]})}
 if(!tris.length)return null;
 const rx=Math.max(0,Math.floor(minx)-2),ry=Math.max(0,Math.floor(miny)-2),rw=Math.min(S,Math.ceil(maxx)+3)-rx,rh=Math.min(S,Math.ceil(maxy)+3)-ry;if(rw<=0||rh<=0)return null;
 const keys=Object.keys(dec.ch),buf={};keys.forEach(k=>buf[k]=new Uint8ClampedArray(rw*rh*4));const alb=dec.ch.albedo,s4=[0,0,0,0],o4=[0,0,0,0];let count=0;
 const put=(b,i,r,g,bl,a)=>{const da=b[i+3]/255,oa=a+da*(1-a);if(oa<=0)return;const w=da*(1-a);b[i]=(r*a+b[i]*w)/oa;b[i+1]=(g*a+b[i+1]*w)/oa;b[i+2]=(bl*a+b[i+2]*w)/oa;b[i+3]=oa*255};
 for(const t of tris){const X=t.u.map(q=>q*S),Y=t.v.map(q=>(1-q)*S),area=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]);if(Math.abs(area)<1e-6)continue;
  const x0=Math.max(rx,Math.floor(Math.min(...X))),x1=Math.min(rx+rw-1,Math.ceil(Math.max(...X))),y0=Math.max(ry,Math.floor(Math.min(...Y))),y1=Math.min(ry+rh-1,Math.ceil(Math.max(...Y)));
  const fade=sstep(cosMax,cosMax+.2,t.nd);
  for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const cx=px+.5,cy=py+.5,
    w0=((X[1]-cx)*(Y[2]-cy)-(X[2]-cx)*(Y[1]-cy))/area,w1=((X[2]-cx)*(Y[0]-cy)-(X[0]-cx)*(Y[2]-cy))/area,w2=1-w0-w1;if(w0<-.001||w1<-.001||w2<-.001)continue;
    const P=[w0*t.P[0][0]+w1*t.P[1][0]+w2*t.P[2][0],w0*t.P[0][1]+w1*t.P[1][1]+w2*t.P[2][1],w0*t.P[0][2]+w1*t.P[1][2]+w2*t.P[2][2]],d=[P[0]-P0[0],P[1]-P0[1],P[2]-P0[2]],
     x=dot(d,Rt),y=dot(d,Up),z=dot(d,F);if(x<-hx||x>hx||y<-hy||y>hy||z<-depth*.3||z>depth)continue;
    const u=x/sx+.5,v=.5-y/sy;samp(alb.a,alb.w,alb.h,u,v,s4);let a=s4[3]/255*fade*op;if(z>depth*.7)a*=1-(z-depth*.7)/(depth*.3);if(wear)a*=wear(u,v);if(a<=.002)continue;
    const i=((py-ry)*rw+(px-rx))*4;count++;put(buf.albedo,i,s4[0],s4[1],s4[2],a);
    for(const k of keys){if(k==='albedo')continue;const c=dec.ch[k];samp(c.a,c.w,c.h,u,v,o4);
     if(k==='normal'){const nx=o4[0]/127.5-1,ny=o4[1]/127.5-1,nz=o4[2]/127.5-1,wx=nx*Rt[0]+ny*Up[0]+nz*N[0],wy=nx*Rt[1]+ny*Up[1]+nz*N[1],wz=nx*Rt[2]+ny*Up[2]+nz*N[2];
      let tx=wx*t.T[0]+wy*t.T[1]+wz*t.T[2],ty=wx*t.B[0]+wy*t.B[1]+wz*t.B[2],tz=wx*t.nf[0]+wy*t.nf[1]+wz*t.nf[2];const l=Math.hypot(tx,ty,tz)||1;put(buf.normal,i,(tx/l*.5+.5)*255,(ty/l*.5+.5)*255,(tz/l*.5+.5)*255,a)}
     else if(k==='emis')put(buf.emis,i,o4[0],o4[1],o4[2],a);else put(buf[k],i,o4[0],o4[0],o4[0],a)}}}
 if(!count)return null;
 // 1px dilation so bilinear filtering / mip levels do not show seams
 keys.forEach(k=>{const b=buf[k],src=buf.albedo,cp=new Uint8ClampedArray(b);for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){const i=(y*rw+x)*4;if(src[i+3]>0)continue;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=rw||ny>=rh)continue;const j=(ny*rw+nx)*4;if(src[j+3]>0){cp[i]=b[j];cp[i+1]=b[j+1];cp[i+2]=b[j+2];cp[i+3]=b[j+3];break}}}b.set(cp)});
 return{rect:[rx,ry,rw,rh],buf,count}}
