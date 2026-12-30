// Permite abrir la app sin internet. Con internet, siempre busca la versión más nueva.
const C='avance-4',B=['./','manifest.webmanifest','icono-180.png','icono-192.png','icono-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(B)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('avance-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await caches.match('./'):null)||Response.error()))});
