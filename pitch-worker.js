'use strict';
// Only analysis runs here. Playback and the mic monitor never wait for this worker.
importScripts('engine.js?v=orch14');
self.onmessage = ({data:{buffer,rate,noise,center,epoch,rawElapsed}}) => {
  const pitch = AudioEngine.pitch(buffer,rate,noise);
  self.postMessage({pitch,center,epoch,rawElapsed});
};
