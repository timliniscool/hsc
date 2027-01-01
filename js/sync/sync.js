/* HSC Question Bank · sign-in and sync, with the same Supabase account as RecallHSC (one address, one stored session: signing in or
   out on either site does it for both). Optional: with no account nothing leaves the browser and none of this is downloaded.
   The device's own storage is always what the site runs on; a sync reads the account, merges (core.js), and writes back only what
   changed, and only over the version it read: if another device got in first, it reads and merges again. It runs a few seconds after something is saved, when the page is opened or returned to, and every five minutes.
   Each time it first asks only when each part of the account last changed. Nothing new there and nothing new here: that is all. A part
   is downloaded only if it changed since this page last read or wrote it (mem).
   The key below is Supabase's publishable one: it is meant to be public, and Row Level Security keeps each account to its own rows. */
(function(){
'use strict';
const URL_='https://fcnqhlcumstgoyfovuzt.supabase.co',PUB='sb_publishable_YLDb1WPZSDEAeE5LlKs86g_yF-Du1py',T='hsc_bank',META='hscqb.cloud',AUTH='essayRecall2.auth',C=self.QBSyncCore;
const meta=()=>{try{return JSON.parse(localStorage.getItem(META))||{}}catch(_){return{}}},setMeta=m=>{try{raw.call(localStorage,META,JSON.stringify(m))}catch(_){}};
/* the leaderboard: its table and function are in supabase/migrations/20261223180000_hsc_leaderboard.sql, the username, school and emoji in 20261228220000_hsc_profiles.sql */
const BOARD=true,TB='hsc_board',COUNTS='hscqb.board',bank={},bd=()=>{try{return JSON.parse(localStorage.getItem(COUNTS))||{}}catch(_){return{}}},setBd=b=>{try{raw.call(localStorage,COUNTS,JSON.stringify(b))}catch(_){}};let seen='';
const own=()=>{const b=bd(),m=meta();return m.on&&b.user&&b.user===m.user&&b.pf||{}},prof=r=>({name:r&&r.name||'',school:r&&r.school||'',icon:r&&r.icon||''});
/* ticks by subject: a subject is counted from its bank once that has been opened here; until then the account's own number stands */
async function board(){
  if(!BOARD||!user)return;const b=bd(),me=user.id,M=JSON.parse(localStorage.getItem(C.MARKS)||'{}'),on=id=>Array.isArray(M[id])&&M[id][0]&1;
  if(b.user!==me||seen!==me){const r=need(await sb.from(TB).select('counts,hidden,name,school,icon').eq('user_id',me))[0];b.ok=b.user===me&&r?b.ok:0;b.user=me;b.sent=r?r.counts:{};b.hidden=!!(r&&r.hidden);b.pf=prof(r);seen=me;setBd(b);tell(state,why)}
  const n={...b.sent,all:Object.keys(M).filter(on).length};for(const k in bank)n[k]=bank[k]().filter(q=>on(q.dup||q.id)).length;
  const key=o=>JSON.stringify(Object.entries(o).sort());if(b.ok&&key(n)===key(b.sent)){setBd(b);return}
  need(await sb.from(TB).upsert({user_id:me,counts:n,hidden:b.hidden,updated_at:new Date().toISOString()}).select('user_id'));b.sent=n;b.ok=1;setBd(b);
}
const raw=Storage.prototype.setItem;let sb=null,loading=null,user=null,state='off',why='',timer=0,running=null,fails=0,applying=false;const subs=new Set();
const tell=(s,w)=>{state=s;why=w||'';subs.forEach(f=>f())};
const client=()=>sb?Promise.resolve(sb):loading||(loading=(self.__SB__?Promise.resolve():lazyScript('js/vendor/supabase-2.117.3.js')).then(()=>{
  sb=(self.__SB__||self.supabase).createClient(URL_,PUB,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce',storageKey:AUTH}});
  sb.auth.onAuthStateChange((e,s)=>{const was=user&&user.id;user=s&&s.user||null;if((user&&user.id)!==was){if(user)setTimeout(start,0);tell(user?state:'off')}});
  return sb.auth.getSession().then(r=>{user=r.data.session&&r.data.session.user||null;return sb})}).catch(e=>{loading=null;throw e}));
const all=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(C.synced(k))o[k]=localStorage.getItem(k)}
  // every subject on, as a new device often has: not a choice to start the account with. Once this device has synced its subjects, it is
  const S=self.QBSUBJECTS,p=o[C.SUB];if(p&&S&&!(meta().sh||{})[C.SUBS])try{const a=JSON.parse(p);if(S.filter(s=>s.live).every(s=>a.includes(s.id)))delete o[C.SUB]}catch(_){}
  return o};
// anything saved that is synced (whichever part of the site saved it) asks for a sync soon
Storage.prototype.setItem=function(k){raw.apply(this,arguments);if(this===localStorage&&!applying&&C.synced(String(k)))soon(4000)};
const rem=Storage.prototype.removeItem;Storage.prototype.removeItem=function(k){rem.apply(this,arguments);if(this===localStorage&&!applying&&C.synced(String(k)))soon(4000)};
function soon(ms){if(!meta().on)return;clearTimeout(timer);timer=setTimeout(()=>run(),ms)}
const need=({data,error})=>{if(error){const e=new Error(error.message||'');e.code=error.code;throw e}return data};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),flush=()=>dispatchEvent(new Event('syncflush')); // syncflush: save what is being typed now
/* one row, only if it is still the version we read: false when another device wrote it first */
async function save(kind,data,was){let r;
  if(was)r=need(await sb.from(T).update({data}).eq('user_id',user.id).eq('kind',kind).eq('updated_at',was).select('kind,updated_at'));
  else{r=await sb.from(T).insert({kind,data}).select('kind,updated_at');if(r.error&&r.error.code==='23505')return false;r=need(r)}
  if(!r.length)return false;mem[kind]={at:r[0].updated_at,data};return true;
}
let mem={},memOf='';const ats=()=>Object.fromEntries(Object.keys(mem).sort().map(k=>[k,mem[k].at]));
async function pass(){
  const me=user.id;let m,A,L,G;if(memOf!==me){mem={};memOf=me}
  for(let n=0;;n++){
    const heads=(need(await sb.from(T).select('kind,updated_at'))||[]).sort((a,b)=>a.kind<b.kind?-1:1),R={},at={};
    if(!user||user.id!==me||!meta().on)return;
    flush();m=meta();A=all();
    if(m.at&&JSON.stringify(m.at)===JSON.stringify(Object.fromEntries(heads.map(r=>[r.kind,r.updated_at])))&&m.dig===C.digest(A)){m.last=Date.now();setMeta(m);return}
    for(const k in mem)if(!heads.some(r=>r.kind===k))delete mem[k];
    const get=heads.filter(r=>!mem[r.kind]||mem[r.kind].at!==r.updated_at).map(r=>r.kind);
    if(get.length){const rows=need(await sb.from(T).select('kind,data,updated_at').in('kind',get))||[];for(const k of get)delete mem[k];for(const r of rows)mem[r.kind]={at:r.updated_at,data:r.data};
      if(!user||user.id!==me||!meta().on)return;flush();m=meta();A=all()}
    for(const k in mem){R[k]=mem[k].data;at[k]=mem[k].at}
    L=C.collect(A,m.sh,Date.now(),!m.sh);G=C.merge(L,R);let lost=false;
    for(const k of['marks','notes','aural'])if(G[k].up&&(at[k]||Object.keys(G[k].out).length)&&!await save(k,G[k].out,at[k])){lost=true;break}
    if(!user||user.id!==me||!meta().on)return;
    if(!lost)break;
    if(n>4)throw new Error('Another device is syncing. Trying again soon.');
    await wait(150*(n+1)+Math.random()*350); // read the other device's work and merge again
  }
  // something may have been saved while we waited: that one is left for the next sync
  flush();const B=all(),W=C.writes(A,G,L.shadow),got={};let marks=false,later=false;applying=true;
  try{for(const k in W.w){if((B[k]??null)!==(A[k]??null)){later=true;C.skip(k,W.shadow,L.shadow);continue}if(W.w[k]==null)localStorage.removeItem(k);else localStorage.setItem(k,W.w[k]);got[k]=W.w[k];if(k===C.MARKS)marks=true}}finally{applying=false}
  const n=meta();n.sh=W.shadow;n.last=Date.now();n.at=ats();n.dig=C.digest({...A,...W.w});setMeta(n);
  if(marks){SET.mq=JSON.parse(localStorage.getItem(C.MARKS))||{};if(!document.querySelector('.mx-type,.mx-pad,#mxPop'))dispatchEvent(new Event('marks'))}
  dispatchEvent(new CustomEvent('synced',{detail:got}));
  if(G.kept.length&&self.toast)toast(G.kept.length===1?'An answer was written on two devices. Both versions are kept in it':G.kept.length+' answers were written on two devices. Both versions are kept');
  if(later)soon(1500);
}
// two tabs of the same browser take turns
const turn=f=>navigator.locks?navigator.locks.request('hscqb.sync',f):f();
function run(){
  if(running)return running;const m=meta();if(!m.on)return Promise.resolve();if(!navigator.onLine){tell('offline');return Promise.resolve()}
  return running=client().then(()=>{if(!user){tell('out');return}if(m.user!==user.id){tell('other');return}tell('syncing');return turn(pass).then(()=>{fails=0;tell('ok');return board().catch(()=>{})})})
    .catch(e=>{const none=/PGRST205|42P01/.test(e.code||'')||/schema cache|does not exist/i.test(e.message);if(none){tell('missing');return}fails++;tell(navigator.onLine?'error':'offline',e.message);clearTimeout(timer);timer=setTimeout(run,Math.min(3e5,3000*2**fails)*(.6+Math.random()*.6))}).finally(()=>{running=null});
}
function start(){const m=meta();if(m.on&&user&&m.user===user.id)run()}
self.QBSync={
  get view(){const m=meta();return{state,why,user:user&&{id:user.id,email:user.email},on:!!m.on,last:m.last,other:!!(m.user&&user&&m.user!==user.id)}},
  watch(f){subs.add(f)},open:()=>client().then(()=>tell(state)),run,
  hasBoard:BOARD,get hidden(){return!!bd().hidden},tally(k,f){bank[k]=f},
  async board(){await client();return need(await sb.rpc('hsc_leaderboard'))||{}},
  async hide(v){await client();await board();const b=bd();need(await sb.from(TB).update({hidden:v}).eq('user_id',user.id).select('user_id'));b.hidden=v;setBd(b)},
  // what the leaderboard shows of this account. A username belongs to one account at a time
  get profile(){return prof(own())},
  async setProfile(p){await client();await board();const b=bd(),r=await sb.from(TB).update({name:p.name||null,school:p.school||null,icon:p.icon||null}).eq('user_id',user.id).select('name,school,icon');
    if(r.error&&r.error.code==='23505')throw new Error('That username is taken. Try another.');if(r.error&&r.error.code==='23514')throw new Error('That can’t be used. Check the username and school.');
    b.pf=prof(need(r)[0]);setBd(b);dispatchEvent(new Event('profile'));tell(state,why)},
  known:()=>{try{return!!localStorage.getItem(AUTH)}catch(_){return false}},
  // the signed-in account's own key and email, for the admin's requests (js/report.js); null when signed out
  async pass(){if(!this.known())return null;await client();const s=(await sb.auth.getSession()).data.session;return s&&s.user&&s.user.email?{key:s.access_token,email:s.user.email}:null},
  code:async email=>{await client();need(await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/recallhsc/'}}))},
  verify:async(email,token)=>{await client();let r=await sb.auth.verifyOtp({email,token,type:'email'});if(r.error&&/expired|invalid/i.test(r.error.message||'')){const q=await sb.auth.verifyOtp({email,token,type:'signup'});if(!q.error)r=q}need(r);user=r.data.user||user;tell(state);start()},
  on(){const m=meta(),same=m.user===user.id;setMeta({on:true,user:user.id,sh:same?m.sh:undefined,last:same?m.last:0});if(self.QBStats)QBStats.event('sync-on');return run()},
  off(){const m=meta();m.on=false;setMeta(m);clearTimeout(timer);tell('off')},
  async out(){this.off();await sb.auth.signOut({scope:'local'});user=null;tell('off')},
  async wipe(){this.off();need(await sb.from(T).delete().eq('user_id',user.id));if(BOARD){need(await sb.from(TB).delete().eq('user_id',user.id));setBd({});seen='';dispatchEvent(new Event('profile'))}mem={};const m=meta();delete m.sh;delete m.at;delete m.dig;delete m.last;setMeta(m);tell('off')}};
addEventListener('online',()=>soon(300));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')soon(500);else if(meta().on&&timer){clearTimeout(timer);run()}});setInterval(()=>soon(0),3e5);
if(meta().on)(self.whenIdle||setTimeout)(run);
})();
