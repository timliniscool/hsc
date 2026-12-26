/* node tools/sci/check.cjs <json files>: every formula drawn by KaTeX, LaTeX left in the text, pictures that aren't there */
const fs=require('fs'),path=require('path'),K=require('../../js/vendor/katex-0.16.11/katex.min.js'),R=path.join(__dirname,'../..');let n=0,bad=0,left=0,pic=new Set(),miss=new Set();const V=process.env.V|0||12;
const macros=new Function('return {'+/const MACROS=\{([\s\S]*?)\};/.exec(fs.readFileSync(path.join(R,'js/maths/maths.js'),'utf8'))[1]+'}')(); // the page's own shortcuts
const un=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const one=(id,h)=>{for(const m of h.matchAll(/src="([^"]+)"/g)){pic.add(m[1]);if(!miss.has(m[1])&&!fs.existsSync(path.join(R,m[1])))miss.add(m[1])}
  let t=h.replace(/<span class="mq-usd">\$<\/span>/g,'');t=t.replace(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\$\$([\s\S]*?)\$\$|\$([^$]*)\$/g,(m,a,b,c,d)=>{n++;try{K.renderToString(un(a||b||c||d||''),{throwOnError:true,strict:false,macros:{...macros}})}catch(e){if(bad++<V)console.log('MATHS',id,m.slice(0,150),e.message.slice(0,80))}return' '});
  const x=/.{0,50}(\\[a-zA-Z]+|\$|\\\[).{0,60}/.exec(t.replace(/<[^>]+>/g,' '));if(x&&left++<V)console.log('LEFT',id,x[0])};
for(const f of process.argv.slice(2)){const j=JSON.parse(fs.readFileSync(f,'utf8'));if(j.questions)j.questions.forEach(q=>one(q.id,q.body));else if(j.lessons)j.lessons.forEach((l,i)=>l.html.split(/(?=<h4)/).forEach((h,k)=>one(i+'.'+k,h)));else Object.entries(j).forEach(([k,h])=>one('s'+k,h))}
console.log(n,'formulas, not drawn',bad,'| text with LaTeX left',left,'| pictures',pic.size,'missing',[...miss].slice(0,8))
