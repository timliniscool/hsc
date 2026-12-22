/* HSC Question Bank · anonymous visit counts (GoatCounter, the same site as RecallHSC's), with no cookies and no third-party
   script. One small request for each page opened (Physics, Quant …), once a visit, and a few events ("generate"). Nothing
   about the questions done or anything typed is sent.
   Off on localhost, under automated browsers, with Do Not Track or Global Privacy Control, and when turned off in the
   footer or in RecallHSC's settings (one switch for both). */
(function(){
'use strict';
const CODE='timliniscool',OPT='essayRecall2.noStats',off=()=>{try{return localStorage.getItem(OPT)==='1'}catch(_){return false}};
const blocked=()=>/^(localhost|127\.0\.0\.1|\[::1\])$|\.(localhost|test)$/.test(location.hostname)||navigator.webdriver||navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true||off();
const sent=new Set();let first=true;
function hit(p,t,ev){
  if(sent.has(p)||blocked())return;sent.add(p);
  const q=new URLSearchParams({p,t:t||'',s:String(screen.width||0),rnd:Math.random().toString(36).slice(2)});
  if(ev)q.set('e','true');else if(first){first=false;if(document.referrer&&!document.referrer.startsWith(location.origin))q.set('r',document.referrer.slice(0,200))}
  const u='https://'+CODE+'.goatcounter.com/count?'+q;
  try{if(!(navigator.sendBeacon&&navigator.sendBeacon(u)))fetch(u,{mode:'no-cors',keepalive:true,credentials:'omit'}).catch(()=>{})}catch(_){}
}
self.QBStats={page:(path,title)=>hit('/hsc/'+path,title),event:n=>hit('hsc-'+n,n,true)};
const b=document.getElementById('stats'),show=()=>{b.textContent='Visit counts: '+(off()?'off':'on')};
if(b){b.title='Anonymous visit counts with GoatCounter: no cookies, nothing about your work';show();b.onclick=()=>{try{off()?localStorage.removeItem(OPT):localStorage.setItem(OPT,'1')}catch(_){}show();if(self.toast)toast(off()?'Visit counts are off':'Anonymous visit counts are on')}}
})();
