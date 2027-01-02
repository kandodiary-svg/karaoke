// Reading and timing for the historical songbook. Keep user imports and MV lyric tracks intact.
(()=>{
const readings=Object.fromEntries(`君きみ 代よ 千代ちよ 八千代やちよ 石いし 巌いわお 苔こけ 雪ゆき 降ふ 積つ 山やま 野原のはら 綿帽子わたぼうし 枯木かれき 花はな 咲さ 犬いぬ 喜よろこ 庭にわ 猫ねこ 丸まる 追お 小鮒こぶな 釣つ 川かわ 夢ゆめ 今いま 忘わす 故郷ふるさと 父母ちちはは 友とも 雨あめ 風かぜ 思おも 出だ 日ひ 帰かえ 青あお 水みず 清きよ 前まえ 頭あたま 目玉めだま 上あ 受う 雲くも 天てん 負ま 下さ 引ひ 糸いと 私わたし 申もう 体からだ 小ちい 耳みみ 長なが 何なに 自慢じまん 皆みな 見み 芸げい 前足まえあし 短みじか 後足あとあし 飛と 誰だれ 上手じょうず 正直しょうじき 爺じじい 灰はい 花盛はなざか 殿様とのさま 褒美ほうび 意地悪いじわる 目鼻めはな 口くち 腹はら 立た 外そと 来き 尾お 振ふ 秋あき 夕日ゆうひ 照て 濃こ 薄うす 数かず 中なか 松まつ 楓かえで 蔦つた 裾模様すそもよう 谷たに 流なが 散ち 浮う 波なみ 離はな 寄よ 赤あか 黄色きいろ 色いろ 織お 錦にしき 春はる 里さと 野の 鳥とり 鳴な 夏なつ 近ちか 八十八夜はちじゅうはちや 若葉わかば 茂しげ 茶摘ちゃつ 笠かさ 日和ひより 続つづ 今日きょう 心こころ 摘つ 歌うた 日本にほん 茶ちゃ 青葉あおば 山々やまやま 遠とお 残のこ 吹ふ 木き 木々きぎ 影かげ 面おもて 地ち 黒くろ 松虫まつむし 鈴虫すずむし 夜長よなが 通とお 面白おもしろ 虫むし 声こえ 後あと 馬追うまお 桃太郎ももたろう 腰こし 一ひと 鬼おに 征伐せいばつ 行い 家来けらい 進すす 一度いちど 攻せ 鬼ヶ島おにがしま 伏ふ 物もの 供とも 猿雉さるきじ 勇いさ 車くるま 昔むかし 浦島うらしま 助たす 亀かめ 連つ 竜宮城りゅうぐうじょう 絵え 美うつく 乙姫様おとひめさま 鯛たい 舞ま 踊おど 珍めずら 月日つきひ 遊あそ 飽あ 気き 途中とちゅう 楽たの 玉手箱たまてばこ 家いえ 村むら 道みち 会あ 人々ひとびと 顔かお 知し 心細こころぼそ 取と 開あ 悔くや 白煙しろけむり 太郎たろう 人形にんぎょう 目め 色白いろじろ 愛あい 泣な 山田やまだ 一本足いっぽんあし 案山子かかし 天気てんき 蓑笠みのかさ 着き 朝あさ 晩ばん 歩ある 弓矢ゆみや 威おど 力りき 烏からす 笑わら 白地しろじ 染そ 旗はた 朝日あさひ 昇のぼ 勢いきお 仰あお 尊とうと 師し 恩おん 教おし 幾年いくとせ 疾と 年月としつき 別わか 互たが 睦むつ 身み 名な 励はげ 朝夕あさゆう 馴な 学まな 窓まど 蛍ほたる 灯火ともしび 白雪しらゆき 間ま 光ひかり 書ふみ 読よ 重かさ 年とし 戸と 今朝けさ 止と 限かぎ 千万ちよろず 端はし 一言ひとこと 幸さき 更ふ 夜よ 旅たび 空そら 想おも 悩なや 恋こい 夢路ゆめじ 家路いえじ 嵐あらし 破やぶ 彼方かなた 運はこ 杜もり 山中やまなか 浜はま 鉄橋てっきょう 渡わた 闇やみ 広野原ひろのはら 屋根やね 町まち 軒のき 森もり 林はやし 田た 畑はたけ 周まわ 灯籠どうろう 変か 景色けしき 早はや 過す 幾十里いくじゅうり 鎮守ちんじゅ 神様かみさま 祭日まつりび 聞き 笛太鼓ふえたいこ 豊年満作ほうねんまんさく 総出そうで 大祭おおまつり 宮みや 治おさ 御代みよ 恵めぐ 村祭むらまつり 四方しほう 雷様かみなりさま 富士ふじ 日本一にっぽんいち 青空あおぞら 高たか 着物きもの 霞かすみ 裾すそ 字凧じだこ 絵凧えだこ`.split(' ').map(x=>x.match(/^([^ぁ-ん]+)(.*)$/).slice(1)));
const keys=Object.keys(readings).filter(k=>!/[ぁ-ん]/.test(k)).sort((a,b)=>b.length-a.length);

for(const song of window.AURAL_CATALOG.filter(x=>x.type==='folk')){
 song.cover='media/'+song.id+'.webp';
 song.lyrics=song.lyrics.flatMap(line=>{
  const notes=song.notes.filter(n=>n.s>=line.t-.0002&&n.s<line.end-.0002);
  let text=line.text;
  const parts=text.startsWith('どんどん')?[text.split(' ').slice(0,2).join(' '),text.split(' ').slice(2).join(' ')]:[text];
  return parts.map((text,j)=>{
   const ns=notes.slice(j*notes.length/parts.length,(j+1)*notes.length/parts.length);
   if(!ns.length)return line;
   const units=[];let ruby='',weight=0;
   for(let i=0;i<text.length;){
    const k=keys.find(k=>text.startsWith(k,i)),v=k||text[i];
    let r=readings[k];
    if(k==='上'&&!text.startsWith('上が',i))r='うえ';
    if(k==='下'&&text.startsWith('下に',i))r='した';
    if(k==='日本'&&song.id==='pd-hinomaru')r='にほん';
    if(k==='爺'&&text[i-1]==='お')r='じい';
    if(k==='行'&&text.startsWith('行き会',i))r='ゆ';
    if(k==='丸'&&text.slice(0,i).endsWith('日の'))r='まる';
    if(k==='出'&&text.startsWith('出る',i))r='で';
    if(k==='着'&&text.startsWith('着け',i))r='つ';
    if(k==='後'&&text.startsWith('後にも',i))r='のち';
    if(k==='立'&&text.startsWith('立ちどおし',i))r='た';
    if(k==='人'&&text.startsWith('人々',i))r='ひと';
    if(k==='日'&&text.startsWith('日ごろ',i))r='ひ';
    if(k==='夜'&&text.startsWith('夜まで',i))r='よる';
    if(k==='後'&&text.startsWith('後へ',i))r='あと';
    if(k==='故郷'&&song.id==='pd-ryoshu')r='さと';
    ruby+=k?'{'+k+'|'+r+'}':v;
    if(/^[ゃゅょャュョ\s]$/.test(v)&&units.length)units.at(-1).text+=v;
    else{units.push({text:v,at:weight});weight+=(r||v).replace(/[ゃゅょャュョ]/g,'').length}
    i+=v.length;
   }
   const words=[];
   for(const u of units){
    const t=ns[Math.min(ns.length-1,Math.round(u.at*ns.length/weight))].s;
    if(words.at(-1)?.t===t)words.at(-1).text+=u.text;
    else words.push({text:u.text,t});
   }
   return {...line,text,ruby,words,t:ns[0].s,end:ns.at(-1).e};
  });
 });
}
})();
