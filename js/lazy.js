/* RecallHSC · load on demand. Features that aren't switched on or opened don't load at startup: their scripts and styles
   are added here the first time they're needed (in order, once each). The service worker caches each file the first time
   it's fetched, so a feature used once keeps working offline.
     lazyScript(src | [src…])  → Promise (scripts run one after another, in the order given)
     lazyStyle(href)           → Promise
     whenIdle(fn)              runs fn when the page is idle (or after 3 s at most) */
(function(){
'use strict';
const done=new Map();
function one(src){
  if(done.has(src))return done.get(src);
  const p=new Promise((res,rej)=>{
    if(document.querySelector('script[src="'+src+'"]')){res();return}
    const s=document.createElement('script');s.src=src;s.async=false;
    s.onload=()=>res();s.onerror=()=>{done.delete(src);rej(new Error('Couldn’t load '+src+' (offline?)'))};
    document.body.appendChild(s);
  });
  done.set(src,p);return p;
}
function lazyScript(list){
  list=Array.isArray(list)?list:[list];
  return list.reduce((p,src)=>p.then(()=>one(src)),Promise.resolve());
}
function lazyStyle(href){
  if(done.has(href))return done.get(href);
  const p=new Promise((res,rej)=>{
    if(document.querySelector('link[rel="stylesheet"][href="'+href+'"]')){res();return}
    const l=document.createElement('link');l.rel='stylesheet';l.href=href;
    l.onload=()=>res();l.onerror=()=>{done.delete(href);rej(new Error('Couldn’t load '+href))};
    document.head.appendChild(l);
  });
  done.set(href,p);return p;
}
// after the page has loaded and been shown, when nothing else is happening
const idle=fn=>{if('requestIdleCallback' in self)requestIdleCallback(fn,{timeout:3000});else setTimeout(fn,300)};
const whenIdle=fn=>{if(document.readyState==='complete')idle(fn);else addEventListener('load',()=>idle(fn),{once:true})};
self.lazyScript=lazyScript;self.lazyStyle=lazyStyle;self.whenIdle=whenIdle;

/* the question, solution and theory files (tools/pack-banks.cjs): loadData('physics/bank-phys') fetches d/<its name>.bin, takes the
   scramble off, unzips and reads it. loadSols('physics/bank-phys-sol',ids) gets the parts holding those questions' solutions, once
   each. A file not in the list (music) is plain JSON */
const F=()=>self.QBF||{};
function unscramble(buf,name){let s=2166136261;for(let i=0;i<name.length;i++)s=Math.imul(s^name.charCodeAt(i),16777619);s|=1;
  const n=buf.byteLength,w=n>>2,a=new Int32Array(buf,0,w),b=new Uint8Array(buf);for(let i=0;i<w;i++){s^=s<<13;s^=s>>>17;s^=s<<5;a[i]^=s}for(let i=w*4;i<n;i++)b[i]^=s>>>8*(i&3);return b}
async function unzip(b){
  if(self.DecompressionStream)return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  await lazyScript('js/vendor/tiny-inflate/tiny-inflate.js'); // older browsers. Gzip: a 10-byte head, the data, a check, then the size it had
  const out=new Uint8Array(new DataView(b.buffer).getUint32(b.length-4,true));tinyInflate(b.subarray(10,b.length-8),out);return JSON.parse(new TextDecoder().decode(out))}
/* the bar on a subject's loading screen (.ld) follows the files as they arrive: it only ever moves forward */
let LP={},LB=null;const bar=()=>{const e=document.querySelector('.ld i b');if(!e)return;if(e!==LB){LB=e;LB._p=0}let a=0,t=0;for(const k in LP){a+=LP[k][0];t+=LP[k][1]}const p=t?Math.min(1,a/t):0;if(p>e._p){e._p=p;e.style.transform='scaleX('+(.04+.96*p).toFixed(3)+')'}};
async function body(r,n){const total=+r.headers.get('content-length');if(!total||!r.body||!r.body.getReader||!document.querySelector('.ld'))return r.arrayBuffer();
  const R=r.body.getReader(),l=[];let got=0;LP[n]=[0,total];try{for(;;){const{done,value}=await R.read();if(done)break;l.push(value);got+=value.length;LP[n][0]=Math.min(got,total);bar()}}finally{const k=LP[n];setTimeout(()=>{if(LP[n]===k)delete LP[n]},4000)}
  const o=new Uint8Array(got);let i=0;for(const c of l){o.set(c,i);i+=c.length}return o.buffer}
// lines where a text will be, while it is fetched
self.waitLines=what=>`<div class="ld-s" role="status"><i></i><i></i><i></i><i></i><span class="sr">Loading ${what}</span></div>`;
const bin=n=>fetch('d/'+n+'.bin').then(r=>{if(!r.ok)throw new Error('The question bank isn’t available yet.');return body(r,n)}).then(b=>unzip(unscramble(b,n)));
self.loadData=f=>F()[f]?bin(F()[f]):fetch(f+'.json?v='+self.QBV).then(r=>{if(!r.ok)throw new Error('The question bank isn’t available yet.');return r.json()});
const parts={};
// the rest of a file's parts, fetched one at a time and not opened: the service worker keeps them (sw.js), so they can be read offline
const kept={};self.keepSols=f=>{if(kept[f]||!F()[f]||!(navigator.serviceWorker&&navigator.serviceWorker.controller))return;kept[f]=1;(function go(i){if(i>31)return;const n=F()[f]+'-'+String(i).padStart(2,'0');(parts[n]?Promise.resolve():fetch('d/'+n+'.bin').then(r=>r.arrayBuffer())).then(()=>setTimeout(()=>go(i+1),400)).catch(()=>{delete kept[f]})})(0)};
self.loadSols=(f,ids)=>Promise.all([...new Set(ids.map(i=>parseInt(i.slice(0,2),16)%32))].map(p=>{const n=F()[f]+'-'+String(p).padStart(2,'0');return parts[n]||(parts[n]=bin(n).catch(e=>{delete parts[n];throw e}))})).then(l=>Object.assign({},...l));

/* the admin's quick fixes to questions (supabase/migrations/…_hsc_reports.sql): m is {id: [level or 0, taken down 0/1, 'course|topic|subtopic' or 0, 1 out of the syllabus, 2 in it, or 0]}. The last known ones are used at once; the
   list, a few bytes, is asked for at most every five minutes. The key is Supabase's publishable one, as in js/sync/sync.js */
const FX='hscqb.fix',readFx=()=>{try{return JSON.parse(localStorage.getItem(FX))||{}}catch(_){return{}}},f0=readFx();
self.QBFix={v:1,at:f0.at||0,m:f0.m||{},admin(){try{return!!localStorage.getItem('hscqb.admin')}catch(_){return false}},
  ask:(p,o)=>fetch('https://fcnqhlcumstgoyfovuzt.supabase.co/rest/v1/'+p,{...o,headers:{apikey:'sb_publishable_YLDb1WPZSDEAeE5LlKs86g_yF-Du1py','Content-Type':'application/json',...(o&&o.headers)}}),
  use(m){const same=JSON.stringify(m)===JSON.stringify(this.m);this.m=m;try{localStorage.setItem(FX,JSON.stringify({at:this.at,m}))}catch(_){}if(!same){this.v++;dispatchEvent(new Event('fixes'))}},
  put(id,l,d,t,s){const o=this.m[id]||[0,0,0,0],n=[l==null?o[0]:l,d==null?o[1]:d,t==null?o[2]||0:t,s==null?o[3]||0:s],m={...this.m};if(n.some(Boolean))m[id]=n;else delete m[id];this.use(m)},
  async load(){if(!navigator.onLine||Date.now()-this.at<3e5&&Date.now()>=this.at)return;const was=this.at;this.at=Date.now();try{const v=this.v,r=await this.ask('hsc_fix?select=q,level,down,topic,oos&order=q');if(!r.ok)throw 0;const m={};for(const x of await r.json())m[x.q]=[x.level||0,x.down?1:0,x.topic||0,x.oos==null?0:x.oos?1:2];if(v===this.v)this.use(m)}catch(_){this.at=was}}};
whenIdle(()=>QBFix.load());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')QBFix.load()});

/* stand-ins for Don (js/pet.js) and arcade mode (js/game.js) until they load: app.js calls them directly. Each script
   declares the real one (const Pet / const Game), which takes over the name from then on. */
const noop=()=>{};
self.Pet={_stub:true,event:noop};
let gameP=null;
self.loadGame=()=>gameP||(gameP=Promise.all([lazyStyle('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap').catch(noop),lazyScript('js/game.js')])
  // (Game and SET here are the page's globals: the real Game once js/game.js has run)
  .then(()=>{if(Game._stub)return;Game.set(!!SET.gamify);if(typeof task!=='undefined'&&task)Game.task(task)}).catch(e=>{gameP=null;throw e}));
self.Game={_stub:true,set(on){if(on)loadGame().catch(e=>self.toast&&toast(e.message))},task:noop,progress:noop,pass:noop,fail:noop};
// arcade mode already on: load it here, in the page's order (this file runs after app.js, before the start-up), so the
// first paint is already the arcade
if(typeof SET!=='undefined'&&SET.gamify){
  document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap"><script src="js/game.js"><\/script>');
  gameP=Promise.resolve();
}
})();
