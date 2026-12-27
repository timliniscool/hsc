/* Sets the version stamp in index.html from the contents of every script, style and data file. Run it after changing any
   of them, before a commit: the service worker keeps stamped files for good, so an old stamp means old files.
   node tools/stamp.cjs           sets it
   node tools/stamp.cjs --check   only says whether it is right (exit code 1 if not) */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..'),I=path.join(R,'index.html');
// the question files first: packed, and their names (which change with what they hold) put in index.html
const P=require('./pack-banks.cjs'),chk=process.argv.includes('--check');if(chk){if(!P.check())process.exit(1)}else{const r=P.pack();console.log(r.made+' question files packed, '+r.gone+' old ones removed')}
// what each subject needs offline
const OFF=require('./offline.cjs');if(chk){if(!OFF.check()){console.log('the lists for offline use are old: run node tools/stamp.cjs');process.exit(1)}}else OFF.write();
const QBD=crypto.createHash('sha1').update(JSON.stringify(P.names())).digest('hex').slice(0,10);
const h=crypto.createHash('sha1');
for(const d of['css','js','music'])walk(d);
function walk(d){for(const f of fs.readdirSync(path.join(R,d)).sort()){if(/^(fig|vendor|fonts|model)$/.test(f))continue;const p=path.join(d,f);
  if(fs.statSync(path.join(R,p)).isDirectory())walk(p);else if(/\.(js|css|json)$/.test(f))h.update(p.replace(/\\/g,'/')).update(fs.readFileSync(path.join(R,p),'utf8').replace(/\r\n/g,'\n'))}}
// how many questions each subject has, for the menu (the banks load only when a subject is opened)
const count=(d,l)=>l.reduce((s,f)=>s+JSON.parse(fs.readFileSync(path.join(R,d,'bank-'+f+'.json'),'utf8')).questions.filter(q=>!q.inv).length,0);
const N=JSON.stringify({maths:count('maths',['adv','mx1','mx2'])+JSON.parse(fs.readFileSync(path.join(R,'maths/banks.json'),'utf8')).banks.filter(b=>b.trials).reduce((s,b)=>s+b.count,0),physics:count('physics',['phys']),chem:count('chem',['chem']),bio:count('bio',['bio']),english:count('english',['eng']),quant:count('quant',['quant']),...Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname,'extra.json'),'utf8')).map(k=>[k,count(k,[k])]))}).replace(/"/g,'');
const v=h.digest('hex').slice(0,10),was=fs.readFileSync(I,'utf8'),t=was.replace(/self\.QBN=\{[^}]*\}/,'self.QBN='+N).replace(/self\.QBD='[^']*'/,"self.QBD='"+QBD+"'"),old=(/QBV='([^']+)'/.exec(t)||[])[1];
if(process.argv.includes('--check')){if(t!==was){console.log('the counts or the question files in index.html are old');process.exit(1)}const top=/<script>\n\/\/ the version stamp[\s\S]*?<\/script>/,norm=x=>x.replace(/\r\n/g,'\n'),mine=(top.exec(norm(was))||[])[0],stale=[...fs.readFileSync(path.join(R,'sitemap.xml'),'utf8').matchAll(/hsc\/([\w\/]+)\/<\/loc>/g)].map(m=>m[1]).filter(d=>(top.exec(norm(fs.readFileSync(path.join(R,d,'index.html'),'utf8')))||[])[0]!==mine);if(!mine||stale.length){console.log('pages from another version: run node tools/share-cards.cjs --pages',stale.slice(0,4).join(' '));process.exit(1)}console.log(old===v?'stamp is right: '+v:'stamp is '+old+', should be '+v);process.exit(old===v?0:1)}
fs.writeFileSync(I,t===was&&old===v?t:t.split(old).join(v).replace(/QBT=\d+/,'QBT='+Math.floor(Date.now()/1000))); // QBT: when this version was made, so a page never takes an older copy for an update
console.log(old+' -> '+v);
