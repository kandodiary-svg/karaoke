/* The detected vocal pitch is always rendered in a single colour.
   Correctly sung samples light the underlying reference-note bar. */
(function(root){
'use strict';
const C={grid:'#b8c9e7',gridStrong:'#8da9d6',label:'#2e4f80',target:'#fff1ae',targetEdge:'#c68c23',match:'#00c26f',matchEdge:'#087e50',voice:'#1250c4',cursor:'#2048a5',bgTop:'#e9f5ff',bgBottom:'#cfe0fc'};
const tolerance=.5,frameHalf=.016;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function matchedIntervals(note,frames){
 let out=[];
 for(const f of frames){
  if(!Number.isFinite(f.m)||!Number.isFinite(f.t)||f.t<note.s||f.t>=note.e||Math.abs(f.m-note.m)>tolerance)continue;
  let a=Math.max(note.s,f.t-frameHalf),b=Math.min(note.e,f.t+frameHalf);
  if(b<=a)continue;
  let last=out.at(-1);
  if(last&&a<=last[1]+.014)last[1]=Math.max(last[1],b);else out.push([a,b]);
 }
 return out
}
function rounded(g,x,y,w,h,r=4){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else g.rect(x,y,w,h)}
function draw(canvas, notes, inputFrames, t, opts={}){
 const r=canvas.getBoundingClientRect(),d=Math.min(root.devicePixelRatio||1,2),w=Math.max(1,r.width),h=Math.max(1,r.height);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 const g=canvas.getContext('2d');if(!g)return;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 const start=t-3,finish=t+5,frames=inputFrames.filter(f=>Number.isFinite(f.m)&&Number.isFinite(f.t)&&f.t>=start&&f.t<=t+.12),ns=notes.filter(n=>n.e>=start&&n.s<=finish);
 const ps=ns.map(n=>n.m).concat(frames.map(f=>f.m)),target=ns.map(n=>n.m);
 let min=ps.length?Math.floor(Math.min(...ps))-2:55,max=ps.length?Math.ceil(Math.max(...ps))+2:72;
 if(max-min<12){let extra=(12-max+min)/2;min=Math.floor(min-extra);max=Math.ceil(max+extra)}
 if(max-min>44){let p=target.length?target:ps,center=p.reduce((a,b)=>a+b,0)/p.length;min=Math.floor(center-22);max=min+44}
 const big=opts.big||false,left=big?43:36,top=11,bottom=Math.max(top+1,h-12),endX=w-6,span=Math.max(1,endX-left),x=tt=>left+(tt-start)/8*span,y=m=>bottom-(m-min)/(max-min)*(bottom-top);
 const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,C.bgTop);grad.addColorStop(1,C.bgBottom);g.fillStyle=grad;g.fillRect(0,0,w,h);
 g.font='600 '+(big?Math.min(14,Math.max(11,w/100)):10)+'px system-ui';g.textBaseline='middle';g.lineWidth=1;
 for(let n=Math.ceil(min);n<=max;n++){let yy=y(n);g.strokeStyle=n%12===0?C.gridStrong:C.grid;g.beginPath();g.moveTo(left,yy);g.lineTo(endX,yy);g.stroke();if(n%3===0){g.fillStyle=C.label;g.fillText(opts.noteName?opts.noteName(n):String(n),3,yy)}}
 for(let a=Math.ceil(start);a<=finish;a++){let xx=x(a);g.strokeStyle='#aec6e855';g.beginPath();g.moveTo(xx,top);g.lineTo(xx,bottom);g.stroke()}
 const barH=Math.max(8,Math.min(big?15:11,(bottom-top)/Math.max(1,max-min)*1.3+4));
 g.save();g.beginPath();g.rect(left,top-3,span,bottom-top+6);g.clip();
 // Reference notes: warm ivory until a matching vocal sample fills that portion in emerald.
 for(const n of ns){let a=Math.max(left,x(n.s)),b=Math.min(endX,x(n.e)),yy=y(n.m)-barH/2;if(b<=a)continue;
  rounded(g,a,yy,Math.max(1,b-a),barH,4);g.fillStyle=C.target;g.fill();g.lineWidth=.8;g.strokeStyle=C.targetEdge;g.stroke();
  for(const [s,e] of matchedIntervals(n,frames)){let from=Math.max(a,x(s)),to=Math.min(b,x(e));if(to<=from)continue;g.save();rounded(g,a,yy,Math.max(1,b-a),barH,4);g.clip();g.fillStyle=C.match;g.fillRect(from,yy,Math.max(1,to-from),barH);g.shadowColor='#20f8ab';g.shadowBlur=7;g.fillRect(from,yy+1,Math.max(1,to-from),barH-2);g.restore()}
 }
 // The input voice never changes colour and never draws an error marker.
 g.lineJoin='round';g.lineCap='round';g.strokeStyle=C.voice;g.fillStyle=C.voice;
 for(let i=0;i<frames.length;i++){
  const f=frames[i],prev=frames[i-1],next=frames[i+1];
  const a=f.t-(prev&&f.t-prev.t<.075?(f.t-prev.t)/2:frameHalf),b=f.t+(next&&next.t-f.t<.075?(next.t-f.t)/2:frameHalf);
  const xx=x(a),ww=Math.max(2,x(b)-xx),yy=y(f.m);
  // Keep the blue strip narrower than the bar so the green match remains visible.
  g.fillStyle='#ffffff';g.fillRect(xx,yy-2.6,ww+.5,5.2);
  g.fillStyle=C.voice;g.fillRect(xx,yy-1.6,ww+.5,3.2);
  if(prev&&f.t-prev.t<.065&&Math.abs(prev.m-f.m)<.85){g.beginPath();g.moveTo(x(prev.t),y(prev.m));g.lineTo(x(f.t),yy);g.lineWidth=3.7;g.strokeStyle='#fff';g.stroke();g.lineWidth=2.4;g.strokeStyle=C.voice;g.stroke()}
 }
 g.restore();const cursor=x(t);g.strokeStyle=C.cursor;g.lineWidth=1.6;g.beginPath();g.moveTo(cursor,3);g.lineTo(cursor,bottom+6);g.stroke();
 g.fillStyle=C.cursor;g.beginPath();g.moveTo(cursor-5,3);g.lineTo(cursor+5,3);g.lineTo(cursor,10);g.closePath();g.fill();
}
const api={draw,matchedIntervals,colors:C,tolerance};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PitchView=api;
})(typeof window!=='undefined'?window:globalThis);
