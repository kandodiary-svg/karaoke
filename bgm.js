/* ホームと選曲中のBGM。歌唱中・採点中・マイクのテスト中は止める。
   音源は伴奏より約7dB小さく書き出してある（iPhoneは音量をプログラムで変えられないため）。 */
window.BGM=(()=>{
 'use strict';
 const SRC='media/bgm-home.mp3',VIEWS=['home','library','training','history'];
 let on=true,volume=.7,level=0,ramp=0,blocked=false,starting=false;
 try{const s=JSON.parse(localStorage.getItem('aural-bgm')||'{}');if(typeof s.on==='boolean')on=s.on;if(Number.isFinite(s.volume))volume=Math.min(1,Math.max(0,s.volume))}catch{}
 const a=new Audio();a.loop=true;a.preload='none';a.src=SRC;
 const save=()=>{try{localStorage.setItem('aural-bgm',JSON.stringify({on,volume}))}catch{}};
 function wanted(){
  if(!on||volume<=0||document.hidden||session||calibration||monitorTest)return false;
  if(view==='settings')return !stream;
  return VIEWS.includes(view)&&!modalCleanup; // 歌詞の同期編集など、音を使う画面では止める
 }
 function fade(to,ms,done){clearInterval(ramp);const from=level,t0=performance.now();const step=()=>{const p=Math.min(1,(performance.now()-t0)/ms);level=from+(to-from)*p;a.volume=Math.min(1,Math.max(0,level));if(p>=1){clearInterval(ramp);ramp=0;done?.()}};ramp=setInterval(step,30);step()}
 let goal=false;
 function sync(){
  const want=wanted();
  if(want&&!goal&&!starting){starting=true;level=0;a.volume=0;
   a.play().then(()=>{starting=false;blocked=false;if(!wanted()){a.pause();return}goal=true;fade(volume,1200);paint()}).catch(()=>{starting=false;blocked=true;paint()})}
  else if(!want&&goal){goal=false;if(session||calibration){clearInterval(ramp);level=0;a.volume=0;a.pause()}else fade(0,350,()=>{if(!goal)a.pause()});paint()}
 }
 function paint(){const b=document.getElementById('bgmBtn');if(!b)return;b.classList.toggle('bgm-off',!on);b.setAttribute('aria-pressed',String(on));b.title=!on?'BGMを流す':'BGMを止める';b.querySelector('span').textContent='BGM '+(on?'ON':'OFF')}
 function setOn(v){on=v;save();blocked=false;sync();paint()}
 function setVolume(v){volume=v;if(v>0)on=true;save();if(goal&&v>0){clearInterval(ramp);level=v;a.volume=v}sync();paint()}
 document.getElementById('bgmBtn').onclick=()=>setOn(!on);
 // ブラウザが自動再生を止めたときは、最初のクリックやキー操作で始める。曲を押した場合は始めない。
 const first=()=>{if(blocked)setTimeout(()=>{if(blocked){blocked=false;sync()}},0)};for(const e of ['click','keydown','touchend'])window.addEventListener(e,first,{passive:true});
 new MutationObserver(()=>{if(!blocked)sync()}).observe(document.getElementById('content'),{childList:true});
 document.addEventListener('visibilitychange',()=>{if(!blocked)sync()});
 setInterval(()=>{if(!blocked)sync()},400);paint();sync();
 return {sync,setOn,setVolume,get volume(){return volume},get state(){return {on,playing:!a.paused,volume:a.volume,blocked,time:a.currentTime}}};
})();
