/* 曲を「Aメロ」「サビ」などの区間に分け、区間ごとに100点満点で採点する。 */
(function(root){
'use strict';
const MIN=14,MAX=32,TAIL=10,SHORT=35;
// 歌詞に区間名があればそれを使い、なければ長い息継ぎの位置で分ける。
function build(song,notes){
 if(!notes||!notes.length)return [];
 const named=(song.lyrics||[]).filter(l=>l.section),last=named.at(-1);
 // 歌詞の後に残るアドリブは採点しない。
 const end=last?.end?last.end+1:Math.max(song.duration||0,notes.at(-1).e);let cuts=[];
 if(named.length){for(const l of named)if(!cuts.length||cuts.at(-1).name!==l.section)cuts.push({from:l.t,name:l.section});cuts[0].from=Math.min(cuts[0].from,notes[0].s)}
 else{
  cuts=[{from:notes[0].s}];
  if(end-notes[0].s>SHORT){let last=notes[0].s,best=null;
   for(let i=1;i<notes.length;i++){
    const at=notes[i].s,gap=at-notes[i-1].e,len=at-last;
    if(len>=MIN&&(!best||gap>best.gap))best={at,gap};
    if(len>=MAX&&best){cuts.push({from:best.at});last=best.at;while(i>0&&notes[i].s>last)i--;best=null}
   }
   // 残りが長ければ最後にもう一度だけ分ける。
   if(best&&notes.at(-1).e-best.at>=TAIL&&notes.at(-1).e-last>MAX)cuts.push({from:best.at});
  }
 }
 const list=cuts.map((c,i)=>({from:Math.max(0,c.from-.05),to:cuts[i+1]?cuts[i+1].from-.05:end,name:c.name})).filter(c=>notes.some(n=>n.s<c.to&&n.e>c.from));
 return list.map((c,i)=>({...c,i,name:c.name||(list.length===1?'全体':'区間'+(i+1))}));
}
function indexAt(list,t){let k=-1;for(let i=0;i<list.length;i++)if(t>=list[i].from)k=i;return k}
// 歌っていない区間は0点。まだ来ていない区間と、途中から始めて飛ばした区間はnull。
function score(analyze,frames,notes,sec,from,until){
 const a=Math.max(sec.from,from),b=Math.min(sec.to,until);if(b-a<.5)return null;
 if(!notes.some(n=>n.s<b&&n.e>a))return null;
 const r=analyze(frames,notes,a,b);return Math.round(r.score??0);
}
function comment(v){return v>=90?'すばらしい！':v>=75?'いい感じ！':v>=50?'その調子！':'次で取り返そう'}
const api={build,indexAt,score,comment};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SongSections=api;
})(typeof window!=='undefined'?window:globalThis);
