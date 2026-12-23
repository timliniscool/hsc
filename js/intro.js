/* HSC Question Bank · the opening (about 1.9 s), after RecallHSC's: the tile's outline draws itself, the tile fills in, the three
   lines slide into place, a light crosses it, then the mark glides aside as the name rises letter by letter and the curtain lifts.
   The curtain is the page's own colour, so nothing flashes. Transform and opacity only. index.html asks for this file only when it
   should play: on a computer, once per visit (not on a refresh), never with reduced motion or on a link to one question; ?intro
   forces it. A key or a click skips it. The page loads behind it and never waits for it. */
(function(){
'use strict';
const css=`.intro{--cbg:var(--bg,#f4f9ff);--m:clamp(56px,min(9vw,16vh),112px);--ring:#0ea5e9;--edge:rgba(14,165,233,.55);position:fixed;inset:0;z-index:300;display:grid;place-items:center;overflow:hidden;cursor:pointer;contain:strict;background:var(--cbg)}
:root.dark .intro{--ring:#38bdf8;--edge:rgba(56,189,248,.5)}
.intro::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,transparent,var(--edge) 30%,var(--edge) 70%,transparent);opacity:0}
.intro-c{display:flex;align-items:center;gap:calc(var(--m)*.26);padding:0 16px}
.im{position:relative;z-index:1;flex:none;width:var(--m);height:var(--m);transform:translateX(var(--shift,0px))}
.im svg{position:absolute;inset:0;display:block;width:100%;height:100%;overflow:visible}.im-draw{position:absolute;inset:0}
.im-ring rect{fill:none;stroke:var(--ring);stroke-width:10}
.im-cv{position:absolute;top:-30%;width:80%;height:160%;overflow:hidden}.im-cv b{position:absolute;inset:0;background:var(--cbg)}
.im-cv-r{left:calc(50% - 1px);width:calc(80% + 1px)}.im-cv-r b{transform-origin:1px 50%}.im-cv-l{right:50%}.im-cv-l b{transform-origin:100% 50%}
.im-tile{position:absolute;inset:0;overflow:hidden;border-radius:28.125%;opacity:0;transform:scale(.55)}.im-l{transform:translateX(-78%)}
.im-sweep{position:absolute;top:-15%;left:0;width:42%;height:130%;background:linear-gradient(90deg,rgba(240,249,255,0),rgba(240,249,255,.6) 50%,rgba(240,249,255,0));transform:translateX(-130%) skewX(-18deg)}
.iw-win{overflow:hidden;padding:.08em 0 .2em;margin:-.08em 0 -.2em;transform:translateX(var(--shift,0px));font:600 calc(var(--m)*.5)/1 var(--sans)}
.iw{display:flex;transform:translateX(calc(-1*var(--shift,0px)));letter-spacing:-.03em;color:var(--ink);white-space:pre}
.iw span{display:block;transform:translateY(125%)}.iw .hsc{color:var(--accent-ink)}
.intro.go .im-cv-r b{animation:imTurn .24s cubic-bezier(.55,.06,.9,.5) forwards}.intro.go .im-cv-l b{animation:imTurn .24s .24s cubic-bezier(.1,.5,.45,.94) forwards}
.intro.go .im-cv-r{animation:imFade 1ms .24s forwards}.intro.go .im-cv-l{animation:imFade 1ms .48s forwards}.intro.go .im-draw{animation:imFade .24s .64s ease-out forwards}
.intro.go .im-tile{animation:imOp .12s .28s linear forwards,imTo .58s .28s cubic-bezier(.16,1,.3,1) forwards}
.intro.go .im-l{animation:imTo .5s var(--d) cubic-bezier(.16,1,.3,1) forwards}.intro.go .im-sweep{animation:imSweep .42s .74s cubic-bezier(.45,0,.25,1) forwards}
.intro.go :is(.im,.iw-win,.iw){animation:imTo .58s .64s cubic-bezier(.7,0,.2,1) forwards}.intro.go .iw span{animation:imTo .5s var(--d) cubic-bezier(.16,1,.3,1) forwards}
.intro.out{animation:introWipe .56s cubic-bezier(.76,0,.24,1) forwards}.intro.out::after{opacity:1}.intro.out .intro-c{animation:introAway .46s cubic-bezier(.55,0,.75,.2) forwards}
.intro.skip{animation:introWipe .26s cubic-bezier(.76,0,.24,1) forwards}.intro.skip .intro-c{animation:introAway .2s ease-in forwards}
@keyframes imTurn{to{transform:rotate(180deg)}}@keyframes imFade{to{opacity:0}}@keyframes imOp{to{opacity:1}}@keyframes imTo{to{transform:none}}@keyframes imSweep{to{transform:translateX(360%) skewX(-18deg)}}
@keyframes introAway{to{opacity:0;transform:translateY(-3vh) scale(1.06)}}@keyframes introWipe{to{transform:translateY(-100%)}}@media print{.intro{display:none}}`;
const svg=(c,x,s)=>`<svg class="${c}"${s?` style="${s}"`:''} viewBox="0 0 512 512">${x}</svg>`,line=(i,y,w,o)=>svg('im-l',`<rect x="136" y="${y}" width="${w}" height="56" rx="28" fill="#fff" fill-opacity="${o}"/>`,`--d:${380+i*70}ms`);
const el=document.createElement('div'),st=document.createElement('style');st.textContent=css;el.className='intro';el.setAttribute('aria-hidden','true');
el.innerHTML='<div class="intro-c"><div class="im"><div class="im-draw">'+svg('im-ring','<rect x="6" y="6" width="500" height="500" rx="138"/>')+'<i class="im-cv im-cv-r"><b></b></i><i class="im-cv im-cv-l"><b></b></i></div><div class="im-tile">'+
  svg('','<defs><linearGradient id="introG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0369a1"/></linearGradient></defs><rect width="512" height="512" fill="url(#introG)"/>')+
  line(0,140,240,1)+line(1,228,176,.7)+line(2,316,112,.42)+'<i class="im-sweep"></i></div></div><div class="iw-win"><div class="iw">'+
  [...'HSC Question Bank'].map((c,i)=>`<span${i<3?' class="hsc"':''} style="--d:${680+i*16}ms">${c}</span>`).join('')+'</div></div></div>';
document.head.appendChild(st);document.body.prepend(el);
// the mark starts centred on its own: half the name's width is measured, so the pair ends centred
const c=el.firstElementChild,w=el.querySelector('.iw');el.style.setProperty('--shift',((w.offsetWidth+(parseFloat(getComputedStyle(c).columnGap)||0))/2).toFixed(1)+'px');
void el.offsetWidth;el.classList.add('go');
let done=false;const out=fast=>{if(done)return;done=true;clearTimeout(tm);removeEventListener('keydown',skip,true);el.classList.add(fast?'skip':'out');setTimeout(()=>{el.remove();st.remove()},fast?280:580)};
const skip=()=>out(true),tm=setTimeout(()=>out(false),1340);addEventListener('keydown',skip,true);el.addEventListener('pointerdown',e=>{e.preventDefault();skip()});
})();
