(() => {
  const button = document.getElementById('installApp');
  const standalone = matchMedia('(display-mode: standalone)');
  let promptEvent;
  function refresh() {
    button.hidden = standalone.matches || !!navigator.standalone;
  }
  refresh();
  standalone.addEventListener?.('change', refresh);
  window.addEventListener('beforeinstallprompt', event => {
    if (!phoneStage()) return;
    event.preventDefault();
    promptEvent = event;
  });
  window.addEventListener('appinstalled', () => {
    promptEvent = null;
    button.hidden = true;
  });
  button.onclick = async () => {
    if (promptEvent) {
      const offer = promptEvent;
      promptEvent = null;
      try { await offer.prompt(); await offer.userChoice; return; } catch {}
    }
    openModal(`<h2>ホーム画面に追加</h2>
      <h3>iPhone・iPad</h3><p>Safari の共有メニューで「ホーム画面に追加」を選びます。「Webアプリとして開く」が表示されたらオンにして追加します。</p>
      <h3>Android</h3><p>Chrome のメニュー（⋮）で「ホーム画面に追加」から「インストール」を選びます。</p>
      <p>アプリ内ブラウザでは、先に Safari または Chrome で開いてください。再生には通信が必要です。</p>
      <h3>歌い始めるには</h3><p>曲を選んでマイクを許可してください。自分の声を返すときはイヤホンを使うとハウリングを防げます。</p>`);
  };
  if (isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  let lock, acquiring = false;
  const active = () => session?.running && !document.hidden && phoneStage();
  async function syncScreen() {
    if (!active()) {
      const old = lock;
      lock = null;
      await old?.release().catch(() => {});
      return;
    }
    if (!navigator.wakeLock || lock || acquiring) return;
    acquiring = true;
    try {
      const next = await navigator.wakeLock.request('screen');
      if (!active()) await next.release();
      else {
        lock = next;
        next.addEventListener('release', () => { if (lock === next) lock = null; });
      }
    } catch {} finally { acquiring = false; }
  }
  window.syncKaraokeScreen = syncScreen;
  function suspend() {
    if (phoneStage() && session?.running) pauseSession();
    syncScreen();
  }
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : syncScreen());
  window.addEventListener('pagehide', suspend);
})();
