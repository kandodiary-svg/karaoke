"use strict";
const AudioEngine=(()=>{
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), hz=m=>440*Math.pow(2,(m-69)/12),midi=f=>69+12*Math.log2(f/440);
const name=m=>Number.isFinite(m)?['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][((Math.round(m)%12)+12)%12]+(Math.floor(Math.round(m)/12)-1):'—';
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
// Pitch detector: band-limited downsampling, YIN CMND, normalized periodicity,
 // subharmonic disambiguation and parabolic period interpolation. The target is never
 // an input to this detector: wrong notes and wrong octaves remain visible.
function pitch(buffer,sr,threshold=.007){
  const invalid=(rms=0,reason='silent')=>({f:0,rms,confidence:0,reason});
  if(!buffer||buffer.length<1024||!Number.isFinite(sr))return invalid();
  let mean=0,power=0,peak=0;for(let i=0;i<buffer.length;i++)mean+=buffer[i];mean/=buffer.length;
  for(let i=0;i<buffer.length;i++){const v=buffer[i]-mean;power+=v*v;peak=Math.max(peak,Math.abs(v))}
  const rms=Math.sqrt(power/buffer.length);if(rms<Math.max(.001,threshold))return invalid(rms);
  // Averaging rather than discarding samples reduces aliasing from high vowel harmonics.
  const ds=Math.max(1,Math.floor(sr/16000)),rate=sr/ds,n=Math.floor(buffer.length/ds),x=new Float32Array(n);
  let prev=0,hp=0,alpha=Math.exp(-2*Math.PI*35/rate);
  for(let i=0;i<n;i++){let q=0;for(let k=0;k<ds;k++)q+=buffer[i*ds+k]-mean;q/=ds;hp=alpha*(hp+q-prev);x[i]=hp;prev=q}
  const min=Math.max(2,Math.floor(rate/1300)),max=Math.min(Math.floor(rate/55),Math.floor(n/2)-3),window=n-max;
  if(max<=min||window<50)return invalid(rms,'window');
  let d=new Float64Array(max+2),periodicity=new Float64Array(max+2),running=0;
  for(let tau=1;tau<=max+1;tau++){
    let diff=0,cross=0,energy=0;
    for(let j=0;j<window-1;j++){const a=x[j],b=x[j+tau],q=a-b;diff+=q*q;cross+=a*b;energy+=a*a+b*b}
    running+=diff;d[tau]=running>1e-15?diff*tau/running:1;periodicity[tau]=energy>1e-15?2*cross/energy:0;
  }
  const candidates=[];
  for(let t=min;t<=max;t++)if(d[t]<=d[t-1]&&d[t]<d[t+1]&&d[t]<.31&&periodicity[t]>.64)candidates.push({t,y:d[t],p:periodicity[t]});
  if(!candidates.length)return invalid(rms,'unvoiced');
  let best=candidates.reduce((a,b)=>b.y<a.y?b:a),chosen=candidates.find(c=>c.y<.19&&c.p>.77)||best;
  // A strong upper harmonic can give a convincing half-period. Prefer a longer
  // integer-related period only when it explains significantly more waveform energy.
  for(const c of candidates){let ratio=c.t/chosen.t,integer=Math.round(ratio);if(integer>=2&&integer<=4&&Math.abs(ratio-integer)<.10&&chosen.y-c.y>.065&&c.y<chosen.y*.58&&c.p>chosen.p+.045){chosen=c;break}}
  let t=chosen.t,den=d[t-1]-2*d[t]+d[t+1],delta=den?clamp(.5*(d[t-1]-d[t+1])/den,-.5,.5):0,frequency=rate/(t+delta);
  const confidence=clamp(.65*(1-chosen.y)+.35*chosen.p,0,1);
  if(confidence<.75||frequency<54||frequency>1350)return invalid(rms,'uncertain');
  return {f:frequency,rms,confidence,peak,reason:'voiced',period:t,clipped:peak>.985};
}
// Keep one-frame glitches out of visualization without correcting real octave jumps
// to the score. A genuine change is accepted on its second consistent frame.
class PitchTracker{
 constructor(){this.last=null;this.pending=null;this.lastTime=-Infinity}
 reset(){this.last=null;this.pending=null;this.lastTime=-Infinity}
 push(q,t){
  if(!q.f){if(t-this.lastTime>.09){this.last=null;this.pending=null}return {...q,m:null}}
  let m=midi(q.f);if(this.last===null||t-this.lastTime>.12){this.last=m;this.pending=null;this.lastTime=t;return {...q,m}}
  let jump=Math.abs(m-this.last);
  if(jump>=8&&q.confidence<.985){if(this.pending&&Math.abs(m-this.pending.m)<1.1&&t-this.pending.t<.09){this.last=m;this.pending=null;this.lastTime=t;return {...q,m}}this.pending={m,t};return {...q,m:null,reason:'transition'}}
  this.last=m;this.pending=null;this.lastTime=t;return {...q,m}
 }
}
function noteAt(notes,t){let lo=0,hi=notes.length-1;while(lo<=hi){let mid=(lo+hi)>>1,n=notes[mid];if(t<n.s)hi=mid-1;else if(t>=n.e)lo=mid+1;else return n}return null}
function makeNotes(steps,beat=.65,root=60,start=3){let t=start;const notes=[];for(const x of steps){let [v,len,lyric]=Array.isArray(x)?x:[x,1,'ラ'];if(v!==null)notes.push({s:t,e:t+beat*len*.9,m:root+v,lyric:lyric||'ラ',i:notes.length});t+=beat*len}return {notes,duration:t+.6}}
const exercises=[
 {id:'step',title:'音程ステップ',artist:'AURAL VOCAL LAB',type:'training',level:'初級',color:'green',icon:'♪',desc:'ド・レ・ミ・ファ・ソを上がり下がりする基本練習。',...makeNotes([0,2,4,5,[7,2,'ソ'],[null,1],7,5,4,2,[0,2,'ド']],.74,60)},
 {id:'hold',title:'ロングトーン',artist:'AURAL VOCAL LAB',type:'training',level:'初級',color:'blue',icon:'―',desc:'安定した声と呼吸を意識する持続音。',...makeNotes([[0,4,'あー'],[null,2],[4,4,'あー'],[null,2],[7,4,'あー'],[null,2],[4,4,'あー']],.75,60)},
 {id:'jump',title:'音程ジャンプ',artist:'AURAL VOCAL LAB',type:'training',level:'中級',color:'rose',icon:'↗',desc:'離れた音への移動と反応速度をトレーニング。',...makeNotes([0,7,2,9,4,7,[0,2,'ド'],[null,1],0,5,2,7,4,9,[0,2,'ド']],.58,60)},
 {id:'rhythm',title:'リズム＆アタック',artist:'AURAL VOCAL LAB',type:'training',level:'中級',color:'orange',icon:'⋮',desc:'音の入りと切り替えを正確に合わせる練習。',...makeNotes([[0,.5,'タ'],[0,.5,'タ'],[4,1,'ター'],[null,.5],[7,.5,'タ'],[4,1,'タ'],[0,1,'ター'],[null,1],[2,.5,'タ'],[4,.5,'タ'],[7,1,'ター'],[4,.5,'タ'],[2,.5,'タ'],[0,2,'ター']],.76,60)}
];
exercises[0].notes.forEach(n=>n.lyric=['ド','ド♯','レ','レ♯','ミ','ファ','ファ♯','ソ','ソ♯','ラ','ラ♯','シ'][n.m%12]);
function parseLRC(txt){let result=[];for(let line of txt.split(/\r?\n/)){let stamps=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];let words=line.replace(/\[[^\]]+\]/g,'').trim();for(let s of stamps)result.push({t:Number(s[1])*60+Number(s[2]),text:words})}return result.sort((a,b)=>a.t-b.t)}
function parseMIDI(buf){
 const v=new DataView(buf),b=new Uint8Array(buf),str=(p,l)=>String.fromCharCode(...b.slice(p,p+l));if(str(0,4)!=='MThd')throw Error('MIDI形式ではありません');
 const nTracks=v.getUint16(10),division=v.getUint16(12);if(division&32768||!division)throw Error('SMPTE形式のMIDIには未対応です');
 let p=8+v.getUint32(4), tracks=[],tempos=[{tick:0,tempo:500000}];
 const readVar=()=>{let x=0,z,c=0;do{if(p>=b.length||++c>4)throw Error('MIDIデータが破損しています');z=b[p++];x=(x<<7)|(z&127)}while(z&128);return x};
 for(let i=0;i<nTracks;i++){
  if(str(p,4)!=='MTrk')throw Error('MIDIトラックが破損しています');let end=p+8+v.getUint32(p+4);if(end>b.length)throw Error('MIDIデータが不完全です');p+=8;let tick=0,run=0,active=new Map(),out=[],label='Track '+(i+1);
  while(p<end){tick+=readVar();let stat=b[p++];if(stat<128){if(!run)throw Error('MIDIランニングステータス不正');p--;stat=run}else if(stat<240)run=stat;
  if(stat===255){let mt=b[p++],len=readVar();if(mt===81&&len===3)tempos.push({tick,tempo:b[p]*65536+b[p+1]*256+b[p+2]});if(mt===3)label=str(p,Math.min(len,100));p+=len;continue}
  if(stat===240||stat===247){let len=readVar();p+=len;continue}if(stat>=240)throw Error('未対応のMIDIイベントです');
  let type=stat&240,ch=stat&15,k=b[p++],vel=(type===192||type===208)?0:b[p++];if(ch===9)continue;
  if(type===144&&vel>0)active.set(ch+':'+k,{tick,m:k});else if(type===128||(type===144&&vel===0)){let key=ch+':'+k,a=active.get(key);if(a&&tick>a.tick){out.push({a:a.tick,b:tick,m:k});active.delete(key)}}}
  if(out.length)tracks.push({label,out});p=end;
 }
 tempos.sort((a,b)=>a.tick-b.tick);const toSec=t=>{let prev=0,tempo=500000,secs=0;for(let z of tempos){if(z.tick>t)break;secs+=(z.tick-prev)*tempo/1e6/division;prev=z.tick;tempo=z.tempo}return secs+(t-prev)*tempo/1e6/division};
 return tracks.map(t=>({label:t.label,notes:t.out.map(x=>({s:toSec(x.a),e:toSec(x.b),m:x.m})).sort((a,b)=>a.s-b.s||b.m-a.m)}));
}
function mono(notes){let result=[];for(let n of notes){let prev=result.at(-1);if(prev&&n.s<prev.e){if(n.s-prev.s<.015)continue;prev.e=n.s;if(prev.e-prev.s<.04)result.pop()}if(n.e-n.s>.04)result.push({...n,i:result.length})}return result}
async function reference(audioBuffer,onProgress=()=>{}){
 const a=audioBuffer.getChannelData(0),sr=audioBuffer.sampleRate,hop=Math.round(sr*.04),size=4096,buffer=new Float32Array(size),pitches=[];let done=0;
 for(let i=0;i+size<a.length;i+=hop){buffer.set(a.subarray(i,i+size));let q=pitch(buffer,sr,.005);pitches.push({t:(i+size/2)/sr,m:q.f?midi(q.f):null});if(++done%100===0){onProgress(Math.round(i/a.length*100));await new Promise(r=>setTimeout(r,0))}}
 // median around each frame removes isolated pitch errors; build stable quantized notes
 const notes=[];let active=null;
 for(let i=0;i<pitches.length;i++){const x=pitches[i];let a=pitches.slice(Math.max(0,i-2),i+3).map(p=>p.m).filter(Number.isFinite).sort((a,b)=>a-b);let m=x.m!==null&&a.length>=3?Math.round(a[Math.floor(a.length/2)]):null;
 if(active&&m!==active.m){if(active.e-active.s>=.11)notes.push(active);active=null}if(m!==null){if(!active)active={s:Math.max(0,x.t-.04),e:x.t+.04,m};else active.e=x.t+.04}}
 if(active&&active.e-active.s>=.11)notes.push(active);return notes.map((n,i)=>({...n,i}));
}
// 合格の幅。半音(100)の手前までを「合っている」とし、音の変わり目は前後0.12秒まで待つ。
const HIT_CENTS=80,GRACE=.12;
function pitchScore(cents){const c=Math.abs(cents);return c<=30?100:c<=HIT_CENTS?100-(c-30)*.5:Math.max(0,75-(c-HIT_CENTS)*.625)}
function foldCents(m,ref){const d=m-ref;return (d-12*Math.round(d/12))*100}
// 音の変わり目では、すぐ隣の音に合っていても正解にする。
function centsNear(notes,k,t,m){let best=foldCents(m,notes[k].m);for(const j of [k-1,k+1]){const n=notes[j];if(!n||n.e<t-GRACE||n.s>t+GRACE)continue;const c=foldCents(m,n.m);if(Math.abs(c)<Math.abs(best))best=c}return best}
function analyze(frames,notes,from=0,to=Infinity){
  // Integrate real time, not frame counts. Missing/late input contributes no voiced
  // time rather than artificially increasing the score. Scope can be a practice interval.
  const relevant=notes.filter(n=>n.e>from&&n.s<to),targetTime=relevant.reduce((a,n)=>a+Math.max(0,Math.min(n.e,to)-Math.max(n.s,from)),0);
  const inScope=frames.filter(x=>x.elapsed>=from-.001&&x.elapsed<=to+.001).sort((a,b)=>a.elapsed-b.elapsed),groups=new Map(),allVoiced=inScope.filter(x=>Number.isFinite(x.m));
  let voicedTime=0,pitchSum=0,accurateTime=0,absSum=0,validCount=0,voicedCount=0;
  for(let i=0;i<inScope.length;i++){
    let x=inScope[i],n=noteAt(notes,x.elapsed);if(!n||n.e<=from||n.s>=to)continue;
    const before=i?x.elapsed-inScope[i-1].elapsed:.025,after=i+1<inScope.length?inScope[i+1].elapsed-x.elapsed:.025;
    let w=Math.min(.035,Math.max(0,before/2))+Math.min(.035,Math.max(0,after/2));
    const intervalA=Math.max(from,n.s,x.elapsed-w/2),intervalB=Math.min(to,n.e,x.elapsed+w/2);w=Math.max(0,intervalB-intervalA);
    if(!groups.has(n.i))groups.set(n.i,[]);validCount++;
    if(!Number.isFinite(x.m)||w<=0)continue;
    let cents=notes[n.i]===n?centsNear(notes,n.i,x.elapsed,x.m):foldCents(x.m,n.m);voicedTime+=w;voicedCount++;pitchSum+=pitchScore(cents)*w;absSum+=Math.abs(cents)*w;if(Math.abs(cents)<=HIT_CENTS)accurateTime+=w;
    groups.get(n.i).push({...x,w,cents});
  }
  let cover=targetTime?clamp(voicedTime/targetTime,0,1):0,p=voicedTime?pitchSum/voicedTime:0;
  let attackSum=0,attackWeight=0,stableSum=0,stableWeight=0,details=[],longest=0,vibratoCount=0,vibratoSeconds=0,levels=[];
  for(let n of relevant){
    const g=groups.get(n.i)||[],dur=Math.min(n.e,to)-Math.max(n.s,from),weight=g.reduce((a,x)=>a+x.w,0);
    const c=dur>0?clamp(weight/dur,0,1):0;let cents=weight?g.reduce((a,x)=>a+Math.abs(x.cents)*x.w,0)/weight:null;
    // An onset needs a correctly identified note, not just a loud syllable. Missed
    // notes count as zero timing; already-in-progress notes do not grade onset.
    let onsetScore=null,onsetError=null;
    if(n.s>=from-.001&&n.s<to-.08){
      let correct=g.find(x=>Math.abs(x.cents)<=HIT_CENTS);
      if(correct){onsetError=Math.max(0,correct.elapsed-n.s);onsetScore=clamp(100-Math.max(0,onsetError-GRACE)*150,0,100)}else onsetScore=0;
      attackSum+=onsetScore*Math.min(1,dur);attackWeight+=Math.min(1,dur);
    }
    // Centered pitch variation measures stability, independently of average accuracy.
    if(g.length>=5&&dur>=.22){let middle=g.filter(x=>x.elapsed>=n.s+.05&&x.elapsed<=n.e-.025);if(middle.length<4)middle=g;const vals=middle.map(x=>x.cents).sort((a,b)=>a-b),med=vals[Math.floor(vals.length/2)],deviations=vals.map(v=>Math.abs(v-med)).sort((a,b)=>a-b);let mad=deviations[Math.floor(deviations.length*.75)];stableSum+=clamp(100-Math.max(0,mad-30)*.7,0,100)*weight;stableWeight+=weight}
    if(g.length){let start=g[0].elapsed,last=start;for(let x of g){if(x.elapsed-last>.11)start=x.elapsed;last=x.elapsed;longest=Math.max(longest,last-start);if(x.rms>0)levels.push(20*Math.log10(x.rms))}
      if(g.length>=22&&dur>=.85){let vals=g.map(x=>x.cents),mean=avg(vals),cross=[];for(let i=1;i<vals.length;i++)if(vals[i-1]<mean&&vals[i]>=mean)cross.push(g[i].elapsed);let cycles=[];for(let i=1;i<cross.length;i++)cycles.push(cross[i]-cross[i-1]);let good=cycles.filter(v=>v>=.11&&v<=.29),amp=(Math.max(...vals)-Math.min(...vals))/2;if(good.length>=3&&good.length>=cycles.length*.7&&amp>=15&&amp<=100){vibratoCount++;vibratoSeconds+=good.reduce((a,b)=>a+b,0)}}
    }
    details.push({m:n.m,s:n.s,coverage:c,pitch:weight?g.reduce((a,x)=>a+pitchScore(x.cents)*x.w,0)/weight:0,cents,onsetMs:onsetError===null?null:Math.round(onsetError*1000),accurate:weight?g.filter(x=>Math.abs(x.cents)<=HIT_CENTS).reduce((a,x)=>a+x.w,0)/weight*100:0})
  }
  const timing=attackWeight?attackSum/attackWeight:p,stability=stableWeight?stableSum/stableWeight:p,coverage=cover*100;
  const score=voicedCount>=8&&voicedTime>=.17&&targetTime>=.18?clamp((p*.55+timing*.2+stability*.15+coverage*.1)*Math.min(1,cover/.6),0,100):null;
  const sorted=allVoiced.map(x=>x.sung??x.m).sort((a,b)=>a-b),range=sorted.length?[sorted[Math.floor(sorted.length*.03)],sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.97))]]:null;
  return {score,pitch:p,timing,stability,coverage,voiced:voicedCount,frames:validCount,range,details,allVoiced:allVoiced.length,longest,vibratoCount,vibratoSeconds,dynamicRange:levels.length>3?Math.max(...levels)-Math.min(...levels):null,accurate:voicedTime?accurateTime/voicedTime*100:0,meanCents:voicedTime?absSum/voicedTime:null,targetTime,voicedTime};
}
return {HIT_CENTS,GRACE,centsNear,clamp,hz,midi,name,avg,pitch,PitchTracker,noteAt,exercises,parseLRC,parseMIDI,mono,reference,analyze}
})();
