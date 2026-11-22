/* IA VIRAL · service worker
   Guarda o site no aparelho para o app abrir e funcionar sem internet.
   Com internet, a página sempre vem atualizada; sem internet, abre a cópia guardada. */
const CACHE = 'ia-viral-v1';
const SCOPE = new URL('./', self.location).pathname;
const CORE = [
  './index.html',
  './manifest.webmanifest',
  './fonts/Unbounded.ttf',
  './fonts/Manrope.ttf',
  './fonts/JetBrainsMono.ttf',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-48.png',
  './icons/apple-touch-icon.png'
];
const ASSET_TYPES = ['font', 'image', 'style', 'script', 'manifest'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ia-viral-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Página: rede primeiro (com limite de 4 s), cópia guardada se estiver sem internet. */
function shellFromNetwork(request) {
  return new Promise(resolve => {
    let done = false;
    const finish = r => { if (!done) { done = true; resolve(r); } };
    const timer = setTimeout(() => caches.match('./index.html').then(hit => { if (hit) finish(hit); }), 4000);
    fetch(request).then(response => {
      clearTimeout(timer);
      const type = response.headers.get('content-type') || '';
      if (response.ok && type.includes('text/html')) {
        const copy = response.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
      }
      finish(response);
    }).catch(() => {
      clearTimeout(timer);
      caches.match('./index.html').then(hit => finish(hit || Response.error()));
    });
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;           // fontes do Google, servidor de IA: direto na rede

  if (request.mode === 'navigate') {
    const isShell = url.pathname === SCOPE || url.pathname === SCOPE + 'index.html';
    if (isShell) event.respondWith(shellFromNetwork(request)); // outras páginas e downloads seguem normais
    return;
  }

  if (!ASSET_TYPES.includes(request.destination)) return;     // só guarda fontes, imagens e afins

  /* Arquivos do app: cópia guardada na hora, atualizada em segundo plano. */
  event.respondWith(
    caches.match(request).then(hit => {
      const fresh = fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(c => c.put(request, copy));
        }
        return response;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
});
