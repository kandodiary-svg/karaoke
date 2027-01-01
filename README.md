# AURAL STAGE — ブライトカラオケ

PC・スマートフォン・テレビ対応のMVカラオケアプリ。合っている音程は黄色、外れた音程は赤で実際に歌った高さに表示されます（オクターブ違いは同じ音として採点）。

- 公開サイト: https://kandodiary-svg.github.io/karaoke/
- ChatGPT Sites: https://aural-stage-karaoke.kandodaiary.chatgpt.site/
- 収録曲：一歩でいい、庭の柿の木、もうええわ、夕焼けの向こう
- 音声は端末内の Web Audio API で処理されます。

## Pages
GitHub Actions ワークフローで、ユーザーが提供した公開済みのMV・伴奏・ガイド音声・ポスターをChatGPT Sitesから取得し、SHA-256で一致を検証したうえで、コードと全音源をPagesへ配置します。実行時にはGitHub Pages内のファイルから再生します。今後のビルド時には元の公開サイトが必要です。

## マイク
HTTPSのChrome/Safariなどで「マイク・設定」→「マイク接続」。使用するマイクを選択し、入力レベルを確認します。テレビはHDMIやミラーリングに対応します。

### マイク出力・タイミング調整
歌唱中のリアルタイムマイク出力は採点から独立しています。音量 0–1600%、追加出力遅延 0–300ms、採点補正 −500〜+800ms。初回は音量を低くし、ハウリング時は直ちにマイク音を OFF にしてください。端末の音声出力先がスピーカーになります。

4回のテスト音による音響遅延の自動測定に対応。3回以上の一致した検出から採点補正を設定します。増幅は最大16倍（+24dB）、リミッター・出力レベル表示付き。

## 歌い始めから採点まで
曲の ▶ を押すと全画面になり、読み込み後に自動で始まります（自動再生が止められた場合だけ「タップして歌い始める」を表示）。終わると採点画面に切り替わり、「次に進む」でホームに戻ります。キーや録音は曲カードの ⚙ から変更します。

### 採点の基準（engine.js / pitch-view.js）
- 黄色：お手本との差が±80セント以内（半音=100セント）。オクターブ違いは同じ音として扱う
- 音の変わり目は前後0.12秒まで、隣の音に合っていても正解
- 0.12秒未満の一瞬の外れは赤にしない
- 歌声とお手本の並びを重ね、採点の遅れを±250msの範囲で自動補正（mic-audio.js `fitOffset`）

## 曲データの形式（catalog.js）
`window.AURAL_CATALOG` の1要素が1曲です。時刻はすべて `audioSrc` の先頭からの秒数。
```js
{id, title, artist, type:'featured', color, icon:'♫', desc, duration,
 audioSrc:'media/x-backing.mp3', guideSrc:'media/x-vocal.mp3', videoSrc:'media/x-mv.mp4', poster:'media/x-poster.jpg',
 embeddedLyrics:false,              // true の間は自前の歌詞を出さない（MVの焼き込み歌詞を使う曲用）
 notes:[{s:開始, e:終了, m:MIDI番号, i:連番}],
 lyrics:[{t:開始, end:終了, text:'一行', section:'サビ', words:[{t:開始, text:'文字'}]}]}
```
- 自前の歌詞に切り替えるには、字幕のないMVに差し替え、`embeddedLyrics:false` と `lyrics` を入れる
- `section` が変わる所で採点の区間が切れる。同じ名前が続く行は1区間。`section` がない曲は息継ぎの位置で14〜32秒ごとに自動で分ける
- 新しい音源・映像は `media/` に置いてコミットすると公開時にコピーされる。`media-sha256.txt` は元サイトから取得するファイルの一覧で、同名ならそちらが優先されるため、差し替えるときは該当行を消す
