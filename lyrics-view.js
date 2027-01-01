/* カラオケ字幕：2段固定、縁取り文字、ふりがな、歌に合わせて左から色が変わる。 */
(function(root){
'use strict';
// {漢字|よみ} の形で書く。長いものから順に当てるので、読みが変わる語は送り仮名まで含める。
const WORDS=`{目覚|めざ}まし {止|と}め {深|ふか}く {深|ふか}い {息|いき} {隙間|すきま} {空|そら} {色|いろ} {今日|きょう} {昨日|きのう} {明日|あす} {変|か}わ {変|か}え {胸|むね} {同|おな}じ {靴紐|くつひも} {結|むす}び {出口|でぐち} {見|み}え {見|み} {途中|とちゅう} {隣|となり} {誰|だれ} {今|いま} {立|た}ち{止|ど}ま {心|こころ} {一歩|いっぽ} {少|すこ}し {少|すく}な {揺|ゆ}れ {進|すす}む {道|みち} {先|さき} {笑|わら}え {笑|わら} {満員電車|まんいんでんしゃ} {押|お}し{込|こ}め {画面|がめん} {成功談|せいこうだん} {何|なに} {何|なん}の {何|なん}でも {何|なん}だ {何|なに}して {自分|じぶん} {責|せ}め {中|なか} {中|なか}へ {握|にぎ}り {握|にぎ}った {正解|せいかい} {探|さが}し {地図|ちず} {僕|ぼく} {選|えら}ん {選|えら}び {涙|なみだ} {足元|あしもと} {曇|くも}っ {戻|もど}り{路|みち} {迷|まよ}っ {迷|まよ}い {分|ぶん} {景色|けしき} {照|て}らし {言葉|ことば} {傷|きず}つい {傷|きず} {夜|よる} {思|おも}い{出|だ} {小|ちい}さ {積|つ}もっ {連|つ}れ {完璧|かんぺき} {奇跡|きせき} {震|ふる}え {足|あし} {抱|かか}え {希望|きぼう} {放|はな}さ {行|い}こ {君|きみ} {庭|にわ} {柿|かき} {木陰|こかげ} {木|き} {私|わたし} {生|う}ま {前|まえ} {曲|ま}が {枝|えだ} {伸|の}ば {今年|ことし} {去年|きょねん} {場所|ばしょ} {春|はる} {夏|なつ} {秋|あき} {冬|ふゆ} {葉|は}っぱ {葉|は} {蝉|せみ} {声|こえ} {置|お}い {夕立|ゆうだち} {土|つち} {水|みず} {落|お}ち {虫|むし} {名前|なまえ} {知|し}ら {知|し} {始|はじ}ま {芽|め} {出|だ}す {出|だ} {数|かぞ}え {来|く}る {来|こ}な {増|ふ}え {赤|あか}い {実|み} {鳥|とり} {食|た}べ {蟻|あり} {運|はこ}ん {昔|むかし} {植|う}え {人間|にんげん} {人生|じんせい} {人|ひと} {一度|いちど} {手|て} {幹|みき} {写真|しゃしん} {日|ひ} {種|たね} {根|ね} {張|は}っ {風|かぜ} {吹|ふ}く {熟|う}れ {帰|かえ}っ {静|しず}か {黙|だま}っ {全部|ぜんぶ} {朝|あさ} {指|ゆび} {探|さが} {硬|かた}い {粒|つぶ} {新|あたら}し {顔|かお} {肩|かた} {鳴|な}い {鳴|な}っ {午後|ごご} {通|とお}る {通知|つうち} {拝借|はいしゃく} {埋|う}め {速|はや}く {早|はや}く {急|せ}か {日々|ひび} {寄|よ}り{道|みち} {時間|じかん} {無駄|むだ} {倍速|ばいそく} {残|のこ}る {個性|こせい} {言|い}わ {言|い}え {言|い} {目立|めだ}て {空気|くうき} {読|よ}め {自由|じゆう} {時代|じだい} {使|つか}い{方|かた} {生|い}き{方|かた} {生|い}き {決|き}め {評価|ひょうか} {令和|れいわ} {世話|せわ} {間違|まちが}っ {別|べつ} {値段|ねだん} {上|あ}が {給料|きゅうりょう} {未来|みらい} {削|けず}ら {夢|ゆめ} {持|も}て {家賃|やちん} {頑張|がんば} {足|た}り {休|やす}め {甘|あま}え {教|おし}え {叩|たた}い {優|やさ}し {世界|せかい} {掲|かか}げ {失敗|しっぱい} {待|ま}っ {比|くら}べ {平和|へいわ} {普通|ふつう} {遅|おそ}く {不器用|ぶきよう} {便利|べんり} {繋|つな}が {孤独|こどく} {答|こた}え {開|ひら}い {見|み}つ {疑|うたが}う {好|す}き {後|あと} {遠回|とおまわ}り {褒|ほ}め {認|みと}め {泣|な}い {最後|さいご} {頃|ころ} {川|かわ} {自転車|じてんしゃ} {草|くさ} {寝|ね} {夕焼|ゆうや}け {横切|よこぎ}る {目|め} {追|お} {行|い}く {行|い}った {聞|き}い {聞|き}こ {忘|わす}れ{物|もの} {忘|わす}れ {嬉|うれ}し {帰|かえ}り {遅|おそ}い {遠|とお}く {呼|よ} {振|ふ}り{返|かえ} {明|あ}かり {向|む}こう {飛|と}べ {大事|だいじ} {玄関|げんかん} {靴|くつ} {履|は}い {紐|ひも} {直|なお}す {背中|せなか} {越|ご}し {出|で}かけ {来|き}て {来|き}た {方|ほう}へ {戻|もど}っ {続|つづ}き {残|のこ}っ {上|あ}げ {歩|ある}い {覚|おぼ}え {気|き}づ {大丈夫|だいじょうぶ} {届|とど}く {怖|こわ}く {止|と}ま {一緒|いっしょ} {今度|こんど} {渡|わた}す {送|おく}っ`.split(/\s+/);
const plain=w=>w.replace(/\{([^|}]+)\|[^}]+\}/g,'$1'),table=WORDS.map(w=>[plain(w),w]).sort((a,b)=>b[0].length-a[0].length);
const parse=w=>{const out=[];for(const m of w.matchAll(/\{([^|}]+)\|([^}]+)\}|([^{]+)/g))out.push(m[1]?{text:m[1],ruby:m[2]}:{text:m[3]});return out};
// 曲側で line.ruby（"{柿|かき}の{木|き}" の形）を書けば、そちらを優先する。
function segments(text,own){
 if(own&&plain(own)===text)return parse(own);
 const out=[];for(let i=0;i<text.length;){const hit=table.find(([p])=>text.startsWith(p,i));if(hit){out.push(...parse(hit[1]));i+=hit[0].length}else{out.push({text:text[i]});i++}}return out;
}
const esc=x=>x.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function html(line){return segments(line.text,line.ruby).map(s=>{const chars=[...s.text].map(c=>'<span class="kc">'+esc(c)+'</span>').join('');return s.ruby?'<ruby>'+chars+'<rt>'+esc(s.ruby)+'</rt></ruby>':chars}).join('')}
// 各文字が歌い終わる時刻。文字ごとの時刻がなければ行全体を等分する。
function marks(line,end){
 const n=[...line.text].length,w=line.words||[];if(w.length&&w.map(x=>x.text).join('')===line.text){const out=[];w.forEach((x,i)=>{const len=[...x.text].length,to=Math.max(x.t+.04,w[i+1]?.t??end);for(let k=0;k<len;k++)out.push([x.t+(to-x.t)*k/len,x.t+(to-x.t)*(k+1)/len])});return out}
 return Array.from({length:n},(_,k)=>[line.t+(end-line.t)*k/n,line.t+(end-line.t)*(k+1)/n]);
}
// いま出す2行。歌っている行は動かさず、歌い終わった段だけを次の行に差し替える。
function pick(lines,t){
 if(!lines.length)return [-1,-1];let i=-1;for(let k=0;k<lines.length;k++)if(lines[k].t<=t)i=k;
 const end=i>=0?lines[i].end??lines[i+1]?.t??Infinity:-1,next=lines[i+1];
 if(i<0||t>end+.35){if(!next){return [-1,-1]}if(next.t-t>5)return [-1,-1];i++}
 const two=lines[i+1]&&lines[i+1].t-(lines[i].end??lines[i+1].t)<5?i+1:-1,r=[-1,-1];r[i%2]=i;r[(i+1)%2]=two;return r;
}
const memo=new WeakMap();
function draw(box,lines,t,duration){
 let m=memo.get(box);if(!m){box.innerHTML='<div class="kl-row"></div><div class="kl-row"></div>';m={show:[-2,-2],w:0,h:0,rows:[...box.children].map(el=>({el}))};memo.set(box,m)}
 const show=pick(lines,t),size=m.rows[0].el.clientHeight,resized=m.w!==box.clientWidth||m.h!==size;m.w=box.clientWidth;m.h=size;
 show.forEach((i,k)=>{
  const row=m.rows[k];
  if(i!==m.show[k]||resized||row.lines!==lines){
   row.lines=lines;row.sung=null;
   if(i<0)row.el.innerHTML='';else{
    const h=html(lines[i]);row.el.innerHTML='<div class="kl-line"><div class="kl-base">'+h+'</div><div class="kl-sung" aria-hidden="true">'+h+'</div></div>';
    const line=row.el.firstChild;line.style.fontSize='';const over=line.offsetWidth/Math.max(1,row.el.clientWidth);if(over>1)line.style.fontSize=(parseFloat(getComputedStyle(line).fontSize)/over*.98)+'px';
    const o=line.getBoundingClientRect().left;row.x=[...line.querySelectorAll('.kl-base .kc')].map(c=>{const r=c.getBoundingClientRect();return [r.left-o,r.right-o]});row.width=line.offsetWidth;
    row.marks=marks(lines[i],lines[i].end??lines[i+1]?.t??duration);row.sung=line.lastChild;
   }
  }
  if(row.sung){let px=0;for(let c=0;c<row.marks.length&&c<row.x.length;c++){const [a,b]=row.marks[c];if(t<a)break;px=row.x[c][0]+(row.x[c][1]-row.x[c][0])*Math.min(1,(t-a)/Math.max(.01,b-a))}
   const done=row.marks.length&&t>=row.marks.at(-1)[1];row.sung.style.clipPath=px<=0?'inset(0 100% 0 0)':'inset(-30% '+(done?-10:row.width-px)+'px -30% -10px)'}
 });
 m.show=show;
}
const api={draw,pick,segments,marks};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LyricsView=api;
})(typeof window!=='undefined'?window:globalThis);
