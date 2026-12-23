/* Sets the version stamp in index.html from the contents of every script, style and data file. Run it after changing any
   of them, before a commit: the service worker keeps stamped files for good, so an old stamp means old files.
   node tools/stamp.cjs           sets it
   node tools/stamp.cjs --check   only says whether it is right (exit code 1 if not) */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..'),I=path.join(R,'index.html');
const h=crypto.createHash('sha1');
for(const d of['css','js','maths','physics','chem','bio','english','quant','music'])walk(d);
function walk(d){for(const f of fs.readdirSync(path.join(R,d)).sort()){if(/^(fig|vendor|fonts|model)$/.test(f))continue;const p=path.join(d,f);
  if(fs.statSync(path.join(R,p)).isDirectory())walk(p);else if(/\.(js|css|json)$/.test(f))h.update(p.replace(/\\/g,'/')).update(fs.readFileSync(path.join(R,p),'utf8').replace(/\r\n/g,'\n'))}}
const v=h.digest('hex').slice(0,10),t=fs.readFileSync(I,'utf8'),old=(/QBV='([^']+)'/.exec(t)||[])[1];
if(process.argv.includes('--check')){console.log(old===v?'stamp is right: '+v:'stamp is '+old+', should be '+v);process.exit(old===v?0:1)}
fs.writeFileSync(I,old===v?t:t.split(old).join(v).replace(/QBT=\d+/,'QBT='+Math.floor(Date.now()/1000))); // QBT: when this version was made, so a page never takes an older copy for an update
console.log(old+' -> '+v);
