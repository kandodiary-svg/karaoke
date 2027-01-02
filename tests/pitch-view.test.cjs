const assert=require('node:assert/strict'),P=require('../pitch-view.js');
const n={s:1,e:2,m:60};
const frames=Array.from({length:40},(_,i)=>({t:1+i*.025,m:i<12?60:i<26?62:60}));
const segments=P.segments(n,frames);assert.ok(segments.some(s=>s.hit));assert.ok(segments.some(s=>!s.hit&&s.off===2));assert.deepEqual(P.matchedIntervals(n,Array.from({length:40},(_,i)=>({t:1+i*.025,m:62}))),[]);assert.notEqual(P.colors.hit,P.colors.miss);assert.notEqual(P.colors.hit,P.colors.bar);
const notes=Array.from({length:40},(_,i)=>({s:i,e:i+.8,m:60+i%8}));const pages=P.paginate(notes);assert.ok(pages.length>1);assert.ok(pages.every(p=>p.len>=7));assert.ok(pages.every((p,i)=>i===0||p.first>pages[i-1].last));
console.log('MATCHED / MISSED PITCH BARS and fixed pages: PASS');
const test=require('node:test');
test('phone pitch roll keeps the playhead fixed through page boundaries and seeks',()=>{
 for(const span of [246,300,336,370,410,646,824,980]){
  for(const t of [0,.01,6.99,7,9.999,10,120,4]){
   const page=P.scrollingWindow(span,t);
   assert.ok(Math.abs((t-page.from)/page.len-.26)<1e-10);
   assert.ok(page.from+page.len-t>1.9);
   assert.ok(span*.25/page.len-1.5>21);
  }
 }
});
test('canvas scrolls left continuously with stable duration, pause and rotation',()=>{
 const gradient={addColorStop(){}},bars=[],lines=[];
 const ctx=new Proxy({createLinearGradient:()=>gradient,roundRect:(x,y,w)=>bars.push({x,w}),
  fillRect:(x,y,w)=>{if(w===3.5)lines.push(x)}},{get:(a,k)=>a[k]||(()=>{})});
 const canvas={getContext:()=>ctx,getBoundingClientRect:()=>({width,height:128})};
 let width=370;
 const render=(t,overlay=false)=>{
  bars.length=lines.length=0;
  P.draw(canvas,[{s:10,e:10.25,m:60}],[],t,{flow:true,overlay,big:true});
  return {cursor:lines[0],...bars[0]};
 };
 for(width of [300,370,800,370]){
  for(const overlay of [true,false]){
   const a=render(9.9,overlay),b=render(10,overlay),c=render(10.1,overlay);
   assert.ok(a.x>b.x&&b.x>c.x);
   assert.ok(Math.abs(a.x+c.x-2*b.x)<1e-8);
   assert.ok(Math.abs(a.cursor-c.cursor)<1e-8);
   assert.ok(Math.abs(a.w-c.w)<1e-8&&b.w>=21);
   assert.deepEqual(render(10.1,overlay),c);
  }
 }
});
