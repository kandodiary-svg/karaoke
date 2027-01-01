/* 点数の演出：数字のカウントアップ、紙吹雪、効果音。 */
(function(root){
'use strict';
const calm=()=>!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const RANKS=[[95,'SS'],[90,'S'],[80,'A'],[70,'B'],[55,'C'],[0,'D']],rank=v=>RANKS.find(r=>v>=r[0])[1];
function countUp(el,to,ms,done){
 if(calm()||ms<=0){el.textContent=to;done?.();return}
 const t0=performance.now();(function step(now){if(!el.isConnected)return;const p=Math.min(1,Math.max(0,(now-t0)/ms));el.textContent=Math.round(to*(1-(1-p)**3));p<1?requestAnimationFrame(step):done?.()})(t0);
}
// 結果発表の前に、数字を回して期待させる。
function roll(el,ms,done){
 if(calm()){done();return}
 const t0=performance.now();let last=0;(function step(now){if(!el.isConnected)return;if(now-t0>=ms){done();return}if(now-last>55){last=now;el.textContent=10+Math.floor(Math.random()*90)}requestAnimationFrame(step)})(t0);
}
function confetti(host,count,ms=3200){
 if(calm()||count<=0)return;const c=document.createElement('canvas');c.className='fx-confetti';host.appendChild(c);
 const w=c.width=host.clientWidth,h=c.height=host.clientHeight,g=c.getContext('2d'),col=['#ffd91f','#ff6b4a','#39adff','#3ddc97','#ff8ad4','#fff'];
 const ps=Array.from({length:count},(_,i)=>{const side=i%2?1:-1;return {x:side<0?0:w,y:h*.75,vx:-side*(.15+Math.random()*.75)*w*.9,vy:-(.7+Math.random()*.9)*h,r:Math.random()*6,s:5+Math.random()*9,v:(Math.random()-.5)*12,c:col[i%col.length]}});
 const t0=performance.now();let last=t0;(function step(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!c.isConnected||now-t0>ms){c.remove();return}
  g.clearRect(0,0,w,h);g.globalAlpha=Math.min(1,(ms-(now-t0))/700);for(const p of ps){p.vy+=h*1.5*dt;p.vx*=1-.9*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.v*dt;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.scale(1,Math.cos(p.r*1.7));g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66);g.restore()}requestAnimationFrame(step)})(t0);
}
function note(ctx,out,f,at,len,type='triangle',v=.5){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.012);g.gain.exponentialRampToValueAtTime(.001,at+len);o.connect(g).connect(out);o.start(at);o.stop(at+len+.02)}
// 歌の終わった後だけ鳴らす。戻り値を呼ぶと止まる。
function sound(ctx,kind,score=0,volume=.16){
 if(!ctx||ctx.state!=='running')return ()=>{};const out=ctx.createGain(),t=ctx.currentTime+.02;out.gain.value=volume;out.connect(ctx.destination);
 if(kind==='roll'){const n=Math.round(ctx.sampleRate*.05),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2;for(let k=0;k<34;k++){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=.15+k/34*.5;s.connect(g).connect(out);s.start(t+k*.05)}}
 else{const up=score>=90?[523,659,784,1047,1319]:score>=70?[523,659,784,1047]:[440,523,659];up.forEach((f,i)=>note(ctx,out,f,t+i*.11,.5));const end=t+up.length*.11;for(const f of score>=70?[523,659,784,1047]:[440,523,659])note(ctx,out,f,end,1.3,'triangle',.32)}
 return ()=>{try{out.gain.setTargetAtTime(0,ctx.currentTime,.03)}catch{}};
}
root.ScoreFX={rank,countUp,roll,confetti,sound,calm};
})(window);
