'use strict';
// TV mode adapts the controller itself for mirroring/HDMI. The companion
// window is a same-device second-display option; it uses no server or network.
window.TVController=(()=>{
 let enabled=false,auto=false,display=null,channel=null,lastSend=0,lastState=null;
 try{if('BroadcastChannel' in window)channel=new BroadcastChannel('aural-stage-display-v1')}catch{}
 function send(state){lastState=state;try{channel?.postMessage(state)}catch{}try{if(display&&!display.closed)display.postMessage({type:'aural-tv-state',state},location.origin)}catch{}}
 function toggle(instant=false){if(!instant)return showOptions();enabled=!enabled;document.body.classList.toggle('tv-mode',enabled);document.body.classList.toggle('tv-stage',enabled&&!!session);$('tvBtn')?.classList.toggle('tv-on',enabled);if($('stageTV'))$('stageTV').textContent=enabled?'▣ 通常表示':'▣ 大画面';if(enabled){let btn=$('stagePlay')||document.querySelector('#homeSing,.nav.selected,#addSong');btn?.focus();if(session)drawGraph(session,currentTime(session),null);}}
 function enterStage(){if(!enabled){enabled=auto=true;document.body.classList.add('tv-mode')}}
 function leaveStage(){if(auto){enabled=auto=false;document.body.classList.remove('tv-mode','tv-stage')}}
 function showOptions(){
  openModal('<h2>テレビでカラオケ</h2><p>画面を大きく映して、離れた場所からでも歌詞と音程バーを確認できます。</p><div class="tv-option"><span class="tv-option-icon">▣</span><div><b>テレビモード / 画面ミラーリング</b><small>HDMI、AirPlayや端末の画面ミラーリングを使い、現在の画面と音声をテレビに映します。</small></div></div><div class="tv-option"><span class="tv-option-icon">◫</span><div><b>外部ディスプレイ専用画面</b><small>同じパソコンの別ウィンドウに歌詞・音程・採点を表示。テレビやモニターに移動して全画面にできます。</small></div></div><div class="notice">テレビ本体だけで開く場合はブラウザのマイク対応をご確認ください。別端末との無線ペアリングは未対応です。スマートフォンで歌う場合はスマートフォンのマイクを使用し、ミラーリングでテレビに映す方法を推奨します。</div><div class="buttons"><button class="btn primary" id="tvModeToggle">'+(enabled?'TVモードを解除':'TVモードを開始')+'</button><button class="btn" id="tvWindowOpen">外部画面を開く</button></div>');
  bind('tvModeToggle',()=>{closeModal();toggle(true)});bind('tvWindowOpen',()=>{closeModal();openDisplay()});
 }
 function openDisplay(){
  display=window.open('display.html','aural-stage-tv','width=1280,height=720');if(!display){toast('ポップアップを許可してください');return}if(session)broadcast(session,currentTime(session),true);else send({kind:'waiting',sent:Date.now()});toast('外部画面をテレビ／外部モニターへ移動してください')
 }
 function broadcast(s,t,force=false){if(!s)return;if(!force&&Date.now()-lastSend<100)return;lastSend=Date.now();let l=s.tvLyrics||{current:'♪',next:'歌唱を開始してください',progress:0,words:[]};let notes=s.notes.filter(n=>n.e>=t-16&&n.s<=t+16).map(n=>({s:n.s,e:n.e,m:n.m})),frames=s.frames.filter(x=>x.elapsed>=t-16&&x.elapsed<=t+.3&&Number.isFinite(x.m)).map(x=>({t:x.elapsed,m:x.m,target:x.target}));send({kind:'sing',sent:Date.now(),running:s.running,title:s.song.title,artist:s.song.artist,videoSrc:s.song.videoSrc||null,poster:s.song.poster||null,embeddedLyrics:!!s.song.embeddedLyrics,t,range:s.pitchRange||=PitchView.range(s.notes),page:PitchView.pageAt(s.pages||=PitchView.paginate(s.notes),t),duration:s.song.duration,speed:s.speed,lyrics:l,notes,frames,section:s.sections?.[s.liveSection]?.name||'',score:$('liveScore')?.textContent||'—',pitch:$('livePitch')?.textContent||'—',state:$('stageState')?.textContent||'準備完了'})}
 function result(r){send({kind:'result',sent:Date.now(),title:r.title,score:r.score,sections:r.sections||[],metrics:[r.pitch,r.timing,r.stability,r.coverage]})}
 channel?.addEventListener('message',e=>{if(e.data?.kind==='hello'&&lastState)channel.postMessage(lastState)});
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.type==='aural-tv-hello'){display=e.source;if(lastState)send(lastState);else if(session)broadcast(session,currentTime(session),true);else send({kind:'waiting',sent:Date.now()})}});
 const observer=new MutationObserver(()=>{const isStage=!!document.querySelector('.stage');document.body.classList.toggle('tv-stage',enabled&&isStage);if($('stageTV'))$('stageTV').textContent=enabled?'▣ 通常表示':'▣ 大画面'});
 observer.observe($('content'),{childList:true});
 $('tvBtn').onclick=showOptions;
 // D-pad navigation of visible buttons/links; preserve arrow behavior of text fields/ranges.
 document.addEventListener('keydown',e=>{if(!enabled)return;let active=document.activeElement;if(e.key==='Escape'&&$('modal').hidden){toggle(true);return}if(active?.matches('input,textarea,select'))return;if(e.code==='Space'&&session&&$('modal').hidden&&(!active||active===document.body)){e.preventDefault();togglePlay();return}if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
   let root=$('modal').hidden?document: $('modal'),els=[...root.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')].filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden');
   if(!els.length)return;let rect=active?.getBoundingClientRect?.();if(!rect||!els.includes(active)){els[0].focus();e.preventDefault();return}let cx=rect.x+rect.width/2,cy=rect.y+rect.height/2,dir=e.key,options=[];
   for(let el of els){if(el===active)continue;let r=el.getBoundingClientRect(),dx=r.x+r.width/2-cx,dy=r.y+r.height/2-cy,along=dir==='ArrowRight'?dx:dir==='ArrowLeft'?-dx:dir==='ArrowDown'?dy:-dy,across=dir==='ArrowRight'||dir==='ArrowLeft'?Math.abs(dy):Math.abs(dx);if(along>2)options.push({el,weight:along+across*2.5})}options.sort((a,b)=>a.weight-b.weight);if(options[0]){e.preventDefault();options[0].el.focus();options[0].el.scrollIntoView({block:'nearest',inline:'nearest'})}
 });
 return {enterStage,leaveStage,toggle,showOptions,openDisplay,broadcast,result}
})();
