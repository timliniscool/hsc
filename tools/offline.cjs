/* What a subject needs to work without a connection: offline/<subject>.json, read by js/offline.js when a student saves the subject.
     f  the site's own files, [address, bytes]; the ones with ?v= in the page are asked for that way there
     p  its pictures (Music: its instrument sounds) in hsc-media, a line each: address, bytes, the start of its hash. Only those a question,
        solution or lesson uses. Sizes and hashes come from hsc-media's git index, so a new picture has to be added there (git add) first
   index.html gets self.QBO: each subject's size in MB and its list's hash. tools/stamp.cjs runs this. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process'),R=path.join(__dirname,'..'),I=path.join(R,'index.html'),O=path.join(R,'offline');
const ls=d=>fs.readdirSync(path.join(R,d)).filter(f=>fs.statSync(path.join(R,d,f)).isFile()).map(f=>d+'/'+f),size=f=>fs.statSync(path.join(R,f)).size;
const DIRS=['maths','physics','chem','bio','english','quant',...JSON.parse(fs.readFileSync(path.join(__dirname,'extra.json'),'utf8')),'music'];
function make(){
  const have={};let p='',sha='';for(const l of execFileSync('git',['ls-files','-s','--debug'],{cwd:path.join(R,'../hsc-media'),encoding:'utf8',maxBuffer:1<<28}).split('\n')){let m=/^\d+ (\w+) \d\t(.*)/.exec(l);if(m){sha=m[1];p=m[2]}else if(m=/size: (\d+)/.exec(l))have[p]=[+m[1],sha.slice(0,6)]}
  const F=JSON.parse(/self\.QBF=(\{[^}]*\})/.exec(fs.readFileSync(I,'utf8'))[1]),packed=fs.readdirSync(path.join(R,'d')),code=f=>/\.(js|mjs|css|json|wasm|onnx|woff2)$/.test(f);
  // the scripts, styles and fonts every subject uses. A script's size is a round guess, so an edit to one doesn't make new lists
  const K='js/vendor/katex-0.16.11',est=f=>[f,/^(js|css)\/(?!vendor|music\/model)/.test(f)?20000:size(f)],base=[...ls('css'),...ls('css/fonts'),...ls('js').filter(f=>!/\/(heaven|intro|board|analytics)\.js$/.test(f)),...ls('js/maths'),...ls('js/sync'),...ls(K),...ls(K+'/fonts'),...ls('js/vendor/tiny-inflate'),...ls('fonts').concat(fs.existsSync(path.join(R,'fonts/stix'))?ls('fonts/stix'):[])].filter(code).map(est);
  const music=[...ls('js/music'),...ls('js/music/model'),...ls('js/aural'),...['ort','smplr','transformers','verovio'].flatMap(d=>ls('js/vendor/'+d))].filter(code).map(est);
  const deep=d=>fs.readdirSync(path.join(R,d)).flatMap(f=>fs.statSync(path.join(R,d,f)).isDirectory()?deep(d+'/'+f):[d+'/'+f]),lessons=deep('music').filter(f=>!/(^|\/)index\.html$/.test(f)).map(f=>[f,size(f)]);
  const out={},Q={};for(const d of DIRS){
    const f=base.slice(),used=new Set();if(d==='music'){f.push(...music,...lessons);for(const k in have)if(/^audio\/(ensemble|piano)\//.test(k))used.add(k)}
    else{for(const k in F)if(k.startsWith(d+'/'))for(const b of packed)if(b===F[k]+'.bin'||b.startsWith(F[k]+'-'))f.push(['d/'+b,size('d/'+b)]);
      for(const x of ls(d).filter(x=>x.endsWith('.json')))for(const m of fs.readFileSync(path.join(R,x),'utf8').matchAll(/[a-z]+\/fig\/[^"\\?#\s)<>']+/g))used.add(m[0])}
    const no=[...used].filter(k=>!have[k]);if(no.length)throw new Error(d+': '+no.length+' pictures are not in hsc-media’s git index (git add them there first), such as '+no[0]);
    out[d]=JSON.stringify({f,p:[...used].sort().map(k=>k+' '+have[k][0]+' '+have[k][1]).join('\n')});
    const n=f.reduce((s,x)=>s+x[1],0)+[...used].reduce((s,k)=>s+have[k][0],0);Q[d]=[Math.max(1,Math.round(n/1e6)),crypto.createHash('sha1').update(out[d]).digest('hex').slice(0,8)]}
  return{out,Q}}
const mark=Q=>'self.QBO='+JSON.stringify(Q);
function write(){const{out,Q}=make();fs.mkdirSync(O,{recursive:true});for(const d in out)fs.writeFileSync(path.join(O,d+'.json'),out[d]);const t=fs.readFileSync(I,'utf8'),u=t.replace(/self\.QBO=\{[^}]*\}/,()=>mark(Q));if(!u.includes('self.QBO='))throw new Error('index.html has no self.QBO');if(u!==t)fs.writeFileSync(I,u);return Q}
function check(){const{out,Q}=make();return fs.readFileSync(I,'utf8').includes(mark(Q))&&Object.keys(out).every(d=>fs.existsSync(path.join(O,d+'.json'))&&fs.readFileSync(path.join(O,d+'.json'),'utf8')===out[d])}
module.exports={write,check};if(require.main===module)console.log(write());
