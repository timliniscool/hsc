/* Music: brings RecallHSC's Music add-on over: the Music HSC guide, Aural, and everything they use.
   node tools/music-copy.cjs [path to RecallHSC's app folder]
   Copies    js/music, js/aural, css, the Verovio engraver, the sampler, ONNX Runtime with the handwriting model, and audio/
   Builds    music/theory.json: the guide's documents as modules and lessons, for the same page as the physics theory
   Saved work (Aural history and settings) is shared with RecallHSC: same address, same storage keys. The figure tools for essays
   (js/music/music-app.js) stay in RecallHSC: they are part of its essay memoriser. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const A=path.resolve(process.argv[2]||path.join(__dirname,'../../main-wt/app')),H=path.join(__dirname,'..');
const M=['figure','render','match','editor','musicxml','score','vrv','vrv.worker','recog','symnet','bardec','pad','calib','ensemble','piecemap','guide'].map(f=>'js/music/'+f+'.js'),U=['melody','notation','sheet','sound','aural'].map(f=>'js/aural/'+f+'.js');
let n=0,bytes=0;const put=(f,b)=>{const o=path.join(H,f);fs.mkdirSync(path.dirname(o),{recursive:true});fs.writeFileSync(o,b);n++;bytes+=b.length};
const tree=d=>fs.readdirSync(path.join(A,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?tree(d+'/'+e.name):[d+'/'+e.name]);
for(const f of[...M,...U]){let t=fs.readFileSync(path.join(A,f),'utf8').replace(/(['"`])(js\/(?:music|aural)\/[\w.-]+\.(?:json|js))\1/g,"$1$2?v=$1+self.QBV");
  if(f.endsWith('/piecemap.js')){const a='const el=document.querySelector(`.hgscore[data-ex="${p.id}"]`);';if(!t.includes(a))throw new Error('piecemap.js has changed');t=t.replace(a,'if(self.MusicPage&&MusicPage.jump(p.id))return;'+a)} // its pins open the lesson an example is in
  if(f.endsWith('/guide.js')){const a="self.MusicGuide={render,";if(!t.includes(a))throw new Error('guide.js has changed: MusicGuide');
    // the theory page draws the lessons, so it needs the parts that engrave and play the examples
    t=t.replace(a,'self.MusicGuide={scores,maps,play,').replace('  if(scoreIO)scoreIO.disconnect();\n','').replace('  if(scoreIO)scoreIO.disconnect();\r\n','')}
  put(f,'/* Copied from RecallHSC by tools/music-copy.cjs: change it there, then run the tool. */\n'+t)}
for(const f of['js/music/guide-journey.json','js/music/guide-scores.json','js/aural/library.json','css/music.css','css/aural.css','css/fonts/recall-notation.woff2','css/fonts/OFL.txt',
  ...tree('js/music/model'),...tree('js/vendor/tiny-inflate'),...tree('js/vendor/verovio'),...tree('js/vendor/smplr'),...tree('js/vendor/ort'),
  'js/vendor/transformers/ort-wasm-simd-threaded.asyncify.mjs','js/vendor/transformers/ort-wasm-simd-threaded.asyncify.wasm',...tree('audio')])put(f,fs.readFileSync(path.join(A,f)));
console.log(n+' files, '+Math.round(bytes/1e6)+' MB');

/* ---------- the guide as modules and lessons ---------- */
const box={document:{getElementById:()=>null,addEventListener(){}},ls:{get:()=>null,set(){}},matchMedia:()=>({matches:true}),SET:{},navigator:{}};box.self=box;vm.createContext(box);
// its own Markdown reader (render) is taken out of the page's script
vm.runInContext(fs.readFileSync(path.join(A,'js/music/guide.js'),'utf8'),box);const render=box.MusicGuide.render;
const docs=JSON.parse(fs.readFileSync(path.join(A,'js/music/guide-docs.json'),'utf8')).docs;
const SHORT={aural:'Top Tier','an-guide':'Scores','an-lon':'Loneliness','an-fre':'Freedom','an-man2':'Re-Invention','an-fau':'Élégie',sculthorpe:'Sculthorpe',exemplars:'Exemplars',concepts:'Concepts',workbook:'Workbook',unity:'Unity',dictation:'Dictation',nesa:'NESA',essays:'2025 essays'};
const KIND={aural:'mwave','an-guide':'mstaff','an-lon':'mstring','an-fre':'mstring','an-man2':'mkeys','an-fau':'mkeys',sculthorpe:'mstring',exemplars:'mstaff',concepts:'mwave',workbook:'mwave',unity:'mstaff',dictation:'mstaff',nesa:'mstaff',essays:'mstaff'};
const text=h=>h.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').trim(),out=[];
for(const d of docs){
  const html=render(d.md,d.id).html,top=[1,2,3,4].find(l=>(html.match(new RegExp('<h'+l+'\\b','g'))||[]).length>1)||9;
  // a lesson starts at each heading of the document's highest level; what comes before the first is a lesson of its own
  const parts=html.split(new RegExp('(?=<h'+top+'\\b)')).map(p=>{const m=new RegExp('^<h'+top+'\\b[^>]*>([\\s\\S]*?)</h'+top+'>').exec(p);return{t:m?text(m[1]):'',h:(m?p.slice(m[0].length):p).trim()}}).filter(p=>p.h||p.t);
  const done=[];for(const p of parts){const last=done[done.length-1];
    if(!p.h){done.push({t:p.t,h:'',head:true});continue} // a heading with nothing under it belongs to what follows
    if(last&&last.head){last.h=p.t?'<h'+(top+1)+'>'+p.t.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</h'+(top+1)+'>'+p.h:p.h;last.head=false;continue}
    done.push(p)}
  done.filter(p=>p.h).forEach((p,i)=>{
    const lv=[...new Set([...p.h.matchAll(/<h([1-6])\b/g)].map(m=>+m[1]))].sort(),first=lv[0];
    const h=p.h.replace(/<h([1-6])( id="[^"]*")?>([\s\S]*?)<\/h\1>/g,(_,l,id,x)=>+l===first?`<h4 class="mq-h"${id||''}>${x}</h4>`:`<h5 class="mu-h"${id||''}>${x}</h5>`)
      .replace(/<blockquote\b[^>]*>\s*<p>([\s\S]*?)<\/p>\s*<\/blockquote>/g,'<blockquote class="mq-q">$1</blockquote>');
    out.push({module:d.title,k:d.group,short:SHORT[d.id]||d.title,line:d.line||'',scene:KIND[d.id]||'mstaff',doc:d.id,lesson:i+1,title:p.t||(/^an-(?!guide)/.test(d.id)?'The quotations to learn':'Introduction'),kind:'lesson',
      html:h+(d.source?`<p class="mu-src">Source: ${d.source.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</p>`:'')})});
}
// the piece map's pins come from every example in its document: a hidden list of them goes beside the map
for(const l of out)if(/class="hgmap"/.test(l.html)){const seen=new Set();let ix='';for(const o of out.filter(x=>x.doc===l.doc))for(const m of o.html.matchAll(/<h[45]\b[^>]*>([\s\S]*?)<\/h[45]>|<figure class="hgscore"[^>]*data-ex="([^"]+)"/g)){if(m[1]!=null){l._h=m[1];continue}if(seen.has(m[2]))continue;seen.add(m[2]);ix+='<h4>'+text(l._h||o.title).replace(/&/g,'&amp;')+'</h4><i class="hgscore" data-ex="'+m[2]+'"></i>'}
  delete l._h;l.html+='<div class="mu-ix" hidden>'+ix+'</div>'}
put('music/theory.json',Buffer.from(JSON.stringify({v:1,lessons:out})));
const c={};out.forEach(l=>c[l.module]=(c[l.module]||0)+1);console.log(out.length,'lessons',c);
// nothing may be lost: every word of each document is still there
for(const d of docs){const w=s=>(text(s).match(/[\p{L}\d]+/gu)||[]),a=w(render(d.md,'x').html.replace(/></g,'> <')),b=w(out.filter(l=>l.doc===d.id).map(l=>(l.title==='The quotations to learn'||l.title==='Introduction'&&l.lesson===1&&!/^#+ Introduction/m.test(d.md)?'':l.title)+' '+l.html.replace(/<p class="mu-src">[\s\S]*?<\/p>|<div class="mu-ix"[\s\S]*?<\/div>/g,'')).join(' ').replace(/></g,'> <'));if(a.length!==b.length)console.log('CHECK',d.id,'words',a.length,b.length)}
