/* HSC Question Bank · the Settings window: display, practice, the student's data, and the account (js/sync/sync.js). Most choices are
   plain storage keys the rest of the site already reads; a "prefs" event tells the page to draw again. */
(function(){
'use strict';
const $=id=>document.getElementById(id),m=$('setm'),doc=document.documentElement,get=k=>{try{return localStorage.getItem(k)}catch(_){return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(_){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),tabs=[...m.querySelectorAll('.stab')];let back=null,cur='sync';
function tab(t,focus){cur=t;tabs.forEach(b=>{const on=b.dataset.t===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;$('sp-'+b.dataset.t).hidden=!on;if(on){$('setPane').textContent=b.textContent;if(focus)b.focus()}});if(t==='sync')account();if(t==='app')lazyScript('js/offline.js?v='+self.QBV).then(()=>Offline.mount($('offList'))).catch(()=>{})}
function open(t){back=document.activeElement;paint();m.hidden=false;document.body.classList.add('locked');tab(t||cur);tabs.find(b=>b.dataset.t===cur).focus()}
function close(){if(m.hidden)return;m.hidden=true;document.body.classList.remove('locked');if(back&&back.isConnected)back.focus()}
tabs.forEach(b=>b.onclick=()=>tab(b.dataset.t));
m.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close();return}
  if(e.target.classList.contains('stab')&&/^Arrow/.test(e.key)){e.preventDefault();const k=tabs.indexOf(e.target)+(/Down|Right/.test(e.key)?1:-1);tab(tabs[(k+tabs.length)%tabs.length].dataset.t,true);return}
  if(e.key==='Tab'){const f=[...m.querySelectorAll('button,input,a,summary')].filter(x=>x.offsetParent&&!x.disabled&&x.tabIndex>=0),a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
m.addEventListener('pointerdown',e=>{if(e.target===m)close()});$('setX').onclick=close;$('openSet').onclick=()=>{if($('side').classList.contains('open'))$('closeSide').click();open('look')};$('footSet').onclick=()=>{const s=$('side');if(s.classList.contains('open'))$('closeSide').click();Settings.open('app')};

/* ---------- the choices ---------- */
const seg=(id,read,write)=>{const s=$(id),b=[...s.children],show=()=>b.forEach(x=>{const on=x.dataset.v===read();x.setAttribute('aria-checked',on);x.tabIndex=on?0:-1;if(on&&$('d-'+id))$('d-'+id).textContent=x.dataset.d});s._show=show;
  s.onclick=e=>{const x=e.target.closest('button');if(x&&x.dataset.v!==read()){write(x.dataset.v,e);show()}};s.onkeydown=e=>{if(!/^Arrow/.test(e.key))return;e.preventDefault();const k=(b.indexOf(document.activeElement)+(/Right|Down/.test(e.key)?1:-1)+b.length)%b.length;b[k].focus();b[k].click()}};
seg('sTheme',()=>get('hscqb.theme')||'auto',(v,e)=>{const dark=v==='auto'?matchMedia('(prefers-color-scheme:dark)').matches:v==='dark';put('hscqb.theme',v==='auto'?null:v);if(dark!==doc.classList.contains('dark')){const go=()=>self.setTheme(dark);self.themeFrom?themeFrom(e,go):go()}});
// these two are read as the page opens, so it opens again, back on this window
const again=(k,v)=>{put(k,v==='auto'?null:v);try{sessionStorage.setItem('hscqb.reopen','look')}catch(_){}location.reload()};
seg('sGfx',()=>get('hscqb.gfx')||'auto',v=>again('hscqb.gfx',v));
seg('sReduce',()=>get('hscqb.reduce')||(get('hscqb.motion')==='off'?'on':'auto'),v=>{put('hscqb.motion',null);again('hscqb.reduce',v)});
const fs=()=>parseFloat(doc.style.getPropertyValue('--qs'))||1,showFs=()=>{const v=fs();$('sFs').value=v;$('oFs').textContent=Math.round(v*100)+'%';$('sFs').setAttribute('aria-valuetext',$('oFs').textContent);$('sFs').style.setProperty('--p',(v-.8)/.7*100+'%')};
$('sFs').oninput=e=>{const v=+e.target.value;if(v===1){doc.style.removeProperty('--qs');delete doc.dataset.size}else{doc.dataset.size='';doc.style.setProperty('--qs',v)}showFs()};
$('sFs').onchange=()=>{const v=fs();put('hscqb.size',v===1?null:String(v));dispatchEvent(new Event('prefs'))};
const SRC='essayRecall2.mathsSrc'; // the one switch, for every subject
$('sSrc').onchange=e=>{put(SRC,e.target.checked?'1':'0');dispatchEvent(new Event('prefs'))};
$('sHc').onchange=e=>{put('hscqb.contrast',e.target.checked?'1':'0');doc.classList.toggle('hc',e.target.checked)};
$('buzzSet').hidden=!matchMedia('(pointer:coarse)').matches;$('sBuzz').checked=get('hscqb.buzz')!=='0';$('sBuzz').onchange=e=>{put('hscqb.buzz',e.target.checked?null:'0');if(e.target.checked&&self.buzz)buzz('done')};
seg('sPadq',()=>get('hscqb.padq')||'auto',v=>put('hscqb.padq',v==='auto'?null:v));
$('sOwn').onchange=e=>put('essayRecall2.padOwn',e.target.checked?'on':null);
$('sWide').onchange=e=>put('essayRecall2.padWide',e.target.checked?'1':null);
$('sNext').onchange=e=>put('hscqb.nextq',e.target.checked?'1':null);
$('sKeys').onchange=e=>{put('hscqb.nokeys',e.target.checked?null:'1');paint()};
// installing: the browser's own prompt where it offers one; iPhones and iPads do it from the Share menu
let ask=null;const mine=matchMedia('(display-mode:standalone)').matches||navigator.standalone,ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
function inst(){$('sInstall').hidden=!ask;$('insNote').textContent=mine?'You’re using the app.':ask?'Opens in its own window, from your home screen or taskbar':ios?'In Safari, tap Share, then Add to Home Screen':'Use “Install” or “Add to Home screen” in your browser’s menu'}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;inst()});addEventListener('appinstalled',()=>{ask=null;inst();toast('Installed')});$('sInstall').onclick=()=>{if(ask){ask.prompt();ask.userChoice.finally(()=>{ask=null;inst()})}};inst();
$('sUpd').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{if(!await newVersion())$('verLine').textContent='You have the newest version ('+self.QBV.slice(0,6)+')';else{close();self.offerUpdate()}}catch(_){$('verLine').textContent='Couldn’t check. Try again when you’re connected'}b.disabled=false};
$('sPriv').onclick=()=>{tab('sync',true);const d=box.querySelector('details');if(d)d.open=true};
const sure=(b,ask,fn)=>{b.onclick=()=>{if(!b._sure){b._sure=b.textContent;b.textContent=ask;setTimeout(()=>{if(b._sure){b.textContent=b._sure;b._sure=null}},4000);return}b.textContent=b._sure;b._sure=null;fn()}};
sure($('sClear'),'Tap again to clear',()=>{const t=Date.now();let n=0;for(const id in SET.mq)if(SET.mq[id][0]){SET.mq[id]=[0,t];n++}saveSettings();dispatchEvent(new Event('route'));toast(n?n+' cleared':'Nothing was ticked or flagged')});
function paint(){['sTheme','sGfx','sReduce','sPadq'].forEach(k=>$(k)._show());showFs();$('offNote').textContent=ios&&!mine?'Add the site to your home screen first, then save from there':'Subjects saved here work without a connection';$('verLine').textContent='Version '+String(self.QBV||'').slice(0,6);$('sSrc').checked=get(SRC)!=='0';$('sNext').checked=get('hscqb.nextq')==='1';$('sOwn').checked=get('essayRecall2.padOwn')==='on';$('sWide').checked=get('essayRecall2.padWide')==='1';$('sHc').checked=doc.classList.contains('hc');$('sKeys').checked=get('hscqb.nokeys')!=='1';$('keyList').classList.toggle('off',!$('sKeys').checked);document.body.classList.toggle('nokeys',!$('sKeys').checked)}

addEventListener('synced',e=>{if(!m.hidden||Object.keys(e.detail||{}).some(k=>/padq|padOwn|padWide|nextq|nokeys/.test(k)))paint();if(e.detail&&SRC in e.detail)dispatchEvent(new Event('prefs'))}); // a choice made on another device

/* ---------- account and sync ---------- */
const box=$('syncBox'),Y=self.QBSync,PEND='hscqb.pending';box.className='sy';let busy='',msg='',asked=false;
const pend=()=>{try{const p=JSON.parse(sessionStorage.getItem(PEND));return p&&Date.now()-p.at<36e5?p:null}catch(_){return null}};
const WHAT='<details><summary>What is stored, and how to remove it</summary><ul><li>Sync is optional. Without it, everything stays in this browser.</li><li>A question you report is sent without your name or account: the question, what is wrong and your note.</li><li>With it on, your subjects, Maths sets, practice settings, ticks and flags, typed answers, filled blanks, highlights, finished lessons and aural scores are stored in the RecallHSC database (Supabase), in rows only your account can read.</li><li>The leaderboard shows other signed-in students your username (or your partly hidden email), school, emoji and how many questions you have ticked off. You can hide from it in App and privacy.</li><li>Handwriting, recordings of your singing and display settings are never uploaded.</li><li>“Delete from the account” removes this site’s copy at any time. Your essays in RecallHSC are kept separately and are not touched. To delete the whole account, use Settings in RecallHSC.</li></ul></details>';
const act=async(f,ok)=>{if(busy)return;busy='1';msg='';account();try{await f();if(ok)toast(ok)}catch(e){msg=navigator.onLine?(e&&e.message||'Something went wrong. Try again.'):'You’re offline. Try again when you’re connected.'}busy='';account()};
/* username, school and emoji. What is being typed is kept in pf, since a sync draws this window again */
let pf=null,wall=null;
/* every emoji (js/emoji.js), by group, made once and kept: this window is drawn again on each sync. One a device can't draw is left out:
   its parts come out side by side, or as an empty box without colour. Windows has no flags */
const faces=()=>wall?Promise.resolve(wall):lazyScript('js/emoji.js?v='+self.QBV).then(()=>{if(wall)return wall;
  const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d',{willReadFrequently:true});x.font='16px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.textBaseline='top';const one=x.measureText('😀').width,
    drawn=e=>{if(x.measureText(e).width>one*1.5)return false;if([...e].length>2||e.codePointAt(0)<0x1f900)return true;x.clearRect(0,0,24,24);x.fillText(e,1,2);const d=x.getImageData(0,0,24,24).data;for(let i=0;i<d.length;i+=4)if(d[i+3]>60&&(Math.abs(d[i]-d[i+1])>12||Math.abs(d[i+1]-d[i+2])>12||d[i]>40))return true;return false};
  const w=document.createElement('div'),G=Object.entries(QBEmoji).filter(([g])=>g!=='Flags'||!/Win/.test(navigator.platform)).map(([g,l])=>[g,l.split(' ').filter(drawn)]);w.className='pf-w';
  w.innerHTML='<div class="pf-k" role="group" aria-label="Kinds of emoji">'+G.map(([g,l])=>`<button type="button" data-g="${g}" aria-label="${g}" title="${g}">${g==='Flags'?'🏁':l[0]}</button>`).join('')+'</div><div class="pf-s">'+G.map(([g,l])=>`<section data-s="${g}"><h4>${g}</h4><div class="pf-g">${l.map(e=>`<button type="button" tabindex="-1" data-f="${e}">${e}</button>`).join('')}</div></section>`).join('')+'</div>';
  const s=w.lastChild,ks=[...w.firstChild.children],at=()=>{let on=G[0][0];for(const x of s.children)if(x.offsetTop<=s.scrollTop+40)on=x.dataset.s;if(s.scrollTop+s.clientHeight>=s.scrollHeight-2)on=G[G.length-1][0];ks.forEach(b=>b.classList.toggle('on',b.dataset.g===on))};
  s.addEventListener('scroll',()=>{w._y=s.scrollTop;at()},{passive:true});w._at=at;
  w.firstChild.onclick=e=>{const b=e.target.closest('button');if(b)s.scrollTop=s.querySelector('[data-s="'+b.dataset.g+'"]').offsetTop};
  // arrow keys move through them; Tab passes the lot by after one
  s.querySelector('[data-f]').tabIndex=0;s.addEventListener('focusin',e=>{const b=e.target.closest('[data-f]');if(b&&b.tabIndex){s.querySelectorAll('[data-f][tabindex="0"]').forEach(x=>x.tabIndex=-1);b.tabIndex=0}});
  s.addEventListener('keydown',e=>{const b=e.target.closest('[data-f]');if(!b||!/^Arrow/.test(e.key))return;e.preventDefault();const l=[...s.querySelectorAll('[data-f]')],n=Math.max(1,Math.round(b.parentNode.clientWidth/(b.offsetWidth+2))),t=l[l.indexOf(b)+({ArrowRight:1,ArrowLeft:-1,ArrowDown:n,ArrowUp:-n})[e.key]];if(t)t.focus()});
  return wall=w});
const face=t=>{t=String(t).trim();const l=self.Intl&&Intl.Segmenter?[...new Intl.Segmenter('en',{granularity:'grapheme'}).segment(t)].map(x=>x.segment):[t],e=l.reverse().find(x=>/\p{Extended_Pictographic}|\p{Regional_Indicator}{2}/u.test(x)&&!/[\w\s<>&"'/\\]/.test(x)&&[...x].length<=16);return e||''};
const same=(a,b)=>a.name===b.name&&a.school===b.school&&a.icon===b.icon;
const pfHtml=dis=>{const v=pf||Y.profile;return`<form class="pf" id="pfF"><label><span>Username</span><input id="pfN" value="${esc(v.name)}" maxlength="20" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label><p class="pf-l">Emoji <output id="pfI">${esc(v.icon)}</output></p><div id="pfW"></div><label><span>School</span><input id="pfS" value="${esc(v.school)}" maxlength="50" autocomplete="organization" spellcheck="false"></label><div class="sy-row"><button class="btn small primary" id="pfB"${dis||!pf||same(pf,Y.profile)?' disabled':''}>Save</button></div>${pf&&msg?`<p class="bad" role="alert">${esc(msg)}</p>`:''}</form>`};
function pfOn(){const mark=()=>{if(!wall)return;const v=(pf||Y.profile).icon,o=wall.querySelector('[aria-pressed]'),n=v&&[...wall.querySelectorAll('[data-f]')].find(b=>b.dataset.f===v);if(o)o.removeAttribute('aria-pressed');if(n)n.setAttribute('aria-pressed','true')},
    put_=()=>{const h=$('pfW');if(!h||!wall)return;h.append(wall);wall.lastChild.scrollTop=wall._y||0;wall._at();mark()};wall?put_():faces().then(put_).catch(()=>{});
  const f=$('pfF'),I=$('pfI'),N=$('pfN'),S=$('pfS'),look=()=>{$('pfB').disabled=!!busy||same(pf,Y.profile);mark()},take=()=>{pf={name:N.value.trim().replace(/\s+/g,' '),school:S.value.trim().replace(/\s+/g,' '),icon:I.value};look()};
  f.oninput=()=>{const b=f.querySelector('.bad');if(b){b.remove();msg=''}take()};
  f.onclick=e=>{const b=e.target.closest('[data-f]');if(b){I.value=b.dataset.f===(pf||Y.profile).icon?'':b.dataset.f;take()}};
  f.onsubmit=e=>{e.preventDefault();take();if(same(pf,Y.profile))return;const bad=pf.name&&!/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,18}[A-Za-z0-9]$/.test(pf.name)?'A username is 2 to 20 letters, numbers, spaces, dots, dashes or underscores.':pf.school&&(pf.school.length<2||/[<>@]/.test(pf.school))?'Check the school’s name.':'';if(bad){msg=bad;account();return}const p=pf;act(async()=>{await Y.setProfile(p);pf=null},'Saved')}}
function account(){
  const s=Y.view;
  if(m.hidden||cur!=='sync')return;const had=document.activeElement&&box.contains(document.activeElement)?document.activeElement.id:'',car=/^pf[NS]$/.test(had)?document.activeElement.selectionStart:null,val=($('syIn')||{}).value,note=msg?`<p class="bad" role="alert">${esc(msg)}</p>`:'',dis=busy?' disabled':'',B=(id,l,c)=>`<button type="button" class="btn small${c||''}" id="${id}"${dis}>${l}</button>`;
  if(!s.user&&Y.known()&&!asked){asked=true;box.innerHTML='<p>Checking your account…</p>';Y.open().catch(()=>{}).then(account);return}
  if(!s.user){const p=pend();
    box.innerHTML=(s.on?'<p>You’re signed out, so syncing has stopped. Your work here is safe. Sign in to carry on.</p>':'<p>Keep your ticks, flags, answers and aural scores the same on every device. It’s the same account as RecallHSC: sign in on one and you’re signed in on both.</p>')+
      (p?`<p>We emailed a code to <b>${esc(p.email)}</b>. It can take a minute, so check spam too.</p><form class="sy-row" id="syF"><input id="syIn" class="code" aria-label="Sign-in code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456" required><button class="btn small primary"${dis}>Sign in</button></form><div class="sy-row">${B('syAgain','Send a new code')}${B('syOther','Use another email')}</div>`
        :`<form class="sy-row" id="syF"><input id="syIn" type="email" aria-label="Email address" autocomplete="email" maxlength="254" placeholder="you@example.com" required><button class="btn small primary"${dis}>Email me a code</button></form><p class="q">No password. We only email you the code.</p>`)+note+WHAT;
    const i=$('syIn');if(val&&had==='syIn')i.value=val;if(had==='syIn')i.focus();
    $('syF').onsubmit=e=>{e.preventDefault();const x=i.value.trim();if(p){const c=x.replace(/\D/g,'');if(c.length<6){msg='Enter the code from the email. It has at least 6 digits.';account();return}act(async()=>{await Y.verify(p.email,c);sessionStorage.removeItem(PEND)},'Signed in')}else act(async()=>{await Y.code(x);sessionStorage.setItem(PEND,JSON.stringify({email:x,at:Date.now()}))},'Code sent')};
    if(p){$('syAgain').onclick=()=>act(()=>Y.code(p.email),'New code sent');$('syOther').onclick=()=>{sessionStorage.removeItem(PEND);msg='';account()}}return}
  const who=`<p>Signed in as <b>${esc(s.user.email||'your account')}</b>.</p>`;
  if(!s.on||s.other){box.innerHTML=who+(s.other?'<p>This device last synced with a <b>different account</b>. Turning sync on adds the work on this device to this account.</p>':'<p>Turning on sync adds the work on this device to your account, and brings here anything you’ve done on your other devices. Nothing is lost on either side.</p>')+`<div class="sy-row">${B('syOn','Turn on sync',' primary')}${B('syOut','Sign out')}</div>`+note+WHAT;
    $('syOn').onclick=()=>act(()=>Y.on())}
  else{const t={syncing:'Syncing…',ok:'Up to date'+(s.last?', last synced at '+new Date(s.last).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'')+'.',offline:'You’re offline. Changes are saved here and will sync later.',missing:'Sync isn’t switched on for this site yet. Your work is safe on this device.',error:'Couldn’t sync just now. Your work is safe here, and it will try again.'}[s.state]||'Ready.';
    box.innerHTML=who+pfHtml(dis)+`<p${s.state==='error'||s.state==='missing'?' class="bad"':''} role="status">${t}</p><div class="sy-row">${B('syNow','Sync now')}${B('syOff','Turn off sync')}${B('syOut','Sign out')}</div><div class="sy-row">${B('syDel','Delete from the account',' danger')}</div>`+(pf?'':note)+WHAT;
    pfOn();$('syNow').onclick=()=>act(()=>Y.run());$('syOff').onclick=()=>{Y.off();account()};sure($('syDel'),'Tap again to delete',()=>act(()=>Y.wipe(),'Deleted from the account. Your work is still on this device'))}
  sure($('syOut'),'Sign out of RecallHSC too?',()=>act(()=>Y.out(),'Signed out'));if(had&&$(had)){$(had).focus();if(car!=null)$(had).setSelectionRange(car,car)}
}
Y.watch(()=>{if(!Y.view.on)pf=null;if(!busy)account();me()});account();
// the account button, at the right of the top bar: the emoji once there is one
function me(){const b=$('acct'),i=Y.known()&&Y.profile.icon||'';if(b._i===i)return;b._i=i;b.innerHTML=i?'<span aria-hidden="true">'+esc(i)+'</span>':'<svg aria-hidden="true"><use href="#i-user"/></svg>'}
me();$('acct').onclick=()=>open('sync');
paint();self.Settings={open,close};
if(get('hscqb.off'))whenIdle(()=>setTimeout(()=>lazyScript('js/offline.js?v='+self.QBV).then(()=>Offline.resume()).catch(()=>{}),4000));
try{const r=sessionStorage.getItem('hscqb.reopen');if(r){sessionStorage.removeItem('hscqb.reopen');open(r)}}catch(_){}
/* ---------- the leaderboard (only once it is switched on: js/sync/sync.js) ---------- */
if(QBSync.hasBoard){const b=$('boardBtn');b.hidden=false;b.onclick=()=>lazyScript('js/board.js').then(()=>openBoard()).catch(()=>toast('Couldn’t open the leaderboard. Check your connection'));
  const row=$('lbSet'),h=$('sHide'),show=()=>{row.hidden=!QBSync.view.on;h.checked=QBSync.hidden};QBSync.watch(show);show();
  h.onchange=()=>{const v=h.checked;h.disabled=true;QBSync.hide(v).then(()=>toast(v?'You’re off the leaderboard':'You’re on the leaderboard')).catch(()=>{h.checked=!v;toast('Couldn’t save that. Check your connection')}).finally(()=>{h.disabled=false})};
  if(QBSync.view.on&&!get('hscqb.boardnote')){put('hscqb.boardnote','1');setTimeout(()=>{const t=$('toast');toast('New: a leaderboard shows your username (or partly hidden email) and tick count to signed-in students. You can hide in Settings, App and privacy');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),9000)},2500)}}
})();
