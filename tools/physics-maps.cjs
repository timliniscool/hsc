/* Builds physics/maps.json: the Cognito flowcharts and concept maps (TikZ, boxes and arrows) as data, so the theory
   page can draw them large and interactive (js/theory-maps.js) instead of as a small picture.
   node tools/physics-maps.cjs "<Problems in HSC Physics folder>"
   Each map: {w,h (cm), nodes:[{id,x,y,w,h,shape,fill,draw,size,bold,ital,rot,anchor,tw,html}], edges:[{pts,ops,arrow,back,dash,dot,from,to}],
   rects:[{x,y,w,h,fill,draw,dash,dot}]}. y grows downwards; the page lays the boxes out, then draws the arrows to their edges. */
const fs=require('fs'),path=require('path');
const SRC=process.argv[2];if(!SRC)throw new Error('usage: node tools/physics-maps.cjs "<Problems in HSC Physics folder>"');
const DIR=path.join(SRC,'Cognito theory','tikz'),OUT=path.join(__dirname,'..','physics','maps.json');
const LIST=['t190_11','t190_12','t191_07','t191_08','t191_11','t191_12','t192_16','t192_17','t192_18','t210_04'];

// balanced {...} / [...] reader
function grab(s,i,o,c){let d=0,j=i;for(;j<s.length;j++){if(s[j]==='\\'){j++;continue}if(s[j]===o)d++;else if(s[j]===c){d--;if(!d)return [s.slice(i+1,j),j+1]}}return [s.slice(i+1),s.length]}
function splitTop(s,sep=','){const out=[];let d=0,cur='';for(let i=0;i<s.length;i++){const ch=s[i];if(ch==='\\'){cur+=ch+(s[i+1]||'');i++;continue}if('{[('.includes(ch))d++;else if('}])'.includes(ch))d--;if(ch===sep&&!d){out.push(cur);cur=''}else cur+=ch}if(cur.trim())out.push(cur);return out.map(x=>x.trim()).filter(Boolean)}
// options with styles expanded: a flat list of key=value / keys
function opts(str,styles,depth=0){const o={};if(!str)return o;for(const part of splitTop(str)){const m=/^([^=]+?)\s*=\s*([\s\S]*)$/.exec(part);const k=(m?m[1]:part).trim(),v=m?m[2].trim().replace(/^\{([\s\S]*)\}$/,'$1'):true;
  if(!m&&styles[k]&&depth<5){Object.assign(o,opts(styles[k],styles,depth+1));o['_'+k]=true;continue}o[k]=v}return o}
const num=v=>{if(v==null)return 0;const m=/(-?[\d.]+)\s*(cm|mm|pt)?/.exec(String(v));if(!m)return 0;const n=+m[1];return m[2]==='mm'?n/10:m[2]==='pt'?n/28.4527:n};
const fillOf=c=>{if(!c||c===true||c==='none')return null;if(c==='white')return 1;const m=/pGrey!(\d+)/.exec(c);if(m){const p=+m[1]/100;return /black/.test(c)?Math.max(0,1-p):1-p*.55}if(/black/.test(c))return 0;return .9};
const fontSize=f=>{const m=/\\fontsize\{?([\d.]+)/.exec(f||'');if(m)return +m[1];if(/\\footnotesize/.test(f||''))return 8;if(/\\scriptsize/.test(f||''))return 7;if(/\\small/.test(f||''))return 9;return null};

// node text: TeX to HTML; maths stays as $...$ for KaTeX on the page
function texHtml(s){const maths=[];
  s=s.replace(/\$([^$]*)\$|\\\(([\s\S]*?)\\\)/g,(_,a,b)=>'\u0002'+(maths.push(a!=null?a:b)-1)+'\u0002');
  let size=null;s=s.replace(/\\fontsize\{?([\d.]+)\}?\{?[\d.]*\}?\s*\\selectfont\s*/g,(_,a)=>{if(size==null)size=+a;return ''});
  s=s.replace(/\\(?:footnotesize|scriptsize|small|normalsize|relax|centering|hyphenpenalty=\d+)\s*/g,'');
  s=s.replace(/\\\\(\[[^\]]*\])?/g,'<br>');
  for(let k=0;k<4;k++)s=s.replace(/\\textbf\{((?:[^{}]|\{[^{}]*\})*)\}/g,'<b>$1</b>').replace(/\\textit\{((?:[^{}]|\{[^{}]*\})*)\}/g,'<i>$1</i>').replace(/\\(?:underline|uline)\{((?:[^{}]|\{[^{}]*\})*)\}/g,'<u>$1</u>').replace(/\\(?:mbox|text|textrm|parbox\{[^}]*\})\{((?:[^{}]|\{[^{}]*\})*)\}/g,'$1')
    .replace(/\{\\bfseries\s*((?:[^{}]|\{[^{}]*\})*)\}/g,'<b>$1</b>').replace(/\{\\itshape\s*((?:[^{}]|\{[^{}]*\})*)\}/g,'<i>$1</i>');
  let bold=false,ital=false;s=s.replace(/^\s*((?:\\bfseries|\\itshape)\s*)+/,m=>{bold=/bfseries/.test(m);ital=/itshape/.test(m);return ''});
  s=s.replace(/\\bfseries\s*([^<]*)/g,'<b>$1</b>').replace(/\\itshape\s*([^<]*)/g,'<i>$1</i>');
  s=s.replace(/``/g,'“').replace(/''/g,'”').replace(/`/g,'‘').replace(/(\w)'(\w)/g,'$1’$2').replace(/\\&/g,'&amp;').replace(/\\%/g,'%').replace(/~/g,'&nbsp;').replace(/\\checkmark/g,'✓').replace(/\\textasciicircum\{?\}?/g,'^').replace(/\\ldots/g,'…').replace(/\\quad|\\qquad/g,' ');
  s=s.replace(/\\([a-zA-Z]+)/g,(_,c)=>'\u0002'+(maths.push('\\'+c)-1)+'\u0002'); // a maths command written outside $...$
  s=s.replace(/[{}]/g,'').replace(/\s+/g,' ').trim();
  s=s.replace(/\u0002(\d+)\u0002/g,(_,i)=>'$'+maths[i]+'$');
  return {html:s,size,bold,ital}}

function parse(src,name){
  const T=src.replace(/(^|[^\\])%.*$/gm,'$1');
  const head=/\\begin\{tikzpicture\}\s*\[/.exec(T);const styles={};let base={};
  if(head){const [o]=grab(T,head.index+head[0].length-1,'[',']');for(const p of splitTop(o)){const m=/^([\w-]+)\/\.style\s*=\s*\{([\s\S]*)\}$/.exec(p);if(m)styles[m[1]]=m[2];else{const n=/^([^=]+)=([\s\S]*)$/.exec(p);if(n)base[n[1].trim()]=n[2].trim()}}}
  for(const m of T.matchAll(/\\tikzset\{([\s\S]*?)\}\s*$/gm))for(const p of splitTop(m[1])){const s=/^([\w-]+)\/\.style\s*=\s*\{([\s\S]*)\}$/.exec(p);if(s)styles[s[1]]=s[2]}
  const baseSize=fontSize(base.font)||10,XS=num(base.x||1)||1,YS=num(base.y||1)||1;
  const body=T.slice(head?T.indexOf(']',head.index)+1:0).replace(/\\end\{tikzpicture\}[\s\S]*/,'');
  // statements, split on ; at top level
  const stm=[];{let d=0,cur='';for(let i=0;i<body.length;i++){const ch=body[i];if(ch==='\\'){cur+=ch+(body[i+1]||'');i++;continue}if(ch==='{')d++;else if(ch==='}')d--;if(ch===';'&&d<=0){stm.push(cur.trim());cur=''}else cur+=ch}}
  const nodes=[],edges=[],rects=[],byId={};let skipped=0;
  const anc=p=>{const n=byId[p.n],w=(Math.max(n.w,n.tw)||1)/2,h=(n.h||.3)/2,a=p.a||'center';return {x:n.x+(/east/.test(a)?w:/west/.test(a)?-w:0),y:n.y+(/south/.test(a)?h:/north/.test(a)?-h:0)}};
  const pt=s=>{const m=/^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/.exec(s);return m?{x:+m[1]*XS,y:-m[2]*YS}:null};
  for(let st of stm){if(!st)continue;
    if(/^\\(foreach|providecommand|renewcommand|begin\{scope|end\{scope|def\b)/.test(st)){skipped++;continue}
    let m;
    if((m=/^\\node\b/.exec(st))){let i=m[0].length,o='';if(st[i]==='['){[o,i]=grab(st,i,'[',']')}
      let rest=st.slice(i).trim();let id=null;const idm=/^\(([^)]*)\)\s*/.exec(rest);if(idm&&!/,/.test(idm[1])){id=idm[1];rest=rest.slice(idm[0].length)}
      const at=/at\s*\(([^)]*)\)\s*/.exec(rest);if(!at){skipped++;continue}const p=pt(at[1]);if(!p){skipped++;continue}
      rest=rest.slice(at.index+at[0].length);if(!id){const id2=/^\(([^)]*)\)\s*/.exec(rest);if(id2){id=id2[1];rest=rest.slice(id2[0].length)}}
      const bi=rest.indexOf('{');if(bi<0){skipped++;continue}const [txt]=grab(rest,bi,'{','}');
      const O=opts(o,styles),t=texHtml(txt),fs=fontSize(O.font)||t.size||baseSize;
      const n={id:id||null,x:p.x,y:p.y,w:num(O['minimum width']),h:num(O['minimum height']),tw:num(O['text width']),
        shape:O['rounded rectangle']?'pill':O.circle?'circle':(O['rounded corners']?'round':'rect'),fill:fillOf(O.fill),draw:!!(O.draw&&O.draw!=='none'),
        size:+(fs/baseSize).toFixed(3),bold:t.bold||/\\bfseries/.test(O.font||''),ital:t.ital||/\\itshape/.test(O.font||''),rot:O.rotate?+O.rotate:0,anchor:O.anchor||'center',html:t.html};
      if(!n.html&&!n.draw){continue}nodes.push(n);if(id)byId[id]=n;continue}
    if((m=/^\\(draw|fill|path)\b/.exec(st))){let i=m[0].length,o='';if(st[i]==='['){[o,i]=grab(st,i,'[',']')}const O=opts(o,styles),path=st.slice(i).trim();
      const rm=/^\(([^)]*)\)\s*rectangle\s*\(([^)]*)\)$/.exec(path);
      if(rm){const a=pt(rm[1]),b=pt(rm[2]);if(a&&b){rects.push({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y),fill:m[1]==='fill'?fillOf(Object.keys(O).find(k=>/pGrey|white|black/.test(k))||O.fill):fillOf(O.fill),draw:m[1]!=='fill',dash:!!(O.dashed||O._dsh),dot:!!O.dotted})}continue}
      if(m[1]==='fill'){skipped++;continue}
      // a path: points joined by --, -|, |-, to[..]; ++(dx,dy) relative
      const toks=[...path.matchAll(/(\+\+)?\(([^()]*(?:\([^()]*\)[^()]*)*)\)|--|-\||\|-|to\s*\[[^\]]*\]|circle/g)];if(!toks.length){skipped++;continue}
      const pts=[],ops=[];let op=null,cur=null,bad=false;
      for(const t of toks){const w=t[0];if(w==='--'||w==='-|'||w==='|-'){op=w;continue}if(/^to/.test(w)){op='--';continue}if(w==='circle'){bad=true;break}
        const inner=t[2];let P;const c=pt(inner);
        if(t[1]){if(!c||!cur){bad=true;break}const b0=cur.n?anc(cur):cur;P={x:b0.x+c.x,y:b0.y+c.y}}
        else if(c)P=c;else{const nm=/^([\w-]+)(?:\.(\w+(?:\s\w+)?))?$/.exec(inner.trim());if(!nm||!byId[nm[1]]){bad=true;break}P={n:nm[1],a:nm[2]||null}}
        if(pts.length)ops.push(op||'--');else if(op){}pts.push(P);op=null;cur=P}
      if(bad||pts.length<2){skipped++;continue}
      const a=o.match(/(<?)-(>|\{?Stealth|\{?Latex)/)||null,ar=!!(O._fl||O._ar||O._da||a||O['->']||O['<->']),back=!!(O['<->']||/<-/.test(o)&&!/^-/.test(o.trim()));
      edges.push({pts,ops,arrow:ar,back,dash:!!(O.dashed||O._da||O._dsh),dot:!!O.dotted,thin:!!O.thin,grey:/pGrey/.test(o)});continue}
    skipped++}
  // size: the picture's extent
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const ext=(x,y)=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)};
  nodes.forEach(n=>{const w=Math.max(n.w,n.tw)||1,h=n.h||.3;ext(n.x-w/2,n.y-h/2);ext(n.x+w/2,n.y+h/2)});rects.forEach(r=>{ext(r.x,r.y);ext(r.x+r.w,r.y+r.h)});
  edges.forEach(e=>e.pts.forEach(p=>{if(!p.n)ext(p.x,p.y)}));
  const pad=.15;x0-=pad;y0-=pad;x1+=pad;y1+=pad;
  const sh=p=>{p.x=+(p.x-x0).toFixed(3);p.y=+(p.y-y0).toFixed(3)};nodes.forEach(sh);rects.forEach(sh);edges.forEach(e=>e.pts.forEach(p=>{if(!p.n)sh(p)}));
  // which boxes each arrow joins (through junctions such as a bus line), for tracing paths on the page
  const approx=p=>{if(!p.n)return p;const n=byId[p.n],w=(Math.max(n.w,n.tw)||1)/2,h=(n.h||.3)/2,a=p.a||'center';return {x:n.x+(/east/.test(a)?w:/west/.test(a)?-w:0),y:n.y+(/south/.test(a)?h:/north/.test(a)?-h:0)}};
  const segs=e=>{const P=e.pts.map(approx),out=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],o=e.ops[i-1];if(o==='-|'){out.push([a,{x:b.x,y:a.y}],[{x:b.x,y:a.y},b])}else if(o==='|-'){out.push([a,{x:a.x,y:b.y}],[{x:a.x,y:b.y},b])}else out.push([a,b])}return out};
  const onSeg=(p,[a,b])=>{const L=Math.hypot(b.x-a.x,b.y-a.y)||1e-9,t=((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/L/L;if(t<-.01||t>1.01)return false;const qx=a.x+t*(b.x-a.x),qy=a.y+t*(b.y-a.y);return Math.hypot(p.x-qx,p.y-qy)<.04};
  edges.forEach((e,i)=>{e.i=i;const f=e.pts[0],l=e.pts[e.pts.length-1];e.from=f.n?[f.n]:[];e.to=l.n?[l.n]:[];e._s=segs(e)});
  edges.forEach(e=>{const f=e.pts[0],l=e.pts[e.pts.length-1];
    if(!f.n)edges.forEach(g=>{if(g!==e&&g._s.some(s=>onSeg(f,s)))(e.up=e.up||[]).push(g.i)});
    if(!l.n)edges.forEach(g=>{if(g!==e&&g._s.some(s=>onSeg(l,s)))(e.dn=e.dn||[]).push(g.i)})});
  edges.forEach(e=>{delete e._s;delete e.i});
  nodes.forEach((n,i)=>{if(!n.id)n.id='_'+i});
  return {pt:baseSize,w:+(x1-x0).toFixed(3),h:+(y1-y0).toFixed(3),nodes,edges,rects,skipped}}

const out={};
for(const f of LIST){const p=path.join(DIR,f+'.tex');if(!fs.existsSync(p))continue;const m=parse(fs.readFileSync(p,'utf8'),f);
  console.log(f,'nodes',m.nodes.length,'edges',m.edges.length,'rects',m.rects.length,'skipped',m.skipped,(m.w).toFixed(1)+'×'+m.h.toFixed(1)+'cm');
  delete m.skipped;out['tikz-'+f]=m}
fs.writeFileSync(OUT,JSON.stringify(out));console.log('wrote',OUT,(fs.statSync(OUT).size/1024).toFixed(0),'KB');
