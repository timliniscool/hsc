/* HSC Question Bank · the shell: subjects, routes, the menu drawer, theme, Jump to (Ctrl K), toasts, liquid-glass light.
   The question engine (js/maths/*, from RecallHSC's Maths add-on) expects a few globals: SET, saveSettings, toast, announce. */
(function(){
const $=id=>document.getElementById(id),doc=document.documentElement,body=document.body;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches,reduce=doc.classList.contains('reduce');
/* no double-tap zoom anywhere: a second quick tap on something that isn't a control does nothing (two fingers still zoom) */
{let t=0,x=0,y=0;document.addEventListener('touchend',e=>{const p=e.changedTouches[0];if(e.touches.length||e.changedTouches.length>1){t=0;return}const n=e.timeStamp;if(n-t<350&&Math.hypot(p.clientX-x,p.clientY-y)<40&&e.cancelable&&!e.target.closest('a,button,input,textarea,select,label,summary,canvas,audio,video,iframe,[role],[tabindex="0"],[contenteditable]'))e.preventDefault();t=n;x=p.clientX;y=p.clientY},{passive:false})}
body.classList.toggle('fx-pc',fine);if(reduce||!fine)body.classList.add('reduce');self.RECALL_REDUCE=reduce||!fine; // phones and iPads: no motion at all (as RecallHSC)
const isDark=()=>doc.classList.contains('dark');
const syncDark=()=>{body.classList.toggle('dark',isDark());document.querySelector('meta[name=theme-color]').content=isDark()?'#131312':'#f4f9ff'};syncDark();

/* ---------- subjects: add one here (and its bank) to bring it to life. Their order: Mathematics, Physics, Chemistry, Biology,
   English, Music, Quant. guide: a subject that is only notes so far (its questions come with files: […] and no guide) ---------- */
const NAV={practice:['Questions','i-list'],essays:['Essays','i-pen'],library:['Class notes','i-notes'],theory:['Theory','i-english'],flagged:['Flagged','i-flag'],ticked:['Ticked off','i-check'],h3:['H3','i-star'],ib:['Integration Bee','i-int'],guides:['Guides','i-guide'],aural:['Aural','i-ear']};
// the module picker the sciences share
// a science paper: multiple choice, then questions of 1 to 9 marks. Where the marks aren't given apart, they are added up from the parts
const band=q=>{if(q.shape==='mc')return 1;let n=+q.marks||0;if(!n)for(const m of q.body.matchAll(/mq-mk">\[(\d+)(?: marks?)?\]/g))n+=+m[1];if(!n){const m=/\((\d+) marks?\)|\[(\d+) marks?\]/i.exec(q.body);if(m)n=+(m[1]||m[2])}return n?n<6?2:3:null};
const MODULES={levels:['','Multiple choice','Short response, 1–5 marks','Long response, 6 marks and over'],marks:true,band,order:['m1','m2','m3','m4','m5','m6','m7','m8','ws','old'],defaultC:['m5','m6','m7','m8','ws'],years:{y11:['m1','m2','m3','m4'],y12:['m5','m6','m7','m8']},
      short:{m1:'Mod 1',m2:'Mod 2',m3:'Mod 3',m4:'Mod 4',m5:'Mod 5',m6:'Mod 6',m7:'Mod 7',m8:'Mod 8',ws:'WS',old:'Former syllabus'},
      groups:[['Year 11',['m1','m2','m3','m4']],['Year 12',['m5','m6','m7','m8']],['Also',['ws','old']]],
      chips:[{k:'y11',l:'Y11',c:['m1','m2','m3','m4']},{k:'y12',l:'Y12',c:['m5','m6','m7','m8']},{k:'ws',l:'WS',c:['ws']},{k:'old',l:'Former syllabus',c:['old']}],
      label:c=>{const Y1=['m1','m2','m3','m4'],Y2=['m5','m6','m7','m8'],has=a=>a.every(x=>c.includes(x)),mods=c.filter(x=>/^m\d$/.test(x));
        if(has(Y1)&&has(Y2)&&c.includes('ws')&&c.includes('old'))return'All';
        const m=has(Y1)&&has(Y2)?['All modules']:has(Y1)&&mods.length===4?['Y11']:has(Y2)&&mods.length===4?['Y12']:mods.length?['Mod '+mods.map(x=>x[1]).join(', ')]:[];
        return m.concat(c.includes('ws')?['WS']:[],c.includes('old')?['Former syllabus']:[]).join(' + ')||'No modules'}};
// the four subjects added on 23 December that are up (tools/extra.json; tools/extra-recall.cjs takes them down)
const EXTRA=['legal','economics','business','history'];
const SUBJECTS=[
  {id:'maths',name:'Mathematics',icon:'i-maths',live:true,nav:['practice','flagged','ticked','h3','ib'],
    lede:n=>n+' questions from HSC papers, school trials and textbooks: Advanced, Extension 1 and Extension 2, with H3 and the Integration Bee. Choose topics and a difficulty, then generate a set.',cfg:{hash:'maths'}},
  {id:'physics',name:'Physics',icon:'i-physics',live:true,nav:['practice','theory','flagged','ticked'],
    lede:n=>n+' questions from HSC papers, trials and question banks, with marks and worked solutions, and theory lesson by lesson. Choose modules and topics, then generate a set.',
    cfg:{hash:'physics',key:'.phys2',name:'Physics',dir:'physics/',files:['bank-phys'],sols:'bank-phys-sol',theory:true,hello:'modules and dot points',courseTitle:'Modules',
      course:{m1:'Module 1: Kinematics',m2:'Module 2: Dynamics',m3:'Module 3: Waves and Thermodynamics',m4:'Module 4: Electricity and Magnetism',m5:'Module 5: Advanced Mechanics',m6:'Module 6: Electromagnetism',m7:'Module 7: The Nature of Light',m8:'Module 8: From the Universe to the Atom',ws:'Working Scientifically',old:'Former syllabus'},...MODULES}},
  {id:'chem',name:'Chemistry',icon:'i-chem',live:true,nav:['practice','theory','flagged','ticked'],
    lede:n=>n+' questions from HSC papers and trials, with marks and worked solutions, and notes dot point by dot point. Choose modules and topics, then generate a set.',
    cfg:{hash:'chem',key:'.chem',name:'Chemistry',dir:'chem/',files:['bank-chem'],sols:'bank-chem-sol',theory:true,lp:'ch',hello:'modules and dot points',courseTitle:'Modules',...MODULES,
      course:{m1:'Module 1: Properties and Structure of Matter',m2:'Module 2: Introduction to Quantitative Chemistry',m3:'Module 3: Reactive Chemistry',m4:'Module 4: Drivers of Reactions',m5:'Module 5: Equilibrium and Acid Reactions',m6:'Module 6: Acid/Base Reactions',m7:'Module 7: Organic Chemistry',m8:'Module 8: Applying Chemical Ideas',ws:'Working Scientifically',old:'Former syllabus'}}},
  {id:'bio',name:'Biology',icon:'i-bio',live:true,nav:['practice','theory','flagged','ticked'],
    lede:n=>n+' questions from HSC papers and trials, with marks and worked solutions, and notes dot point by dot point. Choose modules and topics, then generate a set.',
    cfg:{hash:'bio',key:'.bio',name:'Biology',dir:'bio/',files:['bank-bio'],sols:'bank-bio-sol',theory:true,lp:'bi',hello:'modules and dot points',courseTitle:'Modules',...MODULES,
      course:{m1:'Module 1: Cells as the Basis of Life',m2:'Module 2: Organisation of Living Things',m3:'Module 3: Biological Diversity',m4:'Module 4: Ecosystem Dynamics',m5:'Module 5: Heredity',m6:'Module 6: Genetic Change',m7:'Module 7: Infectious Disease',m8:'Module 8: Non-infectious Disease and Disorders',ws:'Working Scientifically',old:'Former syllabus'}}},
  {id:'english',name:'English',icon:'i-english',live:true,nav:['practice','flagged','ticked'],
    lede:n=>n+' short-answer and extended-response questions from HSC papers and trials, by module. Try one by typing beside it on a computer, or by hand on a tablet.',
    cfg:{hash:'english',key:'.eng',topicChips:[{l:'SAQ',t:'Short answer'},{l:'Extended response',t:'Extended response'}],name:'English',dir:'english/',files:['bank-eng'],typed:true,all:'All modules',hello:'short answer or extended response, and the module',
      order:['adv'],course:{adv:'English Advanced'},short:{adv:'English Advanced'}}},
  {id:'music',name:'Music',icon:'i-music',live:true,nav:['guides','aural'],h1:'Music guides',
    cfg:{hash:'music',key:'.music',name:'Music guides',dir:'music/',files:[],theory:true,guide:'mu',lesson:b=>self.MusicPage&&MusicPage.lesson(b),printLesson:s=>MusicPage.paper(s)}},
  {id:'quant',name:'Quant',icon:'i-quant',live:true,nav:['practice','flagged','ticked'],
    cfg:{hash:'quant',key:'.quant',name:'Quant',dir:'quant/',files:['bank-quant'],sols:'bank-quant-sol',hello:'topics and a difficulty',firms:true,levels:['','Basic','Easy','Medium','Hard'],
      order:['quant'],course:{quant:'Quant interview problems'},short:{quant:'Quant'}}},
  {id:'legal',name:'Legal Studies',icon:'i-legal',live:true,extra:true,nav:['practice','theory','flagged','ticked'],
    cfg:{hash:'legal',key:'.legal2',name:'Legal Studies',dir:'legal/',files:['bank-legal'],sols:'bank-legal-sol',theory:true,lp:'le',all:'All topics',hello:'your two options as well as Crime and Human Rights',courseTitle:'Topics',defaultC:['crime','hr'],levels:['','Multiple choice','Short response, 1–5 marks','Short response, 6–14 marks','Long response, 15 marks and over'],marks:true,nat:true,shelf:true,
      order:['crime','hr','cons','env','fam','ind','shel','work','wo','y11','old'],course:{crime:'Crime',hr:'Human Rights',cons:'Option: Consumers',env:'Option: Global environmental protection',fam:'Option: Family',ind:'Option: Indigenous peoples',shel:'Option: Shelter',work:'Option: Workplace',wo:'Option: World order',y11:'Year 11 course',old:'Former syllabus'},short:{crime:'Crime',hr:'Human Rights',cons:'Consumers',env:'Environment',fam:'Family',ind:'Indigenous peoples',shel:'Shelter',work:'Workplace',wo:'World order',y11:'Y11',old:'Former syllabus'}}},
  {id:'economics',name:'Economics',icon:'i-econ',live:true,extra:true,nav:['practice','theory','flagged','ticked'],
    cfg:{hash:'economics',key:'.econ2',name:'Economics',dir:'economics/',files:['bank-economics'],sols:'bank-economics-sol',theory:true,lp:'ec',all:'All topics',hello:'topics and dot points',courseTitle:'Topics',defaultC:['t1','t2','t3','t4'],levels:['','Multiple choice','Short response, 1–5 marks','Short response, 6–14 marks','Extended response, 20 marks'],marks:true,nat:true,shelf:true,
      order:['t1','t2','t3','t4','y11','old'],course:{t1:'Topic 1: The Global Economy',t2:'Topic 2: Australia’s Place in the Global Economy',t3:'Topic 3: Economic Issues',t4:'Topic 4: Economic Policies and Management',y11:'Year 11 content',old:'Former syllabus'},short:{t1:'Topic 1',t2:'Topic 2',t3:'Topic 3',t4:'Topic 4',y11:'Y11',old:'Former syllabus'}}},
  {id:'business',name:'Business Studies',icon:'i-biz',live:true,extra:true,nav:['practice','theory','flagged','ticked'],
    cfg:{hash:'business',key:'.biz3',name:'Business Studies',dir:'business/',files:['bank-business'],sols:'bank-business-sol',theory:true,lp:'bu',all:'All topics',hello:'topics and dot points',courseTitle:'Topics',defaultC:['ops','mkt','fin','hr'],levels:['','Multiple choice','Short response, 1–5 marks','Short response, 6–14 marks','Business report, 20 marks','Extended response, 20 marks'],marks:true,nat:true,shelf:true,
      order:['ops','mkt','fin','hr','y11','old'],course:{ops:'Operations',mkt:'Marketing',fin:'Finance',hr:'Human Resources',y11:'Year 11 content',old:'Former syllabus'},short:{ops:'Operations',mkt:'Marketing',fin:'Finance',hr:'Human Resources',y11:'Y11',old:'Former syllabus'}}},
  {id:'history',name:'History',icon:'i-history',live:true,extra:true,nav:['practice','theory','flagged','ticked'],
    cfg:{hash:'history',key:'.hist2',name:'History',dir:'history/',files:['bank-history'],sols:'bank-history-sol',theory:true,lp:'hi',all:'Ancient, Modern and Extension',hello:'Ancient, Modern or Extension, or just the topics you study',courseTitle:'Courses',empty:true,levels:['','Multiple choice','Short response, 1–5 marks','Short response, 6–14 marks','Long response, 15 marks and over'],marks:true,nat:true,shelf:true,
      order:['anc','mod','ext','old'],course:{anc:'Ancient History',mod:'Modern History',ext:'History Extension',old:'Former syllabus'},short:{anc:'Ancient',mod:'Modern',ext:'Extension',old:'Former syllabus'}}}].filter(s=>!s.extra||EXTRA.includes(s.id));
/* on their way: named where subjects are chosen, under a rough date (a passed one just says soon). When one arrives, it moves to SUBJECTS */
const SOON=[].map(([d,names])=>({names,when:new Date(d+'T23:59')>new Date()?'Coming around '+new Date(d+'T12:00').toLocaleDateString('en-AU',{day:'numeric',month:'long'}):'Coming soon'}));
const soonHtml=()=>SOON.length?'<div class="cs">'+SOON.map(g=>`<div><h3>${g.when}</h3><ul>${g.names.map(n=>`<li>${n}</li>`).join('')}</ul></div>`).join('')+'</div>':'';
// everywhere subjects are listed: by name, and Quant last
SUBJECTS.sort((a,b)=>(a.id==='quant')-(b.id==='quant')||a.name.localeCompare(b.name));
const undecided=()=>{try{return!self.QBSUB&&localStorage.getItem('hscqb.subjects')==='later'}catch(_){return false}}; // came by a subject's link and has not chosen yet
const shownIds=()=>self.QBSUB||SUBJECTS.map(s=>s.id),home=()=>{const a=shownIds();return a.includes('maths')?'maths':a[0]};

/* ---------- the engine's globals ---------- */
const K='hscqb.marks';let mq={};try{mq=JSON.parse(localStorage.getItem(K))||{}}catch(_){}
self.SET={view:'maths',mq};
self.saveSettings=()=>{try{localStorage.setItem(K,JSON.stringify(SET.mq))}catch(_){}};
// another tab of this site saved something: take it in, so this tab doesn't save an older copy over it
addEventListener('storage',e=>{if(!e.key||!e.key.startsWith('hscqb.'))return;if(e.key===K){try{SET.mq=JSON.parse(e.newValue)||{}}catch(_){return}if(!document.querySelector('.mx-type,.mx-pad,#mxPop'))dispatchEvent(new Event('marks'))}else dispatchEvent(new CustomEvent('synced',{detail:{[e.key]:e.newValue}}))});
self.toast=t=>{const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2400)};
let at=0;self.announce=m=>{const el=$('sr');clearTimeout(at);el.textContent='';at=setTimeout(()=>{el.textContent=m},60)};

/* ---------- routes: ./ (practice), #flagged, #ticked, #h3, #ib, #physics … (old #maths/… links still work) ---------- */
// #maths, #maths/flagged, #physics/theory, #english …; a bare #flagged, #h3 or #ib (and old #maths links) is Mathematics
const parse=()=>{const m=/^#([\w-]+)(?:\/([\w-]+))?/.exec(Route.hash())||[];const s=SUBJECTS.find(x=>x.id===m[1]);return s?{s,sub:m[2]||''}:{s:SUBJECTS.find(x=>x.id==='maths'),sub:m[1]||''}};
const LABEL={essays:'Essays',library:'Class notes',flagged:'Flagged',ticked:'Ticked off',h3:'H3',ib:'Integration Bee',theory:'Theory',aural:'Aural'};
let at_='maths';
self.QBSUBJECTS=SUBJECTS; // js/offline.js
const APPS={},ROOTS={};let shown='',engine=null;
let wasAu=false;const music=()=>lazyScript('js/music/page.js?v='+self.QBV); // Music's own page: Aural, the engraved examples
/* the bare address and the logo: the home page, the student's subjects around an orb (js/home.js) */
function homePage(on){
  const b=document.body,was=b.classList.contains('view-home');b.classList.toggle('view-home',on);$('vHome').hidden=!on;if(!on){if(was&&self.Home)Home.stop();return false}
  if(was&&$('homeBox').firstChild)return true;
  for(const k in ROOTS){ROOTS[k].innerHTML='';ROOTS[k].hidden=true}$('vMaths').hidden=$('vSoon').hidden=true;$('vMaths').classList.remove('wide');b.classList.remove('on-theory','view-aural','bar-over');if(wasAu)music().then(()=>MusicPage.aural(false));wasAu=false;const was0=shown;shown='home';SET.view='home';at_='';
  document.title='HSC Question Bank | RecallHSC';$('crumb').innerHTML='<span>Subjects</span>';document.querySelectorAll('.side .nav.on').forEach(a=>a.classList.remove('on'));$('subNav').hidden=true;$('swName').textContent='Subjects';$('swIc').setAttribute('href','#i-list');$('swBtn').setAttribute('aria-label','Subjects');scrollTo(0,0);if(self.QBStats)QBStats.page('home',document.title);
  const back=was0&&was0!=='home';lazyScript('js/home.js?v='+self.QBV).then(()=>{if(!b.classList.contains('view-home'))return;if(back&&!Home.next)Home.next={}; // coming back from a subject: the view draws out from the star
    Home.show($('homeBox'),SUBJECTS.filter(s=>s.live&&shownIds().includes(s.id)),{still:reduce,total:SUBJECTS.filter(s=>s.live).length,
    open:(id,at)=>{const go=()=>{Route.go('#'+id);const h=document.querySelector('#vMaths .phead h1');h.tabIndex=-1;h.focus({preventScroll:true})};if(!at&&!reduce){go();b.classList.add('arrive');setTimeout(()=>b.classList.remove('arrive'),520)}else self.themeFrom&&!reduce?themeFrom(at,go):go()}})}).catch(()=>Route.go('#'+home()));
  return true}
function show(){
  if(self.QBFIRST)return; // choosing subjects first
  if(undecided()){if(!Route.hash()){SET.view=shown='home';pickSubjects(true);return}if($('subp')._shut)$('subp')._shut()}
  if(homePage(!Route.hash()))return;
  const {s,sub}=parse(),v=s.live?s.id:'soon';
  const au=s.id==='music'&&sub==='aural';SET.view=au?'aural':s.id;document.body.classList.toggle('view-aural',au);if(self.MusicPage)MusicPage.css(s.id==='music');
  if(v!==shown){
    const el=$(v==='soon'?'vSoon':'vMaths');$('vSoon').hidden=v!=='soon';$('vMaths').hidden=v==='soon';
    if(shown&&!reduce){el.classList.remove('fade');void el.offsetWidth;el.classList.add('fade')}
    for(const k in ROOTS)if(k!==v){ROOTS[k].innerHTML='';ROOTS[k].hidden=true}
    shown=v;if(s.live&&!au)mount(s);
  }else if(s.id==='music'&&!au&&!APPS.music)mount(s);
  if(au||v==='soon')$('vMaths').classList.remove('wide');$('auralBox').hidden=!au;$('roots').hidden=au;if(au||wasAu)music().then(()=>MusicPage.aural(au));wasAu=au;
  const lb=LABEL[sub]?LABEL[sub]+' · ':'';
  const th=s.live&&(/^(theory|essays|library)$/.test(sub)||!!s.cfg.guide&&!au);if(th&&!self.__thfx){self.__thfx=1;lazyScript('js/theory-fx.js?v='+self.QBV).catch(()=>{self.__thfx=0})}document.body.classList.toggle('on-theory',th);document.querySelector('#vMaths .phead h1').innerHTML=sub==='h3'||sub==='ib'||au?LABEL[sub]:s.name;{const a=APPS[s.id],one=sub==='h3'||sub==='ib',n=one?(a&&a.questions||[]).filter(q=>q.course===sub).length:(self.QBN||{})[s.id]||0;$('lede').textContent=au?'':s.cfg&&s.cfg.guide?'Guides':n?n.toLocaleString('en-AU')+' questions':'\u00a0'}

  document.title=s.live?lb+s.name+' · HSC Question Bank':s.name+' (coming soon) · HSC Question Bank';
  if(!s.live){$('soonH').textContent=s.name;$('soonIc').setAttribute('href','#'+s.icon)}
  $('swName').textContent=s.name;$('swIc').setAttribute('href','#'+s.icon);$('swBtn').setAttribute('aria-label',s.name+': change subject');
  try{sessionStorage.setItem('hscqb.homeat',s.id)}catch(_){} // the list of subjects opens at the one just left
  const sn=$('subNav');sn.hidden=!s.live;
  if(s.live&&sn.dataset.s!==s.id){sn.dataset.s=s.id;sn.innerHTML=`<h2 class="sr">${s.name}</h2>`+s.nav.flatMap(r=>r==='theory'&&s.cfg.shelf?[r,'essays','library']:[r]).map(r=>`<a class="nav" href="${Route.href('#'+s.id+(r===s.nav[0]?'':'/'+r))}" data-r="${r}"><svg aria-hidden="true"><use href="#${NAV[r][1]}"/></svg><span class="nl">${NAV[r][0]}</span></a>`).join('')+(s.id==='physics'?'<a class="nav" href="https://d-arora.github.io/VisualPhysics/" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-physics"/></svg><span class="nl">Visual Physics ↗</span></a>':s.id==='english'?'<a class="nav" href="https://timliniscool.github.io/recallhsc/#guide" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-guide"/></svg><span class="nl">Guide ↗</span></a>':s.id==='history'?'<a class="nav" href="https://htansw.asn.au/Resources/Student-Resources" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-guide"/></svg><span class="nl">HTA NSW resources ↗</span></a>':'')}
  const mr=LABEL[sub]?sub:s.nav[0];
  sn.querySelectorAll('.nav').forEach(a=>{const on=a.dataset.r===mr;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  $('crumb').innerHTML=`<span>${s.name}</span><svg aria-hidden="true"><use href="#i-down"/></svg>`;
  glide();
  at_=s.id+(['theory','h3','ib','aural','essays','library'].includes(sub)&&!(sub==='theory'&&s.cfg.guide)?'/'+sub:'');if(self.QBStats)QBStats.page(at_+(at_===s.id&&(sub==='flagged'||sub==='ticked')?'/'+sub:''),document.title);
}
/* sharing: each page has an address of its own (physics/, maths/ib/ …: tools/share-cards.cjs), whose link preview shows that
   page; what follows # in an address never reaches the app drawing the preview */
self.shareUrl=q=>!at_?document.baseURI:new URL(at_.split('/')[0]===at_||!q?at_+'/':at_.split('/')[0]+'/',document.baseURI).href+(q?'?q='+q:'');
// links inside the site change the page without loading it again
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="./"]');if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||a.target)return;e.preventDefault();goTo(a.getAttribute('href'))});
const goTo=h=>{const x=h.replace(/^\.\//,'').replace(/\/$/,'');Route.go(x&&x[0]!=='#'?'#'+x:x)}; // ./ is the home page, ./physics/theory/ the page #physics/theory
self.shareLink=q=>{const u=shareUrl(q),copy=()=>(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('Link copied')).catch(()=>prompt('Copy this link',u));
  if(!fine&&navigator.share)navigator.share({title:document.title,url:u}).catch(e=>{if(e.name!=='AbortError')copy()});else copy()};
$('share').onclick=()=>shareLink();
function mount(s){
  $('eyebrow').textContent=s.name;$('lede').textContent='';
  let r=ROOTS[s.id];if(!r){r=ROOTS[s.id]=document.createElement('div');r.className='qb-root';r.id='root-'+s.id;$('roots').appendChild(r)}
  r.hidden=false;if(!APPS[s.id])r.innerHTML=`<div class="ld" role="status"><div class="ld-o" aria-hidden="true"><u><s><em></em></s></u><u><s><em></em></s></u><u><s><em></em></s></u><svg viewBox="0 0 24 24">${document.getElementById(s.icon).innerHTML}</svg></div><i aria-hidden="true"><b></b></i><p>Loading ${s.name}</p></div>`;
  (s.id==='music'?Promise.all([engine,music().then(()=>MusicPage.ready())]):engine).then(()=>{if(SET.view!==s.id)return;const a=APPS[s.id]||(APPS[s.id]=QBEngine(s.cfg));if(s.id==='maths')self.MathsApp=a;if(s.id==='music')self.MusicApps=a;a.show(r);
    const t=()=>{if(SET.view!==s.id)return;const Q=a.questions;if(!Q){setTimeout(t,200);return}r.classList.add('ld-in');setTimeout(()=>r.classList.remove('ld-in'),700);setTimeout(show,0)};t()})
   .catch(()=>{r.innerHTML='<p class="mx-empty">Couldn’t load the questions. Check your connection and reload.</p>'});
}
addEventListener('route',()=>{show();closeSide()});
// the engine rewrites the address without a hashchange (Route.set): follow it after each tap
$('roots').addEventListener('click',()=>setTimeout(show,0));
document.addEventListener('keyup',()=>setTimeout(show,0));

/* ---------- the drawer (phones and tablets) ---------- */
const side=$('side'),scrim=$('scrim'),mq1=matchMedia('(max-width:1023px)');
function openSide(){side.classList.add('open');scrim.hidden=false;requestAnimationFrame(()=>scrim.classList.add('on'));$('openSide').setAttribute('aria-expanded','true');body.classList.add('locked');setTimeout(()=>$('closeSide').focus(),50)}
function closeSide(){if(!side.classList.contains('open'))return;side.classList.remove('open');scrim.classList.remove('on');$('openSide').setAttribute('aria-expanded','false');body.classList.remove('locked');setTimeout(()=>{if(!side.classList.contains('open'))scrim.hidden=true},reduce?0:240)}
// on a wide screen (computers, an iPad on its side) the menu sits beside the page: it can be put away, and stays away on the next visit
function dock(on){doc.classList.toggle('side-off',!on);try{on?localStorage.removeItem('hscqb.side'):localStorage.setItem('hscqb.side','off')}catch(_){}$('openSide').setAttribute('aria-expanded',on);$(on?'closeSide':'openSide').focus({preventScroll:true})}
const openMenu=()=>mq1.matches?openSide():dock(true);
$('openSide').onclick=openMenu;$('crumb').onclick=()=>Route.go(''); // the subject's name goes to the subjects: the orbits, or the list on a phone
// the menu holds the open subject's own pages only, so it always fits; another subject is chosen on the home page
$('closeSide').onclick=()=>mq1.matches?closeSide():dock(false);scrim.onclick=closeSide;
side.addEventListener('click',e=>{if(e.target.closest('a.nav')&&mq1.matches)closeSide()});
mq1.addEventListener('change',()=>{if(!mq1.matches)closeSide()});

/* ---------- the subjects in the menu: chosen on a first launch, changed with "Choose subjects". One left out is only hidden: its ticks,
   flags and answers stay, Jump to still finds it, and a link to it still opens ---------- */
const pickSubjects=first=>lazyScript('js/home.js?v='+self.QBV).catch(()=>{}).then(()=>pickNow(first));
function pickNow(first){
  if(!$('subp').hidden)return;const orb=!!self.Home&&!Home.small();let pk=null; // computers: the orbits (js/home.js); else a list
  const m=$('subp'),was=document.activeElement,on=new Set(first||undecided()?SUBJECTS.map(s=>s.id).filter(i=>i===self.QBWANT):shownIds()); // someone new who came to one subject's page finds it chosen already
 closeSide();
  m.innerHTML=`<form class="subp-in" novalidate><h2 id="subH">${first?'Choose your subjects':'Your subjects'}</h2><p id="subD">${first?(orb?'Drag the ones you study into orbit, or click them.':'Tick the ones you study.')+' You can change them at any time.':(orb?'Drag a subject into orbit to add it, or out to the side to remove it. A click works too.':'Tick the ones you want in your menu.')+' Your ticks, flags and answers are always kept.'}</p>`+
    (orb?'<div class="subp-o"></div>':'<div class="subp-c">'+SUBJECTS.filter(s=>s.live).map(s=>`<label><span class="nl">${s.name}</span><input type="checkbox" value="${s.id}"${on.has(s.id)?' checked':''}><i aria-hidden="true"></i></label>`).join('')+'</div>')+soonHtml()+
    `<div class="subp-f"><button type="button" class="btn" data-all>Add all</button><span role="status"></span>${first?'':'<button type="button" class="btn" data-no>Cancel</button>'}<button type="submit" class="btn primary">${first?'Start':'Done'}</button></div></form>`;
  const f=m.querySelector('form'),boxes=[...m.querySelectorAll('input')],say=m.querySelector('[role=status]'),out=[document.querySelector('.col'),side].filter(Boolean);
  // the page opens and closes as a circle from the button that was pressed, like the theme (computers; fx.js)
  const from=b=>{const r=b&&b.getBoundingClientRect();return r&&r.width?{clientX:r.left+r.width/2,clientY:r.top+r.height/2}:null},zoom=(b,go)=>orb?(Route.hash()&&!m.hidden&&!reduce?(m.classList.add('leave'),setTimeout(go,240)):go()):self.themeFrom&&!body.classList.contains('reduce')?themeFrom(from(b),go):go();
  const ids=()=>SUBJECTS.filter(s=>s.live&&on.has(s.id)).map(s=>s.id),start=()=>pk?pk.focus():boxes[0].focus({preventScroll:true});boxes.forEach(b=>b.onchange=()=>{b.checked?on.add(b.value):on.delete(b.value)});
  const count=()=>{const n=ids().length;say.classList.remove('bad');say.textContent=n?n+' chosen':''};
  const shut=()=>{if(pk){if(!Route.hash())Home.next=pk.state();pk.stop();pk=null}m._shut=null;m.classList.remove('leave');m.hidden=true;m.innerHTML='';out.forEach(e=>e.inert=false);body.classList.remove('locked')};
  const save=ids=>{const all=ids.length===SUBJECTS.filter(s=>s.live).length;self.QBSUB=ids;try{localStorage.setItem('hscqb.subjects',JSON.stringify(ids))}catch(_){}
    shut();if(first){self.QBFIRST=false;show()}
    else{if(!Route.hash()){$('homeBox').innerHTML=''}show();toast(all?'All subjects shown':ids.length+' subject'+(ids.length===1?'':'s')+' in the menu');const b=!Route.hash()?$('hmAdd'):mq1.matches?$('openSide'):$('swBtn');b.focus()}};
  f.onsubmit=e=>{e.preventDefault();const l=ids();if(!l.length){say.classList.add('bad');say.textContent='Choose at least one';start();return}zoom(f.querySelector('[type=submit]'),()=>save(l))};
  f.onchange=count;count();
  m.querySelector('[data-all]').onclick=()=>{if(pk)pk.all();else boxes.forEach(b=>{b.checked=true;on.add(b.value)});count()};
  const no=()=>{shut();if(orb&&!Route.hash()){$('homeBox').innerHTML='';show();$('hmAdd').focus();return}if(was&&was.isConnected&&was.offsetParent)was.focus();else $('openSide').focus()};if(!first)m.querySelector('[data-no]').onclick=()=>zoom(Route.hash()?$('swBtn'):$('hmAdd'),no);
  m.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();if(!first)no();return}
    if(e.key==='Tab'){const q=[...m.querySelectorAll('input,button')],a=q[0],z=q[q.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}};
  const open=()=>{m.classList.toggle('first',!!first);out.forEach(e=>e.inert=true);m.hidden=false;m.scrollTop=0;body.classList.add('locked');m.classList.toggle('orb',orb);if(orb)pk=Home.pick(m.querySelector('.subp-o'),SUBJECTS.filter(s=>s.live),on,{still:reduce,change:count,total:SUBJECTS.filter(s=>s.live).length,from:Route.hash()||first?{}:Home.state()||{}});m._shut=shut;if(first){const h=$('subH');h.tabIndex=-1;h.style.outline='none';h.focus({preventScroll:true})}else start()};
  if(first)open();else zoom(was===$('hmAdd')||was===$('swBtn')?was:null,open)}
$('hmAdd').onclick=()=>pickSubjects();$('addSub').onclick=()=>{closeSide();pickSubjects()};$('hmSoon').textContent=SOON.map((g,i)=>g.when+': '+g.names.join(', ')).join('  ·  ');$('hmSet').onclick=()=>Settings.open('look');
/* the Generate bar is glass: while questions pass under it, they fade out behind it and the glass turns denser (site.css) */
{const edge=document.createElement('div');edge.className='bar-edge';edge.setAttribute('aria-hidden','true');document.querySelector('.col').append(edge);let q=0;
  const look=()=>{q=0;const g=!mq1.matches&&[...document.querySelectorAll('.mx-gen')].find(x=>x.offsetParent),t=g&&g.getBoundingClientRect().top,over=!!g&&scrollY>4&&t<=parseFloat(getComputedStyle(g).top)+1;body.classList.toggle('bar-over',over)};
  addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(look)},{passive:true});addEventListener('hashchange',()=>setTimeout(look,60))}
// another tab changed them
// the account's subjects, from another device (js/sync)
addEventListener('synced',e=>{const v=e.detail&&e.detail['hscqb.subjects'];if(!v)return;try{self.QBSUB=JSON.parse(v)}catch(_){return}if(!self.QBFIRST){if(!Route.hash())$('homeBox').innerHTML='';show()}});
addEventListener('storage',e=>{if(e.key==='hscqb.subjects'&&e.newValue&&e.newValue!=='later'){try{self.QBSUB=JSON.parse(e.newValue)}catch(_){return}if(!self.QBFIRST)show()}});

/* ---------- theme ---------- */
$('theme').onclick=ev=>{
  const go=()=>{doc.classList.toggle('dark');syncDark();try{localStorage.setItem('hscqb.theme',isDark()?'dark':'light')}catch(_){}};
  if(self.themeFrom)themeFrom(ev,go);else go();
  toast(isDark()?'Dark theme':'Light theme');
};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',e=>{let t;try{t=localStorage.getItem('hscqb.theme')}catch(_){}if(!t){doc.classList.toggle('dark',e.matches);syncDark()}});

self.setTheme=d=>{doc.classList.toggle('dark',d);syncDark()}; // Settings
/* ---------- the header gains a line once the page scrolls ---------- */
const onScroll=()=>body.classList.toggle('scrolled',scrollY>4);addEventListener('scroll',onScroll,{passive:true});onScroll();

/* ---------- Jump to (Ctrl K) ---------- */
const CMDS=[
  ...SUBJECTS.filter(s=>s.live).flatMap(s=>s.nav.map(r=>({l:r==='practice'?s.name:s.id==='music'&&r==='guides'?'Music guides':NAV[r][0],d:r==='practice'?'Practice':s.name,h:'./#'+s.id+(r===s.nav[0]?'':'/'+r),i:r==='practice'?s.icon:NAV[r][1]}))),
  ...SUBJECTS.filter(s=>!s.live).map(s=>({l:s.name,d:'Coming soon',h:'./#'+s.id,i:s.icon})),
  {l:'Share this page',d:'Copies its link',f:()=>shareLink(),i:'i-share'},
  {l:'English guide',d:'Opens in RecallHSC',h:'https://timliniscool.github.io/recallhsc/#guide',i:'i-guide'},
  {l:'Train the music reader on my writing',d:'Aural',f:()=>music().then(()=>MusicPage.train()),i:'i-music'},
  {l:'Choose subjects',d:'Choose what the menu shows',f:()=>pickSubjects(),i:'i-plus'},
  {l:'Settings',d:'Theme, text size, contrast, shortcuts',f:()=>Settings.open('look'),i:'i-gear'},
  {l:'Account and sync',d:'Settings',f:()=>Settings.open('sync'),i:'i-gear'},
  {l:'Back up my progress',d:'Saves a file',f:()=>$('bkSave').click(),i:'i-check'},
  {l:'Restore my progress',d:'From a backup file',f:()=>$('bkLoad').click(),i:'i-check'},
  {l:'Switch theme',d:'Light or dark',f:()=>$('theme').click(),i:'i-moon'},
  {l:'RecallHSC',d:'Opens the sister app',h:'https://timliniscool.github.io/recallhsc/',i:'i-out'}];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cs=[],ci=0,lastFocus=null;
function drawCmd(){
  const q=$('cmdQ').value.trim().toLowerCase();
  cs=CMDS.filter(c=>!q||(c.l+' '+c.d).toLowerCase().includes(q));
  const S=SUBJECTS.find(s=>s.id===(SET.view==='aural'?'music':SET.view)),R=q.length>2&&S&&APPS[S.id]?APPS[S.id].search(q,12):null;
  if(R&&R.n)cs=cs.concat(R.list.map(x=>({q:1,l:esc(x.text),d:esc(x.src),...(S.cfg.guide?{f:()=>{const go=()=>APPS[S.id].openLesson(+x.id.slice(1));if(SET.view==='aural'){Route.go('#'+S.id);setTimeout(go,400)}else go()}}:{h:'./#'+S.id+'/q-'+x.id}),i:S.icon})));ci=Math.min(ci,Math.max(0,cs.length-1));
  $('cmdList').innerHTML=cs.length?cs.map((c,i)=>`${c.q&&!(cs[i-1]||{}).q?`<p class="co-h" role="presentation">${R.n} ${S.name} ${S.cfg.guide?'lesson':'question'}${R.n===1?'':'s'}${R.n>R.list.length?', the first '+R.list.length+' shown':''}</p>`:''}<div class="co${c.q?' co-q':''}" role="option" id="co${i}" data-i="${i}" aria-selected="${i===ci}"><svg><use href="#${c.i}"/></svg><span class="co-l">${c.l}</span><span class="co-d">${c.d}</span></div>`).join(''):'<p class="co-none">Nothing matches. Search looks through '+((S||{}).name||'')+' questions, sources and topics.</p>';
  $('cmdQ').setAttribute('aria-activedescendant',cs.length?'co'+ci:'');
}
function openCmd(){lastFocus=document.activeElement;closeSide();$('cmdk').hidden=false;$('cmdQ').value='';ci=0;drawCmd();requestAnimationFrame(()=>{$('cmdk').classList.add('on');$('cmdQ').focus()});body.classList.add('locked')}
function closeCmd(){$('cmdk').classList.remove('on');body.classList.remove('locked');if(self.FXR)$('cmdk').hidden=true;else setTimeout(()=>{$('cmdk').hidden=true},reduce?0:160);if(lastFocus&&lastFocus.focus)lastFocus.focus()}
function runCmd(c){if(!c)return;closeCmd();if(c.f)c.f();else if(/^https?:/.test(c.h))location.href=c.h;else goTo(c.h)}
$('cmdTop').onclick=openCmd;
$('cmdk').addEventListener('pointerdown',e=>{if(e.target===$('cmdk'))closeCmd()});
$('cmdQ').addEventListener('input',()=>{ci=0;drawCmd()});
$('cmdList').addEventListener('click',e=>{const o=e.target.closest('.co');if(o)runCmd(cs[+o.dataset.i])});
$('cmdList').addEventListener('pointermove',e=>{const o=e.target.closest('.co');if(o&&+o.dataset.i!==ci){ci=+o.dataset.i;$('cmdList').querySelectorAll('.co').forEach((x,i)=>x.setAttribute('aria-selected',i===ci));$('cmdQ').setAttribute('aria-activedescendant','co'+ci)}});
$('cmdQ').addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!cs.length)return;ci=(ci+(e.key==='ArrowDown'?1:-1)+cs.length)%cs.length;drawCmd();const o=$('co'+ci);if(o)o.scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'){e.preventDefault();runCmd(cs[ci])}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeCmd()}
  else if(e.key==='Tab')e.preventDefault();
});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&$('subp').hidden){e.preventDefault();$('cmdk').hidden?openCmd():closeCmd();return}
  if(e.key==='Escape'&&$('setm').hidden&&side.classList.contains('open')){closeSide();$('openSide').focus()}
},true);
if(/Mac|iPhone|iPad/.test(navigator.platform))document.querySelectorAll('.k-ctrl').forEach(k=>k.textContent=k.textContent.replace('Ctrl','⌘'));

/* ---------- liquid glass: the rim and the soft highlight follow the pointer (computers only, never with reduced motion) ---------- */
let px=-1e4,py=-1e4,raf=0;
function light(){raf=0;
  document.querySelectorAll('.glass,.mx-pop,.mx-gen,.mx-tabs,.lg-pill').forEach(el=>{
    const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;
    const cx=r.left+r.width/2,cy=r.top+r.height/2,dx=px-cx,dy=py-cy;
    const dist=Math.max(0,Math.hypot(Math.max(Math.abs(dx)-r.width/2,0),Math.max(Math.abs(dy)-r.height/2,0)));
    el.style.setProperty('--lx',(px-r.left).toFixed(0)+'px');el.style.setProperty('--ly',(py-r.top).toFixed(0)+'px');
    el.style.setProperty('--la',(Math.atan2(dy,dx)*180/Math.PI+90).toFixed(1)+'deg');el.style.setProperty('--lp',Math.max(0,1-dist/320).toFixed(3));
  })}
if(fine&&!reduce)addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;if(!raf)raf=requestAnimationFrame(light)},{passive:true});

/* ---------- the sidebar's selection pill glides between items ---------- */
function glide(){
  if(fine&&!reduce)return;
  document.querySelectorAll('.side-sec').forEach(sec=>{
    let p=sec.querySelector('.pill');const on=sec.querySelector('.nav.on');
    if(!on||sec.hidden){if(p)p.style.opacity=0;return}
    if(!p){p=document.createElement('span');p.className='pill glass';sec.prepend(p);p.style.transition='none'}
    p.style.opacity=1;p.style.transform=`translateY(${on.offsetTop}px)`;p.style.height=on.offsetHeight+'px';
    if(p.style.transition==='none')requestAnimationFrame(()=>requestAnimationFrame(()=>p.style.transition=''));
  })}

/* ---------- backup: ticks, flags, choices and handwriting live only in this browser, so they can be saved to a file and
   merged back in (the newer tick wins; nothing here is thrown away) ---------- */
const MINE=/^(hscqb\.|essayRecall2\.(maths|aural)|recallhsc\.music)/;
$('bkSave').onclick=()=>{const d={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(MINE.test(k))d[k]=localStorage.getItem(k)}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'hscqb',v:1,at:new Date().toISOString(),data:d})],{type:'application/json'}));
  a.download='hsc-question-bank-'+new Date().toLocaleDateString('en-CA')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Backup saved to your downloads')};
$('bkLoad').onclick=()=>$('bkFile').click();
$('bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const b=JSON.parse(await f.text());if(b.app!=='hscqb'||!b.data||typeof b.data!=='object')throw 0;
    let n=0;const inn=JSON.parse(b.data[K]||'{}');for(const id in inn){const v=inn[id],o=SET.mq[id];if(Array.isArray(v)&&(!o||v[1]>o[1])){SET.mq[id]=[v[0]|0,+v[1]||0];n++}}saveSettings();
    for(const k in b.data)if(k!==K&&MINE.test(k)&&typeof b.data[k]==='string'&&localStorage.getItem(k)==null)try{localStorage.setItem(k,b.data[k])}catch(_){}
    toast(n?n+' tick'+(n===1?'':'s')+' and flags restored':'Everything in that file is already here');dispatchEvent(new Event('route'));
  }catch(_){toast('That isn’t a backup from this site')}};
/* printing: always the light page */
let wasDark=false;addEventListener('beforeprint',()=>{wasDark=isDark();doc.classList.remove('dark')});addEventListener('afterprint',()=>{if(wasDark)doc.classList.add('dark')});

/* ---------- start ---------- */
engine=Promise.all([lazyStyle('css/maths.css?v='+self.QBV),lazyScript(['js/maths/select.js?v='+self.QBV,'js/maths/maths.js?v='+self.QBV])]);
if(self.QBFIRST)pickSubjects(true);else show();

/* the skip link: focus the main column without changing the address (the hash is the route). main is focusable only
   for that moment, so a click on a part of a lesson that can't take focus (an experiment's canvas, its readouts) never
   moves focus to main, which some browsers answer by scrolling main's top into view */
{const sk=document.querySelector('a.skip'),mn=$('main');if(sk&&mn)sk.addEventListener('click',e=>{e.preventDefault();mn.tabIndex=-1;mn.focus();mn.addEventListener('blur',()=>mn.removeAttribute('tabindex'),{once:true})})}
// a tablet sharing its screen with another app gets the phone's layout, but there is a pen to write with: Try stays
if(Math.min(screen.width,screen.height)>=700&&matchMedia('(any-pointer:coarse)').matches&&!matchMedia('(any-hover:hover) and (pointer:fine)').matches)document.body.classList.add('slab');
/* ---------- offline ---------- */
if('serviceWorker' in navigator&&isSecureContext)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').then(()=>{let was;try{was=localStorage.getItem('hscqb.files')}catch(_){}if(was===self.QBD)return;return navigator.serviceWorker.ready.then(r=>{r.active.postMessage({files:Object.values(self.QBF||{})});try{localStorage.setItem('hscqb.files',self.QBD)}catch(_){}})}).catch(()=>{}));
/* ---------- updates: when a new version is published, a bar offers "Update now" (it never reloads by itself) ----------
   The page reads the version in the server's index.html as it opens and when the tab comes back. The bar waits while the pad, a dialog or
   Settings is open (what is behind those can't be pressed), and after Later it keeps quiet for twelve hours. */
(()=>{let shownBar=false,quiet=0;try{quiet=+localStorage.getItem('hscqb.updLater')||0}catch(_){}
  /* The page's own version (QBV) and when it was made (QBT) against the ones the server has now. Only a different version made
     LATER counts: no answer, a cached copy or an older one from another server is not an update */
  const read=t=>({v:(/QBV='([^']+)'/.exec(t)||[])[1],t:+(/QBT=(\d+)/.exec(t)||[])[1]||0,d:(/QBD='([^']+)'/.exec(t)||[])[1]||''}); // QBD: the same for the question files
  self.newVersion=()=>fetch('index.html?u='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():Promise.reject()).then(read).then(n=>n.v&&(n.v!==self.QBV||n.d!==self.QBD)&&n.t>(self.QBT||0)?n.v+n.d:'')
    // the page at this address has to be the new one as well (for a few minutes after a release some of the servers still give the old one), or updating would only bring the old page back
    .then(v=>v&&fetch(location.pathname,{cache:'reload'}).then(r=>r.ok?r.text():'').then(read).then(n=>n.v?n.v+n.d===v?v:'':v));
  let last=0;const check=()=>{if(navigator.onLine===false||Date.now()-last<5*60*1000)return;last=Date.now();newVersion().then(v=>{if(v&&Date.now()>quiet)offer()}).catch(()=>{last=0})};
  const busy=()=>document.body.classList.contains('mx-padding')||!!document.querySelector('dialog[open],.modal:not([hidden])');
  function offer(){if(shownBar)return;shownBar=true;if(busy()){const t=setInterval(()=>{if(!busy()){clearInterval(t);shownBar=false;offer()}},1500);return}const bar=document.createElement('div');bar.className='updbar glass';bar.setAttribute('role','status');
    bar.innerHTML='<span>A new version of the HSC Question Bank is ready.</span><button type="button" class="ub-go">Update now</button><button type="button" class="ub-no">Later</button>';
    document.body.appendChild(bar);requestAnimationFrame(()=>bar.classList.add('on'));if(self.announce)announce('A new version is ready. Use Update now when you’re ready.');
    bar.querySelector('.ub-no').onclick=()=>{quiet=Date.now()+12*36e5;try{localStorage.setItem('hscqb.updLater',quiet)}catch(_){}shownBar=false;bar.classList.remove('on');setTimeout(()=>bar.remove(),300)};
    bar.querySelector('.ub-go').onclick=async()=>{const b=bar.querySelector('.ub-go');b.textContent='Updating…';b.disabled=true;
      // at most four seconds of clearing up: a slow connection must not leave it stuck here
      await Promise.race([new Promise(r=>setTimeout(r,4000)),(async()=>{try{if(self.caches)for(const k of await caches.keys())if(k.startsWith('hscqb-'))await caches.delete(k);
        const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg)await reg.update().catch(()=>{});await fetch(location.pathname,{cache:'reload'}).catch(()=>{})}catch(_){}})()]);
      location.reload()}}
  self.offerUpdate=()=>{if(!document.querySelector('.updbar.on')){shownBar=false;offer()}};
  if(location.protocol.startsWith('http')){addEventListener('load',()=>setTimeout(check,1500));
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()})}
})();
})();
