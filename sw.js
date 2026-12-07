// 설교 원고 자동넘김: 앱 파일을 기기에 저장해 두고, 인터넷이 없어도 화면은 열리게 합니다.
// (음성 인식은 인터넷이 있어야 합니다.)
// 앱을 고쳐서 다시 올릴 때는 VERSION 숫자를 하나 올리면 모든 기기가 새 파일을 받습니다.
const VERSION = 'v1.1';
const APP = 'sermon-app-' + VERSION, FONTS = 'sermon-fonts';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  // 브라우저가 예전에 받아 둔 파일이 아니라 서버의 새 파일을 받아 둡니다.
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== APP && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin){
    // 저장해 둔 화면을 바로 보여 주고, 뒤에서 새 파일을 받아 다음에 열 때 씁니다.
    const update = caches.open(APP).then(c => fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'})
      .then(r => { if (r.ok) c.put(req, r.clone()); return r; }));
    e.waitUntil(update.catch(() => {}));
    e.respondWith(caches.open(APP).then(async c => {
      const hit = (await c.match(req, {ignoreSearch: true})) || (req.mode === 'navigate' ? await c.match('./index.html') : undefined);
      return hit || update;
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
