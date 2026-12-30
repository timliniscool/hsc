/* HSC Question Bank · printing a set, laid out like an exam paper, or a lesson of the theory (printDoc, at the end). Loaded when Print is pressed. The set is laid out again at the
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
  await pictures(sheet,12000);
  sheet.querySelectorAll('.mx-body').forEach(b=>{h.sizeFigures(b);b.querySelectorAll('.mq-img img').forEach(i=>{const w=parseFloat(i.style.width);if(w)i.style.width=Math.round(w*.76)+'px'});h.wideMaths(b)});options(sheet);sheet.style.width='';return sheet;
}
const pictures=(s,ms)=>Promise.race([Promise.allSettled([...s.querySelectorAll('img')].map(i=>i.decode())),new Promise(r=>setTimeout(r,ms))]);
// the sheet alone is shown to the printer; a name given is the one a PDF is saved under
async function send(s,name){
  document.body.classList.add('sheeting');const was=document.title;if(name)document.title=name;const end=()=>{document.body.classList.remove('sheeting');if(name&&document.title===name)document.title=was;s.remove();removeEventListener('afterprint',end)};addEventListener('afterprint',end);
  await pictures(s,4000);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));print()}
async function go(b){
  b.disabled=true;b.textContent='Getting it ready…';document.getElementById('sheet')?.remove();
  try{const s=await build();dlg.close();await send(s)}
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
/* a lesson, or an essay or set of class notes, or the whole topic it is in. printDoc({name, subject, scopes:[{label, title, items:[{title, html:()=>Promise, fills}]}]}, h):
   fills are what was typed in the blanks. h also has after(sheet), for what a subject draws itself (Music's scores) */
let dd=null,dj=null,di=0;
const plain=(h,x)=>{const t=document.createElement('template');t.innerHTML=h;const c=t.content;c.querySelectorAll('[hidden]').forEach(e=>e.remove());c.querySelectorAll('img').forEach(i=>{i.loading='eager';i.decoding='sync'});
  // what is folded away on the screen is open on paper
  c.querySelectorAll('details').forEach(d=>{const s=d.querySelector('summary'),b=document.createElement('div');b.className=d.className;if(s){const p=document.createElement('p');p.className='dc-s';p.append(...s.childNodes);s.replaceWith(p)}b.append(...d.childNodes);d.replaceWith(b)});
  // a full stop left behind after a source line goes back to the end of its sentence
  c.querySelectorAll('.mq-by').forEach(b=>{const n=b.nextElementSibling,p=b.previousElementSibling,t=n&&n.matches('p')&&n.firstChild,m=t&&t.nodeType===3&&/^\s*([.,;])\s*/.exec(t.data);if(!m||!p||!p.matches('p'))return;t.data=t.data.slice(m[0].length);p.append(m[1]);if(!n.textContent.trim()&&!n.querySelector('img'))n.remove()});
  if(x.fills)c.querySelectorAll('.mq-blank').forEach((b,i)=>{if(x.fills[i]){b.textContent=x.fills[i];b.classList.add('dc-f')}});return t.innerHTML};
async function buildDoc(){
  const{o,h}=dj,sc=o.scopes[di],H=await Promise.all(sc.items.map(x=>x.html())),two=O.cols>1,s=document.createElement('div');s.id='sheet';s.className='doc c'+O.cols;s.style.width=(two?(PAGE-GAP)/2:PAGE)+'mm';
  const many=sc.items.length>1;s.innerHTML=`<header class="sh-top"><b>${esc(sc.title)}</b><span>${esc(o.subject)}</span></header><div class="sh-list">`+sc.items.map((x,i)=>`<article class="dc${many&&i&&!two?' sh-new':''}">${many?`<h2>${esc(x.title)}</h2>`:''}<div class="mx-body">${plain(h.pics(H[i]),x)}</div></article>`).join('')+'</div>';
  document.body.appendChild(s);h.typeset(s);if(h.after)await h.after(s);await pictures(s,20000);
  s.querySelectorAll('.mx-body').forEach(b=>{h.sizeFigures(b);h.wideMaths(b);
    // tables take the width there is, and are made smaller only when a word would not fit
    b.querySelectorAll('table').forEach(t=>{if(t.closest('.mx-fitw')){const w=t.closest('.mx-fitw');t.classList.remove('mx-fit');t.style.cssText='';w.replaceWith(t)}t.classList.remove('mx-tsc');t.style.maxWidth='';const c=t.parentElement.clientWidth;if(t.scrollWidth>c+1||t.offsetWidth>c+1)t.style.zoom=Math.max(.45,(c-1)/Math.max(t.scrollWidth,t.offsetWidth));if(t.getBoundingClientRect().height>330)t.classList.add('dc-long')})});
  s.style.width='';return s;
}
const esc=t=>String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
self.printDoc=(o,h)=>{
  dj={o,h};di=0;if(!dd){dd=document.createElement('dialog');dd.className='qbd';dd.setAttribute('aria-labelledby','pdH');document.body.appendChild(dd);
    const pick=b=>{if(b.dataset.k==='sc')di=+b.dataset.v;else{O.cols=+b.dataset.v;try{localStorage.setItem(KEY,JSON.stringify(O))}catch(_){}}dd._draw()};
    dd._draw=()=>dd.querySelectorAll('[role=radio]').forEach(b=>{const on=+b.dataset.v===(b.dataset.k==='sc'?di:O.cols);b.classList.toggle('on',on);b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1});
    dd.addEventListener('click',async e=>{if(e.target===dd)return dd.close();const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='x')return dd.close();if(b.dataset.a!=='go')return pick(b);
      b.disabled=true;b.textContent='Getting it ready…';document.getElementById('sheet')?.remove();const j=dj;
      try{const s=await buildDoc();if(!dd.open||j!==dj)s.remove();else{dd.close();await send(s,o_name())}}catch(_){document.getElementById('sheet')?.remove();if(self.toast)toast('Couldn’t get it ready. Check your connection')}
      b.disabled=false;b.textContent='Print'});
    dd.addEventListener('keydown',e=>{if(/^Arrow/.test(e.key)&&e.target.getAttribute('role')==='radio'){const n=e.target.nextElementSibling||e.target.previousElementSibling;e.preventDefault();pick(n);n.focus()}})}
  const seg=(k,l,v)=>`<div class="seg" role="radiogroup" aria-label="${l}">`+v.map(([x,t])=>`<button type="button" role="radio" data-k="${k}" data-v="${x}">${esc(t)}</button>`).join('')+'</div>';
  dd.innerHTML='<h2 id="pdH">Print or save as PDF</h2>'+(o.scopes.length>1?'<div class="qbd-r dc-w"><span>Print</span>'+seg('sc','What to print',o.scopes.map((s,i)=>[i,s.label]))+'</div>':'')+'<div class="qbd-r"><span>Columns</span>'+seg('cols','Columns',[[1,'One'],[2,'Two']])+'</div><div class="qbd-f"><button type="button" class="btn" data-a="x">Cancel</button><button type="button" class="btn primary" data-a="go">Print</button></div>';
  dd._draw();dd.showModal();dd.querySelector('[data-a=go]').focus();
};
const o_name=()=>(dj.o.subject+' - '+dj.o.scopes[di].title).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,110).trim();
})();
