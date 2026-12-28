/* What a question says about where it is from. HSC papers, trials (schools' and the ones sold to schools), textbooks and question banks keep their exact source;
   tutoring centres and websites are shown, and published, only as "Tutoring" and "Online Resources".
     node tools/sources.cjs      does every subject's questions (run it after any import; doing it twice changes nothing)
   The names taken off are kept on this computer only, in ../hsc-data-backup/sources.json ({file: {id: [source, ref]}}); --back puts them back */
'use strict';
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),KEEP=path.join(R,'..','hsc-data-backup','sources.json'),T='Tutoring',O='Online Resources';
// which names are which is in ../hsc-data-backup/source-names.json, not here: this folder is public
const N=JSON.parse(fs.readFileSync(path.join(R,'..','hsc-data-backup','source-names.json'),'utf8')),TUT=new RegExp(N.tutoring),NET=new RegExp(N.online),MNET=new RegExp(N.mathsOnline),VIA=new RegExp(N.via,'g');
const group=(s,maths)=>TUT.test(s)?T:(maths?MNET:NET).test(s)?O:'';
// one trial seller is not named either: its papers are just "Trial" and the year
const plain=q=>{const s=String(q.source||''),r=q.ref==null?q.ref:String(q.ref);if(/^CSSA\b/.test(s)){q.source=s.replace(/^CSSA/,'Trial').replace(/ trial\b/i,'');if(r)q.ref=r.replace(/\bTrial /,'')}else if(/^Catholic trial/.test(s))q.source=s.replace('Catholic','School');
  if(q.ref&&/CSSA/.test(q.ref))q.ref=String(q.ref).replace(/[,;]? ?also CSSA [^,;)]*/g,'');if(/\(CSSA/.test(q.body||''))q.body=q.body.replace(/\(CSSA[^)]*\) ?/g,'');return q};
const one=(q,maths,back)=>{const a=[q.source,q.ref],b=JSON.stringify([a,q.body]);plain(q);if(JSON.stringify([[q.source,q.ref],q.body])!==b){back[q.id]=back[q.id]||a;hide(q,maths,back);return 1}return hide(q,maths,back)};
const hide=(q,maths,back)=>{const s=String(q.source||''),r=q.ref==null?q.ref:String(q.ref),g=s===T||s===O?'':group(s,maths);if(g){back[q.id]=back[q.id]||[q.source,q.ref];q.source=g;q.ref='';return 1}
  if(r&&r.search(VIA)>=0){if(!back[q.id])back[q.id]=[q.source,q.ref];q.ref=r.replace(VIA,'');return 1}return 0};
module.exports={one,group};
if(require.main===module){const all=fs.existsSync(KEEP)?JSON.parse(fs.readFileSync(KEEP,'utf8')):{},put=process.argv[2]==='--back';
  for(const d of['maths','physics','chem','bio','english','economics','business','legal','history'])for(const f of fs.readdirSync(path.join(R,d)).filter(f=>/^(bank|trials)-.*\.json$/.test(f)&&!/-sol\.json$|bank-(ib|h3)\.json$/.test(f))){const p=path.join(R,d,f),t=fs.readFileSync(p,'utf8'),j=JSON.parse(t),b=all[d+'/'+f]=all[d+'/'+f]||{};if(!Array.isArray(j.questions))continue;let n=0;
    for(const q of j.questions)if(put){if(b[q.id]){[q.source,q.ref]=b[q.id];n++}}else n+=one(q,d==='maths',b);
    if(n)fs.writeFileSync(p,JSON.stringify(j)+(t.endsWith('\n')?'\n':''));console.log(d+'/'+f,n)}
  if(!put)fs.writeFileSync(KEEP,JSON.stringify(all))}
