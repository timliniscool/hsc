/* Concept maps and flowcharts in the physics theory, drawn large and interactive from physics/maps.json
   (built by tools/physics-maps.cjs from the TikZ source) in place of their small picture.
   - big type: at least 13 px at 100%, scroll or drag sideways when the map is wider than the page; Expand fills the screen
   - zoom − / + / Fit (and Ctrl + wheel, pinch on a phone in Expand)
   - click a box: everything that leads to it and everything it leads to lights up, the rest fades
   - Walk through: the boxes appear one at a time in the order the arrows go
   - Hide formulas: the formula boxes go blank, click one to check yourself
   The original picture stays one tap away under the map. Phones and iPads: the same, with no motion. */
(()=>{'use strict';
const D=document,MAPRE=/tikz-(t(?:190_1[12]|191_0[78]|191_1[12]|192_1[678]|210_04))\.svg/;
let dataP=null;const data=()=>dataP||(dataP=fetch('physics/maps.json?v=1').then(r=>r.json()));
const still=()=>D.body.classList.contains('reduce')||matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const AX={center:[.5,.5],north:[.5,0],south:[.5,1],east:[1,.5],west:[0,.5],'north east':[1,0],'north west':[0,0],'south east':[1,1],'south west':[0,1]};
const BASE=13; // px for the map's main type at 100%

function build(M,key,title){
  const S=BASE*28.4527/M.pt,W=M.w*S,H=M.h*S;
  const el=D.createElement('figure');el.className='tm in';el.dataset.map=key;
  el.innerHTML=`<div class="tm-bar"><span class="tm-hint">Click a box to trace what leads to it and what it leads to.</span><span class="tm-tools">
    <button type="button" data-a="walk" aria-pressed="false">Walk through</button><button type="button" data-a="quiz" aria-pressed="false">Hide formulas</button>
    <span class="tm-z"><button type="button" data-a="out" aria-label="Zoom out">−</button><button type="button" data-a="fit">Fit</button><button type="button" data-a="in" aria-label="Zoom in">+</button></span>
    <button type="button" data-a="full" class="tm-full-b" aria-label="Expand">⤢ Expand</button></span></div>
    <div class="tm-walk" hidden><button type="button" data-a="prev" aria-label="Previous box">‹</button><span class="tm-step"></span><button type="button" data-a="next" aria-label="Next box">›</button><button type="button" data-a="all">Show all</button></div>
    <div class="tm-vp" tabindex="0" aria-label="${esc(title||'Concept map')}: interactive diagram"><div class="tm-size"><div class="tm-stage" style="width:${W}px;height:${H}px">
    <svg class="tm-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><marker id="tmA-${key}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z"/></marker></defs><g class="tm-rects"></g><g class="tm-edges"></g></svg>
    </div></div></div>`;
  const stage=el.querySelector('.tm-stage'),vp=el.querySelector('.tm-vp'),size=el.querySelector('.tm-size'),gR=el.querySelector('.tm-rects'),gE=el.querySelector('.tm-edges');
  const mix=f=>f==null?'transparent':f>=.995?'var(--surface)':`color-mix(in srgb, var(--ink) ${Math.round((1-f)*85)}%, var(--surface))`;
  // shaded zones and frames
  gR.innerHTML=M.rects.map(r=>`<rect x="${r.x*S}" y="${r.y*S}" width="${r.w*S}" height="${r.h*S}" rx="${S*.06}" style="fill:${r.fill==null?'none':mix(r.fill)};${r.draw?'stroke:var(--line-3);':''}${r.dot?'stroke-dasharray:1.5 3;':r.dash?'stroke-dasharray:5 4;':''}"/>`).join('');
  // boxes
  const nodes={};const fpx=s=>M.pt*S/28.4527*(s||1);
  M.nodes.forEach(n=>{const d=D.createElement('div');const a=AX[n.anchor]||AX.center;n.ax=a;
    d.className='tm-n'+(n.draw?' box':' lab')+(n.shape==='pill'?' pill':'')+(n.bold?' b':'')+(n.ital?' i':'')+(/\$/.test(n.html)&&n.draw&&n.fill!=null&&n.fill>=.995?' fx':'');
    d.style.cssText=`left:${n.x*S}px;top:${n.y*S}px;font-size:${fpx(n.size).toFixed(2)}px;${n.tw?`width:${(n.tw*S).toFixed(1)}px;`:'white-space:nowrap;'}${n.w?`min-width:${(n.w*S).toFixed(1)}px;`:''}${n.h?`min-height:${(n.h*S).toFixed(1)}px;`:''}${n.draw||n.fill!=null?`background:${mix(n.fill==null?1:n.fill)};`:''}transform:translate(${-a[0]*100}%,${-a[1]*100}%)${n.rot?` rotate(${-n.rot}deg)`:''};transform-origin:${a[0]*100}% ${a[1]*100}%`;
    d.innerHTML='<span class="tm-t">'+n.html+'</span>';if(n.draw){d.tabIndex=-1;d.setAttribute('role','button')}d.dataset.id=n.id;stage.appendChild(d);nodes[n.id]={n,d}});
  if(self.renderMathInElement)try{renderMathInElement(stage,{delimiters:[{left:'$',right:'$',display:false}],throwOnError:false,strict:'ignore'})}catch(_){}
  // the graph: boxes and arrows, through junctions (a bus line), for tracing
  const E=M.edges,fwd={},bwd={};const add=(a,b)=>{(fwd[a]=fwd[a]||[]).push(b);(bwd[b]=bwd[b]||[]).push(a)};
  E.forEach((e,i)=>{(e.from||[]).forEach(f=>add('n'+f,'e'+i));(e.to||[]).forEach(t=>add('e'+i,'n'+t));(e.up||[]).forEach(g=>add('e'+g,'e'+i));(e.dn||[]).forEach(g=>add('e'+i,'e'+g))});
  const reach=(s,G)=>{const seen=new Set([s]),q=[s];while(q.length){const v=q.shift();(G[v]||[]).forEach(w=>{if(!seen.has(w)){seen.add(w);q.push(w)}})}return seen};
  // draw the arrows once the boxes have their size
  const boxOf=id=>{const o=nodes[id];if(!o)return null;const n=o.n,w=o.d.offsetWidth,h=o.d.offsetHeight,l=n.x*S-n.ax[0]*w,t=n.y*S-n.ax[1]*h;return {l,t,w,h,cx:l+w/2,cy:t+h/2}};
  const anchorPt=(b,a)=>{const k=AX[a]||AX.center;return {x:b.l+k[0]*b.w,y:b.t+k[1]*b.h}};
  const border=(b,to)=>{const dx=to.x-b.cx,dy=to.y-b.cy;if(!dx&&!dy)return {x:b.cx,y:b.cy};const s=Math.min(dx?b.w/2/Math.abs(dx):1e9,dy?b.h/2/Math.abs(dy):1e9);return {x:b.cx+dx*s,y:b.cy+dy*s}};
  function drawEdges(){let h='';E.forEach((e,i)=>{
    const P=e.pts.map(p=>{if(!p.n)return {x:p.x*S,y:p.y*S};const b=boxOf(p.n);if(!b)return null;return p.a?anchorPt(b,p.a):{b}});if(P.some(p=>!p))return;
    const near=i=>{const p=P[i];return p.b?{x:p.b.cx,y:p.b.cy}:p};
    // corners of -| and |-
    const Q=[];for(let j=0;j<P.length;j++){if(j){const o=e.ops[j-1],a=near(j-1),b=near(j);if(o==='-|')Q.push({c:{x:b.x,y:a.y}});else if(o==='|-')Q.push({c:{x:a.x,y:b.y}})}Q.push({p:P[j]})}
    const pts=Q.map((q,j)=>{if(q.c)return q.c;const p=q.p;if(!p.b)return p;const o=Q[j?j-1:j+1]||Q[j+1];const tgt=o.c||(o.p.b?{x:o.p.b.cx,y:o.p.b.cy}:o.p);return border(p.b,tgt)});
    const d='M'+pts.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' L');
    h+=`<path data-e="${i}" d="${d}" class="${e.dash?'dash ':''}${e.dot?'dot ':''}${e.grey?'grey ':''}"${e.arrow?` marker-end="url(#tmA-${key})"`:''}${e.back?` marker-start="url(#tmA-${key})"`:''}/>`});gE.innerHTML=h}
  // zoom
  let z=1;const fitZ=()=>{const w=vp.clientWidth||600;return Math.min(1.6,w/W)};
  const minZ=()=>el.classList.contains('full')?.3:Math.min(fitZ(),.85);
  function setZ(nz,cx){const old=z;z=Math.max(minZ(),Math.min(3,nz));const ax=cx==null?vp.clientWidth/2:cx,ay=el.classList.contains('full')?vp.clientHeight/2:0;
    const sx=(vp.scrollLeft+ax)/old,sy=(vp.scrollTop+ay)/old;stage.style.transform=`scale(${z})`;size.style.width=W*z+'px';size.style.height=H*z+'px';
    vp.scrollLeft=sx*z-ax;if(el.classList.contains('full'))vp.scrollTop=sy*z-ay}
  function fit(){if(el.classList.contains('full')){z=Math.min((vp.clientWidth-16)/W,(vp.clientHeight-16)/H);setZ(z)}else{setZ(Math.max(fitZ(),Math.min(.85,1)))}}
  // tracing
  let sel=null;function trace(id){sel=id===sel?null:id;el.classList.toggle('tracing',!!sel);
    if(!sel){stage.querySelectorAll('.on,.src,.dst').forEach(x=>x.classList.remove('on','src','dst'));gE.querySelectorAll('path').forEach(p=>p.classList.remove('on'));hint();return}
    const up=reach('n'+sel,bwd),dn=reach('n'+sel,fwd);
    Object.values(nodes).forEach(({n,d})=>{const k='n'+n.id;d.classList.toggle('on',n.id===sel);d.classList.toggle('src',up.has(k)&&n.id!==sel);d.classList.toggle('dst',dn.has(k)&&n.id!==sel)});
    gE.querySelectorAll('path').forEach(p=>{const k='e'+p.dataset.e;p.classList.toggle('on',up.has(k)||dn.has(k))});
    const nu=[...up].filter(k=>k[0]==='n'&&k!=='n'+sel).length,nd=[...dn].filter(k=>k[0]==='n'&&k!=='n'+sel).length;
    hint(`<b>${nu}</b> box${nu===1?'':'es'} lead here · it leads to <b>${nd}</b>. Click it again, or the background, to clear.`)}
  const hintEl=el.querySelector('.tm-hint'),HINT=hintEl.innerHTML;const hint=h=>{hintEl.innerHTML=h||HINT};
  // walk through: boxes in the order the arrows go
  const boxes=M.nodes.filter(n=>n.draw);let order=[];{const indeg={};boxes.forEach(n=>{indeg[n.id]=[...reach('n'+n.id,bwd)].filter(k=>k[0]==='n'&&k!=='n'+n.id).length});
    order=boxes.slice().sort((a,b)=>indeg[a.id]-indeg[b.id]||a.y-b.y||a.x-b.x).map(n=>n.id)}
  let step=-1;const walkEl=el.querySelector('.tm-walk'),stepEl=el.querySelector('.tm-step');
  function walk(n){step=Math.max(0,Math.min(order.length,n));const shown=new Set(order.slice(0,step));
    Object.values(nodes).forEach(({n:nd,d})=>{if(!nd.draw)return;d.classList.toggle('ghost',!shown.has(nd.id));d.classList.toggle('now',nd.id===order[step-1])});
    gE.querySelectorAll('path').forEach(p=>{const e=E[+p.dataset.e],ends=[...(e.from||[]),...(e.to||[])];let vis=ends.length?ends.every(x=>shown.has(x)||!nodes[x]||!nodes[x].n.draw):[...reach('e'+p.dataset.e,fwd)].some(k=>k[0]==='n'&&shown.has(k.slice(1)));p.classList.toggle('ghost',!vis)});
    stepEl.textContent=step?`Box ${step} of ${order.length}`:`${order.length} boxes: press › to start`;
    const cur=order[step-1]&&nodes[order[step-1]];if(cur&&!still()){const b=boxOf(cur.n.id);const x=b.cx*z-vp.clientWidth/2;if(Math.abs(vp.scrollLeft-x)>vp.clientWidth*.3)vp.scrollTo({left:x,behavior:'smooth'})}}
  function walkMode(on){el.classList.toggle('walking',on);walkEl.hidden=!on;el.querySelector('[data-a="walk"]').setAttribute('aria-pressed',String(on));if(on){trace(null);sel=null;walk(0)}else{stage.querySelectorAll('.ghost,.now').forEach(x=>x.classList.remove('ghost','now'));gE.querySelectorAll('.ghost').forEach(x=>x.classList.remove('ghost'))}}
  // hide formulas
  function quiz(on){el.classList.toggle('quiz',on);el.querySelector('[data-a="quiz"]').setAttribute('aria-pressed',String(on));stage.querySelectorAll('.tm-n.fx').forEach(d=>d.classList.toggle('hid',on));
    hint(on?`${stage.querySelectorAll('.tm-n.fx').length} formulas hidden. Click a blank box to check yourself.`:null)}
  // full screen
  let ph=null;function full(on){if(on===el.classList.contains('full'))return;if(on){ph=D.createComment('tm');el.before(ph);D.body.appendChild(el);el.classList.add('full');D.documentElement.classList.add('tm-lock');el.querySelector('.tm-full-b').innerHTML='✕ Close';vp.focus({preventScroll:true})}
    else{el.classList.remove('full');D.documentElement.classList.remove('tm-lock');if(ph){ph.replaceWith(el);ph=null}el.querySelector('.tm-full-b').innerHTML='⤢ Expand'}requestAnimationFrame(fit)}
  // events
  el.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b){e.preventDefault();const a=b.dataset.a;
      if(a==='in')setZ(z*1.25);else if(a==='out')setZ(z/1.25);else if(a==='fit')fit();else if(a==='full')full(!el.classList.contains('full'));
      else if(a==='walk')walkMode(!el.classList.contains('walking'));else if(a==='quiz')quiz(!el.classList.contains('quiz'));
      else if(a==='next')walk(step+1);else if(a==='prev')walk(step-1);else if(a==='all')walk(order.length);return}
    if(dragged)return;const n=e.target.closest('.tm-n.box');
    if(n&&n.classList.contains('hid')){n.classList.remove('hid');return}
    if(el.classList.contains('walking')){if(n)walk(order.indexOf(n.dataset.id)+1);return}
    if(n)trace(n.dataset.id);else if(e.target.closest('.tm-vp'))trace(sel)});
  vp.addEventListener('keydown',e=>{if(e.key==='Escape'&&el.classList.contains('full')){full(false);return}
    if(el.classList.contains('walking')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();walk(step+(e.key==='ArrowRight'?1:-1))}
    if(e.key==='+'||e.key==='=')setZ(z*1.25);if(e.key==='-')setZ(z/1.25)});
  vp.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();e.stopPropagation();const r=vp.getBoundingClientRect();setZ(z*Math.exp(-e.deltaY*.0025),e.clientX-r.left)},{passive:false});
  // drag to pan with a mouse; a finger scrolls natively; two fingers pinch in Expand
  let drag=null,dragged=false;const pts=new Map();let pinch=null;
  vp.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(e.pointerType==='mouse'){e.preventDefault();vp.focus({preventScroll:true})}pts.set(e.pointerId,e);dragged=false;
    if(e.pointerType==='mouse'&&e.button===0){drag={x:e.clientX,y:e.clientY,l:vp.scrollLeft,t:vp.scrollTop,id:e.pointerId}}
    if(pts.size===2&&el.classList.contains('full')){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),z}}});
  vp.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,e);
    if(pinch&&pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);setZ(pinch.z*d/pinch.d);dragged=true;return}
    if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!dragged&&Math.abs(dx)+Math.abs(dy)>4){dragged=true;el.classList.add('grab');try{vp.setPointerCapture(drag.id)}catch(_){}}if(!dragged)return;vp.scrollLeft=drag.l-dx;if(el.classList.contains('full'))vp.scrollTop=drag.t-dy});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(drag){drag=null;el.classList.remove('grab');setTimeout(()=>{dragged=false},0)}};
  vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
  if(el.classList)el.classList.add('tm-pinchable');
  addEventListener('resize',()=>{if(el.isConnected)fit()});
  el._tm={drawEdges,fit,trace,walk,walkMode,quiz,full,get z(){return z}};
  return el}

async function attach(b){
  const imgs=[...b.querySelectorAll('img')].filter(i=>MAPRE.test(i.getAttribute('src')||''));if(!imgs.length)return;
  let M;try{M=await data()}catch(_){return}
  imgs.forEach(img=>{const k='tikz-'+MAPRE.exec(img.getAttribute('src'))[1],m=M[k];if(!m||img.closest('.tm-orig'))return;
    const box=img.closest('.mq-img')||img;const h=box.previousElementSibling&&/^H[34]$/.test(box.previousElementSibling.tagName)?box.previousElementSibling.textContent:'';
    const el=build(m,k,h.replace(/\s*\((concept map|flowchart)[^)]*\)/i,''));
    box.before(el);const det=D.createElement('details');det.className='tm-orig in';det.innerHTML='<summary>Original diagram</summary>';box.before(det);det.appendChild(box);
    const go=()=>{el._tm.fit();el._tm.drawEdges()};requestAnimationFrame(go);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(go);setTimeout(go,600)})}
self.TheoryMaps={attach,MAPRE};
})();
