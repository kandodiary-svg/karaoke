// Keep playback, range requests and all versioned files on the network.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AURAL STAGE</title><body style="font:18px system-ui;padding:10vh 6vw;color:#143557;background:#eef7ff;text-align:center"><h1>AURAL STAGE</h1><p>接続を確認してから、もう一度開いてください。</p><a href="./index.html">再読み込み</a></body></html>',
    {headers:{'Content-Type':'text/html; charset=utf-8'},status:503}
  )));
});
