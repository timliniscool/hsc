/* The question, solution and theory files as they are published: d/<name made from the contents>.bin, each gzip and then a byte
   scramble, so that they can't be read or searched on GitHub or saved from there as they are. The readable .json files stay on this
   computer only (.gitignore); every other tool works on those.
   This only stops casual copying. The site has to be able to read the files, so anyone who follows js/lazy.js can too, the pictures
   are plain pictures, and older versions of this repo still hold the readable files.
   A name changes only when its file does, so a change to one subject is not a new download of the others. Solutions are cut into 32
   parts by question, so that opening one doesn't fetch them all.
     node tools/pack-banks.cjs            packs what changed, and writes the list of names into index.html (tools/stamp.cjs runs it)
     node tools/pack-banks.cjs --check    unpacks every published file and compares it with the readable one, byte for byte
     node tools/pack-banks.cjs --unpack [folder]   writes the readable files from the published ones (a new computer, or a lost disk) */
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),R=path.join(__dirname,'..'),D=path.join(R,'d'),I=path.join(R,'index.html');
// the maths trial papers, while they are on (tools/maths-trials.cjs)
const TRIALS=JSON.parse(fs.readFileSync(path.join(R,'maths/banks.json'),'utf8')).banks.filter(b=>b.trials).map(b=>'maths/'+b.file.replace('.json',''));
const FILES=[...TRIALS,'maths/banks','maths/bank-adv','maths/bank-mx1','maths/bank-mx2','maths/bank-h3','maths/bank-ib','physics/bank-phys','physics/bank-phys-sol','physics/theory','physics/maps','chem/bank-chem','chem/bank-chem-sol','chem/theory','bio/bank-bio','bio/bank-bio-sol','bio/theory','english/bank-eng','quant/bank-quant','quant/bank-quant-sol',...JSON.parse(fs.readFileSync(path.join(__dirname,'extra.json'),'utf8')).flatMap(k=>[k+'/bank-'+k,k+'/bank-'+k+'-sol',k+'/theory',k+'/theory-sol',k+'/library-sol'])],PARTS=32;
const part=id=>parseInt(id.slice(0,2),16)%PARTS;
// the scramble: a stream of 32-bit numbers from the file's own name, laid over it; the same again takes it off (js/lazy.js has the same)
function scramble(buf,name){let s=2166136261;for(const c of name)s=Math.imul(s^c.charCodeAt(0),16777619);s|=1;const b=Buffer.from(buf),n=b.length;let i=0;
  for(;i+4<=n;i+=4){s^=s<<13;s^=s>>>17;s^=s<<5;b.writeInt32LE(b.readInt32LE(i)^s,i)}for(;i<n;i++)b[i]^=s>>>8*(i&3);return b}
const sha=b=>crypto.createHash('sha1').update(b).digest('hex').slice(0,10),read=f=>fs.readFileSync(path.join(R,f+'.json')),pad=i=>String(i).padStart(2,'0');
const cut=b=>{const S=JSON.parse(b),P=Array.from({length:PARTS},()=>({}));for(const id in S)P[part(id)][id]=S[id];return P};
const names=()=>JSON.parse((/self\.QBF=(\{[^}]*\})/.exec(fs.readFileSync(I,'utf8'))||[,'{}'])[1]);
const open=n=>zlib.gunzipSync(scramble(fs.readFileSync(path.join(D,n+'.bin')),n));
function pack(){fs.mkdirSync(D,{recursive:true});const F={},keep=new Set();let made=0;
  const put=(n,b)=>{keep.add(n+'.bin');const p=path.join(D,n+'.bin');if(fs.existsSync(p))return;fs.writeFileSync(p,scramble(zlib.gzipSync(b,{level:9}),n));made++};
  for(const f of FILES){const b=read(f),n=F[f]=sha(Buffer.concat([Buffer.from(f),b]));/-sol$/.test(f)?cut(b).forEach((p,i)=>put(n+'-'+pad(i),Buffer.from(JSON.stringify(p)))):put(n,b)}
  let gone=0;for(const f of fs.readdirSync(D))if(!keep.has(f)){fs.unlinkSync(path.join(D,f));gone++}
  const t=fs.readFileSync(I,'utf8'),u=t.replace(/self\.QBF=\{[^}]*\}/,()=>'self.QBF='+JSON.stringify(F));if(!u.includes('self.QBF='))throw new Error('index.html has no self.QBF');if(u!==t)fs.writeFileSync(I,u);
  return{made,gone,names:F}}
// a published file, readable again. Solutions come back with their questions in the order of the parts: the same solutions, another order
function whole(f,F){if(!/-sol$/.test(f))return open(F[f]);const S={};for(let i=0;i<PARTS;i++)Object.assign(S,JSON.parse(open(F[f]+'-'+pad(i))));return Buffer.from(JSON.stringify(S))}
function check(){const F=names();let bad=0;for(const f of FILES){let ok=false;try{const a=whole(f,F),b=read(f);ok=a.equals(b);if(!ok&&/-sol$/.test(f)){const x=JSON.parse(a),y=JSON.parse(b),o={};for(const k in y)o[k]=x[k];ok=Object.keys(x).length===Object.keys(y).length&&Buffer.from(JSON.stringify(o)).equals(b)}}catch(e){console.log(e.message)}if(!ok){bad++;console.log('DIFFERENT',f)}}
  console.log(bad?bad+' differ':'all '+FILES.length+' unpack to the readable files');return !bad}
module.exports={pack,check,names,FILES};
if(require.main===module){
  if(process.argv.includes('--check'))process.exit(check()?0:1);
  const k=process.argv.indexOf('--unpack');if(k>0){const out=path.resolve(process.argv[k+1]||R),F=names();for(const f of FILES){const p=path.join(out,f+'.json');if(fs.existsSync(p)){console.log('there already, left alone:',p);continue}fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,whole(f,F))}process.exit(0)}
  const r=pack();console.log(r.made,'packed,',r.gone,'old ones removed')}
