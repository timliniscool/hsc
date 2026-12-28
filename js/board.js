/* HSC Question Bank · the leaderboard: how many questions people have ticked off, in all and by subject. Loaded when it is opened.
   The server sends only usernames (or partly hidden emails), schools, emoji and counts (supabase/migrations/…_profiles.sql); kept for five minutes. */
(function(){
'use strict';
const NAMES={all:'Total',bio:'Biology',chem:'Chemistry',english:'English',maths:'Maths',physics:'Physics',quant:'Quant'},n=x=>Number(x).toLocaleString('en-AU'),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let dlg=null,data=null,at=0,tab='all';
const body=h=>{dlg.querySelector('.lb-b').innerHTML=h};
function draw(){
  dlg.querySelectorAll('[role=tab]').forEach(b=>{const on=b.dataset.t===tab;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;b.classList.toggle('on',on)});
  const r=(data[tab]||[]);if(!r.length)return body('<p class="lb-m">Nobody has ticked off a question here yet.</p>');
  let last=0;body('<ol class="lb-l">'+r.map(x=>{const gap=x.rank>last+1&&x.me&&last?'<li class="lb-gap" aria-hidden="true">⋯</li>':'';last=+x.rank||0;const c=[x.me?'me':'',x.rank<4?'p'+x.rank:''].filter(Boolean).join(' ');return gap+`<li${c?` class="${c}"`:''}${x.me?' aria-current="true"':''}><span class="lb-r">${+x.rank||0}</span><span class="lb-e" aria-hidden="true">${x.icon?esc(x.icon):'<svg><use href="#i-user"/></svg>'}</span><span class="lb-w"><span class="lb-u">${esc(x.who)}${x.me?' <i>you</i>':''}</span>${x.school?`<small>${esc(x.school)}</small>`:''}</span><b>${n(x.n)}</b></li>`}).join('')+'</ol>');
}
async function load(){
  const inn=QBSync.known()&&QBSync.view.on;dlg.classList.toggle('lb-out',!inn);
  // signed out: shapes only (nothing real is sent to people who aren't signed in), behind frosted glass
  if(!inn)return body('<div class="lb-veil"><ol class="lb-l" aria-hidden="true">'+[62,54,58,48,66,52,57,45].map((w,i)=>`<li><span class="lb-r">${i+1}</span><span class="lb-w"><i class="lb-x" style="width:${w}%"></i></span><i class="lb-x" style="width:${46-i*3}px"></i></li>`).join('')+'</ol><div class="lb-gate"><b>See who’s on top</b><p>Sign in and sync to see the rankings and your own place.</p><button type="button" class="btn primary" data-a="in">Sign in</button></div></div>');
  if(data&&Date.now()-at<3e5)return draw();
  if(!navigator.onLine)return body('<p class="lb-m">You’re offline. The leaderboard needs a connection.</p>');
  body(waitLines('the leaderboard'));try{data=await QBSync.board();at=Date.now();draw()}catch(_){body('<p class="lb-m">Couldn’t load the leaderboard. Try again soon.</p>')}
}
addEventListener('profile',()=>{data=null});
self.openBoard=()=>{
  if(!dlg){dlg=document.createElement('dialog');dlg.className='qbd lb';dlg.setAttribute('aria-labelledby','lbH');
    dlg.innerHTML='<div class="lb-h"><h2 id="lbH">Leaderboard</h2><button type="button" class="ib" data-a="x" aria-label="Close"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div><p class="lb-n">Questions ticked off. A subject counts once you have opened it on this version of the site.</p><div class="lb-t" role="tablist" aria-label="Subject">'+Object.keys(NAMES).map(k=>`<button type="button" role="tab" id="lb-${k}" aria-controls="lbP" data-t="${k}">${NAMES[k]}</button>`).join('')+'</div><div class="lb-b" id="lbP" role="tabpanel" aria-live="polite" tabindex="0"></div>';
    dlg.addEventListener('click',e=>{if(e.target===dlg)return dlg.close();const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='x')dlg.close();else if(b.dataset.a==='in'){dlg.close();Settings.open('sync')}else if(b.dataset.t){tab=b.dataset.t;if(data&&QBSync.view.on)draw()}});
    dlg.addEventListener('keydown',e=>{const t=e.target;if(t.getAttribute('role')!=='tab'||!/^Arrow(Left|Right)$/.test(e.key))return;const a=[...dlg.querySelectorAll('[role=tab]')],b=a[(a.indexOf(t)+(e.key==='ArrowRight'?1:-1)+a.length)%a.length];b.click();b.focus()});document.body.appendChild(dlg)}
  dlg.querySelectorAll('[role=tab]').forEach(b=>{const on=b.dataset.t===tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});dlg.showModal();load();
};
})();
