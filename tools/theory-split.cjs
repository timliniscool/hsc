/* The notes of a subject with each lesson's text taken out of the list: <subject>/theory.json keeps the titles, and
   <subject>/theory-sol.json holds the texts under a short name, which tools/pack-banks.cjs publishes in 32 parts. The page then
   fetches a lesson when it is opened (js/maths/maths.js, lessonOpen), as the essays and class notes already are, so opening Theory
   no longer downloads every lesson. Word for word: nothing in a lesson is changed. Safe to run twice.
     node tools/theory-split.cjs [subject …]     (tools/hsie.cjs runs it after writing the notes) */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..');
function split(sub){
  const tf=path.join(R,sub,'theory.json'),sf=path.join(R,sub,'theory-sol.json'),T=JSON.parse(fs.readFileSync(tf,'utf8')),S=fs.existsSync(sf)?JSON.parse(fs.readFileSync(sf,'utf8')):{};
  const used=new Set(T.lessons.filter(l=>!l.part&&l.ref).map(l=>l.ref));let moved=0;
  for(const l of T.lessons){if(l.part||!l.html)continue;
    let n=0,id;do{id=crypto.createHash('sha1').update(sub+'theory'+(l.doc||'')+l.module+l.title+l.lesson+(n++||'')).digest('hex').slice(0,12)}while(used.has(id));
    used.add(id);S[id]=l.html;l.html='';l.ref=id;moved++}
  for(const k of Object.keys(S))if(!used.has(k))delete S[k]; // a lesson that is no longer in the notes
  const lost=T.lessons.filter(l=>!l.part&&!(l.ref in S)).length;if(lost)throw new Error(sub+': '+lost+' lessons have no text');
  fs.writeFileSync(tf,JSON.stringify(T));fs.writeFileSync(sf,JSON.stringify(S));
  return{sub,moved,lessons:Object.keys(S).length,listKB:Math.round(fs.statSync(tf).size/1024),textKB:Math.round(fs.statSync(sf).size/1024)};
}
module.exports=split;
if(require.main===module){const subs=process.argv.slice(2);for(const s of subs.length?subs:JSON.parse(fs.readFileSync(path.join(__dirname,'extra.json'),'utf8')))console.log(JSON.stringify(split(s)))}
