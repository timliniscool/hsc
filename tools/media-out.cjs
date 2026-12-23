/* Takes the pictures and recordings out of this repo, once github.com/timliniscool/hsc-media has them all and the live site is
   reading them from there. It changes no history: older versions still hold them.
     node tools/media-out.cjs         checks only: every file here is in ../hsc-media, byte for byte, and pushed
     node tools/media-out.cjs --go    then stops tracking them, and makes each folder here a link to the one in ../hsc-media, so
                                      that every tool that reads or writes chem/fig (and so on) works as before. Commit afterwards.
   From then on, new or changed pictures are committed and pushed in ../hsc-media. */
'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),R=path.join(__dirname,'..'),M=path.join(R,'../hsc-media');
const DIRS=['audio','maths/fig','quant/fig','bio/fig','physics/fig','english/fig','chem/fig','legal/fig','economics/fig','business/fig','history/fig'],git=(d,...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8',maxBuffer:1e9});
const tree=d=>new Map(git(d,'ls-tree','-r','HEAD',...DIRS).trim().split('\n').filter(Boolean).map(l=>{const[a,p]=l.split('\t');return[p,a.split(' ')[2]]}));
const here=tree(R),there=tree(M),miss=[...here].filter(([p,h])=>there.get(p)!==h).map(x=>x[0]);
git(M,'fetch','-q');const pushed=git(M,'rev-parse','HEAD')===git(M,'rev-parse','origin/main');
const dirty=git(R,'status','--porcelain','--',...DIRS).trim();
console.log(here.size,'files here,',miss.length,'not in hsc-media the same way',miss.slice(0,5),pushed?'(hsc-media is pushed)':'(hsc-media is NOT pushed)',dirty?'and changes here that are not committed':'');
if(miss.length||!pushed||dirty)process.exit(1);
if(!process.argv.includes('--go')){console.log('Ready. Run it again with --go to take them out.');process.exit(0)}
git(R,'rm','-r','-q','--cached',...DIRS);
const I=path.join(R,'.gitignore'),ig=fs.existsSync(I)?fs.readFileSync(I,'utf8'):'';fs.writeFileSync(I,ig.replace(/\n?$/,ig?'\n':'')+'# pictures and recordings: github.com/timliniscool/hsc-media\n'+DIRS.map(d=>'/'+d).join('\n')+'\n');
for(const d of DIRS){const at=path.join(R,d),old=at+'.old';fs.renameSync(at,old);fs.symlinkSync(path.join(M,d),at,'junction');fs.rmSync(old,{recursive:true})}
git(R,'add','.gitignore');console.log('Done: they are links now. Check the site, then commit.');
