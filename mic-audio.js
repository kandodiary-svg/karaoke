/* Microphone monitor: separate audio output and scoring timestamp compensation.
   Source/analysis remains unmodified; only the speaker path receives its delay
   and gain. The monitor stays silent until explicitly activated. */
(function(root){
'use strict';
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
const MAX_GAIN=16, PULSE_DURATION=.055, PULSE_SPACING=1.1, PULSES=4, LEAD=.45, CAPTURE_TAIL=.96, CAL_RATE=8000;
const PEAK_TARGET=.55;
// 直線域のあと滑らかに頭打ちにする。コンプレッサーと違い先読み遅延がない。
function softCurve(){const n=4097,c=new Float32Array(n);for(let i=0;i<n;i++){const x=(i/(n-1)*2-1)*4,a=Math.abs(x);c[i]=Math.sign(x)*(a<=.6?a:.6+.35*Math.tanh((a-.6)/.35))}return c}
function createMonitorGraph(ctx,source){
 const highpass=ctx.createBiquadFilter(),gain=ctx.createGain(),shaper=ctx.createWaveShaper();
 highpass.type='highpass';highpass.frequency.value=75;highpass.Q.value=.707;
 gain.gain.value=0;shaper.curve=softCurve();shaper.oversample='none';
 source.connect(highpass);highpass.connect(gain);gain.connect(shaper);
 const meter=ctx.createAnalyser?.(),meterBuffer=meter?new Float32Array(1024):null;shaper.connect(ctx.destination);if(meter){meter.fftSize=1024;shaper.connect(meter)}
 let delay=null,active=false,level=0,delayMs=0,disposed=false,envelope=0,applied=-1;
 function effective(){return envelope>0?Math.min(level,PEAK_TARGET/envelope):level}
 function assign(param,value,instant=false,tc=.025){const t=ctx.currentTime;param.cancelScheduledValues(t);if(instant){param.setValueAtTime(value,t)}else{param.setTargetAtTime(value,t,tc)}}
 function set(enabled,volume,ms){
  if(disposed)return false;
  level=clamp(volume,0,MAX_GAIN);delayMs=clamp(ms,0,300);active=!!enabled&&level>0;
  // No delay node or buffered tail on the direct route.
  if(delayMs>0 && !delay){
   delay=ctx.createDelay(.35);delay.delayTime.value=delayMs/1000;
   highpass.disconnect(gain);highpass.connect(delay);delay.connect(gain);
  }else if(!delayMs && delay){
   highpass.disconnect(delay);delay.disconnect();delay=null;highpass.connect(gain);
  }else if(delay)assign(delay.delayTime,delayMs/1000);
  applied=active?effective():0;assign(gain.gain,applied/4,!active,.004);
  return active;
 }
 // 声の大きさに合わせて増幅を自動で抑え、割れない範囲に収める。
 function guard(peak){if(disposed||!Number.isFinite(peak))return;envelope=Math.max(peak,envelope*.99);if(!active)return;const next=effective();if(Math.abs(next-applied)>applied*.04){assign(gain.gain,next/4,false,next<applied?.008:.25);applied=next}}
 function disconnect(){if(disposed)return;set(false,0,0);disposed=true;try{source.disconnect(highpass)}catch{};for(const n of [highpass,delay,gain,shaper,meter].filter(Boolean))try{n.disconnect()}catch{}}
 function meterDb(){if(!active||!meter)return null;meter.getFloatTimeDomainData(meterBuffer);let energy=0;for(const v of meterBuffer)energy+=v*v;return Math.max(-90,20*Math.log10(Math.sqrt(energy/meterBuffer.length)||.000001))}
 return {set,guard,disconnect,meterDb,get active(){return active},get volume(){return level},get applied(){return applied},get delayMs(){return delayMs}};
}
// 男女でキーの高さが違っても歌えるよう、オクターブ違いは同じ音として扱う。
function fold(m,ref){return Number.isFinite(m)&&Number.isFinite(ref)?m-12*Math.round((m-ref)/12):m}
function nearestNote(notes,t,limit=2.5){let lo=0,hi=notes.length;while(lo<hi){const mid=(lo+hi)>>1;if(notes[mid].e<=t)lo=mid+1;else hi=mid}const next=notes[lo],prev=notes[lo-1],dn=next?Math.max(0,next.s-t):Infinity,dp=prev?t-prev.e:Infinity,n=dn<=dp?next:prev;return Math.min(dn,dp)<=limit?n:null}
function autoLatency(ctx,track){
 const output=(Number(ctx?.baseLatency)||0)+(Number(ctx?.outputLatency)||0);
 const input=Number(track?.getSettings?.().latency);
 return Math.round(clamp(((output||.025)+(input>0?input:.03))*1000,0,800));
}
// Bound the recovery rate. Only jump for large discontinuities, never on every frame.
function alignMedia(media,t,speed,now,video=false){
 if(!media||media.paused||media.seeking||media.readyState<2||media.ended)return;
 const drift=t-media.currentTime,abs=Math.abs(drift);
 if(abs>(video ? .18 : .12)&&now-(media.lastSyncJump??-Infinity)>600){
  media.currentTime=Math.min(t,media.duration||t);media.lastSyncJump=now;
  if(media.playbackRate!==speed)media.playbackRate=speed;
  return;
 }
 if(now-(media.lastSyncCheck??-Infinity)<100)return;
 media.lastSyncCheck=now;
 const rate=abs<(video ? .024 : .012)?speed:speed*(1+clamp(drift*.7,video?-.06:-.025,video ? .06 : .025));
 if(Math.abs(media.playbackRate-rate)>.001)media.playbackRate=rate;
}
// 歌った高さの並びとお手本を重ね、いちばん合う時間のズレ（ms）を探す。
function fitOffset(rawFrames,notes,baseMs,currentMs=0){
 const v=rawFrames.filter(f=>Number.isFinite(f.m)).slice(-1500);if(v.length<150||!notes.length)return currentMs;
 const rate=ms=>{let k=0,hit=0;for(const f of v){const t=correctedTime(f.rawElapsed,f.tempo,baseMs+ms);while(k<notes.length&&notes[k].e<=t)k++;const n=notes[k];if(!n||t<n.s)continue;const d=f.m-n.m;if(Math.abs(d-12*Math.round(d/12))<=.6)hit++}return hit/v.length-Math.abs(ms)*.00015};
 let best=currentMs,top=rate(currentMs);const now=top;for(let ms=-250;ms<=250;ms+=10){const q=rate(ms);if(q>top){top=q;best=ms}}
 return top>=.4&&top-now>.03?best:currentMs}
function correction(value){return clamp(value,-500,800)}
function correctedTime(rawTime,tempo,offsetMs){return rawTime-correction(offsetMs)/1000*(Number(tempo)||1)}
function correctFrame(raw,offsetMs,notes,noteAt,from,to){const elapsed=correctedTime(raw.rawElapsed,raw.tempo,offsetMs);if(!Number.isFinite(elapsed)||elapsed<Math.max(0,from)||elapsed>to)return null;const n=noteAt(notes,elapsed);const near=n||nearestNote(notes,elapsed);return {elapsed,m:near?fold(raw.m,near.m):raw.m,sung:raw.m,target:n?n.m:null,idx:n?n.i:null,rms:raw.rms,confidence:raw.confidence}}
function retimeFrames(rawFrames,offsetMs,notes,noteAt,from,to){const result=[];for(const raw of rawFrames){const f=correctFrame(raw,offsetMs,notes,noteAt,from,to);if(f)result.push(f)}result.sort((a,b)=>a.elapsed-b.elapsed);return result.filter((f,i)=>i===0||f.elapsed>result[i-1].elapsed+.002)}
// Four short, tapered frequency sweeps (not music). Correlate the known
// waveform against the actual microphone samples on the AudioContext clock.
function pulseSample(t){if(t<0||t>=PULSE_DURATION)return 0;const f0=950,f1=2650;
 const e=Math.min(1,t/.006,(PULSE_DURATION-t)/.007);return Math.sin(2*Math.PI*(f0*t+(f1-f0)*t*t/(2*PULSE_DURATION)))*e;}
function pulseWave(rate){const w=new Float32Array(Math.round(PULSE_DURATION*rate));for(let i=0;i<w.length;i++)w[i]=pulseSample(i/rate);return w}
function planCalibration(origin){const times=Array.from({length:PULSES},(_,i)=>origin+LEAD+i*PULSE_SPACING);return {origin,times,end:times.at(-1)+CAPTURE_TAIL}}
function createCapture(rate,plan){
 const samples=new Float32Array(Math.ceil((plan.end-plan.origin)*rate)),written=new Uint8Array(samples.length);let count=0;
 function add(buffer,center){const start=Math.round((center-buffer.length/(2*rate)-plan.origin)*rate);const a=Math.max(0,-start),b=Math.min(buffer.length,samples.length-start);for(let j=a;j<b;j++){const i=start+j;samples[i]=buffer[j];if(!written[i]){written[i]=1;count++}}}
 return {add,samples,get coverage(){return count/samples.length}};
}
function downsample(samples,rate){const n=Math.floor(samples.length*CAL_RATE/rate),v=new Float32Array(n);for(let i=0;i<n;i++){const p=i*rate/CAL_RATE,j=Math.floor(p),a=p-j;v[i]=(samples[j]||0)*(1-a)+(samples[j+1]||0)*a}return v}
function estimateCalibration(samples,rate,plan,coverage=1){
 if(coverage<.65)return {ok:false,reason:'マイクの収録が途切れました。再測定してください。'};
 const x=downsample(samples,rate),w=pulseWave(CAL_RATE),n=w.length;
 let we=0;for(const v of w)we+=v*v;
 const power=new Float64Array(x.length+1);for(let i=0;i<x.length;i++)power[i+1]=power[i]+x[i]*x[i];
 const detections=[];
 for(const time of plan.times){
  const begin=Math.round((time-plan.origin)*CAL_RATE),end=Math.min(x.length-n,begin+Math.round(.8*CAL_RATE));let best=null;
  for(let p=Math.max(0,begin);p<=end;p++){
   const en=power[p+n]-power[p];if(en/n<1e-8)continue;
   let dot=0;for(let j=0;j<n;j++)dot+=x[p+j]*w[j];
   const confidence=Math.abs(dot)/Math.sqrt(en*we);
   if(!best||confidence>best.confidence)best={ms:(p-begin)*1000/CAL_RATE,confidence,rms:Math.sqrt(en/n)};
  }
  if(best&&best.confidence>=.30)detections.push(best);
 }
 if(detections.length<3)return {ok:false,reason:'テスト音が十分に検出されませんでした。スピーカーの音量・マイクの接続を確認して再測定してください。',detections};
 const ordered=detections.map(d=>d.ms).sort((a,b)=>a-b),median=ordered.length%2?ordered[ordered.length>>1]:(ordered[ordered.length/2-1]+ordered[ordered.length/2])/2;
 const inliers=detections.filter(d=>Math.abs(d.ms-median)<=25);
 if(inliers.length<3)return {ok:false,reason:'測定結果が安定しません。周囲を静かにして再測定してください。',detections};
 const values=inliers.map(d=>d.ms).sort((a,b)=>a-b),ms=values.length%2?values[values.length>>1]:(values[values.length/2-1]+values[values.length/2])/2;
 return {ok:true,ms:Math.round(ms),count:inliers.length,total:plan.times.length,spread:Math.round(values.at(-1)-values[0]),detections};
}
function playCalibration(ctx,plan,volume=.18){
 const buffer=ctx.createBuffer(1,Math.round(PULSE_DURATION*ctx.sampleRate),ctx.sampleRate);buffer.getChannelData(0).set(pulseWave(ctx.sampleRate));const entries=[];
 for(const time of plan.times){const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=clamp(volume,0,.25);source.connect(gain);gain.connect(ctx.destination);source.onended=()=>{try{source.disconnect();gain.disconnect()}catch{}};source.start(time);entries.push({source,gain})}
 return ()=>{for(const {source,gain} of entries){try{source.stop()}catch{}try{source.disconnect();gain.disconnect()}catch{}}};
}
const api={MAX_GAIN,alignMedia,fitOffset,fold,nearestNote,autoLatency,createMonitorGraph,correctedTime,correctFrame,retimeFrames,correction,pulseWave,planCalibration,createCapture,estimateCalibration,playCalibration};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MicAudio=api;
})(typeof window!=='undefined'?window:globalThis);
