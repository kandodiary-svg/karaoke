"""Render explicitly identified public-domain historical melodies; no external recordings."""
import numpy as np, json, re, subprocess, wave, pathlib, tempfile
root=pathlib.Path(__file__).resolve().parents[1]/"dist"
media=root/"media"
# Each tuple = (MIDI pitch or rest, quarter-note beats). Historical melodies.
def measure(s):
    out=[]
    for v in s.split():
        a,b=v.split(':');out.append((int(a) if a!='r' else None,float(b)))
    return out
def measures(s):return [measure(x) for x in s.split('|')]
songs=[
dict(id='kimigayo',title='君が代',artist='林廣守・古歌（1893年版）',color='blue',bpm=60,meter=4,
score='62:1 60:1 62:1 64:1|67:1 64:1 62:2|64:1 67:1 69:1 67:.5 69:.5|74:1 71:1 69:1 67:1|64:1 67:1 69:2|74:1 72:1 74:2|64:1 67:1 69:1 67:1|64:1.5 67:.5 62:2|69:1 72:1 74:2|72:1 74:1 69:1 67:1|69:1 67:.5 64:.5 62:2',
chords=[(50,57,62),(48,55,64),(52,57,64),(55,62,71),(52,57,64),(50,57,62),(52,57,64),(50,57,62),(45,52,57),(48,55,64),(50,57,62)],
verses=[['君が代は','千代に八千代に','さざれ石の','巌となりて','苔のむすまで']],groups=[2,2,2,2,3],
source='1893年『祝日大祭日歌詞並楽譜』官報第3037号附録',url='https://ja.wikisource.org/wiki/君が代_(祝日大祭日歌詞並楽譜)'),
dict(id='yuki',title='雪（雪やこんこ）',artist='文部省唱歌（1911年）',color='mint',bpm=92,meter=2,
score='72:.75 74:.25 72:.75 74:.25|72:1 69:.5 r:.5|69:.75 70:.25 69:.75 70:.25|69:1 65:.5 r:.5|69:1 65:.5 67:.5|69:1 65:.5 67:.5|69:.75 70:.25 72:.5 72:.5|67:.75 69:.25 67:.5 r:.5|72:.75 74:.25 72:.75 74:.25|72:.5 72:.5 69:.5 69:.5|69:.75 70:.25 69:.75 70:.25|69:.5 69:.5 65:.5 r:.5|74:1 72:.5 69:.5|72:.5 72:.5 69:.5 65:.5|69:.5 69:.5 67:.75 67:.25|65:1 r:1',
chords=[(53,57,60),(53,57,60),(58,62,65),(53,57,60),(53,57,60),(53,57,60),(53,57,60),(48,52,55),(53,57,60),(53,57,60),(58,62,65),(53,57,60),(58,62,65),(53,57,60),(48,52,55),(53,57,60)],
verses=[['雪やこんこ　あられやこんこ','降っては降っては　ずんずん積もる','山も野原も　綿帽子かぶり','枯木残らず　花が咲く'],['雪やこんこ　あられやこんこ','降っても降っても　まだ降りやまぬ','犬は喜び　庭かけまわり','猫はこたつで　丸くなる']],groups=[4,4,4,4],
source='1911年『尋常小学唱歌（二）』',url='https://ja.wikisource.org/wiki/雪_(童謡)'),
dict(id='furusato',title='故郷（ふるさと）',artist='高野辰之・岡野貞一（1914年）',color='lavender',bpm=80,meter=3,
score='67:1 67:1 67:1|69:1.5 71:.5 69:1|71:1 71:1 72:1|74:2 r:1|72:1 74:1 76:1|71:1.5 72:.5 71:1|69:1 69:1 66:1|67:2 r:1|69:.5 67:.5 69:1 62:1|67:.5 69:.5 71:1 71:1|72:.5 71:.5 72:1.5 76:.5|74:.5 72:.5 71:1 r:1|74:1 74:1 74:1|67:1.5 69:.5 71:1|72:1 72:1 69:1|67:2 r:1',
chords=[(55,59,62),(50,54,57),(55,59,62),(55,59,62),(48,52,55),(55,59,62),(50,54,57),(55,59,62),(50,54,57),(55,59,62),(48,52,55),(55,59,62),(55,59,62),(55,59,62),(48,52,55),(55,59,62)],
verses=[['うさぎ追いし　かの山','小鮒釣りし　かの川','夢は今も　めぐりて','忘れがたき　故郷'],['いかにいます　父母','つつがなしや　友がき','雨に風に　つけても','思いいずる　故郷'],['こころざしを　はたして','いつの日にか　帰らん','山は青き　故郷','水は清き　故郷']],groups=[4,4,4,4],
source='1914年『尋常小学唱歌 第六学年用』14–15頁',url='https://ja.wikisource.org/wiki/故郷_(童謡)')]
SR=44100
def add(buf,start,length,m,amp,kind):
    i=int(start*SR);n=min(int((length+.18)*SR),len(buf)-i)
    if n<=0:return
    t=np.arange(n)/SR; f=440*2**((m-69)/12)
    if kind=='guide':
        env=np.minimum(t/.025,1)*np.clip((length+.03-t)/.06,0,1)
        x=(np.sin(2*np.pi*f*t)+.16*np.sin(4*np.pi*f*t)+.05*np.sin(6*np.pi*f*t))*env
    else:
        env=np.minimum(t/.007,1)*np.exp(-t/(.2+length*.6))*np.clip((length+.15-t)/.14,0,1)
        x=(np.sin(2*np.pi*f*t)+.28*np.sin(4*np.pi*f*t)*np.exp(-t*3)+.09*np.sin(6*np.pi*f*t)*np.exp(-t*5))*env
    buf[i:i+n]+=amp*x
def mp3(buf,path):
    with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
        with wave.open(tmp.name,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(buf,-.95,.95)*32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i',tmp.name,'-b:a','128k',str(path)],check=True)
catalog=[]
for x in songs:
    ms=measures(x['score']);beat=60/x['bpm'];bar=beat*x['meter']
    assert all(abs(sum(b for _,b in m)-x['meter'])<1e-6 for m in ms)
    intro=2*bar;gap=bar;total=int((intro+len(x['verses'])*len(ms)*bar+(len(x['verses'])-1)*gap+1.5)*SR)/SR
    backing=np.zeros(int(total*SR));guide=backing.copy();notes=[];lyrics=[]
    for b in range(2*x['meter']):
        add(backing,b*beat,beat*.6,x['chords'][0][b%3]+12,.12,'piano')
    add(backing,intro-beat,beat*.75,ms[0][0][0],.18,'piano')
    for v,lines in enumerate(x['verses']):
        base=intro+v*(len(ms)*bar+gap)
        for k,m in enumerate(ms):
            t=base+k*bar;ch=x['chords'][k]
            for b in range(x['meter']):
                add(backing,t+b*beat,beat*.85,ch[b%3],.15 if b==0 else .10,'piano')
                if b==0:add(backing,t,bar*.88,ch[0]-12,.10,'piano')
            for pitch,d in m:
                if pitch is not None:
                    end=t+d*beat
                    notes.append(dict(s=round(t,4),e=round(end,4),m=pitch,i=len(notes)))
                    add(guide,t,d*beat,pitch,.34,'guide')
                t+=d*beat
        k=0
        for phrase,bars in zip(lines,x['groups']):
            t=base+k*bar;end=t+bars*bar;words=[]
            chunks=phrase.split('　')
            for i,c in enumerate(chunks):words.append(dict(t=round(t+i*(end-t)/len(chunks),4),text=c+('　' if i<len(chunks)-1 else '')))
            lyrics.append(dict(t=round(t,4),end=round(end,4),text=phrase,section=f'{v+1}番',words=words));k+=bars
    name='pd-'+x['id']
    mp3(backing,media/f'{name}-backing.mp3');mp3(guide,media/f'{name}-guide.mp3')
    catalog.append(dict(id=name,title=x['title'],artist=x['artist'],type='folk',level='唱歌・音程採点',color=x['color'],icon='♫',desc=x['source']+'を底本にした独自のピアノ伴奏・ガイド音。',duration=round(total,3),audioSrc=f'media/{name}-backing.mp3',guideSrc=f'media/{name}-guide.mp3',guideLabel='ガイド音',backingMode='public-domain',embeddedLyrics=False,notes=notes,lyrics=lyrics,source=x['source'],sourceUrl=x['url']))
p=root/'catalog.js';s=p.read_text();s=re.sub(r'\n// PUBLIC DOMAIN SONGS[\s\S]*$','',s);p.write_text(s+'\n// PUBLIC DOMAIN SONGS – historical score editions; newly rendered audio\nwindow.AURAL_CATALOG.push(...'+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+');\n')
print([(s['title'],s['duration'],len(s['notes']),len(s['lyrics'])) for s in catalog])
