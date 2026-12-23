/* HSC Question Bank · the timer: one for the whole site, shown in the top bar and in the pads' bars. It counts from the clock, so it
   stays right in a background tab, asleep or after a refresh; nothing about it is recorded or synced.
   QBTimer.el() is the pads' button (the time is set there, then started by pressing it, after reading time say). */
(function(){
'use strict';
const KEY='hscqb.timer',I=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,CLOCK=I('<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 2M9.5 3.5h5"/>'),PLAY=I('<path d="M8 5.5v13l10.5-6.5z"/>'),PAUSE=I('<path d="M8.5 5.5v13M15.5 5.5v13"/>');
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(_){return{}}};
const T=Object.assign({left:0,end:0,of:0,done:false,hide:false,sound:false},read());if(T.end&&Date.now()-T.end>36e5){T.end=0;T.done=false}if(Date.now()-(T.doneAt||0)>36e5)T.done=false;
const views=new Set();let iv=0,ac=null;
const run=()=>T.end>0,left=()=>run()?Math.max(0,T.end-Date.now()):T.left;
const fmt=ms=>{const t=Math.ceil(ms/1000),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const say=t=>{if(self.announce)announce(t)},keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(T))}catch(_){}};
const each=f=>views.forEach(v=>v.w.isConnected||v.top?f(v):views.delete(v)),changed=()=>{keep();each(v=>v.draw());beat()};
function beat(){clearInterval(iv);iv=run()?setInterval(tick,250):0}
function beep(){if(!T.sound||!ac)return;[0,.35].forEach(d=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=660;g.gain.setValueAtTime(.0001,ac.currentTime+d);g.gain.exponentialRampToValueAtTime(.12,ac.currentTime+d+.02);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d+.28);o.connect(g).connect(ac.destination);o.start(ac.currentTime+d);o.stop(ac.currentTime+d+.3)})}
function tick(){if(run()&&T.end<=Date.now()){const late=Date.now()-T.end>6e4;T.doneAt=T.end;T.end=0;T.left=0;T.done=true;changed();if(!late){if(self.toast)toast('Time’s up');say('Time’s up');beep();if(self.buzz)buzz('up')}return}each(v=>v.time())}
const set=(min,go)=>{if(!(min>0))return false;min=Math.min(600,min);T.of=T.left=min*6e4;T.end=0;T.done=false;if(go)start();else changed();return true};
function start(){if(!T.left)return;T.end=Date.now()+T.left;T.left=0;T.done=false;if(T.sound)try{ac=ac||new(self.AudioContext||self.webkitAudioContext)();ac.resume()}catch(_){}changed();say('Timer started')}
function pause(){T.left=left();T.end=0;changed();say('Timer paused, '+fmt(T.left)+' left')}
function clear(){T.left=T.end=0;T.done=false;changed()}
const chips='<div class="mx-tm-chips">'+[5,10,15,20,30,40,45,60].map(m=>`<button type="button" data-min="${m}" aria-label="${m} minutes">${m}</button>`).join('')+'</div>';
const own=l=>`<form class="mx-tm-own" novalidate><input type="number" min="1" max="600" step="any" inputmode="decimal" placeholder="Minutes" aria-label="Minutes"><button type="submit" class="btn small primary">${l}</button></form>`;
function form(p,go,after){p.addEventListener('click',e=>{const c=e.target.closest('[data-min]');if(!c)return;e.stopPropagation();p.querySelectorAll('[data-min]').forEach(x=>x.classList.toggle('on',x===c));const i=p.querySelector('input');i.value=c.dataset.min;i.focus()});
  p.querySelector('form').addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(set(+p.querySelector('.mx-tm-own input').value,go)&&after)after()})}
/* in a pad's bar */
function el(){
  const w=document.createElement('div');w.className='mx-tm';const v={w,
    time(){const s=w.querySelector('.mx-tm-pill span');if(s&&!T.done)s.textContent=fmt(left())},
    draw(){if(!run()&&!T.left&&!T.done){w.innerHTML='<button type="button" class="mx-pad-b mx-tm-b" data-tm="set" aria-expanded="false">'+CLOCK+'Timer</button>';return}
      const up=T.done;w.innerHTML=`<button type="button" class="mx-tm-pill${up?' up':''}${run()?'':' paused'}" data-tm="${up?'clear':'toggle'}" aria-label="${up?'Time’s up. Clear the timer':run()?'Pause the timer':'Start the timer'}">${up?CLOCK:run()?PAUSE:PLAY}<span>${up?'Time’s up':fmt(left())}</span></button>`+(up?'':'<button type="button" class="mx-tm-x" data-tm="clear" aria-label="Clear the timer">×</button>')}};
  w.addEventListener('click',e=>{const b=e.target.closest('[data-tm]');if(!b)return;const a=b.dataset.tm;if(a==='toggle')return run()?pause():start();if(a==='clear')return clear();
    const old=w.querySelector('.mx-tm-pop');b.setAttribute('aria-expanded',String(!old));if(old){old.remove();return}
    const p=document.createElement('div');p.className='mx-tm-pop';p.setAttribute('role','dialog');p.setAttribute('aria-label','Set a timer');p.innerHTML=chips+own('Set')+'<p class="mx-tm-note">Then press the time to start, and again to pause.</p>';w.appendChild(p);form(p,false);p.querySelector('input').focus()});
  w.addEventListener('keydown',e=>{if(e.key==='Escape'&&w.querySelector('.mx-tm-pop')){e.stopPropagation();v.draw()}});
  views.add(v);v.draw();return w;
}
/* in the top bar: a clock, then small digits */
function top(w){
  w.innerHTML='<button type="button" class="ib tt-b" aria-haspopup="dialog" aria-expanded="false"></button><div class="mx-tm-pop tt-p" role="dialog" aria-label="Timer" hidden></div>';const b=w.firstChild,p=w.lastChild;
  const open=()=>!p.hidden,shut=f=>{if(p.hidden)return;p.hidden=true;b.setAttribute('aria-expanded','false');if(f)b.focus()};
  const sw=(k,l)=>`<label class="tt-s"><span>${l}</span><input type="checkbox" class="sw" data-k="${k}"${T[k]?' checked':''}></label>`;
  const fill=()=>{const on=run()||T.left>0;p.innerHTML=(on?`<p class="tt-big" aria-hidden="true">${fmt(left())}</p><div class="tt-row"><button type="button" class="btn small primary" data-a="${run()?'pause':'start'}">${run()?'Pause':'Start'}</button><button type="button" class="btn small" data-a="clear">Reset</button></div>`:chips+own('Start'))+sw('hide','Hide the time')+sw('sound','Sound at the end');if(!on)form(p,true,()=>shut(true))};
  const v={w,top:true,time(){const s=b.querySelector('span');if(s)s.textContent=fmt(left());const g=p.querySelector('.tt-big');if(g)g.textContent=fmt(left())},
    draw(){const on=run()||T.left>0;b.className='ib tt-b'+(T.done?' up':on&&!T.hide?' on':on?' dot':'')+(on&&!run()?' paused':'');b.innerHTML=T.done?'<span>0:00</span>':on&&!T.hide?`<span aria-hidden="true">${fmt(left())}</span>`:CLOCK;b.title=T.done?'Time’s up':'Timer';b.setAttribute('aria-label',T.done?'Time’s up. Clear the timer':on?run()?'Timer, running':'Timer, paused':'Timer');if(open())fill()}};
  b.onclick=()=>{if(T.done)return clear();if(open())return shut();fill();p.hidden=false;b.setAttribute('aria-expanded','true');(p.querySelector('input[type=number]')||p.querySelector('button')).focus()};
  p.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;({pause,start,clear})[a.dataset.a]();const n=p.querySelector('button,input');if(n)n.focus()});
  p.addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;T[k]=e.target.checked;changed();const n=p.querySelector(`[data-k=${k}]`);if(n)n.focus()});
  w.addEventListener('keydown',e=>{if(e.key==='Escape'&&open()){e.stopPropagation();shut(true)}});addEventListener('pointerdown',e=>{if(open()&&!w.contains(e.target))shut()});
  views.add(v);v.draw();
}
addEventListener('storage',e=>{if(e.key===KEY){Object.assign(T,{end:0,left:0,done:false},read());each(v=>v.draw());beat()}});
self.QBTimer={el};const t=document.getElementById('topTimer');if(t)top(t);beat();
})();
