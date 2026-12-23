/* HSC Question Bank · printing a set, laid out like an exam paper. Loaded when Print is pressed. The set is laid out again at the
   paper's own width (so formulas and pictures are sized for it, not for the screen), then the browser's print window opens.
   printSet(set, {title, typeset, sizeFigures, wideMaths, sols, source}) */
(function(){
'use strict';
const KEY='hscqb.print',O=Object.assign({sol:false,room:'none',cols:1},(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(_){return{}}})());let dlg=null,job=null;
const PAGE=184,GAP=8; // mm: A4 less 13 mm each side
const noDetails=h=>{const t=document.createElement('template');t.innerHTML=h;t.content.querySelectorAll('details').forEach(d=>d.remove());t.content.querySelectorAll('img').forEach(i=>{i.loading='eager';i.decoding='sync'});return t.innerHTML};
// options side by side when they are short: four across, else two
function options(sheet){sheet.querySelectorAll('ol.mq-choices').forEach(ol=>{const li=[...ol.children];if(li.length<2)return;const w=ol.clientWidth;li.forEach(x=>x.style.cssText='width:max-content;max-width:none');const m=Math.max(...li.map(x=>x.getBoundingClientRect().width));li.forEach(x=>x.style.cssText='');
  const n=li.length===4&&m<w/4-12?4:m<w/2-14?2:1;if(n>1)ol.classList.add('sh-c'+n)})}
async function build(){
  const{set,h}=job,one=O.cols<2,I=set.filter(q=>q.s&&!q.sol).map(q=>q.id),S=O.sol&&I.length?await h.sols(I):{},sheet=document.createElement('div');sheet.id='sheet';sheet.className='c'+O.cols;sheet.style.width=(one?PAGE:(PAGE-GAP)/2)+'mm';
  const q=(x,i,body,foot)=>`<section class="sh-q"><b class="sh-n">${i+1}</b><div class="sh-b"><div class="mx-body">${body}</div>${foot}</div></section>`;
  const room=x=>O.room==='some'?`<div class="sh-room" style="height:${x.shape==='mc'?0:Math.min(120,Math.max(18,(x.marks||3)*11))}mm"></div>`:'';
  sheet.innerHTML=`<header class="sh-top"><b>${h.title}</b><span>${set.length} question${set.length===1?'':'s'}</span></header><div class="sh-list">`+
    set.map((x,i)=>q(x,i,(x.marks?`<span class="sh-mk">${x.marks} mark${x.marks>1?'s':''}</span>`:'')+noDetails(h.pics(x.body)),`<p class="sh-src">${h.source(x)}</p>`+room(x))).join('')+'</div>'+
    (O.sol?`<header class="sh-top sh-new"><b>Solutions</b><span>${h.title}</span></header><div class="sh-list">`+set.map((x,i)=>q(x,i,noDetails(h.pics(x.sol||S[x.s?x.id:'']||''))||'<p class="sh-src">No solution for this one.</p>','')).join('')+'</div>':'');
  document.body.appendChild(sheet);h.typeset(sheet);
  await Promise.race([Promise.allSettled([...sheet.querySelectorAll('img')].map(i=>i.decode())),new Promise(r=>setTimeout(r,12000))]);
  sheet.querySelectorAll('.mx-body').forEach(b=>{h.sizeFigures(b);b.querySelectorAll('.mq-img img').forEach(i=>{const w=parseFloat(i.style.width);if(w)i.style.width=Math.round(w*.76)+'px'});h.wideMaths(b)});options(sheet);sheet.style.width='';return sheet;
}
async function go(b){
  b.disabled=true;b.textContent='Getting it ready…';document.getElementById('sheet')?.remove();
  try{const s=await build();dlg.close();document.body.classList.add('sheeting');const end=()=>{document.body.classList.remove('sheeting');s.remove();removeEventListener('afterprint',end)};addEventListener('afterprint',end);await Promise.race([Promise.allSettled([...s.querySelectorAll('img')].map(i=>i.decode())),new Promise(r=>setTimeout(r,4000))]);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));print()}
  catch(_){document.getElementById('sheet')?.remove();if(self.toast)toast('Couldn’t get the set ready. Check your connection')}
  b.disabled=false;b.textContent='Print';
}
self.printSet=(set,h)=>{
  job={set,h};if(!dlg){dlg=document.createElement('dialog');dlg.className='qbd';dlg.setAttribute('aria-labelledby','prH');
    const seg=(k,v)=>`<div class="seg" role="radiogroup" aria-label="${k==='cols'?'Columns':'Space for working'}">`+v.map(([x,l])=>`<button type="button" role="radio" data-k="${k}" data-v="${x}">${l}</button>`).join('')+'</div>';
    dlg.innerHTML='<h2 id="prH">Print this set</h2><label class="qbd-r"><span>Solutions, on pages at the end</span><input type="checkbox" class="sw" data-k="sol"></label><div class="qbd-r"><span>Space for working</span>'+seg('room',[['none','None'],['some','Some']])+'</div><div class="qbd-r"><span>Columns</span>'+seg('cols',[[1,'One'],[2,'Two']])+'</div><div class="qbd-f"><button type="button" class="btn" data-a="x">Cancel</button><button type="button" class="btn primary" data-a="go">Print</button></div>';
    const draw=()=>{dlg.querySelector('[data-k=sol]').checked=O.sol;dlg.querySelectorAll('[role=radio]').forEach(b=>{const on=String(O[b.dataset.k])===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1})},keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(O))}catch(_){}draw()};
    const pick=b=>{O[b.dataset.k]=b.dataset.k==='cols'?+b.dataset.v:b.dataset.v;keep()};
    dlg.addEventListener('click',e=>{if(e.target===dlg)return dlg.close();const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='x')dlg.close();else if(b.dataset.a==='go')go(b);else pick(b)});
    dlg.addEventListener('keydown',e=>{if(/^Arrow/.test(e.key)&&e.target.getAttribute('role')==='radio'){const o=e.target.nextElementSibling||e.target.previousElementSibling;e.preventDefault();pick(o);o.focus()}});
    dlg.addEventListener('change',e=>{if(e.target.dataset.k==='sol'){O.sol=e.target.checked;keep()}});document.body.appendChild(dlg);dlg._draw=draw}
  dlg._draw();dlg.showModal();dlg.querySelector('[data-a=go]').focus();
};
})();
