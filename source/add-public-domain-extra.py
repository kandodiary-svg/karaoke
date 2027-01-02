"""New arrangements of historical scores; no existing audio recordings used."""
import numpy as np, json, subprocess, wave, pathlib, tempfile, re
root=pathlib.Path(__file__).resolve().parents[1]/'dist'
media=root/'media'
songs=[]
NDL='https://commons.wikimedia.org/wiki/File:NDL918867_尋常小学唱歌帖_上.pdf'
def old(id,title,key,meter,bpm,page,score,verses,default=1,groups=None):
    songs.append(dict(id=id,title=title,key=key,meter=meter,bpm=bpm,score=score,verses=[v.split('/') for v in verses],default=default,groups=groups,source=f'内藤重蔵『尋常小学唱歌帖 上』（1912年）PDF第{page}頁',url=NDL+'#page='+str(page),artist='文部省唱歌（1912年版）'))
def wiki(id,title,key,meter,bpm,score,verses,source,url,groups=None,default=1):
    songs.append(dict(id=id,title=title,key=key,meter=meter,bpm=bpm,score=score,verses=[v.split('/') for v in verses],default=default,groups=groups,source=source,url='https://ja.wikisource.org/wiki/'+url,artist=source.split('『')[0].strip()))
old('katatsumuri','かたつむり',62,2,108,6,
'5:.75 5:.25 5 3|1:.75 1:.25 1 2|3:.75 3:.25 2 1|2:1 r:1|3:.75 4:.25 5 6|5:.75 5:.25 5 3|2:.75 2:.25 1 2|3:1 r:1|5 ^1 ^1 5|3 5 5 3|1 3 3:.75 2:.25|1:1 r:1',
['でんでんむしむし かたつむり/お前の頭はどこにある/つの出せ やり出せ 頭出せ','でんでんむしむし かたつむり/お前の目玉はどこにある/つの出せ やり出せ 目玉出せ'],.5)
old('tako','凧の歌',65,2,106,12,
'5:1 3 4|5:1 3 4|5:1.5 6|5:1 r:1|6:1.5 6|5:1 3:1|3:1.5 1|2:1 r:1|5:1 3 4|5:1 3 4|5:1.5 6|5:1 r:1|6:1.5 6|5:1 3:1|2:1.5 3|1:1 r:1',
['たこたこ上がれ/風よく受けて/雲まで上がれ/天まで上がれ','絵凧に字凧/どちらも負けず/雲まで上がれ/天まで上がれ','あれあれ下がる/引け引け糸を/あれあれ上がる/はなすな糸を'],.5)
old('usagi-1912','兎（うさぎ・唱歌）',62,2,112,12,
'1 1 1 2|3 3 3 4|5 5 5 3|2:1.5 r|3:1 3 4|5 5 5 6|^1 ^1 7 6|5 5 3 r|5:1 5 6|^1 ^1:.25 ^1:.25 5 5|3 3 3 4|6 6 5 r|^1 ^1 5 5|6 6 5 3|2 3 3 2|1:1.5 r',
['私はうさぎと申すもの/顔や体の小さいわりに/耳の長いのが何より自慢/皆さんよく見てくださいな','芸はこれとてないけれど/前足短く後足長く/飛んではねるが誰より上手/皆さんはやしてくださいな'],.5)
old('hanasaka','花咲爺（唱歌）',62,2,108,13,
'3:.75 3:.25 2 1|3 5 5 5|3 5 6:.75 5:.25|5:1.5 r|^1:.75 ^1:.25 ^1 6|5:1 5 3|2 2 3:.75 2:.25|1:1.5 r|2:.75 2:.25 2 2|3:.75 2:.25 1 1|3 5 6:.75 5:.25|5:1.5 r|^1:.75 ^1:.25 ^1 6|5 5 5 3|2 2 3:.75 2:.25|1:1.5 r',
['正直爺が灰まけば/野原も山も花盛り/殿様たいそう喜んで/爺に褒美をくだされる','意地悪爺が灰まけば/目鼻も口も灰だらけ/殿様たいそう腹を立て/爺になわをかけられる'],.5)
old('inu','犬（ポチはほんとにかわいいな）',62,4,116,13,
'5:2 5 3|2:1.5 2:.5 1 1|2:1.5 2:.5 3 3|5:3 r|6:1.5 6:.5 6 5|^1:1.5 ^1:.5 ^1 5|6 5 3 1|2:3 r|3:1.5 2:.5 1 r|^1:1.5 ^1:.5 6 r|5 5 3 2|1:3 r',
['外へ出るとき飛んで来て/追っても追ってもついてくる/ポチはほんとにかわいいな','うちへ帰ると尾を振って/たもとにすがってうれしがる/ポチはほんとにかわいいな'])
old('momiji','紅葉（もみじ）',65,4,106,20,
'3 2:.5 1:.5 2 3|1:2 _5 r|1 _7:.5 1:.5 2 5|3 2:.5 1:.5 2 r|3 2:.5 1:.5 2 3|1:2 _5 r|1 _7:.5 1:.5 2 5|3 2 1 r|5 3:.5 4:.5 5 6|5:2 3 r|5 6:.5 5:.5 3 2:.5 1:.5|2 3 2 r|5 6:.5 5:.5 3 1|1:2 _5 r|1 _7:.5 1:.5 3 2|1:3 r',
['秋の夕日に照る山もみじ/濃いも薄いも数ある中に/松をいろどる楓や蔦は/山のふもとの裾模様','谷の流れに散り浮くもみじ/波にゆられて離れて寄って/赤や黄色の色さまざまに/水の上にも織る錦'])
old('haru','春が来た',60,4,112,24,
'5 3:.5 4:.5 5 6|5 3:.5 4:.5 5 ^1|6 5 3:1.5 1:.5|2:3 r|5 6:.5 5:.5 3 5|^1:.5 ^2:.5 ^1 6 ^1|5 ^3 ^2:1.5 5:.5|^1:3 r',
['春が来た 春が来た どこに来た/山に来た 里に来た 野にも来た','花が咲く 花が咲く どこに咲く/山に咲く 里に咲く 野にも咲く','鳥が鳴く 鳥が鳴く どこで鳴く/山で鳴く 里で鳴く 野でも鳴く'])
old('chatsumi','茶摘',67,4,114,25,
'r _5 1 2|3:1.5 3:.5 3 3|5:1.5 5:.5 5 3|2 1 2 r|r 3 3 5|3:1.5 3:.5 3 2|3:1.5 3:.5 2 1|_6 _6 _5 r|r _5 1 2|3:1.5 3:.5 3 3|5:1.5 5:.5 5 3|2 1 2 r|r 5 5 3|2:1.5 2:.5 1 _6|_5 1 2:1.5 3:.5|1:3 r',
['夏も近づく八十八夜/野にも山にも若葉が茂る/あれに見えるは茶摘みじゃないか/あかねだすきにすげの笠','日和続きの今日このごろを/心のどかに摘みつつ歌う/摘めよ摘め摘め摘まねばならぬ/摘まにゃ日本の茶にならぬ'])
old('aoba','青葉',62,4,104,26,
'3 3 2:1.5 1:.5|2:3 r|5 3 1:1.5 2:.5|3:3 r|4:2 3 2|3 2 1:2|3 6 3 5|2:3 r|3:2 5 5|^1 ^1 7 6|5 5 3 6|5:3 r|1:1.5 2:.5 3:2|6:1.5 6:.5 5:2|2:3 3|1:3 r',
['雨がやむ 雲が散る/雲のあとにうねうねと/青葉 若葉の山々が/遠く近く残る','風が吹く 木がゆれる/木々の影はゆらゆらと/水の面に地の上に/青く黒くうつる'])
old('mushi','虫のこえ（1912年版）',62,2,104,28,
'5 3 6 6|5 5 3 r|^1 ^1 6 6|5:1 r:1|5 6 5 6|5 5 5 r|5 3 6 6|5 5 3 r|^1 ^1 6 6|5:1 r:1|5 6 5 6|5 5 5 r|5:1 3 6|5 5 3 3|^1 ^1 7 6|5:1 r:1|^1:1 7 6|5 5 3:1|6 6 5 5|1:1 r:1',
['あれ松虫が鳴いている/チンチロチンチロ チンチロリン/あれ鈴虫も鳴き出した/リンリンリンリン リインリン/秋の夜長を鳴き通す/ああ面白い虫の声','きりきりきりきり きりぎりす/がちゃがちゃがちゃがちゃ くつわむし/後から馬追い 追いついて/ちょんちょんちょんちょん すいっちょん/秋の夜長を鳴き通す/ああ面白い虫の声'],.5,[4,2,4,2,4,4])
old('momotaro','桃太郎',62,2,110,8,
'5:1.5 6|5 5 3:1|5 5 3 1|2:1.5 r|1 1 2 2|3 3 2:1|3 3 6 6|5:1.5 r|^1 ^1 5:1|3 3 6 6|5 5 3 2|1:1.5 r',
['桃太郎さん 桃太郎さん/お腰につけたきびだんご/一つ私にくださいな','やりましょう やりましょう/これから鬼の征伐に/ついて行くならやりましょう','行きましょう 行きましょう/あなたについてどこまでも/家来になって行きましょう','そりゃ進め そりゃ進め/一度に攻めて攻めやぶり/つぶしてしまえ鬼ヶ島','面白い 面白い/残らず鬼を攻め伏せて/ぶんどり物をえんやらや','ばんばんざい ばんばんざい/お供の犬や猿雉を/勇んで車をえんやらや'],.5)
old('urashima','浦島太郎',65,2,110,18,
'_5:.75 _5:.25 1:1|2:.75 2:.25 3:1|5 5 3:.75 1:.25|2:1.5 r|3:.75 3:.25 2 2|1:.75 1:.25 _6:1|_5 _5 1:.75 2:.25|3:1.5 r|3:.75 4:.25 5 6|5:.75 5:.25 3:1|2 2 3:.75 1:.25|2:1.5 r|5:.75 5:.25 3 2|1:.75 1:.25 _6 _6|_5 1 3:.75 2:.25|1:1.5 r',
['昔昔浦島は/助けた亀に連れられて/竜宮城へ来てみれば/絵にもかけない美しさ','乙姫様のごちそうに/鯛やひらめの舞い踊り/ただ珍しく面白く/月日のたつのも夢のうち','遊びに飽きて気がついて/おいとまごいもそこそこに/帰る途中の楽しみは/みやげにもらった玉手箱','帰ってみればこはいかに/もといた家も村もなく/道に行き会う人々は/顔も知らないものばかり','心細さにふた取れば/開けて悔しき玉手箱/中からぱっと白煙/たちまち太郎はお爺さん'],.5)
old('ningyo','人形',65,4,116,5,
'1 1 2 2|1 2 3 3|5 3 1 2|3:3 r|5 5 6 6|5 5 3:2|5 6 5 3|2:3 r|3 3 3 2|1 2 3 3|5 5 6 6|5:3 r|1 1 2 2|1 2 3 3|5 3 2 2|1:3 r',
['私の人形はよい人形/目はぱっちりと色白で/小さい口もと愛らしい/私の人形はよい人形','私の人形はよい人形/歌を歌えばねんねして/ひとりでおいても泣きません/私の人形はよい人形'])
old('kakashi','案山子（かかし）',65,4,104,19,
'1:1.5 2:.5 3 3|2:1.5 1:.5 2 3|5:.5 5:.5 6:.5 6:.5 5:.5 5:.5 3|1 2 3 r|1:1.5 2:.5 3 3|2:1.5 1:.5 2 3|5:1.5 5:.5 3 1|2 3 1 r|_6:1.5 _6:.5 _5 _5|1:1.5 2:.5 3 3|5:1.5 5:.5 5 6|5 3 2 r|5:1.5 6:.5 5 6|5:1.5 3:.5 1 1|2:1.5 2:.5 3 4|5 5 1 r',
['山田の中の一本足の案山子/天気のよいのに蓑笠着けて/朝から晩までただ立ちどおし/歩けないのか山田の案山子','山田の中の一本足の案山子/弓矢で威して力んでおれど/山では烏がかあかと笑う/耳がないのか山田の案山子'])
wiki('hinomaru','日の丸の旗',65,2,108,
'1 1|2 2|3 3|2 r|3 3|5 5|6 6|5 r|6 6|5 5|3 1|2 r|5 5|3 1|2 3|1 r',
['白地に赤く/日の丸染めて/ああ美しや/日本の旗は','朝日の昇る/勢い見せて/ああ勇ましや/日本の旗は'],'文部省唱歌（1911年）『尋常小学唱歌 第一学年用』','日の丸の旗')
# Pickup phrases are re-barred into equivalent four-bar phrase groups, without changing note durations.
wiki('aogeba','仰げば尊し',64,3,66,
'3:.5 3 4:.5 5|5:.5 6 6:.5 5|3:.5 2 3:.5 4|6:.5 5:2.5|3:.5 3 4:.5 5|5:.5 6 6:.5 5|3:.5 2 6:.5 5|_7:.5 1:2.5|1:.5 6 6:.5 4|6:.5 5 3:.5 5|5:.5 6 ^1:.5 7|6:.5 5:2.5|4:.5 3 4:.5 5|^1:.5 ^1 6:.5 6|4:.5 2 4:.5 3|2:.5 1:2.5',
['仰げば尊し わが師の恩/教えの庭にも はや幾年/思えばいと疾し この年月/今こそ別れめ いざさらば','互いに睦みし 日ごろの恩/別るる後にも やよ忘るな/身を立て名をあげ やよ励めよ/今こそ別れめ いざさらば','朝夕馴れにし 学びの窓/蛍の灯火 積む白雪/忘るる間ぞなき ゆく年月/今こそ別れめ いざさらば'],'作者不詳（1884年）『小学唱歌集 第三編』','仰げば尊し')
# Use G4 tonic, historical Scottish tune with pickup.
wiki('hotaru','蛍の光',67,4,94,
'_5 1:1.5 1:.5 1|3 2:1.5 1:.5 2|3 1 1 3|5 6:2 r|6 5:1.5 3:.5 3|1 2:1.5 1:.5 2|3 1:1.5 _6:.5 _6|_5 1:2 r|6 5:1.5 3:.5 3|1 2:1.5 1:.5 2|6 5:1.5 3:.5 3|5 6:2 r|6 5:1.5 3:.5 3|1 2:1.5 1:.5 2|3 1:1.5 _6:.5 _6|_5 1:2 r',
['蛍の光 窓の雪/書読む月日 重ねつつ/いつしか年も すぎの戸を/開けてぞ今朝は 別れゆく','止まるも行くも 限りとて/かたみに思う 千万の/心の端を 一言に/幸くとばかり 歌うなり'],'稲垣千頴・スコットランド民謡（1881年）『小学唱歌集 初編』','蛍の光_(小学唱歌集初編)')
wiki('ryoshu','旅愁',60,4,94,
'5 3:.5 5:.5 ^1:2|6 ^1:.5 ^1:.5 5:2|5 1:.5 2:.5 3 2:.5 1:.5|2:2 r:2|5 3:.5 5:.5 ^1:1.5 7:.5|6 ^1 5:2|5 2:.5 3:.5 4:1.5 _7:.5|1:2 r:2|6 ^1:.5 ^1:.5 ^1:2|7 6:.5 7:.5 ^1:2|6:.5 7:.5 ^1:.5 6:.5 6:.5 5:.5 3:.5 1:.5|2:2 r:2|5 3:.5 5:.5 ^1:1.5 7:.5|6 ^1 5:2|5 2:.5 3:.5 4:1.5 _7:.5|1:2 r:2|5 3:.5 5:.5 ^1:2|6 ^1:.5 ^1:.5 5:2|5 1:.5 2:.5 3 2:.5 1:.5|2:2 r:2|5 3:.5 5:.5 ^1:1.5 7:.5|6 ^1 5:2|5 2:.5 3:.5 4:1.5 _7:.5|1:2 r:2',
['更けゆく秋の夜 旅の空の/わびしき想いに ひとり悩む/恋しやふるさと なつかし父母/夢路にたどるは 故郷の家路/更けゆく秋の夜 旅の空の/わびしき想いに ひとり悩む','窓うつ嵐に 夢も破れ/はるけき彼方に 心運ぶ/恋しやふるさと なつかし父母/思いに浮かぶは 杜の木ずえ/窓うつ嵐に 夢も破れ/はるけき彼方に 心運ぶ'],'犬童球渓・J.P.オードウェイ（1908年版）『中等教育唱歌集』','旅愁')
old('kisha','汽車（今は山中）',67,2,112,27,
'1:.75 1:.25 1 1|1 3 2 1|_6:.75 _6:.25 _5 1|2:1.5 r|3:.75 3:.25 3 3|2 2 5 5|3 3:.25 4:.25 3 2|1:1.5 r|_6:1 _5 _5|_5 _5 _6 _5|1:.75 1:.25 _7 1|2:1.5 r|3:.75 3:.25 3 3|5 5 5 2|3 3:.25 4:.25 3 2|1:1.5 r',
['今は山中 今は浜/今は鉄橋渡るぞと/思う間もなくトンネルの/闇を通って広野原','遠くに見える村の屋根/近くに見える町の軒/森や林や田や畑/後へ後へと飛んでゆく','周り灯籠の絵のように/変わる景色の面白さ/見とれてそれと知らぬ間に/早くも過ぎる幾十里'],.5)
old('muramatsuri','村祭',67,2,116,28,
'5:1 5:.75 5:.25|5 6 4 2|1:.75 1:.25 2 3|2:1 r:1|2:1 5:.75 5:.25|4 3 2 1|_5:.75 _6:.25 _7 2|1:1 r:1|_5 _5 1:.25 1:.25 1|3 3:.25 3:.25 5 r|3 3 1:.25 1:.25 1|3 1:.25 1:.25 5 r|5:.75 5:.25 5 5|5 6 4 2|1:.75 2:.25 3 2|1:1 r:1',
['村の鎮守の神様の/今日はめでたいお祭日/どんどんひゃらら どんひゃらら どんどんひゃらら どんひゃらら/朝から聞こえる笛太鼓','年も豊年満作で/村は総出の大祭/どんどんひゃらら どんひゃらら どんどんひゃらら どんひゃらら/夜までにぎわう宮の森','治まる御代に神様の/恵み仰ぐや村祭/どんどんひゃらら どんひゃらら どんどんひゃらら どんひゃらら/聞いても心が勇み立つ'],.5)
# Historical source p.33, numeral 7 in phrase 2 has an octave indication; use lower register on 6,7 to keep contour.
old('fujisan','ふじの山',62,4,110,19,
'5:1.5 5:.5 6 5|3 1:.5 2:.5 3:2|2:1.5 5:.5 5 4:.5 3:.5|3:3 r|5:1.5 5:.5 3 1|6 7 1 6|5:1.5 6:.5 5:.5 4:.5 3:.5 2:.5|1:3 r|2:1.5 2:.5 2 2|1:.5 2:.5 3:.5 4:.5 5:2|6 7:.5 ^1:1.5 6|5:3 r|^1:2 6 4|3:1.5 3:.5 6 5|4 3 2:1.5 1:.5|1:3 r',
['頭を雲の上に出し/四方の山を見おろして/雷様を下に聞く/富士は日本一の山','青空高くそびえ立ち/体に雪の着物着て/霞の裾を遠く引く/富士は日本一の山'])
# Render the historic melody separately; accompaniment is a new, unobtrusive triad arrangement.
SR=32000
scale=[0,2,4,5,7,9,11]
def parse(x):
    ms=[]
    for bar in x['score'].split('|'):
        notes=[]
        for v in bar.split():
            n,*ds=v.split(':'); d=float(ds[0]) if ds else x['default']
            pitch=None if n=='r' else x['key']+scale[int(n[-1])-1]+12*(n.count('^')-n.count('_'))
            notes.append((pitch,d))
        assert abs(sum(d for _,d in notes)-x['meter'])<1e-6,(x['id'],len(ms)+1,bar,sum(d for _,d in notes))
        ms.append(notes)
    return ms
def add(buf,t,d,m,amp,guide=False):
    i=int(t*SR); n=min(int((d+.12)*SR), len(buf)-i)
    if n<=0:return
    ts=np.arange(n)/SR; ph=2*np.pi*440*2**((m-69)/12)*ts
    if guide:
        env=np.minimum(ts/.018,1)*np.clip((d+.02-ts)/.045,0,1)
        sig=(np.sin(ph)+.13*np.sin(2*ph)+.04*np.sin(3*ph))*env
    else:
        env=np.minimum(ts/.006,1)*np.exp(-ts/(.21+.55*d))*np.clip((d+.12-ts)/.1,0,1)
        sig=(np.sin(ph)+.30*np.sin(2*ph)*np.exp(-3*ts)+.09*np.sin(3*ph)*np.exp(-5*ts))*env
    buf[i:i+n]+=amp*sig
def mp3(buf, path):
    with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
        with wave.open(tmp.name,'wb') as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(buf,-.95,.95)*32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i',tmp.name,'-b:a','64k',str(path)],check=True)
def chord(bar,key,last=False):
    roots=[0,5,7,9,2,4]
    choices=[]
    for r in roots:
        tri=[r,(r+(3 if r in [9,2,4] else 4))%12,(r+7)%12]
        # Prioritize longer and metrical notes; mildly favor tonic/dominant.
        score=sum(d*(1.3 if j==0 else 1) for j,(m,d) in enumerate(bar) if m is not None and (m-key)%12 in tri)+(.45 if r==0 else .22 if r==7 else 0)
        choices.append((score,r,tri))
    _,r,tri=max(choices) if not last else (0,0,[0,4,7])
    base=key-12+r
    if base>55:base-=12
    return [base,base+(3 if r in [9,2,4] else 4),base+7]
catalog=[]
for x in songs:
    ms=parse(x)
    for v in x['verses']:assert len(v)==len(x['verses'][0]),(x['id'],v)
    groups=x['groups'] or [len(ms)//len(x['verses'][0])]*len(x['verses'][0])
    assert len(groups)==len(x['verses'][0]) and sum(groups)==len(ms),(x['id'],groups)
    beat=60/x['bpm'];bar=beat*x['meter']; intro=2*bar;gap=bar
    total=int((intro+len(x['verses'])*len(ms)*bar+(len(x['verses'])-1)*gap+1.25)*SR)/SR
    backing=np.zeros(int(total*SR));guide=backing.copy();notes=[];lyrics=[]
    chords=[chord(m,x['key'],k==len(ms)-1) for k,m in enumerate(ms)]
    for b in range(2*x['meter']):
        ch=chords[0];add(backing,b*beat,beat*.85,ch[b%3]+12,.14)
    for v,lines in enumerate(x['verses']):
        base=intro+v*(len(ms)*bar+gap)
        for k,m in enumerate(ms):
            t=base+k*bar;ch=chords[k]
            for b in range(x['meter']):
                add(backing,t+b*beat,beat*.85,ch[b%3]+(12 if b%2 else 0),.13)
                if b==0:add(backing,t,bar*.85,ch[0]-12,.11)
            for pitch,d in m:
                if pitch is not None:
                    e=t+d*beat;notes.append(dict(s=round(t,4),e=round(e,4),m=pitch,i=len(notes)))
                    add(guide,t,d*beat,pitch,.36,True)
                t+=d*beat
        k=0
        for phrase,bars in zip(lines,groups):
            st=base+k*bar; en=st+bars*bar
            # Ignore leading rests when timing a lyric phrase, and stop at the last sounding note.
            section_notes=[n for n in notes if n['s']>=st-.0001 and n['s']<en-.0001]
            if section_notes:st=section_notes[0]['s'];en=section_notes[-1]['e']
            lyrics.append(dict(t=round(st,4),end=round(en,4),text=phrase,section=f'{v+1}番',words=[dict(t=round(st,4),text=phrase)]));k+=bars
    name='pd-'+x['id']
    mp3(backing,media/f'{name}-backing.mp3');mp3(guide,media/f'{name}-guide.mp3')
    catalog.append(dict(id=name,title=x['title'],artist=x['artist'],type='folk',level='唱歌・音程採点',color=['mint','blue','lavender','rose'][len(catalog)%4],icon='♫',desc=x['source']+'を底本にした独自伴奏・ガイド音。',duration=round(total,3),audioSrc=f'media/{name}-backing.mp3',guideSrc=f'media/{name}-guide.mp3',guideLabel='ガイド音',backingMode='public-domain',embeddedLyrics=False,notes=notes,lyrics=lyrics,source=x['source'],sourceUrl=x['url']))
    print(name, len(notes),round(total),flush=True)
(root/'public-domain-extra.js').write_text('// Historical scores (see source/add-public-domain-extra.py); new recordings.\nwindow.AURAL_CATALOG.push(...'+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+');\n')
