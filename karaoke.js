'use strict';
// User-provided audio processing only. Vocal reduction is a stereo center-channel
// technique, not an AI stem separator; it cannot reliably remove every voice.
const KaraokeTools=(()=>{
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function bandpass(sr,lo=150,hi=6500){let hp=0,previous=0,lp=0,alpha=Math.exp(-2*Math.PI*lo/sr),beta=1-Math.exp(-2*Math.PI*hi/sr);return x=>{hp=alpha*(hp+x-previous);previous=x;lp+=beta*(hp-lp);return lp}}
 function reduceFrame(l,r,filter,strength){const center=(l+r)/2,band=filter(center);return [l-strength*band,r-strength*band]}
 async function reduceVocals(audio,amount=.95,onProgress=()=>{}){
   if(audio.numberOfChannels<2)throw Error('モノラル音源からはボーカルを低減できません。分離済み伴奏音源を登録してください。');
   if(audio.duration>480)throw Error('簡易ボーカル低減は8分以内の音源に対応しています。');
   const sr=audio.sampleRate,N=audio.length,l=audio.getChannelData(0),r=audio.getChannelData(1);
   let sumMid=0,sumSide=0;for(let i=0;i<N;i+=8){sumMid+=((l[i]+r[i])/2)**2;sumSide+=((l[i]-r[i])/2)**2}
   if(sumSide<Math.max(1e-10,sumMid*.0015))throw Error('左右の音がほぼ同一です。伴奏も消えてしまうため、この音源は分離済み伴奏の登録をおすすめします。');
   const result=new ArrayBuffer(44+N*4),v=new DataView(result),str=(offset,s)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i))};
   str(0,'RIFF');v.setUint32(4,36+N*4,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,N*4,true);
   const filter=bandpass(sr);let strength=clamp(amount,0,1);
   for(let i=0;i<N;i++){let [a,b]=reduceFrame(l[i],r[i],filter,strength);v.setInt16(44+i*4,Math.round(clamp(a*.97,-1,1)*32767),true);v.setInt16(46+i*4,Math.round(clamp(b*.97,-1,1)*32767),true);
     if(i%220500===0){onProgress(Math.round(i/N*100));await new Promise(r=>setTimeout(r,0))}}
   onProgress(100);return new Blob([result],{type:'audio/wav'});
 }
 function parseLyrics(txt){
   const lines=String(txt||'').split(/\r?\n/),rows=[],draft=[];let offset=0;
   for(let line of lines){let m=line.match(/^\[offset:([+-]?\d+)\]/i);if(m)offset=Number(m[1])/1000}
   for(let line of lines){const times=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)],body=line.replace(/\[[^\]]+\]/g,'').trim();if(!body)continue;if(!times.length){if(!/^\[\w+:/.test(line))draft.push(body.replace(/<\d+:\d+(?:\.\d+)?>/g,''));continue}
     const words=[];let markers=[...body.matchAll(/<(\d+):(\d+(?:\.\d+)?)>/g)];for(let i=0;i<markers.length;i++){let m=markers[i],start=m.index+m[0].length,end=markers[i+1]?.index??body.length;words.push({t:Math.max(0,+m[1]*60+ +m[2]+offset),text:body.slice(start,end)})}
     for(let m of times)rows.push({t:Math.max(0,+m[1]*60+ +m[2]+offset),text:body.replace(/<\d+:\d+(?:\.\d+)?>/g,''),...(words.length?{words}: {})})
   }
   rows.sort((a,b)=>a.t-b.t);return {rows,draft}
 }
 function lyricsAt(rows,t,duration){if(!rows.length)return null;let i=rows.findIndex(l=>l.t>t)-1;if(i===-2)i=rows.length-1;if(i<0)return {current:'♪',next:rows[0].text,progress:0,index:-1,words:[]};let current=rows[i],next=rows[i+1],end=next?.t??duration,progress=clamp((t-current.t)/Math.max(.05,end-current.t),0,1);return {current:current.text,next:next?.text||'',progress,index:i,words:current.words||[],end}}
 function lrcTimestamp(t){let hundredths=Math.max(0,Math.round(t*100)),min=Math.floor(hundredths/6000),sec=Math.floor(hundredths/100)%60,cs=hundredths%100;return '['+String(min).padStart(2,'0')+':'+String(sec).padStart(2,'0')+'.'+String(cs).padStart(2,'0')+']'}
 function makeLRC(rows){return rows.map(l=>lrcTimestamp(l.t)+l.text).join('\n')}
 function validateRows(rows,duration){if(!Array.isArray(rows)||rows.length>10000)throw Error('歌詞データが不正です');return rows.filter(l=>Number.isFinite(l.t)&&l.t>=0&&l.t<=duration&&typeof l.text==='string'&&l.text.trim()).map(l=>({t:l.t,text:l.text.slice(0,500),...(Array.isArray(l.words)?{words:l.words.filter(w=>Number.isFinite(w.t)&&w.t>=0&&w.t<=duration&&typeof w.text==='string').map(w=>({t:w.t,text:w.text.slice(0,500)}))}:{})})).sort((a,b)=>a.t-b.t)}
 function validateNotes(notes,duration){if(!Array.isArray(notes)||notes.length>30000)throw Error('基準音程データが不正です');return notes.filter(n=>Number.isFinite(n.s)&&Number.isFinite(n.e)&&Number.isFinite(n.m)&&n.s>=0&&n.e>n.s&&n.s<duration&&n.m>=24&&n.m<=108).map(n=>({s:n.s,e:Math.min(n.e,duration),m:n.m})).sort((a,b)=>a.s-b.s)}
 function fileBase64(file){return new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(file)})}
 function base64Blob(base64,mime){if(typeof base64!=='string'||base64.length>145*1024*1024)throw Error('曲パックの音源サイズが大きすぎます');let bytes=atob(base64),data=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);return new Blob([data],{type:typeof mime==='string'&&mime.startsWith('audio/')?mime:'audio/mpeg'})}
 async function packSong(song){return {format:'aural-stage-track',version:1,title:song.title,artist:song.artist,duration:song.duration,lyrics:song.lyrics||[],draftLyrics:song.draftLyrics||[],notes:song.notes||[],estimated:!!song.estimated,backingMode:song.backingMode||'instrumental',audio:song.audio?{mime:song.audio.type||'audio/mpeg',base64:await fileBase64(song.audio)}:null}}
 function unpackSong(data){if(data?.format!=='aural-stage-track'||data.version!==1||typeof data.title!=='string'||!Number.isFinite(data.duration)||data.duration<=0||data.duration>1800)throw Error('対応していない曲パックです');const duration=data.duration;return {id:'song-'+Date.now(),title:data.title.slice(0,100),artist:String(data.artist||'マイ楽曲').slice(0,100),duration,lyrics:validateRows(data.lyrics||[],duration),draftLyrics:Array.isArray(data.draftLyrics)?data.draftLyrics.slice(0,10000).map(s=>String(s).slice(0,500)):[],notes:validateNotes(data.notes||[],duration).map((n,i)=>({...n,i})),audio:data.audio?base64Blob(data.audio.base64,data.audio.mime):null,estimated:!!data.estimated,backingMode:data.backingMode==='reduced'?'reduced':'instrumental',type:'custom',color:'blue',icon:'♫'}}
 return {bandpass,reduceFrame,reduceVocals,parseLyrics,lyricsAt,makeLRC,lrcTimestamp,validateRows,validateNotes,packSong,unpackSong}
})();
