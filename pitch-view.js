/* カラオケ採点の音程バー表示。
   歌う前：グレーの基準バー ／ 合っている：黄色 ／ 外れている：赤を実際に歌った高さに表示 */
(function(root){
'use strict';
const C={lane:'#8f9fd0',bar:'#e9ecf4',barLow:'#aeb6c9',edge:'#10152b',hit:'#ffd91f',hitLow:'#e0a400',miss:'#ff4322',missLow:'#c41a08',cursor:'#f6ff4a',label:'#d6defa',bgTop:'#2b3568',bgBottom:'#4a5590'};
const tolerance=.8,GRACE=.12,MIN_RUN=.12,frameHalf=.0165,PAGE=10,LEAD=.7;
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
// 曲全体の音域。ごく短い外れた音に引っ張られないよう、両端1%ずつは除く。
function range(notes){
 if(!notes?.length)return [44,76];
 const g=notes.map(n=>[n.m,n.e-n.s]).sort((a,b)=>a[0]-b[0]),all=g.reduce((a,x)=>a+x[1],0),at=q=>{let k=0;for(const x of g)if((k+=x[1])>=all*q)return x[0];return g.at(-1)[0]};
 let min=at(.03)-2.5,max=at(.97)+2.5;if(max-min<14){const x=(14-max+min)/2;min-=x;max+=x}return [min,max];
}
// PC・外部画面では、数秒ぶんを1枚にして固定表示する。息継ぎの位置で次の1枚に切り替える。
function paginate(notes){
 const out=[];let i=0;while(i<notes.length){const from=notes[i].s;let j=i+1,cut=-1,best=0;
  for(;j<notes.length&&notes[j].e-from<=PAGE-LEAD-.2;j++){const gap=notes[j].s-notes[j-1].e;if(gap>3.5){cut=j;break}if(notes[j].s-from>PAGE*.5&&gap>=best){best=gap;cut=j}}
  if(j>=notes.length&&!(cut>0&&notes[cut].s-notes[cut-1].e>3.5))cut=notes.length;else if(cut<0)cut=Math.max(i+1,j);
  out.push({from:from-LEAD,len:Math.max(7,notes[cut-1].e-from+LEAD+.5),last:notes[cut-1].e,first:from});i=cut}
 out.forEach((p,k)=>{const q=out[k-1];p.show=q?Math.max((q.last+p.first)/2,p.first-2.5):-Infinity});return out;
}
function pageAt(pages,t){if(!pages.length)return {from:Math.floor(Math.max(0,t)/PAGE)*PAGE,len:PAGE};let p=pages[0];for(const x of pages)if(t>=x.show)p=x;return p}
// スマホは現在位置を固定。曲頭でも負の時刻を許し、先頭の音を飛ばさない。
function scrollingWindow(span,t){
 const len=clamp(span/110,2.6,5.4);
 return {from:t-len*.26,len};
}
const views=new WeakMap();
function draw(canvas,notes,inputFrames,t,opts={}){
 const r=canvas.getBoundingClientRect(),d=Math.min(root.devicePixelRatio||1,2),w=Math.max(1,r.width),h=Math.max(1,r.height);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 const g=canvas.getContext('2d');if(!g)return;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 const big=!!opts.big,over=!!opts.overlay,left=over?0:opts.flow?30:big?44:36;
 const endX=over?w:w-4,span=Math.max(1,endX-left);
 const page=opts.flow?scrollingWindow(span,t):opts.page||pageAt(paginate(notes),t);
 const start=page.from,finish=start+page.len,frames=inputFrames.filter(f=>Number.isFinite(f.m)&&Number.isFinite(f.t)&&f.t>=start-.2&&f.t<=t+.12),ns=notes.filter(n=>page.last!=null?n.s>=page.first-.01&&n.s<page.last:n.e>=start&&n.s<=finish);
 // 縦の範囲は曲全体で固定する。歌っている途中でバーの高さは動かさない。
 const [min,max]=opts.range||range(notes);
 let v=views.get(canvas);if(!v||v.w!==w||v.h!==h||t<v.t||t-v.t>1.2)v={t,w,h,sparks:[]};
 const dt=clamp(t-v.t,0,.1);v.t=t;views.set(canvas,v);
 const top=9,bottom=Math.max(top+1,h-9),x=tt=>left+(tt-start)/page.len*span,y=m=>bottom-(clamp(m,min+.6,max-.6)-min)/(max-min)*(bottom-top);
 if(over){g.fillStyle='#0a122e73';g.fillRect(0,0,w,h)}else{const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,C.bgTop);grad.addColorStop(1,C.bgBottom);g.fillStyle=grad;g.fillRect(0,0,w,h)}
 g.font='600 '+(big?Math.min(14,Math.max(11,w/100)):10)+'px system-ui';g.textBaseline='middle';
 for(let n=Math.ceil(min);n<=max;n++){const yy=y(n);if(n%2===0){g.lineWidth=1;g.strokeStyle=over?'#ffffff4d':n%12===0?'#b9c6f080':'#8f9fd040';g.beginPath();g.moveTo(left,yy);g.lineTo(endX,yy);g.stroke()}if(!over&&(n%12===0||max-min<20&&n%4===0)){g.fillStyle=C.label;g.fillText(opts.noteName?opts.noteName(n):String(n),3,yy)}}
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
 if(t>=start){const q=g.createLinearGradient(cursor-26,0,cursor,0);q.addColorStop(0,'#ffffff00');q.addColorStop(1,'#ffffffa0');g.fillStyle=q;g.fillRect(cursor-26,0,26,h);g.fillStyle='#fff';g.fillRect(cursor-1.5,0,3.5,h)}
 if(voice&&t>=start){const yy=live?live.y:clamp(y(voice.m),5,h-5),col=live?(live.hit?'#fff6a8':'#ff9c86'):'#8fe8ff';g.save();g.shadowColor=col;g.shadowBlur=14;g.fillStyle=col;g.beginPath();g.arc(cursor,yy,big?7:5.5,0,7);g.fill();g.restore()}
 // 合っている間だけ星が散る。
 if(live?.hit&&dt>0)for(let i=0;i<2;i++)v.sparks.push({x:cursor,y:live.y,vx:-30-Math.random()*90,vy:-45+Math.random()*80,a:1,c:['#fff8a0','#7dffb4','#7fe9ff','#ffb3ef'][Math.floor(Math.random()*4)],z:2.5+Math.random()*3.5});
 v.sparks=v.sparks.filter(p=>(p.a-=dt*1.5)>0).slice(-70);for(const p of v.sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=45*dt;g.globalAlpha=p.a;g.fillStyle=p.c;const z=p.z*(.5+p.a*.5);g.beginPath();g.moveTo(p.x,p.y-z*1.7);g.lineTo(p.x+z*.45,p.y-z*.45);g.lineTo(p.x+z*1.7,p.y);g.lineTo(p.x+z*.45,p.y+z*.45);g.lineTo(p.x,p.y+z*1.7);g.lineTo(p.x-z*.45,p.y+z*.45);g.lineTo(p.x-z*1.7,p.y);g.lineTo(p.x-z*.45,p.y-z*.45);g.fill()}
 g.globalAlpha=1;g.restore();
}
const api={draw,scrollingWindow,range,paginate,pageAt,segments,matchedIntervals,colors:C,tolerance};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PitchView=api;
})(typeof window!=='undefined'?window:globalThis);
