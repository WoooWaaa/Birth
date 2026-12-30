const C='bday-v1',F=['./','index.html','app.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-cover.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
// 有网络时拿最新版本，没网络时用缓存
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request)))});
