const CACHE='rua-brava-v6-fullhd-fixo';
const FILES=['./','index.html','game.js','musicas-rua.js','sprites-1.js','sprites-2.js','sprites-3.js','sprites-4.js','sprites-5.js','sprites-6.js','sprites-7.js','manifest.json','icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.pathname.includes('/musicas-b64/')){ // musica lazy: baixa sob demanda, guarda p/ offline depois
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{const c=resp.clone();caches.open(CACHE).then(cc=>cc.put(e.request,c));return resp;})));
 }else if(u.pathname.endsWith('.js')||u.pathname.endsWith('.html')||u.pathname.endsWith('/')){ // codigo sempre fresco; cache so offline
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(cc=>cc.put(e.request,c));return r;})
   .catch(()=>caches.match(e.request)));
 }else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
