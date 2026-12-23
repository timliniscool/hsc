/* HSC Question Bank · the leaderboard: how many questions people have ticked off, in all and by subject. Loaded when it is opened.
   The server sends only partly hidden emails and counts (supabase/migrations/…_leaderboard.sql); kept for five minutes. */
(function(){
'use strict';
const NAMES={all:'Total',maths:'Maths',physics:'Physics',chem:'Chemistry',bio:'Biology',english:'English',quant:'Quant'},n=x=>Number(x).toLocaleString('en-AU'),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let dlg=null,data=null,at=0,tab='all';
const body=h=>{dlg.querySelector('.lb-b').innerHTML=h};
function draw(){
  dlg.querySelectorAll('[role=tab]').forEach(b=>{const on=b.dataset.t===tab;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;b.classList.toggle('on',on)});
  const r=(data[tab]||[]);if(!r.length)return body('<p class="lb-m">Nobody has ticked off a question here yet.</p>');
  let last=0;body('<ol class="lb-l">'+r.map(x=>{const gap=x.rank>last+1&&x.me&&last?'<li class="lb-gap" aria-hidden="true">⋯</li>':'';last=x.rank;return gap+`<li${x.me?' class="me" aria-current="true"':''}><span class="lb-r">${x.rank}</span><span class="lb-w">${esc(x.who)}${x.me?' <i>you</i>':''}</span><b>${n(x.n)}</b></li>`}).join('')+'</ol>');
}
async function load(){
  if(!QBSync.known()||!QBSync.view.on)return body('<p class="lb-m">The leaderboard is for students who sync their ticks.</p><p><button type="button" class="btn primary" data-a="in">Sign in and sync</button></p>');
  if(data&&Date.now()-at<3e5)return draw();
  if(!navigator.onLine)return body('<p class="lb-m">You’re offline. The leaderboard needs a connection.</p>');
  body('<p class="lb-m">Loading…</p>');try{data=await QBSync.board();at=Date.now();draw()}catch(_){body('<p class="lb-m">Couldn’t load the leaderboard. Try again soon.</p>')}
}
self.openBoard=()=>{
  if(!dlg){dlg=document.createElement('dialog');dlg.className='qbd lb';dlg.setAttribute('aria-labelledby','lbH');
    dlg.innerHTML='<div class="lb-h"><h2 id="lbH">Leaderboard</h2><button type="button" class="ib" data-a="x" aria-label="Close"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div><p class="lb-n">Questions ticked off. A subject counts once you have opened it on this version of the site.</p><div class="lb-t" role="tablist" aria-label="Subject">'+Object.keys(NAMES).map(k=>`<button type="button" role="tab" id="lb-${k}" aria-controls="lbP" data-t="${k}">${NAMES[k]}</button>`).join('')+'</div><div class="lb-b" id="lbP" role="tabpanel" aria-live="polite" tabindex="0"></div>';
    dlg.addEventListener('click',e=>{if(e.target===dlg)return dlg.close();const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='x')dlg.close();else if(b.dataset.a==='in'){dlg.close();Settings.open('sync')}else if(b.dataset.t){tab=b.dataset.t;if(data&&QBSync.view.on)draw()}});
    dlg.addEventListener('keydown',e=>{const t=e.target;if(t.getAttribute('role')!=='tab'||!/^Arrow(Left|Right)$/.test(e.key))return;const a=[...dlg.querySelectorAll('[role=tab]')],b=a[(a.indexOf(t)+(e.key==='ArrowRight'?1:-1)+a.length)%a.length];b.click();b.focus()});document.body.appendChild(dlg)}
  dlg.querySelectorAll('[role=tab]').forEach(b=>{const on=b.dataset.t===tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});dlg.showModal();load();
};
})();
