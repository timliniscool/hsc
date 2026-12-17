/* HSC Question Bank · offline. The page, scripts and styles: network first (a new version shows at once), the
   cache when offline. The question banks, figures, fonts and KaTeX: stale-while-revalidate (instant, then refreshed). */
const V='hscqb-v3',SHELL=['./','index.html','css/site.css','css/maths.css','js/site.js','js/lazy.js','js/maths/select.js','js/maths/maths.js','icons/icon.svg','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const swr=/\/(maths|fonts|katex|vendor)\//; // data and vendor files only: the site's own scripts and styles are always network first
const own=/\.(js|css)$/;
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||/\/(physics|english)\/fig\//.test(u.pathname))return; // the big picture sets aren't kept offline
  if(swr.test(u.pathname)&&!(own.test(u.pathname)&&!/\/vendor\//.test(u.pathname))){
    e.respondWith(caches.open(V).then(c=>c.match(r).then(hit=>{
      const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
      if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net})));
    return}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
