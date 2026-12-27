/* HSC Question Bank · offline. The page, scripts and styles: network first (a new version shows at once), the
   cache when offline. The question banks, figures, fonts and KaTeX: stale-while-revalidate (instant, then refreshed). */
const V='hscqb-v5',SHELL=['./','index.html','css/site.css','css/maths.css','js/site.js','js/lazy.js','js/maths/select.js','js/maths/maths.js','icons/icon.svg','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==PICS&&!/^qboff-/.test(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* pictures and instrument sounds (the hsc-media folder beside this one): the copy here first, so one seen before costs nothing and
   works offline; asked for again after a month. The latest 400 pictures are kept. The recordings for dictation stream each time.
   Its name doesn't start with hscqb-, so an update of the site leaves it alone */
const PICS='qbpics-1',MONTH=30*864e5;let puts=0;
const media=(r,e)=>caches.open(PICS).then(c=>c.match(r.url).then(hit=>{
  if(hit&&Date.now()-Date.parse(hit.headers.get('date')||0)<MONTH)return hit;
  return fetch(r).then(res=>{if(res.status===200)e.waitUntil(c.put(r.url,res.clone()).then(()=>{if(++puts%20===1)return c.keys().then(ks=>{const p=ks.filter(k=>/\/fig\//.test(k.url));return Promise.all(p.slice(0,Math.max(0,p.length-400)).map(k=>c.delete(k)))})}).catch(()=>{}));return res}).catch(()=>hit||Response.error())}));
// a subject saved in Settings (js/offline.js) has its pictures in a cache of its own: looked in first, never trimmed
const saved=u=>caches.match(u.href,{cacheName:'qboff-'+(u.pathname.split('/')[2]||'').replace('audio','music')}).catch(()=>undefined);
const swr=/\/(maths|fonts|katex|vendor)\//; // data and vendor files only: the site's own scripts and styles are always network first
const own=/\.(js|css)$/;
/* a stamped file (?v=…, tools/stamp.cjs) never changes: kept for good, so it opens at once; a new stamp replaces the old copy.
   Not on a local server, where files change without a new stamp */
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const stamped=r=>caches.open(V).then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{
  if(res.ok){const cp=res.clone(),p=new URL(r.url).pathname;c.keys().then(ks=>Promise.all(ks.filter(k=>new URL(k.url).pathname===p&&k.url!==r.url).map(k=>c.delete(k)))).then(()=>c.put(r,cp))}
  return res}).catch(()=>c.match(r,{ignoreSearch:true}).then(h=>h||Response.error()))));
// the page says which question files this version uses: the others go
self.addEventListener('message',e=>{const k=e.data&&e.data.files;if(Array.isArray(k))e.waitUntil(caches.open(V).then(c=>c.keys().then(ks=>Promise.all(ks.filter(r=>{const m=/\/d\/([0-9a-f]+)[\w-]*\.bin$/.exec(r.url);return m&&!k.includes(m[1])}).map(r=>c.delete(r))))))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  // Inter and Literata: once fetched, kept, so the pages look the same without a connection
  if(r.method==='GET'&&/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.open(V).then(c=>c.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok||x.type==='opaque')c.put(r,x.clone());return x}))));return}
  if(r.method==='GET'&&u.origin===location.origin&&u.pathname.startsWith('/hsc-media/')){if(u.searchParams.has('off')||/\/audio\/dictation\//.test(u.pathname)||r.headers.has('range'))return;e.respondWith(saved(u).then(h=>h||media(r,e)));return}
  if(r.method!=='GET'||u.origin!==location.origin||/\/(physics|chem|bio|english|quant|legal|economics|business|history)\/fig\/|\/audio\/dictation\//.test(u.pathname))return; // the big picture sets aren't kept offline
  if(/\/d\/[\w-]+\.bin$/.test(u.pathname)){e.respondWith(caches.open(V).then(c=>c.match(r.url).then(h=>h||fetch(r).then(x=>{if(x.ok)e.waitUntil(c.put(r.url,x.clone()).catch(()=>{}));return x}))));return} // the question files: a name never changes what it holds
  if(u.searchParams.has('u'))return; // the check for a new version: always the server's answer
  if(!local&&u.searchParams.has('v')){e.respondWith(stamped(r));return}
  if(r.mode!=='navigate'&&swr.test(u.pathname)&&!(own.test(u.pathname)&&!/\/vendor\//.test(u.pathname))){
    e.respondWith(caches.open(V).then(c=>c.match(r).then(hit=>{
      const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
      if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net})));
    return}
  // a page is checked with the server each time, not taken from the browser's ten-minute copy; on a bad connection the saved one opens after 3 s
  if(r.mode==='navigate'){const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();e.waitUntil(caches.open(V).then(c=>c.put(r,cp)))}return res});
    const kept=()=>caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html'));
    e.respondWith(Promise.race([net.catch(()=>kept().then(h=>h||Response.error())),new Promise(ok=>setTimeout(()=>kept().then(h=>{if(h)ok(h)}),3000))]));net.catch(()=>{});return}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
