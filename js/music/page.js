/* HSC Question Bank · Music: joins the guide and Aural (from RecallHSC's Music add-on, which moved here) to this
   site. The guide's lessons are drawn by the theory page (js/maths/maths.js, js/theory-fx.js); this draws what is in them
   (engraved examples that play, the piece maps) and holds the Aural page. Everything loads the first time Music opens. */
(function(){
'use strict';
const $=id=>document.getElementById(id),v='?v='+self.QBV,NS='essayRecall2.';
// the few globals the copied files expect from RecallHSC
self.ls=self.ls||{get(k){try{return JSON.parse(localStorage.getItem(NS+k))}catch(_){return null}},set(k,x){try{localStorage.setItem(NS+k,JSON.stringify(x))}catch(_){}},del(k){try{localStorage.removeItem(NS+k)}catch(_){}}};
if(document.body.classList.contains('reduce'))self.RECALL_REDUCE=true;
const CSS=['css/music.css'+v,'css/aural.css'+v,'css/music-page.css'+v],J=(d,l)=>l.map(f=>'js/'+d+f+'.js'+v);
let base=null,aur=null,gd=null;
const core=()=>base||(base=Promise.all([...CSS.map(lazyStyle),lazyScript([...J('music/',['figure','render','match','editor','musicxml']),...J('vendor/tiny-inflate/',['tiny-inflate']),...J('music/',['score','vrv','recog','symnet','bardec','pad'])])]).catch(e=>{base=null;throw e}));
const guide=()=>gd||(gd=core().then(()=>lazyScript(J('music/',['ensemble','piecemap','guide']))).catch(e=>{gd=null;throw e}));
const aural=()=>aur||(aur=core().then(()=>lazyScript(J('aural/',['melody','notation','sheet','sound','aural']))).catch(e=>{aur=null;throw e}));
const fail=()=>{if(self.toast)toast('Couldn’t load the music tools. Check your connection')};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#roots [data-play]');if(b&&self.MusicGuide){const f=b.closest('.hgscore');if(f)MusicGuide.play(f)}});
// a lesson closed: its example stops
document.addEventListener('toggle',e=>{if(self.MusicGuide&&e.target.classList&&e.target.classList.contains('mx-les')&&!e.target.open)MusicGuide.stopPlay()},true);
let wasOn=false;
self.MusicPage={
  ready:guide,
  // the add-on's styles are for its own pages only
  css(on){for(const h of CSS){const l=document.querySelector('link[rel="stylesheet"][href="'+h+'"]');if(l)l.disabled=!on}},
  lesson(b){b.classList.add('hgbody','mu');MusicGuide.scores(b);MusicGuide.maps(b)},
  // lessons on paper (js/print.js): every example engraved at once, without what plays them
  paper(s){s.querySelectorAll('.mx-body').forEach(b=>b.classList.add('hgbody','mu'));return guide().then(()=>MusicGuide.paper(s))},
  // the example with this name: the lesson it is in opens, and it is scrolled to
  jump(id){const L=self.MusicApps&&MusicApps.lessons,A=self.MusicApps;if(!L)return false;const vis=x=>x.replace(/<div class="mu-ix"[\s\S]*$/,'');
    const k=L.findIndex(l=>vis(l.html).includes('data-ex="'+id+'"'));if(k<0)return false;const d=A.openLesson(k);if(!d)return false;
    setTimeout(()=>{const f=[...d.querySelectorAll('.hgscore[data-ex="'+id+'"]')].find(x=>!x.closest('.mu-ix'));if(f){f.scrollIntoView({block:'center'});f.classList.add('hgflash')}},500);return true},
  aural(on){
    if(!on){if(self.Aural&&wasOn)Aural.view('mem');wasOn=false;return}
    wasOn=true;const box=$('auralBox');
    if(!box.firstChild)box.innerHTML='<main id="viewAural" class="mu"><div class="page au" id="auralRoot"><p class="hgload" role="status">Loading Aural…</p></div></main>'.replace(/main/g,'div');
    aural().then(()=>{if(document.body.classList.contains('view-aural'))Aural.view('aural')}).catch(fail)},
  train(){core().then(()=>lazyScript(J('music/',['calib']))).then(()=>{MusicPage.css(true);MusicCalib.open();const m=document.querySelector('.calmodal');if(m)m.classList.add('mu')}).catch(fail)}
};
})();
