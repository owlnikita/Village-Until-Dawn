const VERSION='v24';
const SHELL = `derevnya-shell-${VERSION}`;
const RUNTIME = `derevnya-runtime-${VERSION}`;
// музыка и фон природы: меняются редко, живут отдельно от версии игры
const AUDIO = 'derevnya-music-v1';
const TRACKS = ['leto1', 'leto2', 'osen', 'zima', 'lunnaya1', 'lunnaya2', 'lunnaya3', 'lunnaya4', 'lunnaya5', 'noch', 'demon', 'svet', 'pustynya', 'boloto', 'taiga', 'pepel', 'griby', 'hrustal', 'amb-rain', 'amb-wind', 'amb-blizzard', 'amb-birds', 'amb-crickets']
  .map(n => `audio/${n}.mp3`);
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'favicon.svg', 'favicon.ico', 'favicon-32.png',
  'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== RUNTIME && k !== AUDIO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// игра просит докачать музыку, когда уже идёт партия: чтобы она звучала и без сети
self.addEventListener('message', e => {
  if (e.data !== 'music') return;
  e.waitUntil(caches.open(AUDIO).then(async c => {
    for (const f of TRACKS) if (!(await c.match(f))) await c.add(f).catch(() => {});
  }));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;

  if (req.mode === 'navigate') {
    // сеть первой — свежая версия игры, офлайн — из кэша
    e.respondWith(fetch(req).then(r => {
      const copy = r.clone();
      caches.open(SHELL).then(c => c.put('index.html', copy));
      return r;
    }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) {
      const copy = r.clone();
      caches.open(fonts ? RUNTIME : url.pathname.includes('/audio/') ? AUDIO : SHELL).then(c => c.put(req, copy));
    }
    return r;
  })));
});
