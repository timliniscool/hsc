/* HSC Question Bank · a subject saved for use without a connection (Settings, App and privacy). Everything it needs, from the list
   offline/<subject>.json (tools/offline.cjs): the site's own files go where the service worker keeps them, its pictures into a cache
   of their own, qboff-<subject>, that sw.js looks in first and never trims. Stopped half way, it goes on from there. What is saved is
   brought up to date when the site is: by itself if that is small, else when the student asks. */
(function(){
'use strict';
const KEY='hscqb.off',O=self.QBO||{},V=self.QBV,LISTAT=new URL('offline/list',document.baseURI).href,cap=id=>'qboff-'+id,run={},SMALL=15e6;
const all=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(_){return{}}},rec=id=>all()[id],put=(id,v)=>{const a=all();if(v)a[id]={...a[id],...v};else delete a[id];try{localStorage.setItem(KEY,JSON.stringify(a))}catch(_){}tell()};
const subs=new Set(),tell=()=>subs.forEach(f=>f()),wait=ms=>new Promise(r=>setTimeout(r,ms));
const can=!!(self.caches&&navigator.serviceWorker&&self.isSecureContext);
const pics=L=>L.p?L.p.split('\n').map(l=>{const a=l.split(' '),h=a.pop(),n=+a.pop();return{u:new URL((self.QBM||'')+a.join(' '),document.baseURI).href,n,h}}):[];
const stampedUrl=f=>/^(css|js)\/(?!vendor|fonts|music\/model)/.test(f)?f+'?v='+V:f;
// one file, tried again if the line or the server falters; GitHub answers 429 when asked too fast
async function get(u,o,st){for(let k=0;;k++){if(st.stop)throw st;try{const r=await fetch(u,st.ac?{...o,signal:st.ac.signal}:o);if(r.ok)return r;if(r.status===404)return null;if(k>5)throw new Error('server')}catch(e){if(st.stop)throw st;if(k>5||!navigator.onLine)throw new Error('line')}await wait(Math.min(20000,700*2**k)+Math.random()*400)}}
const pool=(list,n,fn)=>{let i=0;return Promise.all(Array.from({length:n},async()=>{while(i<list.length)await fn(list[i++])}))};
// the page's web fonts, kept by the service worker as they are fetched (the first visit of all goes past it)
async function fonts(st){for(const l of document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis.com"]'))try{const t=await(await get(l.href,{},st)).text(),u=[...t.matchAll(/\/\* (latin|latin-ext|greek|math|symbols) \*\/[^}]*?url\(([^)]+)\)/g)].map(m=>m[2]);await pool([...new Set(u)],4,x=>get(x,{mode:'cors'},st))}catch(e){if(st.stop)throw st}}
async function plan(id){
  const L=await(await get('offline/'+id+'.json?v='+O[id][1],{},{})).json(),C=await caches.open(cap(id)),P=pics(L),was=await C.match(LISTAT),old=was?new Map(pics({p:await was.text()}).map(x=>[x.u,x.h])):new Map(),now=new Map(P.map(x=>[x.u,x.h]));
  const got=new Set((await C.keys()).map(r=>r.url));return{L,C,P,old,now,got,bad:[...got].filter(u=>u!==LISTAT&&old.get(u)!==now.get(u))}}
async function save(id,quiet){
  if(run[id]||!can||!O[id])return;const st=run[id]={done:0,total:O[id][0]*1e6,stop:false,quiet,ac:new AbortController()};put(id,{s:'part',e:''});let lock=null;
  const awake=async()=>{try{if(!quiet&&navigator.wakeLock&&!document.hidden)lock=await navigator.wakeLock.request('screen')}catch(_){}};document.addEventListener('visibilitychange',awake);awake();
  let last=0;const step=n=>{st.done+=n;const t=Date.now();if(t-last>250){last=t;tell()}};
  try{
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
    await navigator.serviceWorker.ready;for(let i=0;i<40&&!navigator.serviceWorker.controller;i++)await wait(250);if(!navigator.serviceWorker.controller)throw new Error('sw');
    const{L,C,P,now,got,bad}=await plan(id);for(const u of bad){await C.delete(u);got.delete(u)}await C.put(LISTAT,new Response(L.p));
    const need=P.filter(x=>!got.has(x.u)),bytes=need.reduce((s,x)=>s+x.n,0);st.total=L.f.reduce((s,x)=>s+x[1],0)+P.reduce((s,x)=>s+x.n,0);step(st.total-L.f.reduce((s,x)=>s+x[1],0)-bytes);
    if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate().catch(()=>null);if(e&&e.quota&&e.quota-e.usage<bytes*1.05)throw new Error('full')}
    await fonts(st);await pool(L.f,4,async([f,n])=>{const r=await get(stampedUrl(f),{},st);if(r)await r.arrayBuffer();step(n)});
    // ?off=1: past the service worker, which would keep a second copy; and not into the browser's own cache either
    await pool(need,6,async x=>{const r=await get(x.u+'?off=1',{cache:'no-store'},st);if(r)await C.put(x.u,new Response(await r.blob(),{headers:{'content-type':r.headers.get('content-type')||''}}));step(x.n)});
    put(id,{s:'ok',h:O[id][1],v:V,e:''});delete run[id];tell();if(!quiet&&self.toast)toast(name(id)+' is saved for offline')
  }catch(e){delete run[id];if(st.gone){await caches.delete(cap(id));put(id,null)}else if(st.stop)put(id,{s:'stop',e:''});else{const full=e&&(e.message==='full'||e.name==='QuotaExceededError');put(id,{s:full?'stop':'part',e:full?'Not enough space on this device':e&&e.message==='sw'?'Close the app, open it again, then try once more':'Waiting for a connection'})}}
  finally{document.removeEventListener('visibilitychange',awake);if(lock)lock.release().catch(()=>{});tell()}}
const halt=id=>{const s=run[id];if(s){s.stop=true;s.ac.abort();tell()}};
async function remove(id){if(run[id]){run[id].gone=true;halt(id);return}await caches.delete(cap(id));put(id,null)}
const name=id=>(self.QBSUBJECTS.find(s=>s.id===id)||{}).name||id;
// when the site opens, or the connection comes back: go on with what was cut off, and bring what is saved up to date
let going=false;async function resume(){if(going||!can||!navigator.onLine)return;going=true;const work=async()=>{const a=all();for(const id in a){if(!O[id])continue;const r=a[id];if(r.s==='part')await save(id,r.h!=null);else if(r.s==='ok'&&(r.h!==O[id][1]||r.v!==V)){if(navigator.connection&&navigator.connection.saveData)continue;try{const{P,got,bad}=await plan(id),b=new Set(bad),n=P.filter(x=>!got.has(x.u)||b.has(x.u)).reduce((s,x)=>s+x.n,0);if(n<SMALL)await save(id,true);else put(id,{s:'new',mb:Math.round(n/1e6)})}catch(_){}}}};
  try{if(navigator.locks)await navigator.locks.request('qboff',{ifAvailable:true},l=>l&&work());else await work()}finally{going=false}}
addEventListener('online',()=>setTimeout(resume,1500));

/* ---------- the list in Settings ---------- */
let box=null;const sig=id=>{const r=rec(id)||{};return run[id]&&run[id].stop?'halt':run[id]&&!run[id].quiet?'run':(r.s||'')+(r.e||'')};
function draw(){if(!box||!box.isConnected)return;const ids=[...new Set([...(self.QBSUB||self.QBSUBJECTS.filter(s=>s.live).map(s=>s.id)),...Object.keys(all())])].filter(id=>O[id]).sort((a,b)=>{const at=x=>self.QBSUBJECTS.findIndex(s=>s.id===x);return at(a)-at(b)});
  if(box._k!==ids.join()){box._k=ids.join();box.innerHTML=ids.map(id=>`<div class="set off-r" data-id="${id}"></div>`).join('')}
  for(const r of box.children){const id=r.dataset.id,k=sig(id),x=rec(id)||{},st=run[id],p=st?Math.min(99,Math.floor(st.done/st.total*100)):0;
    if(r._s!==k){r._s=k;const b=(a,l,c)=>`<button type="button" class="btn small${c||''}" data-a="${a}" aria-label="${l}: ${name(id)}">${l}</button>`,had=r.contains(document.activeElement);
      r.innerHTML=`<span class="sl"><span class="st">${name(id)}</span><small></small>${k==='run'?'<span class="off-b" aria-hidden="true"><i></i></span>':''}</span><span class="off-a">${k==='halt'?'':k==='run'?b('stop','Stop'):x.s==='ok'?b('del','Remove'):x.s==='new'?b('save','Update')+b('del','Remove'):x.s?b('save','Continue')+b('del','Remove'):b('save','Save')}</span>`;if(had){const f=r.querySelector('button');if(f)f.focus()}}
    r.querySelector('small').textContent=k==='halt'?'Stopping':k==='run'?p+'% of '+O[id][0]+' MB. Keep the app open':x.e||(x.s==='ok'?'Saved, '+O[id][0]+' MB':x.s==='new'?'Update ready, '+x.mb+' MB':x.s?'Not finished':O[id][0]+' MB');const i=r.querySelector('.off-b i');if(i)i.style.transform='scaleX('+(st.done/st.total||0).toFixed(3)+')'}}
subs.add(draw);
function mount(el){box=el;if(!can){el.innerHTML='';return}if(!el._on){el._on=1;el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('.off-r').dataset.id,a=b.dataset.a;
  if(a==='save')save(id);else if(a==='stop'){halt(id)}else if(!b._sure){b._sure=1;b.textContent='Tap again';setTimeout(()=>{if(b.isConnected){b._sure=0;b.textContent='Remove'}},4000)}else remove(id)})}draw()}
self.Offline={mount,save,remove,resume,state:id=>run[id]?'run':(rec(id)||{}).s||''};
})();
