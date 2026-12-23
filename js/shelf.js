/* HSC Question Bank · the reading panel for essays and class notes: the list on the left, what is open on the right. On phones the list is the
   page, and what is chosen opens over it. The titles come with the subject's theory file; each text is fetched when it is opened.
   Shelf.mount(box, {kind, items: [{ref, module, title, src, ev, html}], load(ref) -> html, show(el, html), key}) */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),phone=matchMedia('(max-width:900px)');
const mark=e=>{const m=/(\d{1,2}(?:\.5)?)\s*\/\s*(\d{1,3})\b/.exec(e.ev||'');return m&&+m[1]<=+m[2]?m[1]+'/'+m[2]:/AI-GENERATED/i.test(e.src+' '+e.ev)?'AI model':/published/i.test(e.ev||'')?'Published':/band 6/i.test(e.ev||'')?'Band 6':''};
function mount(box,o){
  // a long set of notes comes in parts: one entry in the list, the parts inside it
  const L=[],by=new Map();for(const e of o.items){const m=/^(.*) \(part (\d+) of (\d+)\)$/.exec(e.title),t=m?m[1]:e.title,k=e.module+'|'+t;let x=m&&by.get(k);if(!x){x={t,mod:e.module,parts:[],b:o.kind==='essays'?mark(e):'',src:e.src||''};L.push(x);if(m)by.set(k,x)}x.parts.push(e)}
  const mods=[...new Set(L.map(x=>x.mod))],saved=(()=>{try{return JSON.parse(localStorage.getItem(o.key))||{}}catch(_){return{}}})();let q='',mod=mods.includes(saved.mod)?saved.mod:'',at=-1,part=0,tok=0;
  const keep=()=>{try{localStorage.setItem(o.key,JSON.stringify({mod,ref:at<0?'':L[at].parts[part].ref}))}catch(_){}},what=o.kind==='essays'?['essay','essays']:['set of notes','sets of notes'];
  box.className='shelf';box.innerHTML=`<div class="sh-l"><div class="sh-f"><input type="search" class="sh-q" placeholder="Search ${what[1]}" aria-label="Search ${what[1]}" autocomplete="off"><select class="sh-m" aria-label="Topic"><option value="">All topics</option>${mods.map(m=>`<option${m===mod?' selected':''}>${esc(m)}</option>`).join('')}</select><p class="sh-n" role="status"></p></div><div class="sh-i"></div></div><article class="sh-r" tabindex="-1" aria-label="${o.kind==='essays'?'Essay':'Notes'}"></article>`;
  const $=s=>box.querySelector(s),list=$('.sh-i'),read=$('.sh-r');
  const shown=()=>L.map((x,i)=>i).filter(i=>(!mod||L[i].mod===mod)&&q.split(/\s+/).every(w=>(L[i].t+' '+L[i].mod+' '+L[i].src).toLowerCase().includes(w)));
  function draw(){const s=shown();$('.sh-n').textContent=s.length+' '+what[s.length===1?0:1];let last='';list.innerHTML=s.map(i=>{const x=L[i],h=x.mod!==last&&!mod?`<h3>${esc(x.mod)}</h3>`:'';last=x.mod;return h+`<button type="button" data-i="${i}"${i===at?' aria-current="true"':''}><span class="sh-t">${esc(x.t)}</span>${x.b||x.parts.length>1?`<span class="sh-b">${esc(x.b||x.parts.length+' parts')}</span>`:''}</button>`}).join('')||'<p class="sh-none">Nothing matches. Try another word or topic.</p>'}
  function pager(){const x=L[at],n=x.parts.length;return n<2?'':`<nav class="sh-p" aria-label="Parts"><button type="button" data-p="-1"${part?'':' disabled'}>Previous part</button><span>Part ${part+1} of ${n}</span><button type="button" data-p="1"${part<n-1?'':' disabled'}>Next part</button></nav>`}
  function open(i,p,byHand){at=i;part=p||0;const x=L[i],e=x.parts[part],my=++tok;keep();list.querySelectorAll('button').forEach(b=>+b.dataset.i===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
    if(byHand)box.classList.add('reading');read.innerHTML=`<button type="button" class="sh-back">All ${what[1]}</button><p class="sh-k">${esc(x.mod)}</p><h2>${esc(x.t)}</h2>${o.kind==='essays'?`<dl class="sh-d">${e.src?`<div><dt>Source</dt><dd>${esc(e.src)}</dd></div>`:''}${e.ev?`<div><dt>How good is it?</dt><dd>${esc(e.ev)}</dd></div>`:''}</dl>`:''}${pager()}<div class="mx-les mx-lib"><div class="mx-body"><p class="mx-wait">Loading…</p></div></div>`;
    o.load(e).then(h=>{if(my!==tok)return;const b=read.querySelector('.mx-body');o.show(b,h);
      // what a marker or the AI said about it can be put away, to read the essay alone
      const c=b.querySelectorAll(':scope>.mq-call');if(o.kind==='essays'&&c.length){const t=document.createElement('button');t.type='button';t.className='sh-c';t.setAttribute('aria-pressed','true');t.textContent='Comments';t.onclick=()=>{const on=t.getAttribute('aria-pressed')!=='true';t.setAttribute('aria-pressed',on);read.classList.toggle('bare',!on)};read.querySelector('h2').after(t)}read.classList.remove('bare');
      if(x.parts.length>1)read.insertAdjacentHTML('beforeend',pager())}).catch(()=>{if(my===tok)read.querySelector('.mx-body').innerHTML='<p>Couldn’t load it. Check your connection, then choose it again.</p>'});
    if(byHand){const y=box.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h'))||60)-12;if(scrollY>y||phone.matches)scrollTo(0,Math.max(0,y));if(phone.matches)read.focus({preventScroll:true})}}
  $('.sh-q').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();draw()});$('.sh-m').addEventListener('change',e=>{mod=e.target.value;keep();draw();list.scrollTop=0});
  list.addEventListener('click',e=>{const b=e.target.closest('button');if(b)open(+b.dataset.i,0,true)});
  read.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('sh-back')){box.classList.remove('reading');const c=list.querySelector('[aria-current]');if(c){c.scrollIntoView({block:'center'});c.focus({preventScroll:true})}}else if(b.dataset.p)open(at,part+ +b.dataset.p,true)});
  draw();if(!phone.matches&&L.length){let i=L.findIndex(x=>x.parts.some(p=>p.ref===saved.ref)),p=0;if(i>=0)p=L[i].parts.findIndex(y=>y.ref===saved.ref);else i=shown()[0]||0;open(i,p);const c=list.querySelector('[aria-current]');if(c)list.scrollTop=c.offsetTop-list.offsetTop-80}
}
self.Shelf={mount};
})();
