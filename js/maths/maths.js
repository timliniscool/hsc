/* RecallHSC · the Maths add-on's page (loaded by js/maths/addon.js when the Maths view first opens).
   Three dropdowns (Course, Topics, Level), then "− 5 + Generate": a set drawn at random from what's chosen. The rules
   of the selection (what counts, the topic tree, out-of-syllabus questions) are in js/maths/select.js. Each question
   can be ticked off (never drawn again) or flagged (kept under Flagged). Ticks and flags live in SET.mq as
   {question id: [state, time]} (1 ticked, 2 flagged, 3 both, 0 cleared) and sync with the other preferences (merged
   question by question, js/sync/conflict.js mergeMarks). The choice of courses, topics and levels is remembered.
   The banks (maths/banks.json and the files it lists) share one schema: {id, course, topic, subtopic, level, marks,
   source, ref, oos, body}, the body being HTML with LaTeX maths in it, typeset here by KaTeX. Categories are data
   only: a question that moves topic keeps its id, so its tick or flag stays with it.
   The questions are set like an exam paper: the text in KaTeX's own serif (so words and maths match), hanging
   labels for parts, the source in a quiet line underneath. */
self.QBEngine=function(CFG){
'use strict';CFG=CFG||{};const V=CFG.hash||'maths';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const M=self.MathsSelect;
const KX='js/vendor/katex-0.16.11/',VQ=self.QBV?'?v='+self.QBV:'';
const COURSE=CFG.course||{adv:'Advanced',mx1:'Extension 1',mx2:'Extension 2',h3:'H3',ib:'Integration Bee'},SHORT=CFG.short||{adv:'Adv',mx1:'Ext 1',mx2:'Ext 2'};
const HSC=CFG.order||['adv','mx1','mx2'];const KEY=CFG.key||'';let TH=null;
// what each level means, per course, from the banks' own lists (maths/banks.json)
const LEVELS={};
const PICK='essayRecall2.mathsPick'+KEY;
const MACROS={'\\ut':'\\underset{\\sim}{#1}','\\vect':'\\underset{\\sim}{#1}','\\undertilde':'\\underset{\\sim}{#1}','\\ihat':'\\underset{\\sim}{i}','\\jhat':'\\underset{\\sim}{j}','\\khat':'\\underset{\\sim}{k}',
  '\\cis':'\\operatorname{cis}','\\Arg':'\\operatorname{Arg}','\\Re':'\\operatorname{Re}','\\Im':'\\operatorname{Im}','\\nCr':'\\binom{#1}{#2}','\\abs':'\\left|#1\\right|',
  '\\vecc':'\\overrightarrow{#1}','\\vectwo':'\\begin{pmatrix}#1\\\\#2\\end{pmatrix}','\\vecthree':'\\begin{pmatrix}#1\\\\#2\\\\#3\\end{pmatrix}',
  '\\R':'\\mathbb{R}','\\Q':'\\mathbb{Q}','\\SI':'#1\\,\\mathrm{#2}','\\si':'\\mathrm{#1}','\\num':'#1','\\degree':'^\\circ','\\ang':'#1^\\circ'};
const ICON={pen:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M13.5 3.5l3 3L7 16l-4 1 1-4z"/></svg>',tick:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>',flag:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 17.5V3.5M5 4h9l-2 3.5 2 3.5H5"/></svg>'};

const SHELF={essays:1,library:1}; // tabs that are a reading panel
try{localStorage.removeItem('hscqb.notrials')}catch(_){} // an old switch
let Q=null,byId=new Map(),loading=null,root=null,tab='pick',set=[];
let pick=M.load((()=>{try{return JSON.parse(localStorage.getItem(PICK))}catch(_){return null}})());
if(CFG.defaultC&&(!localStorage.getItem(PICK)||CFG.course.old&&!pick.c.length&&!pick.t&&pick.v!==2)){pick.c=CFG.defaultC.slice();pick.v=2}
if(CFG.empty&&!localStorage.getItem(PICK)){pick.none=1;pick.t=[];pick.s=[]} // History: a student takes a few of its many topics, so none is chosen for them
const SC=CFG.years||null; // the sciences: years and modules (select.js sci)
/* what reads every question is kept until something it depends on changes: a tap that only opens a menu needs none of it again */
const kept=(key,fn)=>{let k=null,v;return()=>{const s=key();if(s!==k){v=fn();k=s}return v}};
const sig=()=>JSON.stringify([pick.c,pick.t,pick.s,pick.l,pick.y,pick.none,srcSel,Q.length,SET.mq,self.QBFix?QBFix.v:0]);
const tree=kept(()=>JSON.stringify([pick.c,Q.length,self.QBFix?QBFix.v:0]),()=>M.tree(Q,pick,SC));
const savePick=()=>{try{localStorage.setItem(PICK,JSON.stringify(pick))}catch(_){}if(at&&sets.has(at)&&!M.alone(pick))putSet(at,{n:setName(at),...packed()})};
let open=null,query='';const expanded=new Set(); // the dropdown open ('c', 't', 'l'), the topic search, topics opened

function bank(){
  return loading||(loading=Promise.all([
    lazyStyle(KX+'katex.min.css'),
    lazyScript([KX+'katex.min.js',KX+'auto-render.min.js']),
    CFG.files?Promise.all(CFG.files.map(f=>loadData(CFG.dir+f))):
    self.__mathsBanks?Promise.resolve(self.__mathsBanks): // tests: a small made-up bank
    loadData('maths/banks')
      .then(m=>{const get=b=>loadData('maths/'+b.file.replace(/\.json$/,'')).then(x=>Object.assign({levels:b.levels},x)),alone=b=>M.ALONE.includes(b.course),main=m.banks.filter(b=>!alone(b)&&!b.trials),behind=l=>{later=[...new Set(l.map(b=>b.course))];whenIdle(()=>Promise.all(l.map(get)).then(more).catch(()=>{}))};
        // the HSC courses first; H3 and the Integration Bee follow in the background, unless one of them is what's open
        // The trial papers, the largest files, come last, unless a link or the list of ticks and flags may need one
        const one=/\b(flagged|ticked|q-\w+)$/.test(Route.hash());if(one||!main.length)return Promise.all(m.banks.map(get));
        const first=M.alone(pick)||/\b(h3|ib)$/.test(Route.hash())?m.banks.filter(b=>!b.trials):main,rest=m.banks.filter(b=>!first.includes(b));
        return Promise.all(first.map(get)).then(r=>{if(rest.length)behind(rest);return r})})
  ]).then(([,,banks])=>{Q=[];add(banks);if(pick.c.some(c=>!COURSE[c])){pick.c=pick.c.filter(c=>COURSE[c]);if(!pick.c.length&&CFG.empty)noneOf();savePick()} // a course taken out since
    if(pick.t&&!later.length){const T=new Set(Q.map(M.topicKey)),t=pick.t.filter(k=>T.has(k));if(t.length!==pick.t.length){pick.t=t.length||!pick.t.length?t:null;pick.s=pick.t?pick.s.filter(k=>pick.t.includes(M.parentOf(k))):[];savePick()}} // topics renamed since
    if(SC&&pick.v!==2){M.sciLoad(pick,Q,SC);savePick()}
    set=savedSet();if(self.QBSync&&QBSync.tally)QBSync.tally(V,()=>Q);return Q})
    .catch(e=>{loading=null;throw e}));
}
function add(banks){for(const b of banks){if(b.levels&&b.course)LEVELS[b.course]=b.levels;for(const q of b.questions)if(!byId.has(q.id)){if(CFG.band&&q.level==null)q.level=CFG.band(q);byId.set(q.id,q);if(!q.inv)Q.push(q)}}fixUp()} // inv: an old second copy of an investigation, kept only for its links
// every topic a question could belong to, for a report: [[course · topic, [[key, subtopic]]]], in the courses' order
function topicList(c){const m=new Map();for(const q of Q){if(M.ALONE.includes(c)?q.course!==c:M.ALONE.includes(q.course)||q.course==='ws')continue;const k=M.subKey(q),t=(COURSE[q.course]||q.course)+' · '+q.topic;if(!m.has(t))m.set(t,[HSC.indexOf(q.course),new Map()]);m.get(t)[1].set(k,q.subtopic||'The whole topic')}
  return[...m].sort((a,b)=>a[1][0]-b[1][0]).map(([t,v])=>[t,[...v[1]]])}
/* the admin's quick fixes (js/lazy.js QBFix): a question taken down is shown to nobody but the admin, a new level or topic replaces the bank's */
const gone=q=>q.down&&!QBFix.admin();
function fixUp(){const F=self.QBFix;if(!F)return false;let on=false;for(const q of byId.values()){const f=F.m[q.dup||q.id];if(!f&&!q._f)continue;const o=q._f||(q._f=[q.level,q.course,q.topic,q.subtopic,!!q.oos]),l=f&&f[0]||o[0],d=!!(f&&f[1]),t=!q.inv&&f&&f[2]?f[2].split('|'):o.slice(1,4),s=f&&f[3]?f[3]===1:o[4];if(s!==!!q.oos||l!==q.level||d!==!!q.down||t[0]!==q.course||t[1]!==q.topic||(t[2]||'')!==(q.subtopic||'')){q.level=l;q.down=d;q.oos=s;[q.course,q.topic,q.subtopic]=t;q._tk=q._sk=null;on=on||set.some(x=>x.id===q.id||x.dup&&x.dup===(q.dup||q.id))}}return on}
addEventListener('fixes',()=>{if(!Q)return;const on=fixUp(),n=set.length;set=set.filter(q=>!gone(q));if(n!==set.length)keepSet();if(root&&SET.view===V&&!open&&(on||n!==set.length||tab==='flag'||tab==='done')&&!document.querySelector('.mx-type,.mx-pad,#mxPop'))redraw()});
// the banks that came later: a page showing their questions is drawn again, any other only has its counts updated
let later=[];
function more(banks){add(banks);later=[];if(!root||SET.view!==V)return;const kept=savedSet();if(kept.length>set.length&&set.every(q=>kept.includes(q))){set=kept;if(!open&&tab==='pick'){redraw();return}} // a set with trial questions in it, back after a reload
  if(!open&&tab==='pick'){const n=pool().length,l=root.querySelector('.mx-left'),sm=root.querySelector('#mxF small'),g=$('mxGo');if(l&&l.firstChild)l.firstChild.data=n+' available';if(sm&&!pick.none)sm.textContent=n+' question'+(n===1?'':'s');if(g&&n)g.disabled=false}
  if(!open&&(M.alone(pick)||tab==='flag'||tab==='done'))redraw();else refreshTabs()}
/* the set on screen comes back after a reload */
const SETK='hscqb.set'+KEY;
const keepSet=()=>{try{localStorage.setItem(SETK,JSON.stringify(set.map(q=>q.id)))}catch(_){}};
function savedSet(){try{return(JSON.parse(localStorage.getItem(SETK))||[]).map(i=>byId.get(i)).filter(q=>q&&!gone(q)&&!done(q.id))}catch(_){return[]}}
/* long solutions are kept apart (CFG.sols), in small parts: those of the questions on screen are fetched while the page is idle, or
   when one is opened if the student saves data */
const sols=ids=>loadSols(CFG.dir+CFG.sols,ids||set.filter(q=>q.s).map(q=>q.id)),saving=()=>!!(navigator.connection&&navigator.connection.saveData);
const theory=()=>TH?Promise.resolve(TH):loadData(CFG.dir+'theory').then(j=>TH=j.lessons);

/* ---------- ticks and flags ---------- */
const mark=id=>{const v=SET.mq&&SET.mq[id];return v?v[0]:0};
const done=id=>!!(mark(id)&1),flagged=id=>!!(mark(id)&2);
let asked=false; // Safari clears a site it thinks is unused, unless the site has asked for its storage to be kept
function setMark(id,bit,v){if(!asked){asked=true;if(navigator.storage&&navigator.storage.persist&&!/Firefox/.test(navigator.userAgent))navigator.storage.persist().catch(()=>{})}
  if(!SET.mq)SET.mq={};
  noted(id,bit,!!(mark(id)&bit),!!v);
  SET.mq[id]=[v?mark(id)|bit:mark(id)&~bit,Date.now()];saveSettings();
}

/* ---------- the selection ---------- */
/* the source dropdown: for Advanced, Extension 1 and 2 and the Integration Bee (not H3, not the other subjects).
   An Integration Bee source is grouped by the part before its first comma (one entry for a contest's rounds). */
const SRCK='hscqb.srcsel'+KEY;let srcSel=(()=>{try{const v=localStorage.getItem(SRCK)||'';return v[0]==='['?JSON.parse(v).map(String):v?[v]:[]}catch(_){return[]}})();
const srcKeep=()=>{try{srcSel.length?localStorage.setItem(SRCK,JSON.stringify(srcSel)):localStorage.removeItem(SRCK)}catch(_){}},srcLabel=()=>{const l=CFG.firms?srcSel:srcSel.filter(k=>k[0]!=='-').map(k=>{if(!isT(k))return k;const h=halfOf(k),out=srcSel.filter(x=>x[0]==='-'&&halfOf(x)===h).length;return k===h?HNAME[h]+(out?` (${out} left out)`:''):k.slice(h.length+1)+(h===HALF[0]?' 2020-Present':' 2019 or Before')});return l.length>2?l.length+(CFG.firms?' firms':' sources'):l.join(', ')};
/* Maths: sets, each a choice of courses, topics, levels and sources under a name, one tap apart. What is changed while one is open is
   kept in it; "No set" is the choice made outside them. Each is an entry of its own, so it syncs by itself (js/sync/core.js); which one is
   open, and the questions last on screen in each, stay on this device. A deleted one is '-' */
const SETON=!KEY&&V==='maths',SP='hscqb.mset.',ATK='hscqb.msetat',LOOSE='hscqb.mset0',QSK='hscqb.msetq',BACK='hscqb.msetback',SMAX=20;let sets=new Map(),at='',sEd=false;
const jget=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}},jput=(k,v)=>{try{localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(_){}};
const packed=()=>({c:pick.c,t:pick.t,s:pick.s,l:pick.l,...(pick.none?{none:1}:{}),src:srcSel});
function readSets(){const m=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(SP)){const r=localStorage.getItem(k),v=r==='-'?null:jget(k);if(v&&typeof v==='object')m.push([k.slice(SP.length),r])}}}catch(_){}sets=new Map(m.sort((a,b)=>a[0]<b[0]?-1:1))}
function putSet(id,o){const r=o?JSON.stringify(o):'-';if(o&&sets.get(id)===r)return;jput(SP+id,r);if(!o)sets.delete(id);else{const had=sets.has(id);sets.set(id,r);if(!had)sets=new Map([...sets].sort((a,b)=>a[0]<b[0]?-1:1))}}
const setName=id=>{let n='';try{n=JSON.parse(sets.get(id)).n}catch(_){}return String(n||'Set').slice(0,40)};
// two made on different devices may share a name: the later one says (2)
const setLabel=id=>{const n=setName(id);let i=1;for(const k of sets.keys()){if(k===id)break;if(setName(k)===n)i++}return n+(i>1?' ('+i+')':'')};
const atKeep=()=>{try{at?localStorage.setItem(ATK,at):localStorage.removeItem(ATK)}catch(_){}};
function usePick(o){o=o&&typeof o==='object'?o:{};const n=pick.n;pick=M.load({...o,n});if(M.alone(pick))pick.c=[];srcSel=Array.isArray(o.src)?o.src.filter(x=>typeof x==='string'):[];
  if(Q&&!later.length&&pick.t&&pick.t.length){const T=new Set(Q.map(M.topicKey));pick.t=pick.t.filter(k=>T.has(k));pick.s=pick.s.filter(k=>pick.t.includes(M.parentOf(k)));if(!pick.t.length)noneOf()}srcKeep()}
if(SETON){readSets();at=localStorage.getItem(ATK)||'';if(sets.has(at))usePick(JSON.parse(sets.get(at)));else at=''}
/* H3 and the Integration Bee are no part of a set: opening one puts the choice (and the questions on screen) aside, and Questions brings them back */
const qsOf=(qs,k)=>(qs[k]||[]).map(i=>byId.get(i)).filter(q=>q&&!gone(q)&&!done(q.id));
function goAlone(c){const a=M.alone(pick);if(a===c)return;const qs=jget(QSK)||{},from=a||at||'0';qs[from]=set.map(q=>q.id);if(!a){if(!at)jput(LOOSE,packed());jput(BACK,at||'0')}
  at='';atKeep();srcSel=[];srcKeep();delete pick.none;M.setCourses(pick,[c]);set=qsOf(qs,c);jput(QSK,qs);keepSet()}
function leaveAlone(){const a=M.alone(pick),b=localStorage.getItem(BACK);if(!b){M.setCourses(pick,[]);return}const qs=jget(QSK)||{};qs[a]=set.map(q=>q.id);at=sets.has(b)?b:'';atKeep();usePick(at?JSON.parse(sets.get(at)):jget(LOOSE));set=qsOf(qs,at||'0');jput(QSK,qs);keepSet()}
function setGo(id,o){
  const qs=jget(QSK)||{};qs[at||'0']=set.map(q=>q.id);if(!at)jput(LOOSE,packed());
  if(id&&o)putSet(id,o);at=id;atKeep();usePick(id?JSON.parse(sets.get(id)):jget(LOOSE));for(const k in qs)if(k!=='0'&&!M.ALONE.includes(k)&&!sets.has(k))delete qs[k];
  if(!o||!o.keep)set=qsOf(qs,id||'0');delete qs[id||'0'];jput(QSK,qs);
  keepSet();savePick();tab='pick';open=o?'s':null;sEd=!!o;query='';enter=!o;render();popFit();
  const f=$('mxSName')&&!matchMedia('(pointer:coarse)').matches?$('mxSName'):$('mxBs');if(f){f.focus({preventScroll:true});if(f.select)f.select()}
  if(self.announce)announce(at?setLabel(at)+' open.':'No set.')}
// a new one holds what is chosen now if that was narrowed down outside a set; otherwise it starts with nothing chosen
function setNew(){if(sets.size>=SMAX)return;const keep=!at&&!pick.none&&!!(pick.c.length||pick.t||pick.l.length||srcSel.length),names=[...sets.keys()].map(setName);let k=1;while(names.includes('Set '+k))k++;
  const o={n:'Set '+k,...(keep?packed():{c:[],t:[],s:[],l:[],none:1,src:[]})},id=Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  if(keep)Object.defineProperty(o,'keep',{value:true});setGo(id,o)}
function setDel(){const id=at,n=setLabel(id);putSet(id,null);at='';usePick(jget(LOOSE));const qs=jget(QSK)||{};set=qsOf(qs,'0');keepSet();atKeep();savePick();open=null;render();const f=$('mxBs');if(f)f.focus({preventScroll:true});if(self.toast)toast('Deleted “'+n+'”. Undo brings it back')}
// sets that came from another device or tab
function setsCame(){const was=sets.get(at);readSets();if(at){const now=sets.get(at);if(!now){at='';atKeep();usePick(jget(LOOSE))}else if(now!==was)usePick(JSON.parse(now))}
  if(!Q)return;if(base)base=standing();if(root&&SET.view===V&&tab==='pick'&&document.activeElement!==$('mxSName')&&!document.querySelector('.mx-type,.mx-pad'))redraw()}
if(SETON){addEventListener('synced',e=>{if(Object.keys(e.detail||{}).some(k=>k.startsWith(SP)))setsCame()});addEventListener('storage',e=>{if(!e.key||e.key.startsWith(SP))setsCame()})}
const SETI='<svg class="mx-seti" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3.5l6.500 3.300L10 10.100 3.500 6.800zM3.500 10.200l6.500 3.300 6.500-3.300M3.500 13.400l6.500 3.300 6.500-3.300"/></svg>';
// a small square beside Topics: the sets, and the open one's name and Delete behind its pencil
function setsDd(){if(!SETON||M.alone(pick))return'';
  const line=(id,l)=>`<div class="mx-srow"><button type="button" class="mx-sopt" ${id?'id="mxS_'+esc(id)+'"':'id="mxS0"'} data-set="${esc(id)}" aria-pressed="${id===at}"><span>${l}</span>${id===at?ICON.tick:''}</button>${id&&id===at?'<button type="button" class="mx-ic mx-sed" id="mxSEd" aria-label="Rename or delete" title="Rename or delete">'+ICON.pen+'</button>':''}</div>`;
  const body=()=>line('','No set')+[...sets.keys()].map(id=>id===at&&sEd?`<div class="mx-sname"><input type="text" id="mxSName" maxlength="40" value="${esc(setName(id))}" aria-label="Name" autocomplete="off" enterkeyhint="done"><button type="button" class="btn small" id="mxSDel">Delete</button></div>`:line(id,esc(setLabel(id)))).join('');
  return`<div class="mx-dd mx-sdd"><button type="button" class="mx-ddb mx-sb${at?' set':''}" id="mxBs" aria-haspopup="dialog" aria-expanded="${open==='s'}" aria-label="Sets${at?': '+esc(setLabel(at))+' open':''}" title="${at?esc(setLabel(at)):'Sets'}">${SETI}</button>${open==='s'?popover('s','Sets',body(),sets.size<SMAX?'<button type="button" class="btn small" id="mxSNew">New set</button>':''):''}</div>`}
const srcOf=q=>String(q.source||'').split(',')[0].trim();
/* Advanced, Extension 1 and 2: every school's papers are one entry, Trials, in two halves by year (no year counts as the older), each opening to its schools, these five first. Books keep their names. */
const TRIALS='Trials',OWN=['North Sydney Boys','James Ruse','Sydney Boys','Sydney Girls','Sydney Grammar'],ABBR={NSBHS:OWN[0],JRAHS:OWN[1],SBHS:OWN[2]};
// two more groups of one entry each, whose members aren't listed by themselves
const GRP2={Textbooks:['Cambridge','Mastering','Jomaa'],'Online Resources':[],Tutoring:[]},IN=new Map(Object.entries(GRP2).flatMap(([g,l])=>l.map(s=>[s,g])));
const THEN=['Normanhurst Boys','Baulkham Hills','Girraween','Killara','North Sydney Girls'];const HALF=[TRIALS+'|new',TRIALS+'|old'],HNAME={[HALF[0]]:'Trials 2020-Present',[HALF[1]]:'Trials 2019 or Before'},isT=k=>/^-?Trials\|/.test(k),halfOf=k=>k.replace(/^-/,'').split('|',2).join('|');
srcSel=[...new Set(srcSel.flatMap(s=>s==='CSSA'||s===TRIALS?HALF:OWN.includes(s)?HALF.map(h=>h+'|'+s):[!KEY&&IN.get(s)||s]))]; // a choice kept from when they were
// the other subjects: tools/sources.cjs has made tutoring centres and websites one name each already; what is left is the HSC, books and banks, and trials
const BOOK=/^(Dixon|Bulmer|Riley|Cambridge|Pearson|Nelson|Excel|Success One|Strive|TKS Strive|Mod \d|HSC Preparation|Topic Enhancement|EQ-Bank|NSW DoE|Dept of Education|C-13 NMR|Combined Spectra|Back Titration|Unknown HSC Chem|Biology Practice Paper|Masaken|Power and Authority|Apartheid question|Hard multiple|Operations topic|Business reports|Question set)/,
  OWNS=[/^(North Sydney Boys|NSBHS)/,/^James Ruse/,/^Sydney Boys/,/^Sydney Girls/,/^Sydney Grammar/],TOPS=['HSC',TRIALS,...OWN,'Textbooks',...Object.keys(GRP2)];
const srcOther=s=>{if(!s)return[];if(GRP2[s]||s==='AI-generated')return[s];if(/^(HSC$|NESA|Board of Studies|\d{4} HSC)/.test(s))return['HSC'];if(/^(AQA|OCR|IB|VCE)$/.test(s))return['Other exam boards'];if(BOOK.test(s))return['Textbooks'];return[TRIALS]},SMEM=new Map();
const groupsOf=q=>{if(CFG.firms)return q.firms||[];if(KEY){const s=q.source||'';let r=SMEM.get(s);if(!r)SMEM.set(s,r=srcOther(s));return r}if(q.course==='ib')return[srcOf(q)];
  let s=q.source||'';const w=/^Workbook/.test(q.ref||'')&&/^(.+) (?:19|20)\d\d$/.exec(s);if(w)s=ABBR[w[1]]||w[1]; // a workbook's question from a school's paper
  if(s==='Jomaa')return['Textbooks']; // his inequalities book too, whichever papers its questions are from
  if(OWN.includes(s))return[TRIALS];
  return[q.tr||w||s==='Trial'||/trial|yearly|assessment/i.test(q.ref||'')?TRIALS:s==='HSC Complex'?'HSC':IN.get(s)||s]};
// a trial's school, by the name its papers go by, and which half its year puts it in
const SAB={...ABBR,NSGHS:'North Sydney Girls',Ind:'Independent'},schoolOf=q=>{const s=String(q.source||''),i=OWNS.findIndex(r=>r.test(s));if(i>=0)return OWN[i];
  const n=s.replace(/\s*\b(?:19|20)\d\d\b.*$/,'').replace(/\s*\b(?:mock |half.yearly |school |external )?trial\b.*$/i,'').replace(/ High School$| High$/,'').trim();return SAB[n]||n||'Other papers'};
const TMEM=new WeakMap(),srcsOf=q=>{let a=TMEM.get(q);if(a)return a;a=groupsOf(q);if(!CFG.firms&&a[0]===TRIALS){const y=/\b(?:19|20)\d\d\b/.exec(q.source+' '+String(q.ref||'').replace(/\(also.*$/,'')),h=HALF[y&&+y[0]>=2020?0:1];a=[h,h+'|'+schoolOf(q)]}TMEM.set(q,a);return a};
// what is ticked: a half ('Trials|new'), a school in one ('Trials|new|Barker'), or one taken out of a ticked half ('-Trials|new|Barker')
const srcHas=a=>CFG.firms||a.length<2?a.some(s=>srcSel.includes(s)):srcSel.includes(a[0])?!srcSel.includes('-'+a[1]):srcSel.includes(a[1]);
function srcToggle(k){const has=x=>srcSel.includes(x);if(CFG.firms||!isT(k)){srcSel=has(k)?srcSel.filter(x=>x!==k):srcSel.concat(k);return}
  const h=halfOf(k);if(k===h){const all=has(h)&&!srcSel.some(x=>x[0]==='-'&&halfOf(x)===h);srcSel=srcSel.filter(x=>!isT(x)||halfOf(x)!==h);if(!all)srcSel.push(h);return}
  const x=has(h)?'-'+k:k;srcSel=has(x)?srcSel.filter(y=>y!==x):srcSel.concat(x)}
const srcOn=()=>!!KEY||M.alone(pick)!=='h3';
// Quant: the same dropdown lists the firms a problem was asked at
const srcPass=q=>!srcSel.length||!srcOn()||srcHas(srcsOf(q));
let sx=null,sk='';const sci=()=>{const k=JSON.stringify([pick.c,pick.t,pick.s,pick.y]);if(k!==sk||!sx){sk=k;sx=M.sci(pick,tree(),SC)}return sx};
// for a run over every question: the pick is read once, not once a question
let held=null;const run=fn=>{held=SC?sci():null;try{return fn()}finally{held=null}};
// (the marks chosen count here too: sci() knows the years, modules and topics only)
const inMarks=(q,skip)=>(skip||'').includes('l')||!pick.l.length||pick.l.includes(q.level);
const inPick=(q,skip,dn)=>SC?!(dn&&dn(q.id))&&inMarks(q,skip)&&(held||sci()).fits(q,(skip||'').replace('l','')):M.passes(q,pick,skip,dn);
// no course chosen at all: nothing is ticked in the topics either; choosing one again starts it with all of its topics
const noneOf=()=>{pick.none=1;pick.t=[];pick.s=[]},anyOf=()=>{if(pick.none){delete pick.none;pick.t=null;pick.s=[]}};
// nothing outside the syllabus unless its topic, or the former syllabus, was chosen
const inSyl=q=>!q.oos||!!pick.t||q.course==='old'||!!M.alone(pick);
const passes=(q,skip)=>!pick.none&&!q.down&&inSyl(q)&&srcPass(q)&&inPick(q,skip,done);
const pool=kept(sig,()=>run(()=>Q.filter(q=>passes(q))));
/* what has been shown, on this device only: four letters a question (a short hash of its id, or of its copies' shared one), the oldest
   first, so at most four times the size of the bank. Nothing comes back until the rest of the selection has been shown */
const SEENK='hscqb.seen'+KEY,B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';let seen=null,clock=0;
const tag=q=>q._g||(q._g=tagOf(q)),tagOf=q=>{let h=2166136261;for(const c of M.keyOf(q))h=Math.imul(h^c.charCodeAt(0),16777619);h=(h^h>>>24)&0xffffff;return B64[h>>18]+B64[h>>12&63]+B64[h>>6&63]+B64[h&63]};
const seenMap=()=>{if(!seen){seen=new Map();let s='';try{s=localStorage.getItem(SEENK)||''}catch(_){}for(let i=0;i+4<=s.length;i+=4)seen.set(s.slice(i,i+4),clock++)}return seen};
function saw(list){const m=seenMap();for(const q of list){const t=tag(q);m.delete(t);m.set(t,clock++)}const over=m.size-Q.length;if(over>0)for(const k of [...m.keys()].slice(0,over))m.delete(k);try{localStorage.setItem(SEENK,[...m.keys()].join(''))}catch(_){}}
// another tab showed some: take them in
addEventListener('storage',e=>{if(e.key===SEENK)seen=null});
/* a balanced mix of shapes, new questions first (select.js) */
const draw=n=>{const m=seenMap();return M.fresh(pool(),CFG.nat?{...pick,nat:1}:pick,n,q=>m.get(tag(q)))};
// (with nothing chosen yet, the topics still say how many they hold)
function counts(skip,keyOf){const m=new Map(),was=pick.none,bare=was&&(skip.includes('t')||CFG.empty);const kc=pick.c,kt=pick.t;if(bare){delete pick.none;pick.c=[];pick.t=null}try{run(()=>{for(const q of Q){if(!passes(q,skip))continue;const k=keyOf(q);if(k!=null)m.set(k,(m.get(k)||0)+1)}})}finally{if(bare){pick.none=was;pick.c=kc;pick.t=kt}}return m}
const allCourses=kept(()=>Q.length+'.'+(self.QBFix?QBFix.v:0),()=>HSC.filter(c=>Q.some(q=>q.course===c)));
const aloneCourses=()=>M.ALONE.filter(c=>later.includes(c)||Q.some(q=>q.course===c));
// the level text for what's chosen: that course's, else the first HSC course's
function levelText(){const a=M.alone(pick);return(a?LEVELS[a]:LEVELS[pick.c[0]]||LEVELS[HSC[0]]||LEVELS.adv||LEVELS.mx1||LEVELS.mx2)||{}}

/* ---------- the dropdowns ---------- */
function courseLabel(){if(CFG.label)return CFG.label(pick.c.length?pick.c:allCourses());if(!pick.c.length)return CFG.all||'All HSC courses';if(pick.c.length===1)return COURSE[pick.c[0]]||pick.c[0];return pick.c.map(c=>SHORT[c]||c).join(' + ')}
// a question's pictures are written as chem/fig/…; they are served from the media folder (self.QBM, index.html)
const pics=h=>h&&self.QBM?h.replace(/(<img[^>]* src=")(?=[a-z]+\/fig\/)/g,'$1'+self.QBM):h;
const LVN=CFG.levels||null,LVS=LVN?LVN.map((_,i)=>i).slice(1):[1,2,3,4,5,6],lvName=l=>LVN?LVN[l]:'Level '+l;
function levelLabel(){if(!pick.l.length)return CFG.marks?'All marks':LVN?'All difficulties':'All levels';if(LVN)return pick.l.slice().sort().map(lvName).join(', ');const l=pick.l.slice().sort();return(l.length===1?'Level ':'Levels ')+l.join(', ')}
const row=(attr,v,label,n,on,sub)=>`<label class="mx-opt${sub?' mx-sub':''}"><input type="checkbox" ${attr}="${esc(v)}"${on?' checked':''}><span class="mx-opt-l">${label}</span><span class="mx-n">${n}</span></label>`;
function popover(kind,title,body,foot){
  return `<div class="mx-pop${kind==='t'?' mx-pop-t':kind==='s'?' mx-pop-s':''}" id="mxPop" role="dialog" aria-label="${title}">`+
    `<div class="mx-pop-head"><span>${title}</span></div><div class="mx-pop-body">${body}</div>`+
    `<div class="mx-pop-foot">${foot||''}<button type="button" class="btn small primary" id="mxDone">Done</button></div></div>`;
}
function levelPop(){
  const n=counts('l',q=>q.level);
  const L=levelText();
  return popover('l',CFG.marks?'Marks':LVN?'Difficulty':'Level',LVS.map(l=>row('data-ll',l,`${lvName(l)}${L[l]?`<span class="mx-desc">${esc(L[l])}</span>`:''}`,n.get(l)||0,!pick.l.length||pick.l.includes(l))).join(''),
    '<button type="button" class="btn small" id="mxLAll"'+(pick.l.length?'':' disabled')+'>'+(CFG.marks?'All marks':LVN?'All difficulties':'All levels')+'</button>');
}
let openMod='';const DOWN='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>';
const exp=(attr,v,on,name)=>`<button type="button" class="mx-exp" ${attr}="${esc(v)}" aria-expanded="${on}" aria-label="What is in ${esc(name)}">${DOWN}</button>`;
/* the sciences' menu: the modules of the years chosen above it, each opening to its topics, and those to their dot points; then the
   two groups with rules of their own. Only what is open is built */
function modTree(T){
  const X=sci(),n=counts('t',M.topicKey),ql=query.trim().toLowerCase(),hit=s=>s.toLowerCase().includes(ql),free=q=>!done(q.id);let h='';
  const box=(attr,v,name,c,st,cls)=>`<label class="mx-opt${cls||''}" title="${esc(name)}"><input type="checkbox" ${attr}="${esc(v)}"${st==='all'?' checked':''}${st==='some'?' data-mixed="1"':''}><span class="mx-opt-l"><span>${esc(name)}</span></span><span class="mx-n">${c}</span></label>`;
  let ns=null;const dots=()=>ns||(ns=counts('t',M.subKey));
  for(const c of CFG.groups.flatMap(g=>g[1])){const ks=X.has.get(c);if(!ks)continue;
    const st=ks.map(k=>M.topicState(pick,k,T.get(k))),all=st.every(s=>s==='all')?'all':st.every(s=>s==='none')?'none':'some',nm=k=>k.split('|')[1],sub=s=>s.split('|').slice(2).join('|')||'Other',mh=!ql||hit(COURSE[c]);
    const show=ks.filter(k=>!ql?openMod===c:mh?false:hit(nm(k))||[...T.get(k)].some(s=>hit(sub(s))));if(ql&&!mh&&!show.length)continue;
    const plain=ks.length===1&&!T.get(ks[0]).size,open=!plain&&(ql?show.length>0:openMod===c);
    h+=`<div class="mx-trow mx-tmod">${box('data-mm',c,COURSE[c],ks.reduce((s,k)=>s+(n.get(k)||0),0),all)}${plain?'<span class="mx-exp"></span>':exp('data-xm',c,open,COURSE[c])}</div>`;
    for(const k of show){const ss=[...T.get(k)].sort((a,b)=>a.endsWith('|')-b.endsWith('|')),th=!ql||hit(nm(k)),sh=ql?(th?[]:ss.filter(s=>hit(sub(s)))):expanded.has(k)?ss:[];
      h+=`<div class="mx-trow mx-tt">${box('data-tt',k,nm(k),n.get(k)||0,M.topicState(pick,k,T.get(k)))}${ss.length?exp('data-x',k,!!sh.length,nm(k)):'<span class="mx-exp"></span>'}</div>`;
      for(const s of sh)h+=box('data-ss',s,sub(s),dots().get(s)||0,M.subOn(pick,s)?'all':'none',' mx-sub mx-dot')}}
  if(!ql){let w=0,y=0,anyW=false;for(const q of Q){if(q.course==='ws'){anyW=true;if(free(q)&&X.ws(q))w++}else if(q.y12&&!X.on(q.course)&&free(q))y++}
    const xs=(anyW?box('data-wx','ws','Working Scientifically',w,X.on('ws')?'all':'none'):'')+(X.y12on&&y?box('data-wx','y','Year 11 content in HSC papers',y,X.y?'all':'none'):'');if(xs)h+=(h?'<hr class="mx-hr">':'')+xs}
  return h}
// what the menu's button says
const topicsB=()=>(at?setLabel(at)+' · ':'')+topicLabel(tree());
function topicLabel(T){
  if((CFG.empty||at)&&pick.none)return'Choose topics';
  if(!SC)return M.topicSummary(pick,T);const X=sci(),only=[X.on('ws')?'Working Scientifically':'',X.on('old')?'Former syllabus':''].filter(Boolean).join(' + ');
  if(X.alone&&!(pick.t&&pick.t.length))return pick.t&&!X.on('ws')?'No topics':pick.t?'Working Scientifically':only;if(!pick.t)return'All topics';
  const ms=[...X.has.keys()].filter(m=>/^m/.test(m)&&X.whole(m)),n=ms.reduce((s,m)=>s+X.has.get(m).length,0);
  return n&&n===pick.t.length?'Module'+(ms.length>1?'s ':' ')+ms.map(m=>m[1]).join(', '):M.topicSummary(pick,T)}
function topicPop(){
  if(SC){const h=modTree(tree());return popover('t','Topics',`<div class="mx-search"><input type="search" id="mxSearch" placeholder="Search topics and dot points" aria-label="Search topics" value="${esc(query)}" autocomplete="off"></div><div class="mx-tree" role="group" aria-label="Topics">${h||'<p class="mx-none">No topics match.</p>'}</div>`,'<button type="button" class="btn small" id="mxAll">Select all</button><button type="button" class="btn small" id="mxClr">Clear</button>')}
  const T=M.tree(Q,pick),n=counts('t',M.topicKey),ns=counts('t',M.subKey),names=new Map(),nc=counts('t',q=>q.course);
  for(const q of Q)if(T.has(M.topicKey(q))){names.set(M.topicKey(q),q.topic);if(q.subtopic)names.set(M.subKey(q),q.subtopic)}
  const byCourse=new Map();for(const tk of T.keys()){const c=tk.split('|')[0];if(!byCourse.has(c))byCourse.set(c,[]);byCourse.get(c).push(tk)}
  const ql=query.trim().toLowerCase(),hit=s=>!ql||s.toLowerCase().includes(ql);
  let body=`<div class="mx-search"><input type="search" id="mxSearch" placeholder="Search topics" aria-label="Search topics" value="${esc(query)}" autocomplete="off"></div><div class="mx-tree" role="group" aria-label="Topics">`,any=false;
  for(const c of Object.keys(COURSE)){
    const tks=byCourse.get(c);if(!tks)continue;let part='';
    for(const tk of tks){
      const subs=[...T.get(tk)],tHit=hit(names.get(tk)),sHits=subs.filter(s=>hit(names.get(s)));
      if(!tHit&&!sHits.length)continue;
      const st=M.topicState(pick,tk,T.get(tk)),show=ql?(tHit?subs:sHits):expanded.has(tk)?subs:[];
      part+=`<div class="mx-trow"><label class="mx-opt"><input type="checkbox" data-tt="${esc(tk)}"${st==='all'?' checked':''}${st==='some'?' data-mixed="1"':''}><span class="mx-opt-l">${esc(names.get(tk))}</span><span class="mx-n">${n.get(tk)||0}</span></label>`+
        (subs.length?`<button type="button" class="mx-exp" data-x="${esc(tk)}" aria-expanded="${!!show.length}" aria-label="Subtopics of ${esc(names.get(tk))}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></button>`:'<span class="mx-exp"></span>')+'</div>';
      for(const s of show)part+=row('data-ss',s,esc(names.get(s)),ns.get(s)||0,M.subOn(pick,s),true);
      any=true;
    }
    if(part)body+=(byCourse.size>1?`<div class="mx-ch">${esc(COURSE[c])}<span class="mx-n">${nc.get(c)||0}</span></div>`:'')+part;
  }
  body+=(any?'':'<p class="mx-none">No topics match.</p>')+'</div>';
  return popover('t','Topics',body,'<button type="button" class="btn small" id="mxAll">Select all</button><button type="button" class="btn small" id="mxClr">Clear</button>');
}
const phone=matchMedia('(max-width:640px)');let fo=false; // fo: the phone's sheet of choices is open
function pickHtml(){
  const T=tree(),n=pool().length;
  const a=M.alone(pick),lv=Q.some(q=>q.level),off={t:!!a,l:a&&!Q.some(q=>q.course===a&&q.level)};
  const dd=(k,label)=>`<div class="mx-dd"><button type="button" class="mx-ddb${(k==='f'?srcSel.length:!off[k]&&pick[k]&&(k==='t'?pick.t:pick[k].length))?' set':''}" id="mxB${k}" aria-haspopup="dialog" aria-expanded="${open===k}"${off[k]?' disabled':''}><span>${esc(label)}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></button>`+
    (open===k?(k==='t'?topicPop():k==='f'?srcPop():levelPop()):'')+'</div>';
  const tc=CFG.topicChips,extOn=!tc||!pick.t||pick.t.some(k=>k.endsWith('|'+tc[tc.length-1].t));
  const step=`<div class="mx-step" role="group" aria-label="How many questions"><button type="button" class="mx-pm" id="mxMinus" aria-label="Fewer"${pick.n<=1?' disabled':''}>−</button><input id="mxN" type="text" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="Number of questions, 1 to 50" value="${pick.n}"><button type="button" class="mx-pm" id="mxPlus" aria-label="More"${pick.n>=50?' disabled':''}>+</button></div>`;
  const picks='<div class="mx-pick'+(SETON&&!a?' mx-wset':'')+'">'+setsDd()+(!extOn?'':dd('t',off.t?'No topics':tc?(()=>{const k=HSC[0]+'|'+tc[tc.length-1].t,m=pick.s.filter(x=>x.startsWith(k+'|'));return m.length?m.map(x=>x.split('|')[2]).join(', '):'All modules'})():topicsB()))+(lv?dd('l',off.l?'No levels':levelLabel()):'')+(srcOn()?dd('f',srcLabel()||(CFG.firms?'All firms':'All sources')):'')+'</div>';
  if(phone.matches){ // phones: one bar under the thumb; everything to choose is in a sheet that opens from it
    const nn=(CFG.empty||at)&&pick.none,sum=nn?at?setLabel(at):'Choose topics':[at?setLabel(at):'',SC?(X=>X.alone||pick.t?'':CFG.label((pick.c.length?pick.c:allCourses()).filter(c=>c!=='ws')))(sci()):allCourses().length>1?courseLabel():'',off.t||tc||!pick.t&&!(SC&&sci().alone)?'':topicLabel(T),lv&&!off.l&&pick.l&&pick.l.length?levelLabel():'',srcLabel()].filter(Boolean).join(' · ')||'All questions';
    return `<div class="mx-filt" id="mxFilt" role="dialog" aria-label="Choose questions"${fo?'':' hidden'}><div class="mx-filt-h"><b>Choose questions</b><button type="button" class="btn small" id="mxFx">Done</button></div>`+chipsHtml()+picks+`<div class="mx-row"><span>How many at a time</span>${step}</div>`+progressHtml()+'</div>'+
      `<div class="mx-gen"><button type="button" class="mx-fbtn" id="mxF" aria-haspopup="dialog" aria-expanded="${fo}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-gear"/></svg><span><b>${esc(sum)}</b><small role="status">${nn?'None chosen yet':n+' question'+(n===1?'':'s')}</small></span></button>${undoHtml()}<button type="button" class="btn primary" id="${nn?'mxPickT':'mxGo'}"${n||nn?'':' disabled'}>${nn?'Choose topics':set.length?'Next':'Start'}</button></div>`}
  return chipsHtml()+picks+progressHtml()+
    `<div class="mx-gen"><button type="button" class="mx-printb" id="mxPrint" aria-label="Print this set" title="${set.length?'Print this set':'Generate a set to print it'}"${set.length?'':' disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-print"/></svg></button>${step}`+
    undoHtml()+`<button type="button" class="btn primary" id="mxGo"${n?'':' disabled'}>Generate</button><span class="mx-left" role="status">${n} available`+
    (pick.t||a||!Q.some(q=>q.oos)?'':' <span class="mx-infow"><button type="button" class="mx-info" id="mxInfo" aria-expanded="'+tip+'" aria-controls="mxTip" aria-label="About out-of-syllabus questions">i</button>'+
      '<span class="mx-tip" id="mxTip" role="note"'+(tip?'':' hidden')+'>Questions outside the syllabus are left out. Choose their topic to include them; they are marked.</span></span>')+'</span>'+
    '<span class="mx-keys" aria-hidden="true"><kbd>Enter</kbd> generate · <kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Space</kbd> tick · <kbd>F</kbd> flag</span></div>';
}

/* ---------- the questions ---------- */
// a book's question is inspired by it, not taken from it; so is one tutoring centre's, by name
const srcName=q=>{const s=q.source||'';return q.cog&&s==='Tutoring'?'Inspired by Cognito':!CFG.firms&&s&&srcsOf(q).includes('Textbooks')?'Inspired by '+s:s};
function sourceLine(q){
  if(q.srcx)return q.srcx+(q.firms?'<span class="mx-firms">Asked at '+esc(q.firms.join(', '))+'</span>':''); // our own markup (tools/quant-bank.cjs)
  const s=q.source?(q.source==='HSC'?'HSC '+q.ref:srcName(q)+(q.ref?', '+q.ref:'')):'';
  return (s?esc(s.replace(/\\(?=[#&%_$])/g,'')):'')+(q.y12?(s?' · ':'')+'<span class="mx-y11">Year 11 content</span>':'')+(/^https:\/\//.test(q.url||'')?(s?' · ':'')+`<a class="mx-paper" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">the paper</a>`:'');
}
// where the question sits, from the bank's own labels (so moving a question updates it)
const catLine=q=>[...new Set([COURSE[q.course]||q.course.toUpperCase(),q.topic,q.subtopic,q.level?lvName(q.level):''].filter(Boolean))].map(esc).join(' · ');
function qHtml(q,i){const id=q.dup||q.id;
  return `<article class="mx-q${done(id)?' done':''}${flagged(id)?' flag':''}" data-id="${id}"><header><h3>${q.title||'Question'} ${i+1}</h3>${q.name?'<span class="mx-name">'+esc(q.name)+'</span>':''}${q.down?'<span class="mx-oos">Taken down</span>':''}${q.oos?'<span class="mx-oos">Out of syllabus</span>':''}${q.marks?'<span class="mx-mk">'+q.marks+' mark'+(q.marks>1?'s':'')+'</span>':''}<span class="mx-acts">`+
    `<button type="button" class="mx-try${hasInk(id)?' inked':''}" aria-label="Try it by hand" title="Try it: work it out by hand">${ICON.pen}Try</button>`+
    `<button type="button" class="mx-ic mx-done" aria-pressed="${done(id)}" aria-label="Tick off" title="Tick off: never shown again">${ICON.tick}</button>`+
    `<button type="button" class="mx-ic mx-flag" aria-pressed="${flagged(id)}" aria-label="Flag" title="Flag: keep under Flagged">${ICON.flag}</button></span></header>`+
    `<div class="mx-body">${pics(q.body)}</div>${q.data?'<details class="mx-sol"><summary>Sample data</summary><div class="mx-body">'+pics(q.data)+'</div></details>':''}${q.sol?'<details class="mx-sol"><summary>Solution</summary><div class="mx-body">'+pics(q.sol)+'</div></details>':q.s?'<details class="mx-sol" data-sol="'+q.id+'"><summary>Solution</summary><div class="mx-body"></div></details>':''}${sourceLine(q)?`<p class="mx-src">${sourceLine(q)}</p>`:''}<p class="mx-cat"><span>${catLine(q)}</span><button type="button" class="mx-link" aria-label="Copy a link to this question">Copy link</button><button type="button" class="mx-link mx-rep">Report question</button></p></article>`;
}
/* a long, mixed list can be grouped by topic or by difficulty (kept between visits); numbering follows the order shown */
const GRP='essayRecall2.mathsGroup'+KEY;
let group=(()=>{try{return localStorage.getItem(GRP)||(CFG.nat?'level':'none')}catch(_){return'none'}})();
const topicKey=(q,many)=>(many?(COURSE[q.course]||q.course)+' · ':'')+(q.topic||'Other');
function groupBar(list){
  const many=new Set(list.map(q=>q.course)).size>1,nt=new Set(list.map(q=>topicKey(q,many))).size,nl=new Set(list.map(q=>q.level)).size;
  const all=list===set&&set.length>1?'<button type="button" class="mx-all" id="mxTickA">Tick all</button>':'';
  if(list.length<3||(nt<2&&nl<2))return all&&'<div class="mx-groupbar">'+all+'</div>';
  const b=(k,l,off)=>off?'':`<button type="button" class="mx-tab${group===k?' on':''}" data-group="${k}" aria-pressed="${group===k}">${l}</button>`;
  return `<div class="mx-groupbar" role="group" aria-label="Group questions"><span class="mx-groupl">Group</span><div class="mx-tabs">${b('none','As drawn')}${b('topic','By topic',nt<2)}${b('level',CFG.marks?'By marks':'By difficulty',nl<2)}</div>${all}</div>`;
}
function listHtml(list,empty){
  if(!list.length)return `<p class="mx-empty">${empty}</p>`;
  const many=new Set(list.map(q=>q.course)).size>1;
  const key=group==='topic'?q=>topicKey(q,many):group==='level'?q=>q.level==null?CFG.marks?'Marks not given':'Unrated':lvName(q.level):null;
  if(!key||!groupBar(list).includes('data-group="'+group+'"'))return groupBar(list)+'<div class="mx-list">'+list.map(qHtml).join('')+'</div>';
  const order=[],by=new Map();for(const q of list){const k=key(q);if(!by.has(k)){by.set(k,[]);order.push(k)}by.get(k).push(q)}
  if(group==='level')order.sort((a,b)=>(LVS.find(l=>lvName(l)===a)||9)-(LVS.find(l=>lvName(l)===b)||9));else order.sort((a,b)=>a.localeCompare(b));
  let i=0;
  return groupBar(list)+'<div class="mx-list">'+order.map(k=>`<section class="mx-grp"><h3 class="mx-grph">${esc(k)} <span>${by.get(k).length}</span></h3>`+by.get(k).map(q=>qHtml(q,i++)).join('')+'</section>').join('')+'</div>';
}
// figures at their printed size (relative to the text): cut-outs are 200 dpi, SVGs are in points
const PRINT=18/14.7; // the page's text (18px) against the book's (11pt)
function sizeFigures(el){
  el.querySelectorAll('.mq-img img').forEach(img=>{
    const fit=()=>{if(!img.naturalWidth)return;const w=/\.webp$/.test(img.src)?img.naturalWidth*96/200:img.naturalWidth;img.style.width=Math.round(w*PRINT)+'px'};
    if(img.complete)fit();else img.addEventListener('load',fit,{once:true});
  });
}
/* ---------- motion (transform and opacity only; none with reduced motion) ---------- */
let enter=false;
const still=()=>document.body.classList.contains('reduce');
// a button's brief pressed moment before what it does
function press(b,fn){if(still()){fn();return}b.classList.add('mx-press');setTimeout(()=>{b.classList.remove('mx-press');fn()},150)}
// new questions rise into place one after another, once typeset (so nothing moves after)
function fadeIn(){if(still())return;root.querySelectorAll('.mx-list .mx-q').forEach((q,i)=>{if(i>11)return;q.style.animationDelay=i*60+'ms';q.classList.add('mx-in');q.addEventListener('animationend',()=>{q.classList.remove('mx-in');q.style.animationDelay=''},{once:true})})}
function pop(ic){if(still())return;ic.classList.remove('mx-pop1');void ic.offsetWidth;ic.classList.add('mx-pop1')}
// a question leaving: it fades, then those below slide up into its place
function leave(card){
  const go=()=>{const below=[];let n=card.nextElementSibling;while(n){below.push([n,n.getBoundingClientRect().top]);n=n.nextElementSibling}
    const list=card.parentNode;card.remove();if(!list.children.length){list.outerHTML='<p class="mx-empty">All done. Generate another set.</p>';return}
    if(still())return;for(const[el,top]of below){const d=top-el.getBoundingClientRect().top;if(!d)continue;el.style.transform=`translateY(${d}px)`;el.style.transition='none';
      requestAnimationFrame(()=>{el.style.transition='transform 280ms cubic-bezier(.2,.7,.2,1)';el.style.transform='';el.addEventListener('transitionend',()=>{el.style.transition=''},{once:true})})}};
  if(still()){go();return}
  card.classList.add('mx-out');setTimeout(go,240);
}
/* the address names the page's own part: #flagged, #ticked, #h3, #ib (old #maths/... links still work) (a link can open
   straight on one); kept up to date without adding history */
const SUB={flagged:'flag',ticked:'done',practice:'pick',theory:'theory'};
function fromHash(){
  if(CFG.guide){tab='theory';return} // a subject that is only a guide (Music)
  const m=new RegExp('^#(?:'+V+'(?:/([\\w-]+))?'+(V==='maths'?'|([\\w-]+)':'')+')?$').exec(Route.hash());if(!m||!Q)return;const s=m[1]||m[2]||'practice';if(s==='theory'&&!CFG.theory||SHELF[s]&&!CFG.shelf)return;if(SHELF[s]){tab=s;return}
  if(s==='practice'&&V==='maths'&&Route.hash()==='#maths'&&M.alone(pick)){leaveAlone();savePick()} // Practice is the HSC courses again after H3 or the Integration Bee
  if(SUB[s]){tab=SUB[s];return}
  const one=/^q-(\w+)$/.exec(s);if(one){const q=byId.get(one[1]);tab='pick';if(q&&gone(q)){if(self.toast)toast('That question is being fixed')}else if(q){set=[q];saw(set);keepSet()}else if(later.length){const h=one[1],t=setInterval(()=>{if(byId.has(h)){clearInterval(t);set=[byId.get(h)];saw(set);keepSet();render()}else if(!later.length)clearInterval(t)},200)}else if(self.toast)toast('That question isn’t in the bank any more');return}
  if(M.ALONE.includes(s)&&aloneCourses().includes(s)){tab='pick';goAlone(s);savePick()}
}
function syncHash(){
  if(typeof SET==='undefined'||SET.view!==V)return;
  const a=M.alone(pick),sub=tab==='flag'?'flagged':tab==='done'?'ticked':SHELF[tab]?tab:tab==='theory'?(CFG.guide?'':'theory'):a||'',want='#'+V+(sub?'/'+sub:'');
  Route.set(want)
}
/* ---------- the header: course chips, Show source, how much of the selection is ticked off ---------- */
let tip=false,fade=false,cur=-1;
const SRC='essayRecall2.mathsSrc'; // one switch for every subject (Settings: Show sources)
let showSrc=(()=>{try{return localStorage.getItem(SRC)!=='0'}catch(_){return true}})();
// a year: on, off, or part (some of its modules or topics)
const grpOn=(g,eff)=>!g.c.some(c=>eff.includes(c))?'false':!SC||g.k==='ws'||!pick.t?'true':((X,ks)=>ks.length&&ks.every(k=>M.topicState(pick,k,tree().get(k))==='all')?'true':'mixed')(sci(),g.c.flatMap(c=>sci().has.get(c)||[]));
function chipsHtml(){
  const a=M.alone(pick),hsc=allCourses();if(a)return''; // H3 and the Integration Bee are in the menu, pages of their own
  const on=c=>pick.none?false:CFG.empty&&pick.t?pick.t.some(k=>k.startsWith(c+'|')):a?a===c:!M.ALONE.includes(c)&&(!pick.c.length||pick.c.includes(c));
  const one=hsc.length<2,grp=CFG.chips,eff=pick.none?[]:pick.c.length?pick.c:hsc;
  return '<div class="mx-chips" role="group" aria-label="Course">'+(CFG.topicChips?CFG.topicChips.map(g=>{const k=HSC[0]+'|'+g.t;return `<button type="button" class="mx-chip" data-tch="${esc(k)}" aria-pressed="${!pick.t||pick.t.includes(k)}">${esc(g.l)}</button>`}).join(''):'')+(grp?grp.filter(g=>g.c.some(c=>hsc.includes(c))).map(g=>`<button type="button" class="mx-chip" data-grp="${g.k}" aria-pressed="${grpOn(g,eff)}">${esc(g.l)}</button>`).join(''):'')+(grp||one?[]:hsc).map(c=>`<button type="button" class="mx-chip" data-chip="${c}" aria-pressed="${on(c)}">${esc(SHORT[c]||COURSE[c])}</button>`).join('')+'</div>';
}
/* Ticked off opens with how far each topic has come: the topics with a tick, the most complete first */
let shownDone=20;
function topicsDone(dn){
  if(!dn.length)return'';
  const all=new Map(),got=new Map(),key=q=>q.course+'|'+(q.topic||'Other');
  for(const q of Q)all.set(key(q),(all.get(key(q))||0)+1);for(const q of dn)got.set(key(q),(got.get(key(q))||0)+1);
  const rows=[...got].map(([k,n])=>({c:k.split('|')[0],t:k.slice(k.indexOf('|')+1),n,a:all.get(k)})).sort((x,y)=>y.n/y.a-x.n/x.a||y.n-x.n);
  const wk=Date.now()-6048e5,w=dn.filter(q=>SET.mq[q.id][1]>wk).length;
  return `<section class="mx-tp" aria-label="Progress by topic"><p class="mx-tp-h"><b>${dn.length}</b> ticked off, <b>${w}</b> in the last 7 days</p><ul>`+rows.map(r=>`<li><span class="mx-tp-t">${esc(r.t)}<i>${esc(SHORT[r.c]||COURSE[r.c]||'')}</i></span><span class="mx-bar"><span style="transform:scaleX(${Math.max(.01,r.n/r.a).toFixed(3)})"></span></span><span class="mx-tp-n">${r.n} of ${r.a}</span></li>`).join('')+'</ul></section>';
}
/* the firm (Quant) or source (the others) dropdown: tick boxes; none ticked is every source */
let findQ='';const openT=new Set(),moreT=new Set();
function srcCheck(){if(!srcSel.length||!srcOn()||later.length)return;const has=new Set();for(const q of Q)if(M.alone(pick)?q.course===M.alone(pick):!pick.c.length||pick.c.includes(q.course))for(const k of srcsOf(q))has.add(k);srcSel=srcSel.filter(k=>k[0]==='-'&&isT(k)?has.has(k.slice(1))&&srcSel.includes(halfOf(k)):has.has(k))}
function srcList(){
  const n=new Map();for(const q of Q)if(M.passes(q,pick,'',null))for(const k of srcsOf(q))if(k)n.set(k,(n.get(k)||0)+1);for(const k of srcSel)if((CFG.firms||k[0]!=='-')&&!n.has(k)){n.set(k,0);if(!CFG.firms&&isT(k)&&!n.has(halfOf(k)))n.set(halfOf(k),0)}
  const top=KEY?TOPS:[TRIALS,...Object.keys(GRP2)],T=k=>!CFG.firms&&isT(k),rank=k=>HNAME[k]?top.indexOf(TRIALS)+1+HALF.indexOf(k)/2:(top.indexOf(k)+1)||99,ql=findQ.trim().toLowerCase(),hit=t=>!ql||t.toLowerCase().includes(ql);
  const box=(k,l,c,on,sub)=>row('data-src',k,esc(l),c,on===true,sub).replace('mx-opt','mx-opt mx-one').replace('<input',on==='some'?'<input data-mixed="1"':'<input');
  return[...n].filter(x=>!T(x[0])||HNAME[x[0]]).sort((x,y)=>rank(x[0])-rank(y[0])||y[1]-x[1]||x[0].localeCompare(y[0])).map(([k,c])=>{
    if(!T(k))return hit(k)?box(k,k,c,srcSel.includes(k)):'';
    const full=srcSel.includes(k),name=x=>x.slice(k.length+1),pos=x=>(OWN.indexOf(name(x))+1)||(THEN.indexOf(name(x))+1)*10||(name(x)==='Other papers'?99:90),all=[...n.keys()].filter(x=>x.startsWith(k+'|')).sort((x,y)=>pos(x)-pos(y)||name(x).localeCompare(name(y))),on=x=>full?!srcSel.includes('-'+x):srcSel.includes(x),cnt=all.filter(on).length;
    const th=hit(HNAME[k]),op=ql?!th:openT.has(k),five=all.filter(x=>pos(x)<9),show=!op?[]:ql?all.filter(x=>hit(name(x))):moreT.has(k)||!five.length?all:five;if(ql&&!th&&!show.length)return'';
    return`<div class="mx-trow">${box(k,HNAME[k],c,full&&cnt===all.length?true:cnt?'some':full)}${exp('data-xs',k,op,HNAME[k])}</div>`+show.map(x=>box(x,name(x),n.get(x),on(x),true)).join('')+(op&&!ql&&show.length<all.length?`<button type="button" class="mx-smore" data-xsm="${esc(k)}">Show more</button>`:'')}).join('')||'<p class="mx-none">No '+(CFG.firms?'firms':'sources')+' match.</p>'}
function srcPop(){
  const w=CFG.firms?'firms':'sources';
  return popover('f',CFG.firms?'Firm':'Source',`<div class="mx-find"><input type="search" id="mxFind" value="${esc(findQ)}" placeholder="Search ${w}" aria-label="Search ${w}" autocomplete="off"></div><div class="mx-srcl" role="group" aria-label="${CFG.firms?'Firms':'Sources'}">${srcList()}</div>`,
    `<button type="button" class="btn small" id="mxFAll"${srcSel.length?'':' disabled'}>All ${w}</button>`);
}
const ticks=kept(sig,()=>run(()=>{let all=0,ticked=0;for(const q of Q)if(srcPass(q)&&inPick(q,'',null)){all++;if(done(q.id))ticked++}return[all,ticked]}));
function progressHtml(){
  const[all,ticked]=ticks();
  const r=all?ticked/all:0;
  return `<div class="mx-prog"><div class="mx-bar" role="progressbar" aria-label="Ticked off in this selection" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="${ticked}"><span style="transform:scaleX(${r.toFixed(4)})"></span></div>`+
    `<span class="mx-prog-l">${ticked} of ${all} ticked off</span></div>`;
}
const EMPTY='<div class="mx-empty mx-hello">'+
  '<p class="mx-hello-h">Ready when you are</p><p class="mx-hello-m">'+(CFG.empty?'Choose the topics you study, then tap <b>Start</b>.':'Tap <b>Start</b> for a question.')+'</p><p class="mx-hello-d">Choose '+(CFG.hello||'a course, topics and levels')+', then <b>Generate</b>.<span class="mx-keys-i"> Or press <kbd>Enter</kbd>.</span></p></div>';
/* Tick all: the whole set at once, for one done on paper. It is one step for Undo (below), which holds only the ticks it made */
function tickAll(){commit();const ids=set.map(q=>q.id).filter(i=>!done(i));if(!ids.length)return;for(const i of ids)setMark(i,1,true);set=[];keepSet();commit();const l=steps[steps.length-1];if(l)l.all=ids.length;redraw();const u=$('mxAllU');if(u)u.focus({preventScroll:true});if(self.announce)announce(ids.length+' questions ticked off.')}
function untickAll(){while(steps.length){const a=steps[steps.length-1].all;step(true);if(a)return}}
const allGone=()=>{const l=steps[steps.length-1];return l&&l.all?`<div class="mx-empty mx-alld"><p>${l.all} ticked off</p><button type="button" class="btn" id="mxAllU">Undo</button></div>`:''};
const tl=(l,n)=>phone.matches?n?l+' '+n:l:l+' ('+n+')';
const marked=kept(sig,()=>[Q.filter(q=>flagged(q.id)&&!gone(q)),Q.filter(q=>done(q.id)&&!gone(q))]);
let drawn=false; // this subject is on screen already (its first drawing isn't animated)
// the questions on screen stay as they are when only the choices above them are drawn again (keep): nothing is typeset or measured twice
let listK='';const lKey=()=>tab==='pick'&&set.length?JSON.stringify([set.map(q=>q.id+mark(q.id)+(q.down?'x':'')+(q.oos?'o':'')+'.'+q.level+q.course+q.topic+q.subtopic),group]):'';
function render(keep){
  if(!root||!Q)return;
  const lk=lKey(),old=keep===true&&lk&&lk===listK&&!enter&&!root.querySelector('.mx-type')?root.querySelector('.mx-list'):null;listK=lk;
  const[fl,dn]=marked();
  const tabs=[['pick','Practice'],['flag',tl('Flagged',fl.length)],['done',tl('Ticked off',dn.length)]].concat(CFG.theory?[['theory','Theory']]:[]);
  cur=-1;srcCheck();const v0=view(),r0=drawn&&v0?v0.getBoundingClientRect():null;
  root.classList.toggle('mx-nosrc',!showSrc);
  root.innerHTML=(CFG.guide?'<header class="mx-head"><h2 class="sr">'+CFG.name+'</h2></header>':'<header class="mx-head"><h2 class="sr">'+(CFG.name||'Maths')+' questions</h2><div class="mx-tabs" role="tablist">'+tabs.map(([k,l])=>`<button type="button" role="tab" class="mx-tab${tab===k||k==='theory'&&SHELF[tab]?' on':''}" data-tab="${k}" aria-selected="${tab===k}">${l}</button>`).join('')+'</div></header>')+
    '<div class="mx-pane'+(fade?' mx-fade':'')+'">'+
    (tab==='pick'?pickHtml()+(set.length?old?groupBar(set)+'<div class="mx-list"></div>':listHtml(set,''):allGone()||EMPTY):tab==='theory'?theoryHtml():SHELF[tab]?kindBar()+'<div id="mxShelf"></div>':tab==='flag'?listHtml(fl,'Nothing flagged yet. Flag a question to keep it here.'):topicsDone(dn)+listHtml(dn.slice().sort((a,b)=>SET.mq[b.id][1]-SET.mq[a.id][1]).slice(0,shownDone),'Nothing ticked off yet. Tick a question once you’ve done it, and it won’t come up again.')+(dn.length>shownDone?'<p class="mx-moreb"><button type="button" class="btn" id="mxMoreDone">Show more</button></p>':''))+'</div>';
  fade=false;
  root.querySelectorAll('input[data-mixed]').forEach(i=>{i.indeterminate=true});
  document.body.classList.toggle('mx-sheet',!!open||fo&&tab==='pick'&&phone.matches);
  if(SHELF[tab])shelf();
  let moved=false;if(old)root.querySelector('.mx-list').replaceWith(old);else{typeset(root);sizeFigures(root);moved=layout();wideMaths(root)}syncHash();drawn=true;
  if(CFG.sols&&!saving()){const ids=[...root.querySelectorAll('[data-sol]')].slice(0,20).map(d=>d.dataset.sol);if(ids.length)whenIdle(()=>sols(ids).catch(()=>{}))}
  const st=moved&&r0&&stretch(r0);if(enter){enter=false;if(!st)fadeIn()}
}
// an open list ends above the bottom of the screen, so its buttons are always there
function popFit(){const p=$('mxPop');if(!p||phone.matches)return;const b=p.querySelector('.mx-pop-body');b.style.maxHeight='';p.style.left='';const out=p.getBoundingClientRect().right-document.documentElement.clientWidth+12;if(out>0)p.style.left=-out+'px';const over=p.getBoundingClientRect().bottom-innerHeight+12;if(over>0)b.style.maxHeight=Math.max(170,b.offsetHeight-over)+'px'}
addEventListener('resize',()=>{if(open)popFit()});
// draw again, keeping focus and the list's scroll where they were
function redraw(){
  savePick();
  const a=document.activeElement,sel=a&&a.closest&&root.contains(a)?(a.id?'#'+CSS.escape(a.id):['data-ll','data-mm','data-wx','data-tt','data-ss','data-x','data-xm','data-src','data-xs'].filter(k=>a.hasAttribute(k)).map(k=>`[${k}="${CSS.escape(a.getAttribute(k))}"]`)[0]):null;
  const body=root.querySelector('.mx-pop-body'),st=body?body.scrollTop:0,y=scrollY;
  render(true);
  popFit();const b2=root.querySelector('.mx-pop-body');if(b2)b2.scrollTop=st;scrollTo(0,y);
  const f=sel&&root.querySelector(sel);if(f)f.focus();
}
/* ---------- how wide the page of questions is (never on phones). One width for the whole set, always one column and always centred: the
   bar at the top, the long questions and the short ones all share it. Each question asks for the width it reads best at (a short one
   the normal width, a long one or a wide table more), and the set gets the average, each counted by how much of the page it is ---------- */
const NARROW=700,WIDEST=980,TALL=560,MAXW=1560;
const view=()=>root&&root.closest('.view');
const roomFor=()=>{if(phone.matches)return 0;const m=$('main'),s=getComputedStyle(m),w=Math.min(MAXW,m.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight));return w>=900?w:0};
const words=el=>{let n=0;for(const c of el.childNodes)if(c.nodeName!=='DETAILS')n+=c.textContent.length;return n};
const flatHtml=b=>b.innerHTML;
// the width this question would like, measured at the normal one
function wants(b){
  const h=b.offsetHeight,host=b.querySelector(':scope>.eq')||b;let w=words(host)>500?NARROW*Math.min(1.4,Math.max(1,Math.sqrt(h/TALL))):NARROW;
  for(const t of b.querySelectorAll('table'))if(!t.closest('details'))w=Math.max(w,t.scrollWidth+4);
  for(const x of b.querySelectorAll('.eq-v')){const o=x.style.width;x.style.width='max-content';w=Math.max(w,x.offsetWidth);x.style.width=o}
  return[Math.max(NARROW,Math.min(WIDEST,w)),Math.max(120,h)]}
// true when the page's width changed
function layout(){
  const v=view();if(!v)return false;const was=v.offsetWidth,W=roomFor();if(tab==='theory'||SHELF[tab]||CFG.lesson){v.classList.remove('mx-one');v.classList.toggle('wide',!!SHELF[tab]);v.classList.toggle('mx-shelf',!!SHELF[tab]);return false}v.classList.remove('mx-shelf');v.classList.remove('wide');v.classList.toggle('mx-one',!!W);if(!W)return Math.abs(v.offsetWidth-was)>2;
  v.style.setProperty('--qw',NARROW+'px');let a=0,n=0;for(const c of root.querySelectorAll('.mx-list .mx-q')){const b=c.querySelector(':scope>.mx-body');if(!b)continue;const[w,h]=wants(b);a+=w*h;n+=h}
  v.style.setProperty('--qw',Math.round(Math.min(W,n?a/n:NARROW+60)/10)*10+'px');return Math.abs(v.offsetWidth-was)>2;
}
/* an open lesson on a wide screen: one column of a length that is easy to read, with the list of what's in the lesson beside it. Only what
   needs more room than the words (a wide table, a big drawing, an experiment) takes it */
function lessonCols(d){
  const b=d.querySelector(':scope>.mx-body');b.querySelectorAll(':scope>.mx-span').forEach(x=>x.classList.remove('mx-span'));
  const W=d.open&&!CFG.lesson?roomFor():0,toc=d.querySelector('.th-toc'),on=W>820&&b.childNodes.length>0;d.classList.toggle('mx-lw',on);d.classList.toggle('mx-lt',on&&!!toc);
  if(toc&&on&&toc.parentElement===b){if(!toc.querySelector('.th-toc-in')){const w=document.createElement('div');w.className='th-toc-in';w.append(...toc.childNodes);toc.append(w)}d.append(toc);toc.style.top=b.offsetTop+'px'}else if(toc&&!on&&toc.parentElement===d)b.prepend(toc);
  if(!on)return;const p=[...b.children].find(x=>x.matches('p')&&x.offsetWidth>200),col=p?p.clientWidth:720;
  const wide=x=>x.matches('table')?x.scrollWidth>col+2:x.matches('.mq-c')?x.scrollWidth>x.clientWidth+2||x.firstElementChild&&x.firstElementChild.querySelectorAll('tr:first-child>td').length>3:x.matches('.mq-img,figure')?[...x.querySelectorAll('img')].some(i=>(parseFloat(i.style.width)||i.naturalWidth)>col*1.05):false;
  [...b.children].filter(wide).forEach(x=>x.classList.add('mx-span'));
}
function lessonWide(d){
  if(CFG.lesson||!TH)return;const v=view();if(!v)return;const a=v.getBoundingClientRect(),y=d.getBoundingClientRect().top,on=!!roomFor()&&!!root.querySelector('.mx-les[open]'),was=v.classList.contains('wide');
  v.classList.toggle('wide',on);lessonCols(d);const dy=d.getBoundingClientRect().top-y;if(d.open&&Math.abs(dy)>1)scrollBy(0,dy);
  if(on===was||still()||!fine||!root.animate)return;const z=v.getBoundingClientRect(),dx=a.left-z.left,dr=z.right-a.right,o={duration:340,easing:'cubic-bezier(.2,.7,.2,1)'},t=root.querySelector('.mx-theory');if(!t||Math.abs(dx)<2&&Math.abs(dr)<2)return;
  const cut=Math.max(0,dx),cr=Math.max(0,dr);t.animate([{clipPath:`inset(-20px ${cr}px -20px ${cut}px round 14px)`},{clipPath:'inset(-20px -20px -20px -20px round 14px)'}],o);
  [v.querySelector('.phead'),...root.querySelectorAll('.mx-head .mx-tab')].forEach(e=>e&&e.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],o));if(d.open)d.querySelector('.mx-body').animate([{opacity:0},{opacity:0,offset:.35},{opacity:1}],{...o,duration:380});
}
// the window changed, or a font came late: set the long ones again
function relayout(){if(!root||!Q)return;if(tab==='theory'&&!CFG.lesson){const d=root.querySelector('.mx-les[open]');if(d){const v=view();v.classList.toggle('wide',!!roomFor());lessonCols(d);wideMaths(d)}return}layout();wideMaths(root)}
/* from the normal width to the wide one and back (computers only): a panel stretches from the old width to the new one while the
   words, already set in their new lines, fade in on it; the title, tabs and choices slide to their new place. Transforms, opacity
   and one small clip only, so nothing is laid out again on the way */
function stretch(a){
  if(still()||!fine||!root.animate)return false;const v=view(),z=v.getBoundingClientRect(),dx=a.left-z.left,dr=z.right-a.right;if(Math.abs(dx)<2&&Math.abs(dr)<2)return false;
  const o={duration:320,easing:'cubic-bezier(.2,.7,.2,1)'},slide=el=>el&&el.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],o);
  slide(v.querySelector('.phead'));root.querySelectorAll('.mx-chips,.mx-pick,.mx-prog,.mx-groupbar,.mx-head .mx-tab,.mx-gen>*').forEach(slide);
  root.querySelectorAll('.mx-head .mx-tabs,.mx-gen').forEach(el=>el.animate([{clipPath:`inset(-40px ${Math.max(0,dr)}px -40px ${Math.max(0,dx)}px round 18px)`},{clipPath:'inset(-40px -40px -40px -40px round 18px)'}],o));
  const l=root.querySelector('.mx-list');if(!l)return true;
  const p=document.createElement('div');p.className='mx-stretch';p.setAttribute('aria-hidden','true');p.style.height=Math.min(l.offsetHeight,innerHeight)+'px';l.prepend(p);
  p.animate([{transform:`translateX(${dx}px) scaleX(${a.width/z.width})`,opacity:1},{transform:'none',opacity:1,offset:.75},{transform:'none',opacity:0}],{...o,duration:420}).finished.finally(()=>p.remove());
  l.querySelectorAll('.mx-q,.mx-grph').forEach(q=>q.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],{...o,duration:340}));return true;
}
/* maths never scrolls sideways. A formula wider than its column is scaled down to fit (to 0.7 at least); one that would
   need more is re-set so it can break at its top-level relations and operators (KaTeX breaks inline maths there), then
   scaled if a piece is still too wide. Measured after typesetting, and again when the width changes. */
const FIT_MIN=.7;
function texOf(k){const a=k.querySelector('annotation[encoding="application/x-tex"]');return a?a.textContent:null}
// the width that content can use inside a box (clientWidth less its padding)
function cw(el){const s=getComputedStyle(el);return el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)}
function scaleTo(k,c){
  const kh=k.querySelector&&k.querySelector('.katex-html'),w=Math.max(k.scrollWidth,k.getBoundingClientRect().width,kh?kh.scrollWidth:0,kh?kh.getBoundingClientRect().width:0);if(w<=c+1)return true;
  const h=k.getBoundingClientRect().height,wr=document.createElement('span');
  // a box of the scaled size holds it (on a line of its own), so the column's layout never sees the full width
  wr.className='mx-fitw';k.before(wr);wr.appendChild(k);
  const body=wr.closest('.mx-body')||wr.parentElement,br=body.getBoundingClientRect(),bs=getComputedStyle(body);
  const avail=Math.min(c,br.right-parseFloat(bs.paddingRight)-wr.getBoundingClientRect().left),s=Math.max(.3,avail/w);
  wr.style.width=(w*s)+'px';wr.style.height=(h*s)+'px';
  k.classList.add('mx-fit');k.style.width=w+'px';k.style.transform='scale('+s+')';
  return s>=FIT_MIN;
}
function unfit(k){const wr=k.parentElement;k.classList.remove('mx-fit');k.style.width=k.style.transform=k.style.maxWidth='';if(wr&&wr.classList.contains('mx-fitw'))wr.replaceWith(k)}
function wideMaths(el,own){
  const skip=()=>false;
  el.querySelectorAll('.mx-body .mx-fit').forEach(k=>skip(k)||unfit(k));
  el.querySelectorAll('.mx-body .mx-wrap,.mx-body .mx-own').forEach(k=>skip(k)||k.classList.remove('mx-wrap','mx-own'));
  el.querySelectorAll('.mx-body .mx-brk').forEach(b=>{if(b._orig&&!skip(b)){b.replaceWith(b._orig)}});
  // tables can't break: a wide one is scaled to the column (on a phone one that would be too small to read keeps its size: its cells wrap, then it slides sideways; so do those added to the theory for the new syllabus)
  el.querySelectorAll('.mx-body table').forEach(tb=>{const box=tb.parentElement;if(!box||skip(tb)||own&&tb.closest('.mx-u')._full||tb.closest('.mq-new,#root-chem .mx-les,#root-bio .mx-les'))return;tb.classList.remove('mx-tsc');tb.style.maxWidth='none';const c=cw(box),w=tb.getBoundingClientRect().width;if(w>c+1&&c/w<.8){tb.style.maxWidth='';tb.classList.add('mx-tsc');tb.tabIndex=0}else if(w>c+1)scaleTo(tb,c);else tb.style.maxWidth=''});
  el.querySelectorAll('.mx-body .katex').forEach(k=>{
    if(k.closest('.mx-brk,table')||skip(k))return;
    const disp=k.closest('.katex-display'),box=disp||k.closest('li,p,td,.mx-u,.mx-body');if(!box)return;
    const c=cw(box);if(!c)return;
    if(!disp){ // inline: one that runs past the column's edge may break (at its relations), or is scaled
      const br=box.getBoundingClientRect(),kr=k.getBoundingClientRect();if(kr.right<=br.right+1)return;
      k.classList.add('mx-wrap');if(k.getBoundingClientRect().right<=br.right+1)return;
      // still past the edge: one unbreakable piece. Kept whole on a line of its own, scaled if wider than the column
      k.classList.remove('mx-wrap');k.classList.add('mx-own');scaleTo(k,c);return}
    const w=k.scrollWidth;if(w<=c+1)return;
    if(w*FIT_MIN<=c){scaleTo(k,c);return}
    // too wide to scale: set again so it can break, then scale any piece still too wide
    const tex=texOf(k);if(!tex||!self.katex){scaleTo(k,c);return}
    const b=document.createElement('div');b.className='mx-brk mx-brk-d';b._orig=disp;
    try{katex.render(tex,b,{displayMode:false,macros:Object.assign({},MACROS),throwOnError:false,strict:'ignore'})}catch(_){scaleTo(k,c);return}
    disp.replaceWith(b);pieces(b,cw(b));
  });
}
// the unbreakable pieces of a broken formula (KaTeX's .base boxes) that are still wider than the column are scaled
function pieces(k,c){k.querySelectorAll('.katex-html>.base').forEach(p=>{if(p.getBoundingClientRect().width>c+1)scaleTo(p,c)})}
if(!self.__mxFitR){self.__mxFitR=1;
  // a font that arrives later (KaTeX loads its fonts as glyphs need them) changes widths: fit again
  if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{const r=document.querySelector('.qb-root:not([hidden])');if(r)requestAnimationFrame(()=>r._fit?r._fit():wideMaths(r))});
  let rt=0,lw=innerWidth;addEventListener('resize',()=>{if(innerWidth===lw)return;lw=innerWidth;clearTimeout(rt);rt=setTimeout(()=>{const r=document.querySelector('.qb-root:not([hidden])');if(r)r._fit?r._fit():wideMaths(r)},150)},{passive:true})}
// rows of fractions one under the other get some air between them
const airy=s=>/\\begin\{(aligned|alignedat|align\*?|cases|array|gathered|gather\*?|split)\}/.test(s)&&/\\(d?frac|int|sum)/.test(s)?s.replace(/\\\\(?!\s*(\[|\\end|$))/g,'\\\\[6pt]'):s;
function typeset(el){
  if(!self.renderMathInElement)return;
  try{renderMathInElement(el,{delimiters:[{left:'\\[',right:'\\]',display:true},{left:'$',right:'$',display:false}],macros:Object.assign({},MACROS),throwOnError:false,strict:'ignore',preProcess:airy,ignoredClasses:['mx-pick','mx-gen']})}catch(_){}
}
function close(back){if(!open)return;const k=open;open=null;query='';redraw();if(back!==false){const b=$('mxB'+k);if(b)b.focus()}}

function onClick(e){
  const t=e.target.closest('button');if(!t||!root.contains(t))return;
  if(t.dataset.tab){if(t.dataset.tab!==tab)fade=!still();tab=t.dataset.tab;open=null;tip=false;render();return}
  if(t.dataset.lpr!=null){lessonPrint(t.closest('.mx-les'));return}
  if(t.dataset.tk){tab=t.dataset.tk;render();return}
  if(t.dataset.tm!=null){const to=t.dataset.tm,was=thMod;if(to)thY=scrollY;thMod=to;render();if(to){const b=root.querySelector('.mx-th-back');if(b){b.focus({preventScroll:true});b.scrollIntoView({block:'start'})}}else{scrollTo(0,thY);const b=[...root.querySelectorAll('.mx-th-idx [data-tm]')].find(b=>b.dataset.tm===was);if(b)b.focus({preventScroll:true})}return}
  if(t.dataset.td){thMod='';thDoc=t.dataset.td;try{localStorage.setItem('hscqb.doc'+KEY,thDoc)}catch(_){}render();return}
  if(t.dataset.tch){const all=CFG.topicChips.map(g=>HSC[0]+'|'+g.t),k=t.dataset.tch,cur=pick.t?pick.t.slice():all.slice(),on=cur.includes(k);
    const nt=on?cur.filter(x=>x!==k):all.filter(x=>cur.includes(x)||x===k);pick.t=nt.length===all.length?null:nt;pick.s=pick.s.filter(x=>nt.includes(x.split('|').slice(0,2).join('|')));redraw();return}
  if(t.dataset.grp){const g=CFG.chips.find(x=>x.k===t.dataset.grp),all=allCourses(),eff=pick.none?[]:pick.c.length?pick.c.slice():all.slice(),on=!pick.none&&grpOn(g,eff)==='true';
    let nc=on?eff.filter(c=>!g.c.includes(c)):[...new Set(eff.concat(g.c))];if(!nc.length||!on&&!nc.length){noneOf();redraw();return}nc=all.filter(c=>nc.includes(c));const part=!pick.none&&SC&&pick.t&&!on&&g.k!=='ws'?M.explicit(pick,tree()).concat([...M.tree(Q,{c:g.c},1).keys()]):null;anyOf();M.setCourses(pick,nc.length===all.length?[]:nc);
    if(part){pick.t=[...new Set(part)];pick.s=pick.s.filter(k=>!g.c.includes(k.split('|')[0]));M.tidy(pick,tree())}redraw();return}
  if(t.dataset.chip){const c=t.dataset.chip,A=allCourses(),had=pick.none?[]:M.alone(pick)?[]:pick.c.length?pick.c:A;
    if(!M.ALONE.includes(c)&&had.length===1&&had[0]===c){noneOf();redraw();return}
    if(pick.none){anyOf();M.setCourses(pick,A.length===1?[]:[c]);redraw();return}
    if(M.ALONE.includes(c))M.setCourses(pick,M.alone(pick)===c?[]:[c]);
    else{const nc=M.alone(pick)?[c]:toggleIn(pick.c,allCourses(),c);M.setCourses(pick,nc)}
    redraw();return}
  const thb=e.target.closest&&e.target.closest('.mx-th-jump [data-th]');if(thb){e.preventDefault();const m=$('mxTh'+thb.dataset.th);if(m)m.scrollIntoView({block:'start',behavior:still()?'auto':'smooth'});return}
  if(t.id==='mxSrc'){showSrc=!showSrc;try{localStorage.setItem(SRC,showSrc?'1':'0')}catch(_){}root.classList.toggle('mx-nosrc',!showSrc);t.setAttribute('aria-pressed',String(showSrc));return}
  if(t.dataset.group){group=t.dataset.group;try{localStorage.setItem(GRP,group)}catch(_){}redraw();return}
  if(t.dataset.set!=null){if(t.dataset.set!==at)setGo(t.dataset.set);else close();return}
  if(t.id==='mxSNew'){setNew();return}if(t.id==='mxSDel'){setDel();return}
  if(t.id==='mxBs'){if(open==='s'){close();return}open='s';sEd=false;redraw();const f=$(at?'mxS_'+at:'mxS0');if(f)f.focus({preventScroll:true});return}
  if(t.id==='mxSEd'){sEd=true;redraw();const f=$('mxSName');if(f&&!matchMedia('(pointer:coarse)').matches){f.focus({preventScroll:true});f.select()}return}
  if(t.id==='mxInfo'){setTip(!tip);return}
  if(t.id==='mxLAll'){pick.l=[];redraw();return}
  if(/^mxB[tlf]$/.test(t.id)){const k=t.id.slice(3);if(open===k){close();return}open=k;query=findQ='';redraw();
    // with a finger the search box isn't focused: that would open the keyboard over the list
    const f=!matchMedia('(pointer:coarse)').matches&&root.querySelector('#mxSearch,#mxFind')||root.querySelector('.mx-pop input:not([type=search])');if(f)f.focus({preventScroll:true});return}
  if(t.dataset.xs){const k=t.dataset.xs;openT.has(k)?openT.delete(k):openT.add(k);redraw();return}
  if(t.dataset.xsm){moreT.add(t.dataset.xsm);redraw();return}
  if(t.id==='mxFAll'){srcSel=[];srcKeep();redraw();return}
  if(t.id==='mxDone'){close();return}
  if(t.id==='mxAll'){delete pick.none;pick.t=null;pick.s=[];pick.y=null;
    if(!M.alone(pick)){const all=allCourses(),own=l=>l.filter(c=>c!=='old'&&c!=='ws'),c=own(pick.c.length?pick.c:all),x=c.length?c:own(all);if(x.length)pick.c=x.length<all.length?x:[]}redraw();return}
  if(t.id==='mxClr'){pick.t=[];pick.s=[];pick.y=null;if(SC){pick.c=(pick.c.length?pick.c:allCourses()).filter(c=>c!=='ws');if(!pick.c.length)pick.c=SC.y12.slice()}redraw();return}
  if(t.dataset.xm){openMod=openMod===t.dataset.xm?'':t.dataset.xm;redraw();return}
  if(t.dataset.x){const k=t.dataset.x;if(expanded.has(k))expanded.delete(k);else expanded.add(k);redraw();return}
  if(t.id==='mxMinus'||t.id==='mxPlus'){howMany(pick.n+(t.id==='mxPlus'?1:-1));return}
  if(t.id==='mxPickT'){fo=true;open='t';redraw();return}
  if(t.id==='mxF'){fo=!fo;redraw();const x=$('mxFx');if(fo&&x)x.focus();return}
  if(t.id==='mxFx'){shut();return}
  if(t.id==='mxGo'){press(t,gen);return}if(t.id==='mxUndo'||t.id==='mxRedo'){step(t.id==='mxUndo');return}
  if(t.id==='mxTickA'){tickAll();return}if(t.id==='mxAllU'){untickAll();return}
  if(t.id==='mxPrint'){lazyScript('js/print.js').then(()=>printSet(set,{title:(CFG.name||'Mathematics'),typeset,sizeFigures,wideMaths,sols,pics,source:q=>(sourceLine(q)||'').replace(/<[^>]+>/g,'')})).catch(()=>print());return}
  if(t.id==='mxMoreDone'){shownDone+=20;redraw();return}
  const card=t.closest('.mx-q');if(!card)return;const id=card.dataset.id;
  if(t.classList.contains('mx-try')){tryIt(id);return}
  if(t.classList.contains('mx-rep')){const q=byId.get(id);if(q)lazyScript('js/report.js?v='+self.QBV).then(()=>openReport({id:q.dup||q.id,sub:V,level:q.level,levels:CFG.marks?null:LVS.map(lvName),oos:!!q.oos,topic:q.inv?null:M.subKey(q),topics:()=>topicList(q.course),full:el=>{el.innerHTML='<div class="mx-body">'+pics(q.body)+'</div>'+(sourceLine(q)?'<p class="mx-src">'+sourceLine(q)+'</p>':'')+'<p class="mx-cat">'+catLine(q)+'</p>';typeset(el);sizeFigures(el);wideMaths(el)}})).catch(()=>toast('Couldn’t open that. Check your connection'));return}
  if(t.classList.contains('mx-link')){shareLink(id);return}
  if(card.classList.contains('mx-out'))return; // already on its way out
  if(t.classList.contains('mx-done')||t.classList.contains('mx-flag'))pop(t);
  if(t.classList.contains('mx-done')){setMark(id,1,!done(id));card.classList.toggle('done',done(id));t.setAttribute('aria-pressed',String(done(id)));refreshTabs();
    // ticked off while practising: it leaves the list
    if(done(id)&&tab==='pick'){set=set.filter(q=>q.id!==id);keepSet();if(set.length<2&&$('mxTickA'))$('mxTickA').remove();if(!set.length&&nextOn()){card.classList.add('mx-out');setTimeout(()=>{if(!set.length)gen(true)},still()?0:200)}else leave(card)}}
  if(t.classList.contains('mx-flag')){setMark(id,2,!flagged(id));card.classList.toggle('flag',flagged(id));t.setAttribute('aria-pressed',String(flagged(id)));refreshTabs()}
}
// checkboxes in the dropdowns ([] = all for courses and levels; never none)
function toggleIn(list,all,v){const cur=list.length?list.slice():all.slice(),i=cur.indexOf(v);if(i>=0)cur.splice(i,1);else cur.push(v);return !cur.length?list:cur.length===all.length?[]:cur}
function onChange(e){
  const i=e.target;
  if(i.type!=='checkbox')return;if(i.dataset.src!=null){srcToggle(i.dataset.src);srcKeep();redraw();return}if(pick.none&&!i.dataset.ll)delete pick.none;
  if(i.dataset.ll){pick.l=toggleIn(pick.l,LVS,+i.dataset.ll)}
  else if(i.dataset.mm)M.toggleModule(pick,tree(),i.dataset.mm);
  else if(i.dataset.wx==='y')pick.y=sci().y?0:1;
  else if(i.dataset.wx){const all=allCourses(),e=pick.c.length?pick.c.slice():all.slice(),nc=e.includes('ws')?e.filter(c=>c!=='ws'):e.concat('ws');if(nc.length)pick.c=nc.length===all.length?[]:nc}
  else if(i.dataset.tt)M.toggleTopic(pick,tree(),i.dataset.tt);
  else if(i.dataset.ss)M.toggleSub(pick,tree(),i.dataset.ss);
  else return;
  redraw();
}
// the topic search: filters the tree as you type
function onInput(e){
  if(e.target.id==='mxFind'){findQ=e.target.value;const l=root.querySelector('.mx-srcl');if(l){l.innerHTML=srcList();l.querySelectorAll('input[data-mixed]').forEach(x=>{x.indeterminate=true})}return}
  if(e.target.id==='mxSName'){const n=e.target.value.trim();if(n&&at){putSet(at,{n,...packed()});const b=root.querySelector('#mxBt span');if(b)b.textContent=topicsB()}return}
  if(e.target.id!=='mxSearch')return;
  query=e.target.value;const pos=e.target.selectionStart;
  const body=root.querySelector('.mx-pop-body'),tree=root.querySelector('.mx-tree');if(!tree)return;
  const tmp=document.createElement('div');tmp.innerHTML=topicPop();tree.replaceWith(tmp.querySelector('.mx-tree'));
  root.querySelectorAll('input[data-mixed]').forEach(x=>{x.indeterminate=true});
  if(body)body.scrollTop=0;const s=$('mxSearch');if(s&&document.activeElement!==s){s.focus();s.setSelectionRange(pos,pos)}
}
function refreshTabs(){
  const[f,d]=marked(),n={flag:f.length,done:d.length};
  root.querySelectorAll('.mx-tab').forEach(b=>{if(b.dataset.tab==='flag')b.textContent=tl('Flagged',n.flag);if(b.dataset.tab==='done')b.textContent=tl('Ticked off',n.done)});
  const pr=root.querySelector('.mx-prog');if(pr){const d=document.createElement('div');d.innerHTML=progressHtml();const nw=d.firstChild,bar=pr.querySelector('.mx-bar span');
    // the bar slides to its new length (only its transform changes)
    pr.querySelector('.mx-prog-l').textContent=nw.querySelector('.mx-prog-l').textContent;if(bar)bar.style.transform=nw.querySelector('.mx-bar span').style.transform;pr.querySelector('.mx-bar').setAttribute('aria-valuenow',nw.querySelector('.mx-bar').getAttribute('aria-valuenow'))}
}

function setTip(v){tip=v;const b=$('mxInfo'),s=$('mxTip');if(b)b.setAttribute('aria-expanded',String(v));if(s)s.hidden=!v}
/* keys on the Maths page: Enter generates; the up and down arrows move between questions; Space ticks off and F flags the current one
   (none while typing in a field, with a modifier, or with a dropdown open) */
function onKey(e){
  if(document.body.classList.contains('nokeys')||['setm','cmdk','subp'].some(x=>$(x)&&!$(x).hidden))return;
  {const k=e.key.toLowerCase(),x=e.target,c=(e.ctrlKey||e.metaKey)&&!e.altKey;if(c&&(k==='z'||k==='y'&&!e.shiftKey)){ // in a box being typed in, the browser's own undo
    if(typeof SET==='undefined'||SET.view!==V||!root||!Q||x&&(x.isContentEditable||/^(TEXTAREA|SELECT)$/.test(x.tagName)||x.tagName==='INPUT'&&!/^(checkbox|radio|button)$/.test(x.type))||document.querySelector('dialog[open],.mx-type,.modal:not([hidden])')||self.MathsPad&&MathsPad.isOpen()||!['pick','flag','done'].includes(tab))return;
    e.preventDefault();step(k==='z'&&!e.shiftKey);return}}
  if(typeof SET==='undefined'||SET.view!==V||!root||!Q||open||e.altKey)return;if(e.ctrlKey||e.metaKey)return;
  const el=e.target;if(el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))return;
  if(document.querySelector('dialog[open],.modal:not([hidden])')||(self.MathsPad&&MathsPad.isOpen()))return; // a dialog is open
  const k=e.key.toLowerCase(),go=k==='arrowdown'||k==='s'?1:k==='arrowup'||k==='w'?-1:0,tick=k===' '&&!e.shiftKey,qs=[...root.querySelectorAll('.mx-list .mx-q')];
  // Space and Enter press a button reached with Tab, as anywhere; one that was only clicked gives them up
  if(tick||k==='enter'){const b=el&&el.closest&&el.closest('button,a,summary,[role=button]');if(b&&b.matches(':focus-visible')||e.defaultPrevented)return;if(b&&(tick?qs.length:tab==='pick'))b.blur()}
  if(k==='enter'&&tab==='pick'){const b=$('mxGo');if(b&&!b.disabled){e.preventDefault();if(!e.repeat)b.click()}return}
  if(!qs.length||!go&&!tick&&k!=='f'||e.defaultPrevented)return;
  if(cur<0||cur>=qs.length||!qs[cur].isConnected){const top=qs.findIndex(q=>q.getBoundingClientRect().bottom>80);cur=top<0?0:top;if(go){focusQ(qs,cur);e.preventDefault();return}}
  if(go){e.preventDefault();cur=Math.max(0,Math.min(qs.length-1,cur+go));focusQ(qs,cur);return}
  e.preventDefault();if(e.repeat)return;const b=qs[cur].querySelector(tick?'.mx-done':'.mx-flag');if(b)b.click()
}
function focusQ(qs,i){const q=qs[i];if(!q)return;qs.forEach(x=>x.classList.toggle('mx-cur',x===q));q.tabIndex=-1;q.focus({preventScroll:true});q.scrollIntoView({block:'start',behavior:still()?'auto':'smooth'})}

// the try-it pad (js/maths/pad.js, loaded on first use): the question on top, a page to work on below
// a question as one line of plain text (for the search results)
// the same search through a guide's lessons: it opens the lesson
function findIn(s,max){
  const ws=s.toLowerCase().split(/\s+/).filter(Boolean),out=[];if(!TH||!ws.length)return null;
  TH.forEach((l,i)=>{const t=l._t||(l._t=(l.title+' \u00b7 '+l.html.replace(/<div class="mu-ix"[\s\S]*$/,'').replace(/<[^>]+>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&')).replace(/\s+/g,' ')),low=t.toLowerCase();
    if(ws.every(w=>low.includes(w))){const k=Math.max(0,low.indexOf(ws[0])-40);out.push([l.title.toLowerCase().includes(ws[0])?0:1,{id:'l'+i,text:l.title+': '+(k?'…':'')+t.slice(k,k+130),src:l.module}])}});
  out.sort((a,b)=>a[0]-b[0]);return{n:out.length,list:out.slice(0,max||12).map(x=>x[1])}}
const TEXCH={pi:'π',theta:'θ',alpha:'α',beta:'β',gamma:'γ',lambda:'λ',mu:'μ',omega:'ω',sigma:'σ',phi:'φ',Delta:'Δ',le:'≤',leq:'≤',ge:'≥',geq:'≥',ne:'≠',neq:'≠',times:'×',cdot:'·',pm:'±',infty:'∞',int:'∫',sum:'Σ',sqrt:'√',in:'∈',to:'→',rightarrow:'→',circ:'°',angle:'∠',triangle:'△',dots:'…',ldots:'…',cdots:'…'};
function plainTex(h){
  return h.replace(/<[^>]+>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\\begin\{[^}]*\}(\{[^}]*\})?|\\end\{[^}]*\}/g,' ').replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,(m,a,b)=>(a.length>2?'('+a+')':a)+'/'+(b.length>2?'('+b+')':b))
    .replace(/\\([a-zA-Z]+)/g,(m,w)=>TEXCH[w]||(/^(sin|cos|tan|sec|cosec|cot|ln|log|arg|Arg|lim|cis)$/.test(w)?w:'')).replace(/\\[^a-zA-Z]/g,' ').replace(/[{}$]/g,'').replace(/\s+/g,' ').trim()}
const noOrig=h=>h.replace(/<details class="mx-sol eq-orig"[\s\S]*?<\/details>/g,'');
const hasInk=id=>{try{return !!localStorage.getItem('essayRecall2.mathsInk.'+id)}catch(_){return false}};
function tryIt(id){const q=byId.get(id);if(!q)return;tried.add(id);if(CFG.typed&&fine){const b=root&&root.querySelector('.mx-q[data-id="'+id+'"] .mx-body');typeIt(q,noOrig(b?flatHtml(b):pics(q.body)));return}padIt(q)}
// the pad's question area: a long one gets a longer line than usual, so more of it shows at once
function padWide(qb,pane,w){
  const W=Math.min(w||WIDEST,WIDEST,pane.clientWidth-48);if(W<900||phone.matches)return 0;sizeFigures(qb);if(!w&&(qb.offsetHeight<pane.clientHeight*1.25||words(qb.querySelector(':scope>.eq')||qb)<700))return 0;qb.style.maxWidth=W+'px';return W}
function padIt(q){const id=q.id;tried.add(id);
  const b=root&&root.querySelector('.mx-q[data-id="'+id+'"] .mx-body');
  // the next question in the set, and this one's solution, without leaving the pad
  const card=b&&b.closest('.mx-q'),all=card?[...root.querySelectorAll('.mx-q')]:[],nx=all[all.indexOf(card)+1],
    fill=(el,h)=>{el.innerHTML='<h3>Solution</h3>'+(pics(h)||'<p>No solution for this one.</p>');typeset(el);sizeFigures(el);wideMaths(el)},
    sol=q.sol?el=>{fill(el,q.sol);return Promise.resolve()}:q.s?el=>{el.innerHTML=waitLines('the solution');return sols([q.id]).then(S=>fill(el,S[q.id]))}:null;
  lazyScript('js/maths/pad.js').then(()=>{MathsPad.open(q,noOrig(b?flatHtml(b):pics(q.body)),{text:CFG.typed,wide:padWide,sol,shut:APP._inked,next:nx?()=>padIt(byId.get(nx.dataset.id)):null});const d=CFG.typed&&document.querySelector('.mx-pad-done');if(d)d.before(QBTimer.el())}).catch(e=>{if(self.toast)toast('Couldn’t open the pad (offline?)')})}
const APP={_inked:id=>{const b=root&&root.querySelector('.mx-q[data-id="'+id+'"] .mx-try');if(!b)return;b.classList.toggle('inked',hasInk(id));const c=b.closest('.mx-q'),r=c.getBoundingClientRect();if(r.bottom<80||r.top>innerHeight-80)c.scrollIntoView({block:'start',behavior:'auto'})},
  show(el){
    root=el;drawn=false;el._fit=relayout;
    if(!root._mx){root._mx=1;root.addEventListener('click',e=>{commit();onClick(e);if(!e.target.closest('#mxUndo,#mxRedo'))commit()});root.addEventListener('toggle',lessonOpen,true);root.addEventListener('change',e=>{onChange(e);commit()});root.addEventListener('input',onInput);
      root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='mxSName'){e.preventDefault();close();commit();return}if(e.key==='Escape'&&tip){e.stopPropagation();setTip(false);const b=$('mxInfo');if(b)b.focus();return}if(e.key==='Escape'&&open){e.stopPropagation();close()}});
      document.addEventListener('keydown',onKey);
      document.addEventListener('pointerdown',e=>{if(tip&&!e.target.closest('.mx-infow'))setTip(false)},true);
      addEventListener('route',()=>{if(SET.view!==V||tab!=='pick')unremind();if(SET.view===V&&Q){open=null;fromHash();render()}});
      phone.addEventListener('change',()=>{if(SET.view===V&&Q){fo=false;open=null;render()}});
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fo&&!open&&SET.view===V)shut()});
      document.addEventListener('pointerdown',e=>{if(fo&&!open&&SET.view===V&&root&&!e.target.closest('.mx-filt,.mx-gen')){fo=false;const s=$('mxFilt'),b=$('mxF');if(s)s.hidden=true;if(b)b.setAttribute('aria-expanded','false');document.body.classList.remove('mx-sheet')}},true);
      // a picture that didn't arrive (a tunnel) is asked for again when the connection is back
      addEventListener('online',()=>{if(root)root.querySelectorAll('.mx-list img').forEach(i=>{if(i.complete&&!i.naturalWidth&&i.getAttribute('src'))i.src=i.getAttribute('src')})});
      // ticks that came from another device; a choice made in Settings
      addEventListener('marks',()=>{if(SET.view===V&&Q&&!open){if(tab==='pick')refreshTabs();else render()}});
      addEventListener('prefs',()=>{try{showSrc=localStorage.getItem(SRC)!=='0'}catch(_){}if(SET.view===V&&Q&&!open)render()});
      // a click outside the open dropdown closes it
      // (only the popover goes, nothing is redrawn, so the tap still lands where it was aimed)
      document.addEventListener('pointerdown',e=>{if(!open||!root||e.target.closest('.mx-dd'))return;const b=$('mxB'+open);open=null;query='';
        const p=$('mxPop');if(p)p.remove();if(b)b.setAttribute('aria-expanded','false');document.body.classList.remove('mx-sheet')},true)}
    if(Q){fromHash();render();return}
    // a theory page is shown as soon as its lessons are here; the questions, a much larger file, only fill in the numbers on the tabs
    let early=null;if(CFG.theory&&!CFG.guide&&/\/theory$/.test(Route.hash()))Promise.all([theory(),lazyStyle(KX+'katex.min.css'),lazyScript([KX+'katex.min.js',KX+'auto-render.min.js'])]).then(()=>{if(Q||SET.view!==V||!/\/theory$/.test(Route.hash()))return;tab='theory';Q=[];try{render()}finally{Q=null}early=root.querySelector('.mx-theory')}).catch(()=>{});
    bank().then(()=>{if(SET.view!==V)return;if(early&&early.isConnected){if(tab==='theory')refreshTabs();else render()}else{fromHash();render()}warm(0)}).catch(e=>{root.innerHTML='<p class="mx-empty">'+esc(e.message||'Couldn’t load the questions.')+'</p>'});
  },
  /* the search in Jump to: every word must appear in the question, its source or its topic; whole phrases first */
  search(s,max){
    if(CFG.guide)return findIn(s,max);if(!Q)return[];const plain=x=>x.toLowerCase().replace(/[‘’]/g,"'"),ws=plain(s).split(/\s+/).filter(Boolean),out=[],ph=plain(s).trim();if(!ws.length)return[];
    for(const q of Q){const t=q._t||(q._t=plain([q.body.replace(/<[^>]+>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim(),q.source||'',q.ref||'',q.topic||'',q.subtopic||'',q.name||'',(q.firms||[]).join(' ')].join(' \u00b7 ')));
      if(ws.every(w=>t.includes(w)))out.push([t.includes(ph)?0:1,q])}
    out.sort((a,b)=>a[0]-b[0]);
    return{n:out.length,list:out.slice(0,max||12).map(([,q])=>({id:q.id,text:plainTex(noOrig(q.body)).slice(0,150),src:[srcName(q),q.ref].filter(Boolean).join(', ')}))}},
  openLesson(i){const d=root&&root.querySelectorAll('.mx-les')[i];if(!d)return false;d.open=true;setTimeout(()=>d.scrollIntoView({block:'start',behavior:still()?'auto':'smooth'}),60);return d},get lessons(){return TH},
  // tests
  _draw:draw,_pool:()=>pool(),get questions(){return Q},LEVELS,MACROS,
  _set(ids){set=ids.map(i=>byId.get(i)).filter(Boolean);tab='pick';open=null;render()}
};
/* phones and tablets: the next set is drawn while this one is being read, and its pictures fetched, so the next tap works at once
   and in a tunnel. Dropped if the choices change or one of its questions is ticked off meanwhile */
let ahead=null;const aKey=()=>JSON.stringify([pick,srcSel]);
// how many questions a set has: by the buttons, the arrow keys, or typed (1 to 50)
function howMany(n){pick.n=Math.max(1,Math.min(50,Math.round(n)||pick.n||1));savePick();const i=$('mxN');if(!i)return;i.value=pick.n;$('mxMinus').disabled=pick.n<=1;$('mxPlus').disabled=pick.n>=50}
document.addEventListener('focusin',e=>{if(e.target.id==='mxN')e.target.select()});
document.addEventListener('pointerup',e=>{if(e.target.id==='mxN'){e.preventDefault();e.target.select()}});
document.addEventListener('focusout',e=>{if(e.target.id==='mxN'&&root&&root.contains(e.target)){howMany(+e.target.value);commit()}});
document.addEventListener('input',e=>{const i=e.target;if(i.id!=='mxN')return;i.value=i.value.replace(/\D/g,'');if(+i.value>50)i.value=50;if(+i.value){pick.n=+i.value;savePick();$('mxMinus').disabled=pick.n<=1;$('mxPlus').disabled=pick.n>=50}});
document.addEventListener('keydown',e=>{const i=e.target;if(i.id!=='mxN'||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();howMany((+i.value||pick.n)+(e.key==='ArrowUp'?1:-1));i.select()}else if(e.key==='Enter'){e.preventDefault();i.blur()}});
/* undo and redo (Ctrl Z, Ctrl Shift Z or Ctrl Y, or the two buttons): a new set, a tick, a flag, and every choice of course, topic, level,
   source and number, one step at a time. A step holds how things stood before and after, and the marks it changed. commit() is called
   once something has been done, and keeps a step if anything differs. Kept while the page is open */
let steps=[],undone=[],base=null,marksNow=[],undoing=false;
const standing=()=>({p:JSON.stringify(pick),src:srcSel.slice(),set:set.map(q=>q.id),g:at,G:Object.fromEntries(sets)}),alike=(a,b)=>a.p===b.p&&a.g===b.g&&JSON.stringify(a.G)===JSON.stringify(b.G)&&a.src.join('\n')===b.src.join('\n')&&a.set.join()===b.set.join();
const noted=(id,bit,from,to)=>{if(!undoing&&from!==to)marksNow.push([id,bit,from,to])};
function commit(join){if(!Q||undoing)return;const now=standing();if(!base){base=now;marksNow=[];return}if(alike(base,now)&&!marksNow.length)return;
  const l=steps[steps.length-1],count=x=>x.replace(/"n":\d+/,''),onlyN=!marksNow.length&&base.p!==now.p&&count(base.p)===count(now.p)&&alike({...base,p:''},{...now,p:''});
  if(l&&(join||onlyN&&l.n)&&!undone.length){l.b=now;l.m.push(...marksNow)}else{steps.push({a:base,b:now,m:marksNow,n:onlyN,tab});if(steps.length>200)steps.shift()}
  undone=[];base=now;marksNow=[];undoBtns()}
function step(back){commit();const s=(back?steps:undone).pop();if(!s)return;(back?undone:steps).push(s);const to=back?s.a:s.b,was=standing();
  undoing=true;try{for(const[id,bit,from,v]of back?s.m.slice().reverse():s.m)setMark(id,bit,back?from:v)}finally{undoing=false}
  if(SETON){const fr=back?s.b:s.a;for(const k of new Set([...Object.keys(to.G),...Object.keys(fr.G)]))if(to.G[k]!==fr.G[k])putSet(k,to.G[k]?JSON.parse(to.G[k]):null);at=sets.has(to.g)?to.g:'';atKeep()}
  const old=JSON.stringify(pick.l);pick=M.load(JSON.parse(to.p));for(const k of['nat','v','y','none']){const v=JSON.parse(to.p)[k];if(v===undefined)delete pick[k];else pick[k]=v}
  srcSel=to.src.slice();srcKeep();set=to.set.map(i=>byId.get(i)).filter(q=>q&&!gone(q));keepSet();savePick();base=standing();
  const moved=was.set.join()!==to.set.join(),grew=to.set.find(i=>!was.set.includes(i));if(moved||was.p!==to.p)tab='pick';else tab=s.tab;
  if(moved){open=null;fo=false;enter=true;preload(set).then(()=>{render();const c=grew&&root.querySelector('.mx-list .mx-q[data-id="'+grew+'"]')||null;if(c)c.scrollIntoView({block:'nearest',behavior:still()?'auto':'smooth'})})}else redraw();
  if(self.announce)announce(back?'Undone.':'Redone.')}
const undoAttr=n=>n?'':phone.matches?' hidden':' disabled';
const undoHtml=()=>`<span class="mx-undo"><button type="button" class="mx-printb" id="mxUndo" aria-label="Undo" title="Undo (Ctrl Z)"${undoAttr(steps.length)}><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back"/></svg></button><button type="button" class="mx-printb" id="mxRedo" aria-label="Redo" title="Redo (Ctrl Shift Z)"${undoAttr(undone.length)}><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-redo"/></svg></button></span>`;
function undoBtns(){for(const[id,n]of[['mxUndo',steps.length],['mxRedo',undone.length]]){const b=root&&root.querySelector('#'+id);if(b){b.hidden=phone.matches&&!n;b.disabled=!n}}}
/* a new set while a question opened in Try it was not ticked off: a banner says so, once for each, and can tick it. The new set comes anyway */
const tried=new Set();let remT=0;
function unremind(){clearTimeout(remT);const e=$('mxRem');if(e)e.remove()}
function remind(ids){unremind();if(!ids.length)return;ids.forEach(i=>tried.delete(i));const n=ids.length,e=document.createElement('div');e.id='mxRem';e.className='mx-rem';e.setAttribute('role','status');
  e.innerHTML='<p>You haven’t ticked off '+(n>1?'the last '+n+' questions you tried':'the last question you tried')+'</p><button type="button" class="btn small">Tick '+(n>1?'them':'it')+' off</button>';
  e.querySelector('button').onclick=()=>{unremind();commit();for(const i of ids)if(!done(i))setMark(i,1,true);const was=set.length;set=set.filter(q=>!done(q.id));if(set.length!==was)keepSet();commit();if(root&&SET.view===V)redraw();if(self.announce)announce('Ticked off.')};
  document.body.append(e);const go=()=>{remT=setTimeout(()=>e.matches(':hover,:focus-within')?go():unremind(),8000)};go()}
function gen(join){commit();remind(set.filter(q=>tried.has(q.id)&&!done(q.id)&&!gone(q)).map(q=>q.id));open=null;fo=false;set=nextSet();saw(set);keepSet();commit(join===true);if(self.QBStats)QBStats.event('generate-'+V);enter=true;preload(set).then(()=>{render();
    const f=root.querySelector('.mx-q');if(f)f.scrollIntoView({block:'start',behavior:still()?'auto':'smooth'});
    if(self.announce)announce(set.length+' question'+(set.length===1?'':'s')+' generated.');lookAhead()})}
// Settings, Practice: with sets of 1 question, a tick brings up the next one (until every question picked is ticked off)
const nextOn=()=>{try{return pick.n===1&&localStorage.getItem('hscqb.nextq')==='1'}catch(_){return false}};
function nextSet(){const a=ahead;ahead=null;return a&&a.k===aKey()&&!a.s.some(q=>done(q.id))&&!a.s.some(q=>set.includes(q)&&pool().length>set.length)?a.s:draw(pick.n)}
// the short names the "seen" list goes by, made a few at a time while nothing is happening, so the first Start needn't make them all
function warm(i){whenIdle(()=>{const e=Math.min(Q.length,i+1500);for(;i<e;i++)tag(Q[i]);if(i<Q.length)warm(i)})}
function lookAhead(){if(fine||saving())return;whenIdle(()=>{ahead={k:aKey(),s:draw(pick.n)};if(CFG.sols&&pick.n<=5)sols(ahead.s.filter(q=>q.s).map(q=>q.id)).catch(()=>{});if(pick.n<=5)for(const m of ahead.s.map(q=>pics(q.body.split('<details')[0])).join('').matchAll(/<img src="([^"]+)"/g))new Image().src=m[1]})}
function shut(){fo=false;open=null;redraw();const f=$('mxF');if(f)f.focus()}
/* figures: on computers the new set's pictures load during a short pause (at most 2.5 s, with the button's own
   transition); on touch screens they load one at a time, in order, after the questions show */
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
function preload(list){
  const srcs=[...new Set(list.flatMap(q=>[...pics(q.body.replace(/<details[\s\S]*?<\/details>/g,'')).matchAll(/<img src="([^"]+)"/g)].map(m=>m[1])))];
  if(!srcs.length)return Promise.resolve();
  if(!fine){setTimeout(()=>{const imgs=[...root.querySelectorAll('.mx-list img')].filter(i=>!i.closest('.eq-orig'));imgs.forEach(i=>{i.loading='eager';i.dataset.s=i.src;i.removeAttribute('src')});
    const next=k=>{const i=imgs[k];if(!i)return;i.onload=i.onerror=()=>next(k+1);i.src=i.dataset.s};next(0)},0);return Promise.resolve()}
  root.classList.add('mx-busy');
  return Promise.race([Promise.all(srcs.map(u=>new Promise(r=>{const i=new Image();i.onload=i.onerror=r;i.src=u}))),new Promise(r=>setTimeout(r,2500))]).then(()=>root.classList.remove('mx-busy'));
}
/* theory, lesson by lesson: a lesson's text is drawn when it's opened */
let thDoc=(()=>{try{return localStorage.getItem('hscqb.doc'+KEY)||''}catch(_){return''}})();
// notes, essays, class notes: the last two are read in a panel of their own (js/shelf.js)
function kindBar(){const K=[['theory','Notes'],['essays','Essays'],['library','Class notes']].filter(([k])=>k==='theory'||TH&&TH.some(l=>l.part===k));return!CFG.shelf||K.length<2?'':'<div class="mx-th-kind" role="group" aria-label="What to read">'+K.map(([k,l])=>`<button type="button" data-tk="${k}" aria-pressed="${k===tab}">${l}</button>`).join('')+'</div>'}
function shelf(){
  if(!TH){theory().then(()=>{if(SHELF[tab])render()}).catch(()=>{});return}
  const box=$('mxShelf'),kind=tab;if(!box)return;lazyScript('js/shelf.js?v='+self.QBV).then(()=>{if(!box.isConnected)return;Shelf.mount(box,{kind,print:docPrint,subject:CFG.name||'',key:'hscqb.shelf.'+V+'.'+kind,items:TH.filter(l=>l.part===kind),load:l=>l.html?Promise.resolve(l.html):loadSols(CFG.dir+'library-sol',[l.ref]).then(S=>l.html=S[l.ref]||'<p>This one is missing.</p>'),
    show:(b,h)=>{b.innerHTML=pics(h);typeset(b);sizeFigures(b);wideMaths(b.parentElement)}})}).catch(()=>{box.innerHTML='<p class="mx-empty">Couldn’t load it. Check your connection.</p>'})}
/* History's topics, under the syllabus's own headings (each starts at the topic named): one is chosen, then only its lessons are shown */
let thMod='',thY=0;
const PARTS={Ancient:{'Cities of Vesuvius':'Core study','New Kingdom Egypt society to the death of Amenhotep III':'Ancient societies','Egypt – Hatshepsut':'Personalities in their times','New Kingdom Egypt to the Death of Thutmose IV':'Historical periods'},
  Modern:{'Power and Authority in the Modern World 1919–1946':'Core study','Australia 1918–1949':'National studies','Conflict in Indochina 1954–1979':'Peace and conflict','Pro-democracy Movement in Burma 1945–2010':'Change in the modern world'},
  Extension:{'What is history?':'Constructing history','Case study: Cleopatra VII':'Case studies','History project':'History project'}};
function topicIndex(mods){let h='',open=false;for(const m of mods){const g=PARTS[thDoc][m.name];if(g||!open){h+=(open?'</div></section>':'')+'<section><h3>'+esc(g||'Topics')+'</h3><div>';open=true}h+=`<button type="button" data-tm="${esc(m.name)}"><span>${esc(m.name.replace(/^Case study: /,''))}</span><small>${m.ls.length} lessons</small></button>`}return'<nav class="mx-th-idx" aria-label="Topics">'+h+(open?'</div></section>':'')+'</nav>'}
const clean=t=>t.replace(/^M\d+\s*[^:]*:\s*Lesson\s*\d+\s*:?\s*/,'').replace(/^Booklet\s*\d+:\s*/,'');
/* a lesson on paper, or the topic it is in (js/print.js) */
function docPrint(o){lazyScript('js/print.js?v='+self.QBV).then(()=>printDoc(o,{typeset,sizeFigures,wideMaths,pics,after:CFG.printLesson})).catch(()=>{if(self.toast)toast('Couldn’t open printing. Check your connection')})}
function lessonPrint(d){
  const i=+d.dataset.l.replace(/\D/g,''),L=TH[i],one=(l,f)=>({title:clean(l.title),fills:f,html:()=>l.html?Promise.resolve(l.html):loadSols(CFG.dir+'theory-sol',[l.ref]).then(S=>{if(!S[l.ref])throw new Error('missing');return l.html=S[l.ref]})});
  const f=[...d.querySelectorAll('.mq-fill')].map(x=>x.value),all=TH.filter(l=>!l.part&&l.module===L.module&&l.doc===L.doc),mod=L.module.replace(/^Case study: /,'');
  docPrint({subject:CFG.guide?'Music':CFG.name||'',scopes:[{label:'This lesson',title:clean(L.title),items:[one(L,f)]}].concat(all.length>1?[{label:'Whole topic',title:mod,items:all.map(l=>one(l,l===L?f:null))}]:[])});
}
function theoryHtml(){
  if(!TH){theory().then(()=>{if(tab==='theory')render()}).catch(()=>{});return waitLines('the theory')}
  // History: Ancient, Modern and Extension each have a document of their own (Music's lessons have a doc too, of another kind)
  const D3=['Ancient','Modern','Extension'],docs=TH.some(l=>D3.includes(l.doc))?D3:[];if(docs.length&&!docs.includes(thDoc))thDoc=docs[0];
  const mods=[];for(let i=0;i<TH.length;i++){const l=TH[i];if(l.part||docs.length&&l.doc!==thDoc)continue;let m=mods[mods.length-1];if(!m||m.name!==l.module)mods.push(m={name:l.module,ls:[]});m.ls.push(i)}
  const allMods=mods.slice(),chosen=docs.length?mods.find(m=>m.name===thMod):null;if(docs.length)mods.splice(0,mods.length,...(chosen?[chosen]:[]));
  const KIND={homework:'Homework',exam:'Exam prep',booklet:'Booklet'};
  const head=n=>{const g=TH.find(l=>l.module===n&&l.k&&!l.part);if(g)return{k:g.k,t:n,s:g.short,d:g.line,c:g.scene};const x=/^Module (\d+):\s*(.*)$/.exec(n);return x?{k:'Module '+x[1],t:x[2],s:'M'+x[1]}:{k:'Investigations',t:n.replace(/\s*\/.*$/,''),s:'WS'}};
  return '<div class="mx-theory">'+kindBar()+(docs.length?'<div class="mx-th-docs" role="group" aria-label="Course">'+docs.map(d=>`<button type="button" data-td="${d}" aria-pressed="${d===thDoc}">${d==='Extension'?'History Extension':d+' History'}<small>${(n=>n?n+(n===1?' lesson':' lessons'):'Not written yet')(TH.filter(l=>!l.part&&l.doc===d).length)}</small></button>`).join('')+'</div>':'')+(docs.length&&!allMods.length?'<p class="mx-empty">The Extension notes aren’t written yet. There are class notes to read in the meantime.</p>':'')+(docs.length?chosen?'<button type="button" class="mx-th-back" data-tm="">All topics</button>':topicIndex(allMods):'<nav class="mx-th-jump" aria-label="Modules">'+mods.map((m,j)=>`<button type="button" data-th="${j}">${esc(head(m.name).s)}${CFG.guide||head(m.name).s===head(m.name).t||head(m.name).t.startsWith(head(m.name).s)?'':'<span>'+esc(head(m.name).t)+'</span>'}</button>`).join('')+'</nav>')+
    mods.map((m,j)=>{const hd=head(m.name);return `<section class="mx-th-mod" id="mxTh${j}"${hd.c?' data-scene="'+hd.c+'"':''}><header><p>${esc(hd.k)}</p><h3>${esc(hd.t)}</h3>${hd.d?'<em>'+esc(hd.d)+'</em>':''}<span>${m.ls.length} ${m.ls.length===1?'part':'parts'}</span></header>`+
      m.ls.map(i=>{const l=TH[i],n=l.kind==='exam'?'★':l.kind==='booklet'?(/Booklet\s*(\d+)/.exec(l.title)||[])[1]||'·':l.lesson!=null?l.lesson:'·';
        return `<details class="mx-les" data-l="${CFG.lp||CFG.guide||''}${i}"><summary><span class="mx-les-n">${n}</span><span class="mx-les-t">${esc(clean(l.title))}</span>${KIND[l.kind]?`<span class="mx-les-k">${KIND[l.kind]}</span>`:''}<svg class="mx-les-c" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></summary><button type="button" class="mx-lpr" data-lpr aria-label="Print or save this lesson as a PDF" title="Print or save as PDF"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-print"/></svg></button><div class="mx-body"></div></details>`}).join('')+'</section>'}).join('')+'</div>';
}
function lessonOpen(e){const d=e.target;if(d.classList&&d.classList.contains('mx-sol')&&d.open){if(d.dataset.sol){const b=d.querySelector('.mx-body');if(!b.childNodes.length){b.innerHTML=waitLines('the solution');sols([d.dataset.sol]).then(S=>{b.innerHTML=pics(S[d.dataset.sol])||'<p>No solution for this one.</p>';typeset(b);sizeFigures(b);wideMaths(b)}).catch(()=>{b.innerHTML='';d.open=false;if(self.toast)toast('Couldn’t load the solution. Check your connection')})}return}sizeFigures(d);wideMaths(d);return}if(!d.classList||!d.classList.contains('mx-les'))return;const b=d.querySelector('.mx-body');if(!d.open||b.childNodes.length){lessonWide(d);return}const L=TH[+d.dataset.l.replace(/\D/g,'')],fill=()=>{b.innerHTML=pics(L.html);if(CFG.lesson){CFG.lesson(b);return}typeset(b);sizeFigures(b);lessonWide(d);wideMaths(b);setTimeout(()=>{if(d.open&&d.isConnected)lessonCols(d)},900)};
  // a lesson whose text isn't in the list (tools/theory-split.cjs) is fetched when it is opened; once one has been read, the rest are saved for reading offline
  if(!L.html&&L.ref){b.innerHTML=waitLines('the lesson');loadSols(CFG.dir+'theory-sol',[L.ref]).then(S=>{L.html=S[L.ref]||'<p>This one is missing.</p>';if(d.isConnected){fill();d.dispatchEvent(new Event('lesson'));if(!saving())whenIdle(()=>keepSols(CFG.dir+'theory-sol'))}}).catch(()=>{b.innerHTML='';d.open=false;if(self.toast)toast('Couldn’t load the lesson. Check your connection')});return}
  fill()}
/* the typed answer (English, on computers): the question on the left, the writing on the right; kept per question */
function typeIt(q,html){
  const k='hscqb.typed.'+q.id,el=document.createElement('div');let v='',at=null;try{v=localStorage.getItem(k)||'';at=localStorage.getItem('hscqb.padq')}catch(_){} // at: where Settings puts the question
  el.className='mx-type'+(at==='top'?' qtop':'')+(at!=='side'&&q.topic==='Extended response'&&q.subtopic!=='The Craft of Writing'?' essay':''); // essays (not Module C): the question across the topel.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Type your answer');
  el.innerHTML='<div class="mx-type-bar"><b>'+esc((srcName(q)||'')+(q.ref?' · '+q.ref:''))+'</b><button type="button" class="mx-pad-b mx-back-in" data-t="back" hidden>Bring text back</button><span class="mx-tm-slot"></span><button type="button" class="mx-pad-b" data-t="hand">Handwrite instead</button><button type="button" class="mx-pad-b mx-pad-done" data-t="done">Done</button></div>'+
    '<div class="mx-type-cols"><div class="mx-type-q mx-body"><button type="button" class="mx-pop-out" data-t="pop" title="Open the text in its own window"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4.5h6v6M19.5 4.5l-8 8M17 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1H10"/></svg>Pop out</button>'+html+'</div><div class="mx-type-a"><textarea spellcheck="true" placeholder="Write your answer…" aria-label="Your answer"></textarea><span class="mx-type-wc" aria-live="off"></span></div></div>';
  el.querySelector('.mx-tm-slot').replaceWith(QBTimer.el());document.body.appendChild(el);document.body.classList.add('mx-padding');
  const ta=el.querySelector('textarea'),wc=el.querySelector('.mx-type-wc'),cnt=()=>{const n=(ta.value.match(/\S+/g)||[]).length;wc.textContent=n+' word'+(n===1?'':'s')};
  ta.value=v;cnt();setTimeout(()=>ta.focus(),30);let t=0;
  const keep=()=>{clearTimeout(t);t=0;try{if((localStorage.getItem(k)||'')!==ta.value)ta.value?localStorage.setItem(k,ta.value):localStorage.removeItem(k)}catch(_){}};
  ta.addEventListener('input',()=>{cnt();clearTimeout(t);t=setTimeout(keep,300)});
  // a sync, or another tab, changed this answer: show it, with the cursor kept where it was
  const flush=()=>{if(t)keep()},fresh=e=>{if(t||!(k in e.detail))return;const n=e.detail[k]||'',o=ta.value;if(n===o)return;let i=0;while(i<o.length&&o[i]===n[i])i++;const at=x=>x<=i?x:Math.max(i,x+n.length-o.length),a=at(ta.selectionStart),z=at(ta.selectionEnd),y=ta.scrollTop;ta.value=n;ta.setSelectionRange(a,z);ta.scrollTop=y;cnt()};
  addEventListener('syncflush',flush);addEventListener('synced',fresh);
  let pop=null,watch=0;
  const dock=()=>{clearInterval(watch);if(pop&&pop.close&&!pop.closed)pop.close();if(pop&&pop.remove)pop.remove();pop=null;el.classList.remove('popped');el.querySelector('.mx-back-in').hidden=true};
  const popOut=()=>{const w=window.open('','qbstim','popup,width=640,height=860');if(!w){floatOut();return}
    pop=w;const d=w.document,base=document.baseURI;d.open();d.write('<!doctype html><html class="'+document.documentElement.className+'"><head><meta charset="utf-8"><title>'+esc((srcName(q)||'Question')+(q.ref?' · '+q.ref:''))+'</title><base href="'+base+'"><link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="css/maths.css"><link rel="stylesheet" href="'+KX+'katex.min.css"></head><body class="mx-popwin"><div class="mx-type-q mx-body">'+el.querySelector('.mx-type-q').innerHTML.replace(/<button[^>]*class="mx-pop-out"[\s\S]*?<\/button>/,'')+'</div></body></html>');d.close();
    el.classList.add('popped');el.querySelector('.mx-back-in').hidden=false;clearInterval(watch);watch=setInterval(()=>{if(!pop||pop.closed)dock()},400)};
  // pop-ups blocked: the text floats in the page instead, dragged by its bar and resized from its corner
  const floatOut=()=>{const f=document.createElement('div');f.className='mx-float';f.setAttribute('role','dialog');f.setAttribute('aria-label','The question text');
    f.innerHTML='<div class="mx-float-bar"><span>'+esc(srcName(q)||'Question')+'</span><button type="button" class="mx-tm-x" aria-label="Put the text back">×</button></div><div class="mx-type-q mx-body">'+el.querySelector('.mx-type-q').innerHTML.replace(/<button[^>]*class="mx-pop-out"[\s\S]*?<\/button>/,'')+'</div>';
    el.appendChild(f);pop=f;el.classList.add('popped');el.querySelector('.mx-back-in').hidden=false;
    f.querySelector('.mx-tm-x').onclick=dock;const bar=f.querySelector('.mx-float-bar');let sx,sy,ox,oy;
    bar.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;bar.setPointerCapture(e.pointerId);const r=f.getBoundingClientRect();sx=e.clientX;sy=e.clientY;ox=r.left;oy=r.top});
    bar.addEventListener('pointermove',e=>{if(sx==null)return;f.style.left=Math.max(0,Math.min(innerWidth-80,ox+e.clientX-sx))+'px';f.style.top=Math.max(0,Math.min(innerHeight-40,oy+e.clientY-sy))+'px';f.style.right='auto'});
    bar.addEventListener('pointerup',()=>{sx=null})};
  const close=()=>{dock();keep();removeEventListener('syncflush',flush);removeEventListener('synced',fresh);el.remove();document.body.classList.remove('mx-padding');const c=root&&root.querySelector('.mx-q[data-id="'+q.id+'"] .mx-try');if(c){c.classList.toggle('inked',!!ta.value||hasInk(q.id));c.focus()}};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;if(b.dataset.t==='pop'){popOut();return}if(b.dataset.t==='back'){dock();return}close();if(b.dataset.t==='hand')padIt(q)});
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}});
}
return APP};
