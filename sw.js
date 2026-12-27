const CACHE='rua-brava-v2-capangas-por-fase';
const FILES=['./','index.html','game.js','sprites-1.js','sprites-2.js','sprites-3.js','sprites-4.js','sprites-5.js','sprites-6.js','sprites-7.js','manifest.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});
