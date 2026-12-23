/* HSC Question Bank · haptics, on phones and tablets only. Each kind of action has its own feel: a light tick for choosing, a firmer
   one for going somewhere, two for something finished. Android vibrates; an iPhone (iOS 18 on) gives its system tap when a switch is
   toggled, so a hidden one is, the way RecallHSC does it; anything else feels nothing. Settings, Display, Vibration turns it off. */
(function(){
'use strict';
const on=()=>{try{return localStorage.getItem('hscqb.buzz')!=='0'}catch(_){return true}},touch=matchMedia('(pointer:coarse)').matches;
const P={tick:14,tap:18,go:28,done:[18,60,30],undo:[14,40,14],flag:[24,45,16],up:[60,90,60,90,140],bad:[30,50,30]};
let sw=null;const ios=()=>{if(!sw){sw=document.createElement('label');sw.setAttribute('aria-hidden','true');sw.style.cssText='position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';sw.innerHTML='<input type="checkbox" switch tabindex="-1">';document.body.appendChild(sw)}sw.click()};
let last=0;self.buzz=k=>{if(!touch||!on())return;const t=performance.now();if(t-last<28)return;last=t;const p=P[k]||P.tick;try{if(navigator.vibrate){if(!navigator.userActivation||navigator.userActivation.hasBeenActive)navigator.vibrate(p)}else if('switch' in HTMLInputElement.prototype){ios();if(Array.isArray(p))setTimeout(ios,110)}}catch(_){}};
if(!touch)return;
// what was pressed says how it feels; the first that matches
const M=[['.mx-done',e=>e.getAttribute('aria-pressed')==='true'?'undo':'done'],['.mx-flag',e=>e.getAttribute('aria-pressed')==='true'?'undo':'flag'],['#mxGo,.wh-go,.btn.primary,.mx-pad-done',()=>'go'],
  ['.mx-chip,.mx-tab,.nav,.seg button,.stab,.lb-t button,.mx-tm-chips button,#mxMinus,#mxPlus,.mx-th-jump button,.sim-seg button',()=>'tap'],['.th-got,.gotit,.th-ldone-b button',()=>'done'],
  ['summary,input[type=checkbox],.sw,select,.mx-ddb,.mx-fbtn,.mx-opt,.ib,.tbtn,.modebtn,.mx-link,.btn,.mx-try,.mx-pad-b,.mx-tm button',()=>'tick']];
document.addEventListener('click',e=>{const t=e.target;if(!t.closest||sw&&sw.contains(t))return;for(const[s,f]of M){const x=t.closest(s);if(x){if(!x.disabled)buzz(f(x));return}}},true);
document.addEventListener('input',e=>{if(e.target.type==='range')buzz('tick')},true);
})();
