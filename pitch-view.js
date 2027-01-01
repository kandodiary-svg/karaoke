/* カラオケ採点の音程バー表示。
   歌う前：グレーの基準バー ／ 合っている：黄色 ／ 外れている：赤を実際に歌った高さに表示 */
(function(root){
'use strict';
const C={lane:'#8f9fd0',bar:'#e9ecf4',barLow:'#aeb6c9',edge:'#10152b',hit:'#ffd91f',hitLow:'#e0a400',miss:'#ff4322',missLow:'#c41a08',cursor:'#f6ff4a',label:'#d6defa',bgTop:'#2b3568',bgBottom:'#4a5590'};
const tolerance=.8,GRACE=.12,MIN_RUN=.12,frameHalf=.0165,BACK=3.4,AHEAD=4.6;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// 1つの基準音の中を「合っている／外れている」の連続区間に分ける。
// ビブラートで色がちらつかないよう、前後0.1秒の平均の高さで判定する。
function segments(note,frames,near=[]){
 const g=frames.filter(f=>Number.isFinite(f.m)&&Number.isFinite(f.t)&&f.t>=note.s-.001&&f.t<note.e);if(!g.length)return [];
 const out=[];let lo=0,hi=0,sum=0;
 for(let i=0;i<g.length;i++){
  const f=g[i];while(hi<g.length&&g[hi].t<=f.t+.1)sum+=g[hi++].m;while(g[lo].t<f.t-.1)sum-=g[lo++].m;
  const avg=sum/(hi-lo);let d=avg-note.m;d-=12*Math.round(d/12);
  // 音の変わり目では、すぐ隣の音に合っていれば合格にする。
  for(const n of near){if(!n||n.e<f.t-GRACE||n.s>f.t+GRACE)continue;let q=avg-n.m;q-=12*Math.round(q/12);if(Math.abs(q)<Math.abs(d)&&Math.abs(q)<=tolerance)d=q}
  const hit=Math.abs(d)<=tolerance,off=hit?0:Math.round(d)||Math.sign(d);
  const a=Math.max(note.s,f.t-frameHalf),b=Math.min(note.e,f.t+frameHalf),last=out.at(-1);
  if(last&&a-last.e<.09&&last.off===off)last.e=Math.max(last.e,b);
  else{if(last&&a-last.e<.09)last.e=a;out.push({s:a,e:b,off,hit})}
 }
 // 0.12秒未満の一瞬の揺れは前の区間にまとめる。
 const merged=[];for(const x of out){const last=merged.at(-1);if(last&&x.e-x.s<MIN_RUN&&x.s-last.e<.03)last.e=x.e;else if(last&&last.off===x.off&&x.s-last.e<.09)last.e=x.e;else merged.push({...x})}
 if(merged.length>1&&merged[0].e-merged[0].s<MIN_RUN&&merged[1].s-merged[0].e<.03){merged[1].s=merged[0].s;merged.shift()}
 return merged
}
function matchedIntervals(note,frames){return segments(note,frames).filter(x=>x.hit).map(x=>[x.s,x.e])}
function rounded(g,x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else g.rect(x,y,w,h)}
function bar(g,x,y,w,h,top,low,edge=true){const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,top);q.addColorStop(.5,top);q.addColorStop(1,low);rounded(g,x,y,w,h,3.5);g.fillStyle=q;g.fill();g.fillStyle='#ffffff70';g.fillRect(x+2,y+1.5,Math.max(0,w-4),Math.max(1,h*.2));if(edge){g.lineWidth=1.8;g.strokeStyle=C.edge;rounded(g,x,y,w,h,3.5);g.stroke()}}
const views=new WeakMap();
function draw(canvas,notes,inputFrames,t,opts={}){
 const r=canvas.getBoundingClientRect(),d=Math.min(root.devicePixelRatio||1,2),w=Math.max(1,r.width),h=Math.max(1,r.height);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 const g=canvas.getContext('2d');if(!g)return;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 const start=t-BACK,finish=t+AHEAD,frames=inputFrames.filter(f=>Number.isFinite(f.m)&&Number.isFinite(f.t)&&f.t>=start-.2&&f.t<=t+.12),ns=notes.filter(n=>n.e>=start&&n.s<=finish);
 // 表示する高さは曲の音域に合わせ、急に動かないよう滑らかに追従させる。
 const ps=ns.length?ns.map(n=>n.m):frames.map(f=>f.m);let min=ps.length?Math.min(...ps)-3:55,max=ps.length?Math.max(...ps)+3:72;
 if(max-min<14){const extra=(14-max+min)/2;min-=extra;max+=extra}
 let v=views.get(canvas);if(!v||Math.abs(t-v.t)>1.2)v={min,max,t,sparks:[]};else{const k=clamp(Math.abs(t-v.t)*3.5,0,1);v.min+=(min-v.min)*k;v.max+=(max-v.max)*k}
 const dt=clamp(t-v.t,0,.1);v.t=t;views.set(canvas,v);min=v.min;max=v.max;
 const big=opts.big||false,left=big?44:36,top=9,bottom=Math.max(top+1,h-9),endX=w-4,span=Math.max(1,endX-left),x=tt=>left+(tt-start)/(BACK+AHEAD)*span,y=m=>bottom-(m-min)/(max-min)*(bottom-top);
 const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,C.bgTop);grad.addColorStop(1,C.bgBottom);g.fillStyle=grad;g.fillRect(0,0,w,h);
 g.font='600 '+(big?Math.min(14,Math.max(11,w/100)):10)+'px system-ui';g.textBaseline='middle';
 for(let n=Math.ceil(min);n<=max;n++){const yy=y(n);if(n%2===0){g.lineWidth=1;g.strokeStyle=n%12===0?'#b9c6f080':'#8f9fd040';g.beginPath();g.moveTo(left,yy);g.lineTo(endX,yy);g.stroke()}if(n%4===0){g.fillStyle=C.label;g.fillText(opts.noteName?opts.noteName(n):String(n),3,yy)}}
 const barH=clamp((bottom-top)/Math.max(1,max-min)*1.45,8,big?22:15),cursor=x(t);
 g.save();g.beginPath();g.rect(left,0,span,h);g.clip();
 let live=null;
 for(let k=0;k<ns.length;k++){const n=ns[k];
  const a=x(n.s),b=Math.max(a+3,x(n.e)-1.5),yy=y(n.m)-barH/2;
  bar(g,a,yy,b-a,barH,n.s<=t?C.barLow:C.bar,n.s<=t?'#7d869e':C.barLow);
  for(const q of segments(n,frames,[ns[k-1],ns[k+1]])){
   const from=Math.max(a,x(q.s)),to=Math.min(b,Math.max(from+2,x(q.e)));if(to<=from)continue;
   if(q.hit){g.save();rounded(g,a,yy,b-a,barH,3.5);g.clip();bar(g,from-1,yy,to-from+2,barH,C.hit,C.hitLow,false);g.restore();rounded(g,a,yy,b-a,barH,3.5);g.lineWidth=1.8;g.strokeStyle=C.edge;g.stroke()}
   else bar(g,from,clamp(y(n.m+q.off)-barH/2,1,h-barH-1),to-from,barH,C.miss,C.missLow);
   if(q.e>t-.16&&t<n.e+.1)live={hit:q.hit,y:q.hit?yy+barH/2:clamp(y(n.m+q.off),4,h-4)}
  }
 }
 // 今の声の位置。基準音がない所でも、声が認識されていることが分かる。
 const now=frames.at(-1),voice=now&&t-now.t<.35?now:null;
 g.strokeStyle='#5f6a10';g.lineWidth=5;g.beginPath();g.moveTo(cursor,0);g.lineTo(cursor,h);g.stroke();g.strokeStyle=C.cursor;g.lineWidth=2.6;g.beginPath();g.moveTo(cursor,0);g.lineTo(cursor,h);g.stroke();
 if(voice){const yy=live?live.y:clamp(y(voice.m),5,h-5),col=live?(live.hit?'#fff6a8':'#ff9c86'):'#8fe8ff';g.save();g.shadowColor=col;g.shadowBlur=14;g.fillStyle=col;g.beginPath();g.arc(cursor,yy,big?7:5.5,0,7);g.fill();g.restore()}
 // 合っている間だけ星が散る。
 if(live?.hit&&dt>0)for(let i=0;i<2;i++)v.sparks.push({x:cursor,y:live.y,vx:-30-Math.random()*90,vy:-45+Math.random()*80,a:1,c:['#fff8a0','#7dffb4','#7fe9ff','#ffb3ef'][Math.floor(Math.random()*4)],z:2.5+Math.random()*3.5});
 v.sparks=v.sparks.filter(p=>(p.a-=dt*1.5)>0).slice(-70);for(const p of v.sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=45*dt;g.globalAlpha=p.a;g.fillStyle=p.c;const z=p.z*(.5+p.a*.5);g.beginPath();g.moveTo(p.x,p.y-z*1.7);g.lineTo(p.x+z*.45,p.y-z*.45);g.lineTo(p.x+z*1.7,p.y);g.lineTo(p.x+z*.45,p.y+z*.45);g.lineTo(p.x,p.y+z*1.7);g.lineTo(p.x-z*.45,p.y+z*.45);g.lineTo(p.x-z*1.7,p.y);g.lineTo(p.x-z*.45,p.y-z*.45);g.fill()}
 g.globalAlpha=1;g.restore();
}
const api={draw,segments,matchedIntervals,colors:C,tolerance};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PitchView=api;
})(typeof window!=='undefined'?window:globalThis);
