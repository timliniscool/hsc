/* The README's pictures: icons/readme/*.svg. An animated banner (the subjects in orbit round a star, as on the home page) and a tile for each
   subject. The symbols and the number of questions are read from index.html, so run it again when those change: node tools/readme-art.cjs */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),OUT=path.join(R,'icons/readme');
const H=fs.readFileSync(path.join(R,'index.html'),'utf8');
const glyph=id=>[...H.matchAll(new RegExp('<symbol id="'+id+'" viewBox="0 0 24 24">([\\s\\S]*?)</symbol>','g'))].pop()[1];
const [,total,subjects]=/Always free: ([\d,]+) practice questions[^"]*? in (\d+) subjects/.exec(H);
const S=[['maths','Mathematics','i-maths',212],['physics','Physics','i-physics',190],['chem','Chemistry','i-chem',262],['bio','Biology','i-bio',140],['english','English','i-english',28],['history','History','i-history',8],['economics','Economics','i-econ',158],['business','Business','i-biz',44],['legal','Legal Studies','i-legal',24],['music','Music','i-music',322]];
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,f=(x,d=1)=>+x.toFixed(d);
const STILL='@media (prefers-reduced-motion:reduce){*{animation-play-state:paused!important}}';

function banner(){
  const W=1280,Ht=520,CX=880,CY=260,T=-9*Math.PI/180,RX=[150,225,305,390],K=.5,N=48;
  const at=(r,a)=>{const x=Math.cos(a)*r,y=Math.sin(a)*r*K;return[CX+x*Math.cos(T)-y*Math.sin(T),CY+x*Math.sin(T)+y*Math.cos(T)]};
  // which subjects share an orbit, and how long once round takes
  const lanes=[[0],[1,6],[2,4,8],[3,5,7,9]],secs=[26,40,58,80];let css='',planets='';
  lanes.forEach((l,i)=>{
    // each step: where it is, larger and brighter at the front
    const steps=[];for(let k=0;k<=N;k++){const a=k/N*2*Math.PI,[x,y]=at(RX[i],a),d=(Math.sin(a)+1)/2;steps.push(`${f(k/N*100,2)}%{transform:translate(${f(x)}px,${f(y)}px) scale(${f(.78+.34*d,3)});opacity:${f(.62+.38*d,2)}}`)}
    css+=`@keyframes o${i}{${steps.join('')}}.o${i}{animation:o${i} ${secs[i]}s linear infinite}`;
    l.forEach((s,j)=>{const[,,g,h]=S[s];planets+=`<g class="o${i}" style="animation-delay:-${f(secs[i]*(j/l.length+.09+i*.17),2)}s"><circle r="34" fill="hsl(${h} 90% 60%)" opacity=".16"/><circle r="25" fill="hsl(${h} 45% 13%)" stroke="hsl(${h} 85% 68%)" stroke-width="1.6"/><g transform="translate(-14.4 -14.4) scale(1.2)" fill="none" stroke="hsl(${h} 95% 86%)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${glyph(g)}</g></g>`})});
  const stars=Array.from({length:120},()=>`<circle cx="${f(rnd()*W)}" cy="${f(rnd()*Ht)}" r="${f(.5+rnd()*1.1)}" opacity="${f(.2+rnd()*.6,2)}"${rnd()<.25?` class="tw" style="animation-delay:-${f(rnd()*5)}s"`:''}/>`).join('');
  const rings=RX.map((r,i)=>`<ellipse cx="${CX}" cy="${CY}" rx="${r}" ry="${r*K}" transform="rotate(-9 ${CX} ${CY})" stroke-opacity="${f(.5-.08*i,2)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Ht}" role="img" aria-label="HSC Question Bank: ${total} questions, ${subjects} subjects, always free">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#060b18"/><stop offset=".55" stop-color="#0a1730"/><stop offset="1" stop-color="#071022"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#7dd3fc" stop-opacity=".75"/><stop offset=".3" stop-color="#0ea5e9" stop-opacity=".32"/><stop offset="1" stop-color="#0369a1" stop-opacity="0"/></radialGradient>
<radialGradient id="sun" cx=".4" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#bae6fd"/><stop offset="1" stop-color="#0ea5e9"/></radialGradient>
<linearGradient id="ink" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#9fdcff"/></linearGradient><clipPath id="c"><rect width="${W}" height="${Ht}" rx="28"/></clipPath></defs>
<style>${css}.tw{animation:tw 5s ease-in-out infinite}@keyframes tw{50%{opacity:.08}}.gl{transform-origin:${CX}px ${CY}px;animation:gl 7s ease-in-out infinite}@keyframes gl{50%{transform:scale(1.12)}}${STILL}</style>
<g clip-path="url(#c)"><rect width="${W}" height="${Ht}" fill="url(#bg)"/><g fill="#dbeafe">${stars}</g>
<circle class="gl" cx="${CX}" cy="${CY}" r="200" fill="url(#glow)"/><g fill="none" stroke="#7dd3fc" stroke-width="1.2">${rings}</g><circle cx="${CX}" cy="${CY}" r="36" fill="url(#sun)"/>${planets}
<g font-family="Georgia,'Times New Roman',serif" fill="url(#ink)" font-size="82" letter-spacing="-2"><text x="70" y="206">HSC</text><text x="70" y="290">Question</text><text x="70" y="374">Bank</text></g>
<text x="74" y="426" font-family="-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" font-size="25" fill="#9fb8d4">${total} questions. Always free.</text></g></svg>`}

const tile=([,name,g,h],i)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150" role="img" aria-label="${name}">
<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 55% 17%)"/><stop offset="1" stop-color="hsl(${h} 60% 8%)"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="hsl(${h} 90% 60%)" stop-opacity=".5"/><stop offset="1" stop-color="hsl(${h} 90% 60%)" stop-opacity="0"/></radialGradient></defs>
<style>.r{transform-origin:100px 60px;animation:r ${18+i%4*4}s linear infinite}@keyframes r{to{transform:rotate(360deg)}}.p{transform-origin:100px 60px;animation:p 5s ease-in-out -${i*.7}s infinite}@keyframes p{50%{transform:scale(1.18)}}${STILL}</style>
<rect x=".75" y=".75" width="198.500" height="148.500" rx="18" fill="url(#b)" stroke="hsl(${h} 70% 55%)" stroke-opacity=".45" stroke-width="1.5"/>
<circle class="p" cx="100" cy="60" r="50" fill="url(#g)"/><g class="r"><circle cx="100" cy="60" r="38" fill="none" stroke="hsl(${h} 85% 70%)" stroke-opacity=".5" stroke-dasharray="2 7" stroke-linecap="round"/><circle cx="138" cy="60" r="3.6" fill="hsl(${h} 95% 80%)"/></g>
<g transform="translate(79 39) scale(1.75)" fill="none" stroke="hsl(${h} 95% 88%)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${glyph(g)}</g>
<text x="100" y="129" text-anchor="middle" font-family="-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" font-size="18" font-weight="600" fill="#fff">${name}</text></svg>`;
fs.mkdirSync(OUT,{recursive:true});fs.writeFileSync(path.join(OUT,'banner.svg'),banner());S.forEach((s,i)=>fs.writeFileSync(path.join(OUT,s[0]+'.svg'),tile(s,i)));
console.log(S.length+1,'pictures,',total,'questions');
