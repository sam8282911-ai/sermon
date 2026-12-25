// 설교 원고 자동넘김: 키 화면과 부품을 기기에 저장해 두고, 인터넷이 없어도 열리게 합니다.
// (음성 인식은 인터넷이 있어야 합니다.)
// 앱은 여기 없습니다. 키가 맞은 기기에만 index.html이 따로 넣어 둡니다.
// 이 폴더의 파일을 고쳐서 다시 올릴 때는 VERSION 숫자를 하나 올리면 모든 기기가 새 파일을 받습니다.
const VERSION = 'k3';
const PREFIX = 'sermon-', PAGE = PREFIX + 'page-' + VERSION, FONTS = PREFIX + 'fonts';
const FILES = ['./', './index.html', './privacy.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  // 브라우저가 예전에 받아 둔 파일이 아니라 서버의 새 파일을 받아 둡니다.
  e.waitUntil(caches.open(PAGE).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // 이 앱의 옛 파일만 지웁니다(같은 주소를 쓰는 다른 앱의 파일은 그대로 둡니다).
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== PAGE && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin){
    // 저장해 둔 화면을 바로 보여 주고, 뒤에서 새 파일을 받아 다음에 열 때 씁니다.
    const update = caches.open(PAGE).then(c => fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'})
      .then(r => { if (r.ok) c.put(req, r.clone()); return r; }));
    e.waitUntil(update.catch(() => {}));
    e.respondWith(caches.open(PAGE).then(async c => {
      const hit = await c.match(req, {ignoreSearch: true});
      if (hit) return hit;
      // 저장해 둔 것이 없으면 서버에서 받습니다. 인터넷이 없을 때 쪽을 열려고 했다면 저장해 둔 화면을 보여 줍니다.
      return update.catch(async err => {
        const page = req.mode === 'navigate' ? await c.match('./index.html') : undefined;
        if (page) return page;
        throw err;
      });
    }));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'){
    // 글꼴은 한 번 받으면 기기에 두고 씁니다.
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok || r.type === 'opaque') c.put(req, r.clone());
      return r;
    }));
  }
});
