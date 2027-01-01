// Audio-thread ring buffer. Captures overlapping 4096-sample windows and labels
// each window by its physical center on the Web Audio sample clock.
class VocalCapture extends AudioWorkletProcessor {
 constructor(){super();this.n=4096;this.buffer=new Float32Array(this.n);this.index=0;this.filled=0;this.since=0;this.hop=Math.round(sampleRate*.025)}
 process(inputs,outputs){const a=inputs[0]?.[0];const out=outputs[0];if(out)for(const channel of out)channel.fill(0);if(!a)return true;
 for(let i=0;i<a.length;i++){
   this.buffer[this.index]=a[i];this.index=(this.index+1)%this.n;this.filled=Math.min(this.n,this.filled+1);this.since++;
   if(this.filled===this.n&&this.since>=this.hop){this.since=0;const frame=new Float32Array(this.n);frame.set(this.buffer.subarray(this.index));frame.set(this.buffer.subarray(0,this.index),this.n-this.index);this.port.postMessage({buffer:frame,center:(currentFrame+i+1-this.n/2)/sampleRate},[frame.buffer])}
 }
 return true}
}
registerProcessor('aural-vocal-capture',VocalCapture);
