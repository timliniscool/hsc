/* LaTeX of a question book to the site's html: the same steps as tools/sci-bank.cjs, for the books that came after it.
   require('./conv.cjs')(subject, Map picture name -> file) gives {prep, conv, lost} */
const path=require('path'),{htmlOf}=require(path.join(__dirname,'../../../main-wt/tools/maths-bank.cjs')),{expand,ce,arg:arg2}=require('./ce.cjs');
module.exports=(SUB,figs)=>{
const arg=arg2,unwrap=(t,c)=>{let i;while((i=t.indexOf('\\'+c+'{'))>=0){const o=arg(t,i+c.length+1),b=arg(t,o[1]);t=t.slice(0,i)+b[0]+t.slice(b[1])}return t};
const inner=(t,c,f)=>{let i=0;while((i=t.indexOf('\\'+c+'{',i))>=0){const a=arg(t,i+c.length+1),x=f(a[0]);t=t.slice(0,i)+x+t.slice(a[1])}return t};
const SYM=[[/\\textthreequarters(\{\})?/g,'¾'],[/\\textonehalf(\{\})?/g,'½'],[/\\textonequarter(\{\})?/g,'¼'],[/\\textmu(\{\})?/g,'µ'],[/\\textdegree(\{\})?/g,'°'],[/\\textbullet(\{\})?/g,'•'],[/\\textquotedbl(\{\})?/g,'"'],[/\\textbackslash(\{\})?/g,'\u0007'],[/\\allowbreak(\{\})?/g,''],[/\\textrightarrow(\{\})?/g,'→']];
// f on everything outside the maths
const outside=(t,f)=>t.replace(/(<span class="mq-usd">\$<\/span>|\\begin\{(?:align|equation|gather)\*?\}[^]*?\\end\{(?:align|equation|gather)\*?\}|\\\[(?:\\\\|[^])*?\\\]|\\\((?:\\\\|[^])*?\\\)|\$(?:\\[^]|[^$\\])*\$)|\\\\|\\[{}$]|[^\\$<]+|[^]/g,(m,x)=>x?m:f(m));
const lost=new Set();
// an ampersand written in a table (Goods \& Services) is a letter there, not the edge of a column: hidden from the converter, then put back
function conv(t){return conv0(t.replace(/(?<!\\)\\&/g,'\ue026')).replace(/\ue026/g,'&amp;')}
function conv0(t){
  t=t.replace(/(?<!\\)%.*$/gm,'');for(const[a,b]of SYM)t=t.replace(a,b);
  for(const c of['adjustbox','resizebox','parbox','colorbox','raisebox'])t=unwrap(t,c);for(const c of['fbox','uline','shortstack','textcircled'])t=inner(t,c,x=>c==='uline'?'\\underline{'+x+'}':c==='shortstack'?x.replace(/\\\\/g,' '):c==='textcircled'?'('+x+')':x);
  t=inner(t,'textcolor',()=>'');t=inner(t,'phantom',()=>' ');t=inner(t,'textsuperscript',x=>'$^{\\text{'+x.replace(/\$/g,'')+'}}$');t=inner(t,'textsubscript',x=>'$_{\\text{'+x.replace(/\$/g,'')+'}}$');
  t=t.replace(/\\dotfill/g,' ____ ').replace(/\\hspace\*?\{[^}]*\}|\\vspace\*?\{[^}]*\}|\\rule(\[[^\]]*\])?\{[^}]*\}\{[^}]*\}/g,' ').replace(/\\textbar(\{\})?/g,'|').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)--[^;]*;/g,'▲').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)rectangle[^;]*;/g,'■').replace(/\\tikz\\draw\[[^\]]*\]\(0,0\)circle[^;]*;/g,'●').replace(/\\cline\{[^}]*\}/g,'').replace(/\\newline\b/g,'\u0002').replace(/\\(ldots|dots)\{\}/g,'\\$1 ').replace(/\\(small|footnotesize|itshape|raggedright|arraybackslash)\b/g,'').replace(/\\checkmark\b/g,'✓');
  t=t.replace(/\$✓\$/g,'✓').replace(/\{\\centering\s*([\s\S]*?)\\par\s*\}/g,'\n\n$1\n\n').replace(/\\pfigfile\{([^}]*)\}/g,'\\includegraphics{$1}').replace(/\{?\\input\{fig\/([^}]*?)\.tikz(?:\.tex)?\}\}?/g,'\\includegraphics{$1}');
  t=t.replace(/\\(?:sub)*section\*?\{([^{}]*)\}|\\paragraph\*?\{([^{}]*)\}/g,(_,x,y)=>'\n\n\\textbf{§§'+(x||y)+'}\n\n').replace(/\\(pbtn|backbtn)\{[^}]*\}(\{[^}]*\})?/g,'').replace(/\\mk\{([^}]*)\}/g,'\u0003$1\u0004').replace(/\\hypertarget\{[^}]*\}\{\}/g,'');
  t=inner(t,'footnote',x=>' ('+x+')');
  // a table inside a table's cell: its rows on lines of their own
  t=t.replace(/\$?\\left\.\\begin\{tabular\}\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}([\s\S]*?)\\end\{tabular\}\\right\\\}\$?/g,(_,b)=>b.replace(/\\\\/g,'\u0002'));
  for(let k=0,w='';k<60&&w!==t;k++)w=t,t=t.replace(/(\\begin\{tabular\}(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}(?:(?!\\(?:begin|end)\{tabular\})[\s\S])*)\\begin\{tabular\}(?:\[[^\]]*\])?\{(?:[^{}]|\{[^{}]*\})*\}((?:(?!\\(?:begin|end)\{tabular\})[\s\S])*)\\end\{tabular\}/g,(_,a,b)=>a+b.replace(/\\hline/g,'').replace(/\\\\(\[[^\]]*\])?/g,'\u0002').replace(/(?<!\\)&/g,' \u00a0 '));
  {let i;while((i=t.search(/\\multicolumn\{/))>=0){const n=arg(t,i+12),s=arg(t,n[1]),x=arg(t,s[1]);t=t.slice(0,i)+'\u0005'+n[0]+'\u0006'+x[0]+t.slice(x[1])}} // a cell across n columns
  t=expand(t);
  // a formula inside a formula, and a raised sign with nothing before it
  t=t.replace(/\\\[([\s\S]*?)\\\]/g,(m,x)=>/\$/.test(x)&&!/\\text\{[^}]*\$/.test(x)?'\\['+x.replace(/\$/g,'')+'\\]':m).replace(/(\\[,;:! ]|~)\s*\^/g,'$1{}^').replace(/\\text\{\^\{\\circ\}C\}/g,'{}^{\\circ}\\text{C}');
  // braces: the printed ones are kept, the ones that only group are not
  t=outside(t,x=>x==='\\{'?'\u000e':x==='\\}'?'\u000f':x);
  return htmlOf(t,{drawing:()=>null,included:n=>{if(figs.has(n))return SUB+'/fig/'+figs.get(n);lost.add(n);return null}})
    .replace(/^[^]*$/,h=>outside(h,x=>x.replace(/[{}]|\[-?\d*\.?\d+(?:pt|mm|em|ex)\]/g,'').replace(/\u000e/g,'{').replace(/\u000f/g,'}')))
    .replace(/<b>§§([\s\S]*?)<\/b>/g,'<h4 class="mq-h">$1</h4>').replace(/\u0007/g,'&#92;').replace(/\u0002/g,'<br>').replace(/<td>\s*\u0005(\d+)\u0006/g,'<td colspan="$1">').replace(/\u0005\d+\u0006/g,'').replace(/\u0003([^\u0004]*)\u0004/g,' <span class="mq-mk">[$1]</span>').replace(/\\multi(?:column|row)\{[^}]*\}\{[^}]*\}\{((?:[^{}]|\{[^{}]*\})*)\}/g,'$1');
}
function prep(t){t=t.replace(/(\\resizebox\{[^}]*\})\{!\}/g,'$1').replace(/\\([\^'`"~])(?:\{([a-zA-Z])\}|([a-zA-Z]))/g,(m,a,x,y)=>((x||y)+{'^':'\u0302',"'":'\u0301','`':'\u0300','"':'\u0308','~':'\u0303'}[a]).normalize('NFC'));t=unwrap(t,'textsf');t=t.replace(/\\xrightarrow\[\\ce/g,'\\xrightarrow[\\,\\ce');
  t=t.replace(/\\definecolor\{[^}]*\}\{[^}]*\}\{[^}]*\}|\\color\{[^}]*\}|\\addtocounter\{[^}]*\}\{[^}]*\}/g,'').replace(/\*\{(\d+)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g,(_,n,x)=>x.repeat(+n)).replace(/\\begin\{description\}([\s\S]*?)\\end\{description\}/g,(_,x)=>x.replace(/\\item\[([^\]]*)\]/g,'\n\n$1. '))
    .replace(/\\tikz\[baseline=\(a\.base\)\]\{\\node\[inner sep=0pt\]\(a\)\{\\\(([\s\S]*?)\\\)\};\\draw[^;]*;\}/g,'\\cancel{$1}').replace(/\\fbox\{\\\(\\ ([A-Z])\\ \\\)\}/g,(m,x,i)=>/\\\[[^\]]*$/.test(t.slice(Math.max(0,i-160),i))||/alcohol/.test(t.slice(Math.max(0,i-60),i))?'\\boxed{'+x+'}':m);
  t=t.replace(/\\\(((?:(?!\\\))[\s\S])*)\\\)|\\\[((?:(?!\\\])[\s\S])*)\\\]/g,m=>m.replace(/\\\$/g,'\\text{\\textdollar}').replace(/\u00a0/g,' '));
  let i;while((i=t.search(/\\texorpdfstring\{/))>=0){const a=arg(t,i+15),b=arg(t,a[1]);t=t.slice(0,i)+(/\\\(|\$/.test(a[0])?b[0][0].toUpperCase()+b[0].slice(1).replace(/, (for example|including but not limited to):?$/,''):a[0])+t.slice(b[1])}
  t=t.replace(/\\typeout\{[^}]*\}/g,'').replace(/\\begin\{multicols\}\{\d\}|\\end\{multicols\}/g,'').replace(/\\shortstack\[[a-z]\]/g,'\\shortstack').replace(/\{\\([oO])\}|\\([oO])(?:\{\}|\s+|(?![a-zA-Z]))/g,(_,a,b)=>(a||b)==='o'?'ø':'Ø')
    .replace(/\\mbox\b/g,'\\text').replace(/\\verb\|[^|]*\|/g,'').replace(/\{@\{\}([lcr]+)@\{\}\}/g,'{$1}').replace(/\\parbox(\[[^\]]*\])+/g,'\\parbox').replace(/\$\^\{?\\circ\}?\$|\\\(\^\{?\\circ\}?\\\)/g,'°');
  // chemistry inside a labelled formula, and an equation lined up at its arrow
  for(const c of['underset','overset'])for(let i=0;(i=t.indexOf('\\'+c+'{',i))>=0;i+=9){const a=arg(t,i+c.length+1);if(t[a[1]]!=='{')continue;const b=arg(t,a[1]);if(b[0].includes('\\ce{')){let x=b[0],k;while((k=x.indexOf('\\ce{'))>=0){const z=arg(x,k+3);x=x.slice(0,k)+ce(z[0])+x.slice(z[1])}t=t.slice(0,a[1])+'{'+x+'}'+t.slice(b[1])}}
  t=t.replace(/\\ce\{((?:[^{}]|\{[^{}]*\})*?)\s*&\s*((?:[^{}]|\{[^{}]*\})*)\}/g,'\\ce{$1} & \\ce{$2}');if(false)t=(t).replace(/(?:\\[(\[]|\$)\s*\\left\s*\[\s*(\\includegraphics\{[^}]*\})\s*\\right\s*\](\S*?)\s*(?:\\[)\]]|\$)/g,(_,p,x)=>'[ '+p+' ]'+(x?'\\({}'+x+'\\)':''));
  t=t.replace(/\\setchemfig\{[^{}]*\}/g,'').replace(/\\tikz(\[[^\]]*\])?(\{((?:\\(?:draw|filldraw|fill)[^;]*;\s*)+)\}|\\(?:draw|filldraw|fill)[^;]*;)/g,(m,_,w)=>/circle/.test(m)?(w||m).split(';').filter(x=>/circle/.test(x)).map(x=>/fill/.test(x)?'●':'○').join(''):m);
  for(const c of['figin','rotatebox','pfigtall'])t=c==='rotatebox'?unwrap(t,c):inner(t,c,x=>/^[\w./ -]+\.(png|jpe?g)$/.test(x.trim())?'\\includegraphics{'+x.trim()+'}':x);
  const U={kilo:'k',joule:'J',kelvin:'K',milli:'m',mole:'mol',litre:'L',per:'/',celsius:'°C',degreeCelsius:'°C',gram:'g',metre:'m',second:'s'};
  const un=u=>u.replace(/\\([a-zA-Z]+)\s*/g,(m,x)=>U[x]||m).replace(/\./g,'\\,');
  t=t.replace(/\\(?:si|unit)\{((?:[^{}]|\{[^{}]*\})*)\}/g,(_,u,i)=>'\\ensuremath{\\mathrm{'+un(u)+'}}').replace(/\\mole\\per\\litre/g,'mol/L');
  t=t.replace(/\\(?:qty|SI)\{([^{}]*)\}\{([^{}]*)\}/g,(_,n,u)=>'\\ensuremath{'+n+'\\,\\mathrm{'+un(u).replace('°C','^\\circ C')+'}}').replace(/\\num\{([^{}]*)\}/g,'$1').replace(/\\celsius\b/g,'^\\circ\\mathrm{C}').replace(/\\tabularnewline\b/g,'\\\\').replace(/\\(tiny|scriptsize|ttfamily|normalsize|large|Large)\b/g,'').replace(/\\cellcolor(\[[^\]]*\])?\{[^}]*\}/g,'').replace(/\\textquoteright(\{\})?/g,'’').replace(/\\textasciitilde(\{\})?/g,'~').replace(/\\(?:textcopyright|copyright)(\{\})?/g,'©').replace(/\\textregistered(\{\})?/g,'®').replace(/\\slash\b/g,'/');
  return t}
return{prep,conv,lost,arg};
};
