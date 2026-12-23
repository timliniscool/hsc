/* mhchem's \ce{…} as plain TeX that KaTeX can draw (the site doesn't carry KaTeX's mhchem extension). ce('2H2O <=> …') -> TeX;
   expand(tex) does every \ce in a piece of LaTeX, putting it in $…$ unless it's in maths already. */
const arg=(s,i)=>{let d=0;for(let j=i;j<s.length;j++){if(s[j]==='\\'){j++;continue}if(s[j]==='{')d++;else if(s[j]==='}'&&--d===0)return[s.slice(i+1,j),j+1]}return[s.slice(i+1),s.length]};
const label=t=>{if(/\\ce\{.*\\ce\{/.test(t))return t.replace(/\\ce\{((?:[^{}]|\{[^{}]*\})*)\}/g,(_,y)=>ce(y));if(/^\S*\^\S*$/.test(t)&&/[A-Z]/.test(t)&&!/\\/.test(t))return ce(t);if(/^\s*\\ce\{/.test(t)){const a=arg(t,t.indexOf('{'));if(!t.slice(a[1]).trim())return ce(a[0])}t=t.replace(/\$([^$]*)\$/g,'$1').replace(/\\textdegree\s*/g,'°').trim();return/^\\(ce|text|h)/.test(t)||/\\nu/.test(t)?t:t.split(/(\s+)/).map(w=>/^\s+$/.test(w)?'\\ ':/^[A-Z][A-Za-z]?\d|^[A-Z][a-z]?[A-Z(]|\d$/.test(w)&&/[A-Z]/.test(w)?ce(w):'\\text{'+w.replace(/([%&#_])/g,'\\$1')+'}').join('')};
function ce(s){
  s=s.replace(/\\textdegree\s*/g,'°').replace(/\\rightarrow/g,'->').replace(/\s+/g,' ').trim();let o='',i=0,start=true;
  const run=[];const rm=x=>'\\mathrm{'+x+'}';
  let last='';while(i<s.length){const r=s.slice(i),c=s[i];let m;if(!/[_^\d+-]/.test(c))last='';
    if(c==='$'){const j=s.indexOf('$',i+1);o+=s.slice(i+1,j<0?s.length:j);i=j<0?s.length:j+1;start=false;continue}
    if(m=/^(<=>>|<<=>|<=>|<->|->|<-)/.exec(r)){i+=m[0].length;const L=[];while(s[i]==='['&&L.length<2){let d=0,j=i;for(;j<s.length;j++){if(s[j]==='[')d++;else if(s[j]===']'&&--d===0)break}L.push(s.slice(i+1,j));i=j+1}
      const a=/=/.test(m[0]),t=L.map(x=>x?label(x):'');o+=L.length?` ${a?'\\xrightleftharpoons':'\\xrightarrow'}${t[1]?'['+t[1]+']':''}{${t[0]||''}} `:a?' \\rightleftharpoons ':m[0]==='<->'?' \\leftrightarrow ':m[0]==='<-'?' \\leftarrow ':' \\rightarrow ';start=true;continue}
    if(c===' '){i++;if(/^[+]( |$)/.test(s.slice(i))){o+=' + ';i+=1;start=true}else if(/^(v|\^)( |$)/.test(s.slice(i))){o+=s[i]==='v'?'\\downarrow ':'\\uparrow ';i++}else o+=o&&!/ $/.test(o)?'\\ ':'';start=true;continue}
    if(m=/^\((aq|s|l|g|conc|dil)\)/.exec(r)){o+=rm('('+m[1]+')');i+=m[0].length;continue}
    if(c==='^'||c==='_'){let x;if(s[i+1]==='{'){const a=arg(s,i+1);x=a[0];i=a[1]}else if(m=c==='^'?/^\^(\d*[+-]|\.[+-]?|\d+|[a-z])/.exec(r):/^_(\w)/.exec(r)){x=m[1];i+=m[0].length}else{i++;continue}
      x=x.replace(/\$/g,'').replace(/^\.\+$/,'\\bullet +').replace(/^\.$/,'\\bullet');const it=/^[a-z]$|^\d*n/.test(x);if(start||last==='^'||last==='_'&&c==='_')o+='{}';last=c;o+=c+'{'+(it?x:/\\/.test(x)?x:rm(x))+'}';continue}
    if(m=/^\d+\/\d+/.exec(r)){const[a,b]=m[0].split('/');o+=`\\tfrac{${a}}{${b}}`;i+=m[0].length;continue}
    if(m=(start?/^\d+(\.\d+)?/:/^\d+/).exec(r)){if(start)o+=m[0]+(/^\s/.test(r.slice(m[0].length))?'':'\\,');else{o+='_{'+m[0]+'}';last='_'}i+=m[0].length;start=start&&true;if(!start)start=false;continue}
    if(m=/^[A-Za-zµ]+/.exec(r)){let w=m[0];o+=/^n$/.test(w)&&start?'n':rm(w);i+=w.length;start=false;continue}
    if((c==='+'||c==='-')&&!start&&/^([ (,\])\/]|$)/.test(s.slice(i+1))){const q=s.slice(i+1);if(c==='-'&&/^\((?!aq|s\)|l\)|g\))/.test(q)){o+='{-}';i++;continue}if(c==='-'&&/^\]_/.test(q)){o+='{-}';i++;continue}o+=(last==='^'?'{}':'')+'^{'+c+'}';last='^';i++;continue}
    if(c==='-'){o+='{-}';i++;start=false;continue}
    if(c==='='){o+='{=}';i++;continue}if(c==='#'){o+='{\\equiv}';i++;continue}
    if(c==='.'||c==='*'){o+='\\cdot ';i++;start=true;continue}
    if(c==='('||c==='['){o+=c;i++;start=true;const n=/^[A-Za-z\\]/.test(s[i]||'');if(n)start=false;continue}
    if(c===')'||c===']'){o+=c;i++;start=false;continue}
    if(c==='{'){const a=arg(s,i);o+='{'+ce(a[0])+'}';i=a[1];start=false;continue}
    if(c==='\\'){m=/^\\([a-zA-Z]+|.)\s*/.exec(r);if(m[1]==='textbf'){const a=arg(s,i+m[0].length);o+='\\mathbf{'+a[0]+'}';i=a[1];start=false;last=''}else if(m[1]==='text'||m[1]==='mathrm'){const a=arg(s,i+m[0].length);o+='\\text{'+a[0]+'}';i=a[1]}else{o+=m[0];i+=m[0].length}continue}
    if(c==='°'){o+='^{\\circ}';i++;continue}
    o+=c;i++}
  return o.trim()}
function expand(t){let o='',i=0,math=null;
  while(i<t.length){
    if(t.startsWith('\\ensuremath{',i)){const a=arg(t,i+11),x=a[0].replace(/\\ce\{((?:[^{}]|\{[^{}]*\})*)\}/g,(_,y)=>ce(y));o+=math?'{'+x+'}':'$'+x+'$';i=a[1];continue}
    if(t.startsWith('\\ce{',i)){const a=arg(t,i+3),x=ce(a[0]);o+=math?'{'+x+'}':'$'+x+'$';i=a[1];continue}
    if(t[i]==='\\'){const m=/^\\(\[|\(|\]|\)|begin\{(?:align|equation|gather)\*?\}|end\{(?:align|equation|gather)\*?\}|[a-zA-Z]+|[\s\S])/.exec(t.slice(i,i+30));const k=m?m[1]:'';
      if(k==='['||k==='('||/^begin\{/.test(k))math='x';else if(k===']'||k===')'||/^end\{/.test(k))math=null;
      else if(k==='text'&&math&&t[i+5]==='{'){const a=arg(t,i+5);if(/\\ce\{/.test(a[0])){o+='\\text{'+expand(a[0])+'}';i=a[1];continue}}
      o+=m?m[0]:t[i];i+=m?m[0].length:1;continue}
    if(t[i]==='$'){const dd=t[i+1]==='$';math=math?null:'x';o+=dd?'$$':'$';i+=dd?2:1;continue}
    o+=t[i++]}
  return o}
module.exports={ce,expand,arg};
if(require.main===module){const K=require('../../js/vendor/katex-0.16.11/katex.min.js');const fs=require('fs');let bad=0;const seen=new Set();
  for(const f of process.argv.slice(2)){const t=fs.readFileSync(f,'utf8');for(let i=t.indexOf('\\ce{',t.indexOf('\\begin{document}'));i>=0;i=t.indexOf('\\ce{',i+4)){const c=arg(t,i+3)[0];if(seen.has(c))continue;seen.add(c);try{K.renderToString(ce(c),{throwOnError:true})}catch(e){bad++;console.log(c,'=>',ce(c),e.message.slice(0,90))}}}
  console.log(seen.size,'different formulas, not drawable',bad);for(const x of['2CrO4^2-(aq) + 2H+(aq) <=> Cr2O7^2-(aq) + H2O(l)','[Cu(H2O)4(OH)2](s) + 4NH3(aq)','CoCl2.6H2O(s)','M^{.+}(g) + 2e-','CH3CH2OH_{(l)} ->[conc. H2SO4][180 \\textdegree C] CH2=CH2_{(g)}','(C6H10O5)_{n} + $n$H2O','^{13}C','NH3(g) <=> 1/2N2(g)','HO[-OC(CH2)4CO-NH(CH2)6NH-]_{n}H'])console.log(ce(x))}
