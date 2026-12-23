/* HSC Question Bank · what turns up when the orbits are spun too fast (js/home.js heaven()). Two ink drawings (icons/heaven-*.webp: how
   dark in the colour, the outline in the alpha), inked in the theme's own colours. The rider is a jointed figure: the drawing is cut into
   small triangles that follow its bones, so it gallops, its cable whips, its feathers shake and the hands of its clocks turn. It goes
   round the orbit, nearer and larger in front, until its after-images close into a ring; the sun goes over until it is a strip of light.
   Heaven.load() · Heaven.draw(g, state, side) */
(function(){
'use strict';
const TAU=Math.PI*2,W=725,H=1163,NX=16,NY=25,FH=700;let src=null,ink=['',''],fig=null,man=null,tri=null,vert=null,F=null,Fx=null,loading=null;
// bones: a region of the drawing (polygon), the joint it turns about, and how far beyond the region it still pulls
const BONES={
  arm:{at:[232,190],soft:46,in:[[-20,150],[225,120],[262,190],[250,330],[300,420],[262,520],[120,500],[-20,480]]},
  head:{at:[400,405],soft:60,in:[[235,-10],[420,-10],[520,120],[500,300],[420,400],[330,400],[262,330],[240,160]]},
  plume:{at:[470,330],soft:55,in:[[500,90],[725,60],[725,400],[560,420],[480,330]]},
  tail:{at:[612,640],soft:40,in:[[584,395],[725,395],[725,640],[640,650],[600,600]]},
  body:{at:[455,690],soft:90,in:[[-20,-10],[725,-10],[725,640],[560,660],[420,620],[330,560],[300,440],[120,520],[-20,500]]},
  neck:{at:[345,800],soft:70,in:[[60,455],[300,440],[318,560],[330,700],[300,880],[200,975],[60,960],[30,700]]},
  fore:{at:[215,940],soft:44,in:[[40,925],[200,955],[300,960],[310,1080],[170,1120],[60,1040]]},
  leg:{at:[470,905],soft:80,in:[[380,955],[540,935],[520,1060],[330,1180],[160,1180],[230,1090],[350,1010]]}};
const DIAL=[[338,349,30],[147,694,38],[228,786,15],[172,436,13],[343,563,17],[519,470,22],[560,862,42],[510,705,14],[36,396,13]];
const seg=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t)};
const inside=(p,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if(q[i][1]>p[1]!==q[j][1]>p[1]&&p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
const weigh=p=>{const w={};for(const k in BONES){const b=BONES[k];if(inside(p,b.in)){w[k]=1;continue}let d=1e9;b.in.forEach((q,i)=>d=Math.min(d,seg(p,q,b.in[(i+1)%b.in.length])));const x=Math.max(0,1-d/b.soft);w[k]=x*x*(3-2*x)}w.neck*=1-w.body*.75;return w};
const load=()=>loading||(loading=Promise.all([1,2].map(k=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src='icons/heaven-'+k+'.webp?v='+self.QBV}))).then(l=>{
  src=l.map(i=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height)});
  vert=[];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const p=[W*i/NX,H*j/NY];vert.push({p,w:weigh(p),q:[0,0]})}
  const full=(x0,y0,x1,y1)=>{const d=src[0];for(let y=Math.max(0,y0|0);y<Math.min(d.height,y1);y+=4)for(let x=Math.max(0,x0|0);x<Math.min(d.width,x1);x+=4)if(d.data[(y*d.width+x)*4+3]>40)return true;return false};
  tri=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(!full(W*i/NX,H*j/NY,W*(i+1)/NX,H*(j+1)/NY))continue;const a=j*(NX+1)+i;tri.push([a,a+1,a+NX+1],[a+1,a+NX+2,a+NX+1])}
  F=document.createElement('canvas');F.width=640;F.height=FH+200;Fx=F.getContext('2d');api.ok=true}));
function tint(bg,fg){if(ink[0]===bg&&ink[1]===fg)return;ink=[bg,fg];const t=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=c=>{t.fillStyle='#000';t.fillStyle=c;t.fillRect(0,0,1,1);return t.getImageData(0,0,1,1).data},b=rgb(bg),f=rgb(fg);
  [fig,man]=src.map(s=>{const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const o=new ImageData(s.width,s.height),d=s.data,e=o.data;for(let i=0;i<d.length;i+=4){const k=d[i]/255;e[i]=b[0]+(f[0]-b[0])*k;e[i+1]=b[1]+(f[1]-b[1])*k;e[i+2]=b[2]+(f[2]-b[2])*k;e[i+3]=d[i+3]}c.getContext('2d').putImageData(o,0,0);return c})}
/* where a point of the drawing is at phase f of the stride */
function pose(f,go){
  const A={arm:.17*Math.sin(f+1.3),head:.07*Math.sin(f+2.3),plume:.05*Math.sin(f*2+.6),tail:.3*Math.sin(f+3.1),body:.1*Math.sin(f+2.5),neck:.15*Math.sin(f+.7),fore:.62*Math.sin(f+.2),leg:.5*Math.sin(f+2.5)},R={};for(const k in A)R[k]=[Math.cos(A[k]*go),Math.sin(A[k]*go)];
  const rock=.07*Math.sin(f+.4)*go,rc=Math.cos(rock),rs=Math.sin(rock),up=-46*Math.max(0,Math.sin(f+1))*go;
  return(p,w)=>{let x=p[0],y=p[1];for(const k in BONES){const s=w[k];if(s<.004)continue;const c=BONES[k].at,q=R[k],dx=x-c[0],dy=y-c[1];x+=s*(dx*q[0]-dy*q[1]-dx);y+=s*(dx*q[1]+dy*q[0]-dy)}
    if(w.plume>.01){x+=w.plume*7*Math.sin(f*3+p[1]*.05)*go;y+=w.plume*9*Math.sin(f*3.4+p[0]*.04)*go}if(w.tail>.01)x+=w.tail*10*Math.sin(f*2-p[1]*.02)*go;const dx=x-430,dy=y-820;return[430+dx*rc-dy*rs,820+dx*rs+dy*rc+up]}}
// one frame of the figure, drawn once and then used for all of its after-images
function frame(f,clock){
  const at=pose(f,1),k=FH/H,ox=(F.width-W*k)/2,oy=150;for(const v of vert){const q=at(v.p,v.w);v.q[0]=ox+q[0]*k;v.q[1]=oy+q[1]*k}Fx.setTransform(1,0,0,1,0,0);Fx.clearRect(0,0,F.width,F.height);
  for(const t of tri){const a=vert[t[0]],b=vert[t[1]],c=vert[t[2]],mx=(a.q[0]+b.q[0]+c.q[0])/3,my=(a.q[1]+b.q[1]+c.q[1])/3;Fx.save();Fx.beginPath();for(const v of[a,b,c]){const x=v.q[0]-mx,y=v.q[1]-my,l=1+1/Math.max(6,Math.hypot(x,y));Fx.lineTo(mx+x*l,my+y*l)}Fx.closePath();Fx.clip();
    const x0=a.p[0],y0=a.p[1],x1=b.p[0]-x0,y1=b.p[1]-y0,x2=c.p[0]-x0,y2=c.p[1]-y0,d=x1*y2-x2*y1,u1=b.q[0]-a.q[0],v1=b.q[1]-a.q[1],u2=c.q[0]-a.q[0],v2=c.q[1]-a.q[1],m11=(u1*y2-u2*y1)/d,m21=(u2*x1-u1*x2)/d,m12=(v1*y2-v2*y1)/d,m22=(v2*x1-v1*x2)/d;Fx.setTransform(m11,m12,m21,m22,a.q[0]-m11*x0-m21*y0,a.q[1]-m12*x0-m22*y0);Fx.drawImage(fig,0,0);Fx.restore()}
  Fx.setTransform(1,0,0,1,0,0);Fx.lineCap='round';DIAL.forEach(([x,y,r],i)=>{const q=at([x,y],weigh([x,y])),X=ox+q[0]*k,Y=oy+q[1]*k,R=r*k;Fx.fillStyle=ink[0];Fx.strokeStyle=ink[1];Fx.lineWidth=1.3;Fx.beginPath();Fx.arc(X,Y,R,0,TAU);Fx.fill();Fx.stroke();for(let n=0;n<12;n++){const a=n/12*TAU;Fx.beginPath();Fx.moveTo(X+Math.cos(a)*R*.78,Y+Math.sin(a)*R*.78);Fx.lineTo(X+Math.cos(a)*R*.95,Y+Math.sin(a)*R*.95);Fx.stroke()}for(const[l,s,w]of[[.72,1,1.8],[.46,1/6,2.6]]){const a=clock*s*(i%2?1:1.13)+i;Fx.lineWidth=w;Fx.beginPath();Fx.moveTo(X-Math.cos(a)*R*.15,Y-Math.sin(a)*R*.15);Fx.lineTo(X+Math.cos(a)*R*l,Y+Math.sin(a)*R*l);Fx.stroke()}});
}
const PR=(()=>{const l=[];for(let n=2;l.length<900;n++)if(l.every(p=>p*p>n||n%p))l.push(n);return l})();
/* s: {t, dt, W, H, cx, cy, R1, bg, fg, acc, put(u,v)->[x,y] on the sheet, d: which way it turns} */
const st={th:0,ph:0,ck:0,sun:0,last:-1};
function draw(g,s,side){
  if(!api.ok)return;tint(s.bg,s.acc);const t=s.t,cl=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x),run=t-1.2;
  if(side==='back'){ // moves everything on, once a frame
    if(t<st.last){st.th=st.ph=st.ck=st.sun=0}st.last=t;st.w=run<0?0:Math.min(27,(.62*Math.exp(run*.5))*(run<.01?0:1));st.th+=st.w*s.dt;st.ph+=s.dt*Math.min(18,6.4+run*1.35);st.ck+=s.dt*Math.min(34,2+t*t*.55);st.sw=Math.min(24,.5*Math.exp(t*.52));st.sun+=st.sw*s.dt;if(run>0)frame(st.ph,st.ck);sun(g,s,cl(t/1.2))}
  if(side==='back')priest(g,s,ease(cl((t-.25)/1.1))*(1-cl((t-8.1)/.6)));
  if(run>0){
    const R=s.R1*(.86-.06*cl((t-5)/3)),A=-.12,n=Math.min(9,Math.floor(st.w/1.7)),gap=.085+st.w*.013,D=1,inn=1-ease(cl(run/1.5));
    for(let i=n;i>=0;i--){const th=A+D*(st.th-i*gap),u=Math.cos(th)*R*(1+inn*.75),v=Math.sin(th)*R,[x,y]=s.put(u,v),near=Math.sin(th),front=near>-.12;if(front!==(side==='front'))continue;
      const face=Math.sin(th)*D,sx=(face>=0?1:-1)*(.55+.45*Math.pow(Math.abs(face),.4)),h=s.H*(.44+.24*near),k=h/FH;g.save();g.globalAlpha=(i?Math.pow(.74,i)*.6:1)*(1-cl((t-8.3)/.6));g.translate(x,y);g.rotate(near*.03);g.scale(k*sx*(D>0?1:1),k);g.drawImage(F,-F.width/2,-(150+FH*.97));g.restore()}
    // hooves throw up dots; at full speed the ring closes
    const b=cl((st.w-9)/12)*(1-cl((t-8.4)/.5));if(b>0){g.strokeStyle=s.acc;g.lineWidth=1;for(let i=0;i<16;i++){g.globalAlpha=b*(.6-.03*i);g.beginPath();const a0=side==='back'?Math.PI:0;for(let j=0;j<=40;j++){const a=a0+j/40*Math.PI,[x,y]=s.put(Math.cos(a)*R,Math.sin(a)*R);g.lineTo(x,y-s.H*.012*i*(1+.3*Math.sin(a)))}g.stroke()}}
  }
  g.globalAlpha=1;
}
// the sun: over the sheet and round again, until it doesn't come and go any more
function sun(g,s,al){
  const X=s.W*.5,Y=s.H*.98,a=s.W*.47,b=s.H*.9,n=Math.min(26,1+Math.floor(st.sw*1.15)),gap=.05+st.sw*.006,r=s.H*.03;g.strokeStyle=g.fillStyle=s.acc;g.lineWidth=1;
  for(let i=n;i>=0;i--){const q=((st.sun-i*gap)%TAU+TAU)%TAU;if(q>Math.PI)continue;const x=X-Math.cos(q)*a,y=Y-Math.sin(q)*b,e=al*Math.pow(.9,i)*(i?.55:1);g.globalAlpha=e;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();if(i<2)for(let k=0;k<20;k++){const c=k/20*TAU+st.sun;g.beginPath();g.moveTo(x+Math.cos(c)*(r+4),y+Math.sin(c)*(r+4));g.lineTo(x+Math.cos(c)*(r+9),y+Math.sin(c)*(r+9));g.stroke()}}
  const k=Math.max(0,Math.min(1,(st.sw-7)/12));if(k>0)for(let i=-7;i<=7;i++){g.globalAlpha=k*al*(.85-.09*Math.abs(i));g.beginPath();g.ellipse(X,Y,a+i*r/7,b+i*r/7,0,Math.PI,TAU);g.stroke()}
}
// the priest: his coat blows harder and harder, and he counts primes to stay calm
function priest(g,s,k){
  if(k<=0)return;const w=man.width,h=man.height,z=s.H*.46/h,n=52,x0=-w*z*.07-(1-k)*90,y0=s.H-h*z+4,t=s.t,q=5+t*1.3;g.save();g.globalAlpha=k;for(let i=0;i<n;i++){const y=h*i/n,f=i/n,b=Math.pow(f,1.7)*(9+t*2.6)*Math.sin(t*q-f*6)+f*f*t*3;g.drawImage(man,0,y,w,h/n+1,x0+b*z,y0+y*z+Math.sin(t*1.7)*3,w*z,h/n*z+1)}
  const c=Math.min(PR.length-1,Math.floor(Math.pow(t*1.15,2.55)));g.fillStyle=s.fg;g.font='400 '+Math.round(s.H*.05)+'px Literata, Georgia, serif';g.textAlign='left';g.globalAlpha=k;g.fillText(PR[c].toLocaleString('en-AU'),x0+w*z*.52,y0+h*z*.1);g.font='400 '+Math.round(s.H*.024)+'px Literata, Georgia, serif';for(let i=1;i<5&&c-i>=0;i++){g.globalAlpha=k*(.62-.13*i);g.fillText(PR[c-i].toLocaleString('en-AU'),x0+w*z*.52,y0+h*z*.1-s.H*.03-i*s.H*.032)}g.restore();
}
const api=self.Heaven={ok:false,load,draw};
})();
