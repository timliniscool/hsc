/* Takes the subjects added on 23 December 2026 off the site (Legal Studies, Economics, Business Studies, History): their entries in the menu, their question files, pages,
   share pictures and counts. Everything else stays as it is. The readable files and the importer stay on this computer, so they can go up again.
     node tools/extra-recall.cjs [legal …]    all of them, or only those named
   Then commit and push, and in ../hsc-media: git rm -r legal economics business history, commit, push (it prints both). */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),R=path.join(__dirname,'..'),J=path.join(__dirname,'extra.json'),up=JSON.parse(fs.readFileSync(J,'utf8')),off=process.argv.slice(2).length?process.argv.slice(2):up.slice(),left=up.filter(k=>!off.includes(k));
fs.writeFileSync(J,JSON.stringify(left)+'\n');
const F=path.join(R,'js/site.js'),t=fs.readFileSync(F,'utf8'),u=t.replace(/const EXTRA=\[[^\]]*\];/,()=>"const EXTRA=["+left.map(k=>"'"+k+"'").join(',')+"];");if(u===t)throw new Error('no EXTRA list in js/site.js');fs.writeFileSync(F,u);
for(const k of off){for(const d of['','theory','essays','library','flagged','ticked']){const f=path.join(R,k,d,'index.html');if(fs.existsSync(f))fs.unlinkSync(f);if(d&&fs.existsSync(path.join(R,k,d)))fs.rmdirSync(path.join(R,k,d))}const p=path.join(R,'icons/share',k+'.png');if(fs.existsSync(p))fs.unlinkSync(p)}
for(const a of[['stamp.cjs'],['share-cards.cjs','--pages'],['stamp.cjs'],['stamp.cjs','--check']])console.log(execFileSync(process.execPath,[path.join(__dirname,a[0]),...a.slice(1)],{cwd:R,encoding:'utf8'}).trim());
console.log('off the site:',off.join(', '),'| still up:',left.join(', ')||'none');
console.log("next:  git add -A . ':!HANDOFF.md' ; git commit -m \"Added subjects taken down\" ; git push origin HEAD:main");
console.log('then in ../hsc-media:  git rm -r -q '+off.join(' ')+' ; git commit -m "Added subjects taken down" ; git push');
