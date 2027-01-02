const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../mic-audio.js');
function param(){return {value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v}}}
function node(){return {links:[],connect(n){this.links.push(n);return n},disconnect(n){this.links=n?this.links.filter(x=>x!==n):[]}}}
test('monitor routes actual input to speaker independently, and mutes safely',()=>{
 const source=node(),analyzer=node(),hp={...node(),frequency:param(),Q:param()},delay={...node(),delayTime:param()},gain={...node(),gain:param()},limiter={...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()},destination=node();
 const ctx={currentTime:3,createBiquadFilter:()=>hp,createDelay:()=>delay,createGain:()=>gain,createWaveShaper:()=>limiter,destination};
 source.connect(analyzer);
 const graph=M.createMonitorGraph(ctx,source);
 assert.deepEqual(source.links,[analyzer,hp]);assert.deepEqual(hp.links,[gain]);assert.deepEqual(delay.links,[]);assert.deepEqual(gain.links,[limiter]);assert.deepEqual(limiter.links,[destination]);assert.equal(gain.gain.value,0);
 assert.equal(graph.set(true,.18,35),true);assert.equal(gain.gain.value,.18/4);assert.equal(delay.delayTime.value,.035);
 assert.deepEqual(hp.links,[delay]);assert.deepEqual(delay.links,[gain]);
 graph.set(true,.18,0);assert.deepEqual(hp.links,[gain]);assert.deepEqual(delay.links,[]);
 graph.set(true,.18,0);assert.deepEqual(hp.links,[gain]);
 assert.equal(graph.set(false,.18,35),false);assert.equal(gain.gain.value,0);
 graph.set(true,3,999);assert.equal(gain.gain.value,3/4);graph.set(true,50,999);assert.equal(gain.gain.value,16/4);assert.equal(delay.delayTime.value,.3);
 graph.disconnect();assert.equal(gain.gain.value,0);assert.deepEqual(source.links,[analyzer]);assert.equal(graph.set(true,1,0),false);
});
test('positive correction moves late detection earlier; output delay is independent',()=>{
 assert.equal(M.correctedTime(2,1,250),1.75);assert.equal(M.correctedTime(2,1,-250),2.25);
 assert.equal(M.correctedTime(2,.5,200),1.9);
 const frames=[{rawElapsed:1.2,tempo:1,m:60,rms:.1,confidence:.99},{rawElapsed:1.9,tempo:1,m:62,rms:.1,confidence:.99}];
 const notes=[{m:60,i:0,s:0,e:1},{m:62,i:1,s:1,e:3}];
 const at=(notes,t)=>notes.find(n=>t>=n.s&&t<n.e);
 const retimed=M.retimeFrames(frames,300,notes,at,0,3);
 assert.deepEqual(retimed.map(x=>x.target),[60,62]);assert.deepEqual(M.retimeFrames(frames,800,notes,at,1,3).map(x=>x.target),[62]);
});

test('four actual chirps identify round-trip lag at 44.1 kHz and 48 kHz even with noise and echoes',()=>{
 for(const rate of [44100,48000])for(const lag of [37,123,417,763]){
  const plan=M.planCalibration(10),capture=M.createCapture(rate,plan),wave=M.pulseWave(rate);
  let seed=123;const samples=new Float32Array(Math.ceil((plan.end-plan.origin)*rate));
  for(let i=0;i<samples.length;i++){seed=(seed*1664525+1013904223)>>>0;samples[i]=((seed/4294967296)-.5)*.008}
  for(const [j,t] of plan.times.entries()){
   if(j===2)continue; // one tone masked or lost
   const at=Math.round((t-plan.origin+lag/1000)*rate);for(let i=0;i<wave.length;i++){samples[at+i]+=wave[i]*.035;if(at+i+Math.round(.018*rate)<samples.length)samples[at+i+Math.round(.018*rate)]+=wave[i]*.008}
  }
  // Same overlapped 4096-sample, sample-clock-centred capture used in the browser.
  for(let i=0;i<samples.length;i+=Math.round(rate*.025)){
   const block=samples.subarray(i,Math.min(i+4096,samples.length));capture.add(block,plan.origin+(i+block.length/2)/rate);
  }
  const result=M.estimateCalibration(capture.samples,rate,plan,capture.coverage);
  assert.equal(result.ok,true,JSON.stringify(result));assert.ok(Math.abs(result.ms-lag)<=2,JSON.stringify(result));assert.equal(result.count,3);
 }
});
test('silence, unrelated noise and inconsistent echoes do not overwrite the calibration',()=>{
 const rate=48000,plan=M.planCalibration(2),samples=new Float32Array(Math.ceil((plan.end-plan.origin)*rate));
 assert.equal(M.estimateCalibration(samples,rate,plan).ok,false);
 let seed=7;for(let i=0;i<samples.length;i++){seed=(seed*1664525+1013904223)>>>0;samples[i]=(seed/4294967296-.5)*.025}
 assert.equal(M.estimateCalibration(samples,rate,plan).ok,false);
 const wave=M.pulseWave(rate);for(const [j,t] of plan.times.entries()){const at=Math.round((t-plan.origin+.1+j*.14)*rate);for(let i=0;i<wave.length;i++)samples[at+i]+=wave[i]*.3}
 assert.equal(M.estimateCalibration(samples,rate,plan).ok,false);
 assert.equal(M.estimateCalibration(samples,rate,plan,.3).ok,false);
});

test('estimate includes reported input, output and render latencies without double correction',()=>{
 assert.equal(M.autoLatency({baseLatency:.005,outputLatency:.02},{getSettings:()=>({latency:.012})}),37);
 assert.equal(M.autoLatency(null),55);
 assert.equal(M.autoLatency({outputLatency:1}),800);
});
test('guide gently tracks backing, returns to nominal tempo and limits seeks',()=>{
 const m={currentTime:3,readyState:4,playbackRate:1};
 M.alignMedia(m,3.04,1,10);assert.equal(m.currentTime,3);assert.ok(m.playbackRate>1&&m.playbackRate<=1.025);
 M.alignMedia(m,3.003,1,120);assert.equal(m.playbackRate,1);
 M.alignMedia(m,2.96,1,240);assert.ok(m.playbackRate<1);
 M.alignMedia(m,4,1,360);assert.equal(m.currentTime,4);
 M.alignMedia(m,5,1,400);assert.equal(m.currentTime,4);
 m.seeking=true;M.alignMedia(m,6,1,1500);assert.equal(m.currentTime,4);
});
test('pitch worker preserves sample time, song time and session generation',()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 let result;
 const env=vm.createContext({self:{postMessage:v=>result=v},importScripts:()=>vm.runInContext(fs.readFileSync('engine.js','utf8'),env)});
 vm.runInContext(fs.readFileSync('pitch-worker.js','utf8'),env);
 for(const rate of [44100,48000]){
  const buffer=Float32Array.from({length:2048},(_,i)=>.2*Math.sin(i*440*2*Math.PI/rate));
  env.self.onmessage({data:{buffer,rate,noise:.003,center:9.7,rawElapsed:3.7,epoch:4}});
  assert.ok(Math.abs(result.pitch.f-440)<1);assert.equal(result.center,9.7);assert.equal(result.rawElapsed,3.7);assert.equal(result.epoch,4);
 }
});
