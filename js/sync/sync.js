/* HSC Question Bank · sign-in and sync, with the same Supabase account as RecallHSC (one address, one stored session: signing in or
   out on either site does it for both). Optional: with no account nothing leaves the browser and none of this is downloaded.
   The device's own storage is always what the site runs on; a sync reads the account, merges (core.js), and writes back only what
   changed. It runs a few seconds after something is saved, when the page is opened or returned to, and every five minutes.
   The key below is Supabase's publishable one: it is meant to be public, and Row Level Security keeps each account to its own rows. */
(function(){
'use strict';
const URL_='https://fcnqhlcumstgoyfovuzt.supabase.co',PUB='sb_publishable_YLDb1WPZSDEAeE5LlKs86g_yF-Du1py',T='hsc_bank',META='hscqb.cloud',AUTH='essayRecall2.auth',C=self.QBSyncCore;
const meta=()=>{try{return JSON.parse(localStorage.getItem(META))||{}}catch(_){return{}}},setMeta=m=>{try{raw.call(localStorage,META,JSON.stringify(m))}catch(_){}};
const raw=Storage.prototype.setItem;let sb=null,loading=null,user=null,state='off',why='',timer=0,running=null,fails=0,applying=false;const subs=new Set();
const tell=(s,w)=>{state=s;why=w||'';subs.forEach(f=>f())};
const client=()=>sb?Promise.resolve(sb):loading||(loading=(self.__SB__?Promise.resolve():lazyScript('js/vendor/supabase-2.117.3.js')).then(()=>{
  sb=(self.__SB__||self.supabase).createClient(URL_,PUB,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce',storageKey:AUTH}});
  sb.auth.onAuthStateChange((e,s)=>{const was=user&&user.id;user=s&&s.user||null;if((user&&user.id)!==was){if(user)setTimeout(start,0);tell(user?state:'off')}});
  return sb.auth.getSession().then(r=>{user=r.data.session&&r.data.session.user||null;return sb})}).catch(e=>{loading=null;throw e}));
const all=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(C.synced(k))o[k]=localStorage.getItem(k)}return o};
// anything saved that is synced (whichever part of the site saved it) asks for a sync soon
Storage.prototype.setItem=function(k){raw.apply(this,arguments);if(this===localStorage&&!applying&&C.synced(String(k)))soon(4000)};
const rem=Storage.prototype.removeItem;Storage.prototype.removeItem=function(k){rem.apply(this,arguments);if(this===localStorage&&!applying&&C.synced(String(k)))soon(4000)};
function soon(ms){if(!meta().on)return;clearTimeout(timer);timer=setTimeout(()=>run(),ms)}
const need=({data,error})=>{if(error){const e=new Error(error.message||'');e.code=error.code;throw e}return data};
async function pass(){
  const m=meta(),me=user.id,rows=need(await sb.from(T).select('kind,data'))||[],R={};for(const r of rows)R[r.kind]=r.data;
  const now=Date.now(),A=all(),L=C.collect(A,m.sh,now,!m.sh),G=C.merge(L,R),up=['marks','notes','aural'].filter(k=>G[k].up&&(rows.some(r=>r.kind===k)||Object.keys(G[k].out).length)).map(k=>({kind:k,data:G[k].out}));
  if(up.length)need(await sb.from(T).upsert(up,{onConflict:'user_id,kind'}));
  if(!user||user.id!==me||!meta().on)return;
  // something may have been saved while we waited: that one is left for the next sync
  const B=all(),W=C.writes(A,G,L.shadow);let marks=false,later=false;applying=true;
  try{for(const k in W.w){if((B[k]??null)!==(A[k]??null)){later=true;delete W.shadow[k];if(L.shadow[k])W.shadow[k]=L.shadow[k];continue}if(W.w[k]==null)localStorage.removeItem(k);else localStorage.setItem(k,W.w[k]);if(k===C.MARKS)marks=true}}finally{applying=false}
  const n=meta();n.sh=W.shadow;n.last=Date.now();setMeta(n);
  if(marks){SET.mq=JSON.parse(localStorage.getItem(C.MARKS))||{};if(!document.querySelector('.mx-type,.mx-pad,#mxPop'))dispatchEvent(new Event('marks'))}
  if(later)soon(1500);
}
function run(){
  if(running)return running;const m=meta();if(!m.on)return Promise.resolve();if(!navigator.onLine){tell('offline');return Promise.resolve()}
  return running=client().then(()=>{if(!user){tell('out');return}if(m.user!==user.id){tell('other');return}tell('syncing');return pass().then(()=>{fails=0;tell('ok')})})
    .catch(e=>{const none=/PGRST205|42P01/.test(e.code||'')||/schema cache|does not exist/i.test(e.message);if(none){tell('missing');return}fails++;tell(navigator.onLine?'error':'offline',e.message);clearTimeout(timer);timer=setTimeout(run,Math.min(3e5,3000*2**fails)*(.6+Math.random()*.6))}).finally(()=>{running=null});
}
function start(){const m=meta();if(m.on&&user&&m.user===user.id)run()}
self.QBSync={
  get view(){const m=meta();return{state,why,user:user&&{id:user.id,email:user.email},on:!!m.on,last:m.last,other:!!(m.user&&user&&m.user!==user.id)}},
  watch(f){subs.add(f)},open:()=>client().then(()=>tell(state)),run,
  known:()=>{try{return!!localStorage.getItem(AUTH)}catch(_){return false}},
  code:async email=>{await client();need(await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/recallhsc/'}}))},
  verify:async(email,token)=>{await client();let r=await sb.auth.verifyOtp({email,token,type:'email'});if(r.error&&/expired|invalid/i.test(r.error.message||'')){const q=await sb.auth.verifyOtp({email,token,type:'signup'});if(!q.error)r=q}need(r);user=r.data.user||user;tell(state);start()},
  on(){const m=meta(),same=m.user===user.id;setMeta({on:true,user:user.id,sh:same?m.sh:undefined,last:same?m.last:0});if(self.QBStats)QBStats.event('sync-on');return run()},
  off(){const m=meta();m.on=false;setMeta(m);clearTimeout(timer);tell('off')},
  async out(){this.off();await sb.auth.signOut({scope:'local'});user=null;tell('off')},
  async wipe(){this.off();need(await sb.from(T).delete().eq('user_id',user.id));const m=meta();delete m.sh;delete m.last;setMeta(m);tell('off')}};
addEventListener('online',()=>soon(300));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')soon(500);else if(meta().on&&timer){clearTimeout(timer);run()}});setInterval(()=>soon(0),3e5);
if(meta().on)(self.whenIdle||setTimeout)(run);
})();
