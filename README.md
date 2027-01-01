# AURAL STAGE — ブライトカラオケ

PC・スマートフォン・テレビ対応のMVカラオケアプリ。入力された音程は青、基準音程バーに一致した部分は鮮明な緑色になります。

- 公開サイト: https://kandodiary-svg.github.io/karaoke/
- ChatGPT Sites: https://aural-stage-karaoke.kandodaiary.chatgpt.site/
- 収録曲：一歩でいい、庭の柿の木
- 音声は端末内の Web Audio API で処理されます。

## Pages
GitHub Actions ワークフローで、ユーザーが提供した公開済みのMV・伴奏・ガイド音声・ポスターをChatGPT Sitesから取得し、SHA-256で一致を検証したうえで、コードと全音源をPagesへ配置します。実行時にはGitHub Pages内のファイルから再生します。今後のビルド時には元の公開サイトが必要です。

## マイク
HTTPSのChrome/Safariなどで「マイク・設定」→「マイク接続」。使用するマイクを選択し、入力レベルを確認します。テレビはHDMIやミラーリングに対応します。

### マイク出力・タイミング調整
歌唱中のリアルタイムマイク出力は採点から独立しています。音量 0–100%、追加出力遅延 0–300ms、採点補正 −500〜+800ms。初回は音量を低くし、ハウリング時は直ちにマイク音を OFF にしてください。端末の音声出力先がスピーカーになります。
