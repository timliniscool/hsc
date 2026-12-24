// the choice of Ancient, Modern and Extension belongs to History alone, and no subject's lessons may be hidden by it
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),src=fs.readFileSync(path.join(R,'js/maths/maths.js'),'utf8');
const m=/const (D3=\[[^\]]*\],docs=[^;]*);/.exec(src);if(!m)throw Error('the line that decides on documents was not found');
const docs=new Function('TH','const '+m[1]+';return docs');let bad=0;
for(const s of ['music','history','physics','bio','chem','legal','economics','business']){const f=path.join(R,s,'theory.json');if(!fs.existsSync(f))continue;const T=JSON.parse(fs.readFileSync(f,'utf8')),L=T.lessons||T,d=docs(L);
  if((s==='history')!==(d.length===3)){bad++;console.log('BAD',s,d)}
  if(d.length&&L.some(l=>!l.part&&!d.includes(l.doc))){bad++;console.log('BAD',s,'has lessons in no document')}}
if(bad)process.exit(1);console.log('theory documents pass');
