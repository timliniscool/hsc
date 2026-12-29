/* HSC Question Bank · reporting a question, and the admin's quick fixes. Loaded when "Report question" is tapped.
   A report is the question's id, what is wrong and an optional note: no name, account or address. The server keeps the rules (supabase/migrations/…_hsc_reports.sql): the
   password is checked there, a wrong one five times closes the door for 15 minutes, and a fix needs the token it hands out. An admin is signed in to an account too (…_hsc_admin_account.sql):
   the token works for that account only, and the log keeps its email. */
(function(){
'use strict';
const TK='hscqb.admin',esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),token=()=>{try{return localStorage.getItem(TK)||''}catch(_){return''}},keep=t=>{try{t?localStorage.setItem(TK,t):localStorage.removeItem(TK)}catch(_){}};
let dlg=null,at=null,kind='wrong',level=0,topic='',sure=null,view='report',busy=false,list=null,mail='';
const pass=async()=>{let u;try{u=await QBSync.pass()}catch(_){throw new Error('Couldn’t connect. Try again soon.')}mail=u?u.email:'';return u};
async function rpc(f,a){
  if(!navigator.onLine)throw new Error('You’re offline. Try again with a connection.');
  let r,h;if(f!=='hsc_report_add'){const u=await pass();if(!u){view='acct';throw new Error('')}h={Authorization:'Bearer '+u.key}}
  try{r=await QBFix.ask('rpc/'+f,{method:'POST',body:JSON.stringify(a),headers:h})}catch(_){throw new Error('Couldn’t connect. Try again soon.')}
  if(r.ok)return r.status===204?null:r.json();
  const e=await r.json().catch(()=>({}));if(e.code==='42501'){keep('');view='in';throw new Error('Signed out. Enter the password again.')}
  throw new Error(e.message==='busy'?'Too many reports right now. Try again later.':'That didn’t work. Try again soon.');
}
const chips=(k,o,on,l)=>`<div class="rp-c" role="group" aria-label="${l}">`+o.map(([v,t])=>`<button type="button" data-${k}="${v}" aria-pressed="${String(on)===String(v)}">${esc(t)}</button>`).join('')+'</div>';
const lv=()=>at.levels.map((t,i)=>[i+1,t]),name=l=>at&&at.levels&&at.levels[l-1]||'Level '+l;
const short=s=>s.length>90?s.slice(0,88)+'…':s,tname=k=>{for(const[g,o]of at.topics())for(const[v,t]of o)if(v===k)return g+' · '+t;return k.split('|').slice(1).filter(Boolean).join(' · ')};
const topics=(id,on)=>'<select id="'+id+'" class="rp-i">'+(on?'':'<option value="">Choose a topic</option>')+at.topics().map(([g,o])=>`<optgroup label="${esc(g)}">`+o.filter(([v])=>on||v!==at.topic).map(([v,t])=>`<option value="${esc(v)}"${v===(on||topic)?' selected':''}>${esc(short(t))}</option>`).join('')+'</optgroup>').join('')+'</select>';
function draw(msg){
  const head=h=>`<div class="lb-h"><h2 id="rpH">${h}</h2><button type="button" class="ib" data-a="x" aria-label="Close"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div>`,say=`<p class="rp-m" role="status">${esc(msg||'')}</p>`;let h;
  if(view==='acct')h=head('Admin')+'<p class="rp-a">Sign in to your account first. Each admin change is logged with your email.</p>'+say+'<div class="qbd-f"><button type="button" class="btn" data-a="back">Back</button><button type="button" class="btn primary" data-a="acct">Sign in</button></div>';
  else if(view==='in')h=head('Admin')+`<p class="rp-a">Changes are logged as <b>${esc(mail)}</b>.</p>`+'<form><input type="text" name="username" value="admin" autocomplete="username" hidden><label class="rp-l" for="rpP">Password</label><input id="rpP" class="rp-i" type="password" autocomplete="current-password" maxlength="72" required>'+say+'<div class="qbd-f"><button type="button" class="btn" data-a="back">Back</button><button class="btn primary">Sign in</button></div></form>';
  else if(view==='sure')h=head(esc(sure.t))+'<div class="rp-q"></div>'+say+'<div class="qbd-f rp-f"><button type="button" class="btn" data-a="no">Cancel</button><button type="button" class="btn primary" data-a="yes">Confirm</button></div>';
  else if(view==='admin'){const f=QBFix.m[at.id]||[0,0];
    h=head('Admin')+`<div class="rp-s"><button type="button" class="btn${f[1]?' primary':''}" data-a="${f[1]?'up':'down'}">${f[1]?'Put back':'Take down'}</button><button type="button" class="btn" data-a="syl">${at.oos?'Mark in syllabus':'Mark out of syllabus'}</button></div>`+(at.levels?'<p class="rp-l">Level</p>'+chips('set',lv(),at.level,'Set the level'):'')+(at.topic?'<label class="rp-l" for="rpA">Topic</label>'+topics('rpA',at.topic):'')+say+'<p class="rp-l">Reports</p><div class="rp-r">'+reports()+'</div>'+(list&&list.log?'<details class="rp-r rp-g"><summary>Log</summary>'+log()+'</details>':'')+'<div class="qbd-f"><button type="button" class="btn" data-a="out">Sign out</button></div>'}
  else h=head('Report question')+chips('kind',[['wrong','Question is wrong'],...(at.levels?[['level','Wrong level']]:[]),...(at.topic?[['topic','Wrong topic']]:[]),...(at.oos?[]:[['oos','Out of syllabus']])],kind,'What is wrong')+(kind==='level'?'<p class="rp-l">Suggested level</p>'+chips('lv',lv().filter(([v])=>v!==at.level),level,'Suggested level'):kind==='topic'?'<label class="rp-l" for="rpT">Suggested topic</label>'+topics('rpT'):'')+
    '<label class="rp-l" for="rpN">Note (optional)</label><textarea id="rpN" class="rp-i" rows="2" maxlength="300"></textarea>'+say+'<div class="qbd-f"><button type="button" class="rp-ad" data-a="admin" aria-label="Admin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/></svg></button><button type="button" class="btn primary" data-a="send"'+(kind==='level'&&!level||kind==='topic'&&!topic?' disabled':'')+'>Send</button></div>';
  const n=dlg.querySelector('#rpN'),was=n?n.value:'',g=dlg.querySelector('.rp-g'),open=g&&g.open;dlg.innerHTML=h;const g2=dlg.querySelector('.rp-g');if(g2&&open)g2.open=true;const m=dlg.querySelector('#rpN');if(m)m.value=was;dlg.classList.toggle('rp-w',view==='sure');const u=dlg.querySelector('.rp-q');if(u)at.full(u);
}
const link=r=>/^[a-z]+$/.test(r.sub)&&r.q?`<a href="./${r.sub}/?q=${encodeURIComponent(r.q)}" target="_blank">${esc(r.sub[0].toUpperCase()+r.sub.slice(1))} ${esc(r.q)}</a>`:'';
// the last 50 admin actions. One from before accounts were needed, or from the SQL Editor, has no email
const log=()=>'<ul>'+list.log.map(r=>`<li><span><b>${esc(r.action[0].toUpperCase()+r.action.slice(1))}</b>${r.level?' · Level '+(+r.level):r.topic?' · '+esc(r.topic.split('|').slice(1).filter(Boolean).join(' › ')):''}</span>${link(r)}<span>${esc(r.email||'No email')} · ${esc(new Date(r.at).toLocaleString([],{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))}</span></li>`).join('')+'</ul>';
function reports(){
  if(!list)return'<p>Loading…</p>';
  const o=list.open.map(r=>`<li>${link(r)}<span>${[r.wrong?'Wrong × '+(+r.wrong):'',r.oos?'Out of syllabus × '+(+r.oos):'',r.levels?'Level '+r.levels.map(Number).join(', '):'',...(r.topics||[]).map(k=>esc(k.split('|').slice(1).filter(Boolean).join(' › ')))].filter(Boolean).join(' · ')}</span>${(r.notes||[]).map(x=>`<q>${esc(x)}</q>`).join('')}<button type="button" class="mx-link" data-close="${esc(r.q)}" data-sub="${esc(r.sub)}">Close report</button></li>`).join('');
  const d=list.down.map(r=>`<li>${link(r)}<span>Taken down</span></li>`).join('');return o||d?'<ul>'+o+d+'</ul>':'<p>None open</p>';
}
async function pull(){try{list=await rpc('hsc_admin_list',{t:token()});if(view==='admin')draw()}catch(e){draw(e.message)}}
const act=(a,l,q,s,k)=>rpc('hsc_admin_do',{t:token(),p_q:q||at.id,p_sub:s||at.sub,p_action:a,p_level:l||null,p_topic:k||null});
// nothing is changed before the question has been shown in full and Confirm pressed
const ask=(t,go)=>{sure={t,go};view='sure';draw();dlg.scrollTop=0;dlg.querySelector('[data-a=no]').focus({preventScroll:true})};
async function doing(f){if(busy)return;busy=true;dlg.setAttribute('aria-busy','true');try{await f()}catch(e){draw(e.message)}finally{busy=false;dlg.removeAttribute('aria-busy')}}
function click(e){
  if(e.target===dlg)return dlg.close();const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.kind){kind=d.kind;draw();dlg.querySelector('[data-kind='+kind+']').focus()}
  else if(d.lv){level=+d.lv;draw();dlg.querySelector('[data-lv="'+level+'"]').focus()}
  else if(d.set){const l=+d.set;if(l!==at.level)ask('Change to '+name(l)+'?',async()=>{await act('level set',l);at.level=l;QBFix.put(at.id,l);return'Now '+name(l)})}
  else if(d.close)doing(async()=>{await act('reports closed',0,d.close,d.sub);pull()});
  else if(d.a==='x')dlg.close();
  else if(d.a==='no'){view='admin';draw()}
  else if(d.a==='yes')doing(async()=>{const m=await sure.go();view='admin';draw(m);pull()});
  else if(d.a==='back'){view='report';draw()}
  else if(d.a==='admin')doing(async()=>{const u=await pass();view=!u?'acct':token()?'admin':'in';draw();if(view==='admin')pull();else if(u)dlg.querySelector('#rpP').focus()});
  else if(d.a==='acct'){dlg.close();Settings.open('sync')}
  else if(d.a==='out')doing(async()=>{await act('signed out').catch(()=>{});keep('');view='report';list=null;draw();dispatchEvent(new Event('fixes'))});
  else if(d.a==='syl'){const o=!at.oos;ask(o?'Mark as out of syllabus?':'Mark as in the syllabus?',async()=>{await act(o?'out of syllabus':'in syllabus');at.oos=o;QBFix.put(at.id,null,null,null,o?1:2);return o?'Marked out of syllabus':'Marked in the syllabus'})}
  else if(d.a==='down'||d.a==='up'){const dn=d.a==='down';ask(dn?'Take this question down?':'Put this question back?',async()=>{await act(dn?'taken down':'put back');QBFix.put(at.id,null,dn?1:0);return dn?'Taken down':'Put back'})}
  else if(d.a==='send')doing(async()=>{const n=dlg.querySelector('#rpN').value;await rpc('hsc_report_add',{p_q:at.id,p_sub:at.sub,p_kind:kind,p_level:kind==='level'?level:null,p_note:n,p_topic:kind==='topic'?topic:null});dlg.close();toast('Reported. Thank you')});
}
self.openReport=q=>{
  at=q;kind='wrong';level=0;topic='';list=null;view=token()?'admin':'report';
  if(!dlg){dlg=document.createElement('dialog');dlg.className='qbd rp';dlg.setAttribute('aria-labelledby','rpH');dlg.addEventListener('click',click);
    dlg.addEventListener('change',e=>{const v=e.target.value;if(e.target.id==='rpT'){topic=v;draw();dlg.querySelector('#rpT').focus()}else if(e.target.id==='rpA'&&v!==at.topic)ask('Move to '+tname(v)+'?',async()=>{await act('topic set',0,'','',v);at.topic=v;QBFix.put(at.id,null,null,v);return'Moved'})});dlg.addEventListener('keydown',e=>e.stopPropagation());
    dlg.addEventListener('submit',e=>{e.preventDefault();const p=dlg.querySelector('#rpP').value;doing(async()=>{const r=await rpc('hsc_admin_in',{p});
      if(!r.ok){if(r.why==='account'){view='acct';draw();return}draw(r.why==='wait'?'Too many tries. Wait 15 minutes.':r.why==='unset'?'No admin password has been set yet.':'Wrong password');dlg.querySelector('#rpP').focus();return}keep(r.token);view='admin';draw();pull();dispatchEvent(new Event('fixes'))})});document.body.appendChild(dlg)}
  dlg.innerHTML='';draw();dlg.showModal();if(view==='admin')pull();
};
})();
