/* HSC Question Bank · offline. The page, scripts and styles: network first (a new version shows at once), the
   cache when offline. The question banks, figures, fonts and KaTeX: stale-while-revalidate (instant, then refreshed). */
const V='hscqb-v4',SHELL=['./','index.html','css/site.css','css/maths.css','js/site.js','js/lazy.js','js/maths/select.js','js/maths/maths.js','icons/icon.svg','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const swr=/\/(maths|fonts|katex|vendor)\//; // data and vendor files only: the site's own scripts and styles are always network first
const own=/\.(js|css)$/;
/* a stamped file (?v=…, tools/stamp.cjs) never changes: kept for good, so it opens at once; a new stamp replaces the old copy.
   Not on a local server, where files change without a new stamp */
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const stamped=r=>caches.open(V).then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{
  if(res.ok){const cp=res.clone(),p=new URL(r.url).pathname;c.keys().then(ks=>Promise.all(ks.filter(k=>new URL(k.url).pathname===p&&k.url!==r.url).map(k=>c.delete(k)))).then(()=>c.put(r,cp))}
  return res}).catch(()=>c.match(r,{ignoreSearch:true}).then(h=>h||Response.error()))));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||/\/(physics|chem|bio|english|quant)\/fig\/|\/audio\/dictation\//.test(u.pathname))return; // the big picture sets aren't kept offline
  if(!local&&u.searchParams.has('v')){e.respondWith(stamped(r));return}
  if(swr.test(u.pathname)&&!(own.test(u.pathname)&&!/\/vendor\//.test(u.pathname))){
    e.respondWith(caches.open(V).then(c=>c.match(r).then(hit=>{
      const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
      if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net})));
    return}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
