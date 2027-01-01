/* Microphone monitor: separate audio output and scoring timestamp compensation.
   Source/analysis remains unmodified; only the speaker path receives its delay
   and gain. The monitor stays silent until explicitly activated. */
(function(root){
'use strict';
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
function createMonitorGraph(ctx,source){
 const highpass=ctx.createBiquadFilter(), delay=ctx.createDelay(.35),gain=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
 highpass.type='highpass';highpass.frequency.value=75;highpass.Q.value=.707;
 delay.delayTime.value=0;gain.gain.value=0;
 limiter.threshold.value=-9;limiter.knee.value=5;limiter.ratio.value=16;limiter.attack.value=.003;limiter.release.value=.11;
 source.connect(highpass);highpass.connect(delay);delay.connect(gain);gain.connect(limiter);limiter.connect(ctx.destination);
 let active=false,level=0,delayMs=0,disposed=false;
 function assign(param,value,instant=false){const t=ctx.currentTime;param.cancelScheduledValues(t);if(instant){param.setValueAtTime(value,t)}else{param.setTargetAtTime(value,t,.015)}}
 function set(enabled,volume,ms){
  if(disposed)return false;
  level=clamp(volume,0,1);delayMs=clamp(ms,0,300);active=!!enabled&&level>0;
  assign(delay.delayTime,delayMs/1000,false);assign(gain.gain,active?level:0,!active);
  return active;
 }
 function disconnect(){if(disposed)return;set(false,0,0);disposed=true;try{source.disconnect(highpass)}catch{};for(const n of [highpass,delay,gain,limiter])try{n.disconnect()}catch{}}
 return {set,disconnect,get active(){return active},get volume(){return level},get delayMs(){return delayMs}};
}
function correction(value){return clamp(value,-500,800)}
function correctedTime(rawTime,tempo,offsetMs){return rawTime-correction(offsetMs)/1000*(Number(tempo)||1)}
function correctFrame(raw,offsetMs,notes,noteAt,from,to){const elapsed=correctedTime(raw.rawElapsed,raw.tempo,offsetMs);if(!Number.isFinite(elapsed)||elapsed<Math.max(0,from)||elapsed>to)return null;const n=noteAt(notes,elapsed);return {elapsed,m:raw.m,target:n?n.m:null,idx:n?n.i:null,rms:raw.rms,confidence:raw.confidence}}
function retimeFrames(rawFrames,offsetMs,notes,noteAt,from,to){const result=[];for(const raw of rawFrames){const f=correctFrame(raw,offsetMs,notes,noteAt,from,to);if(f)result.push(f)}result.sort((a,b)=>a.elapsed-b.elapsed);return result.filter((f,i)=>i===0||f.elapsed>result[i-1].elapsed+.002)}
const api={createMonitorGraph,correctedTime,correctFrame,retimeFrames,correction};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MicAudio=api;
})(typeof window!=='undefined'?window:globalThis);
