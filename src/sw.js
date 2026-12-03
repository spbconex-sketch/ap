/* Service worker: network-first, offline fallback from cache. Bump CACHE on every release. */
const CACHE='banagar-v6',FILES=["./", "index.html", "manifest.json", "css/app.css", "js/00-core.js", "js/10-auth.js", "js/20-calendar.js", "js/30-projects.js", "js/40-assistant.js", "js/50-ui.js", "js/60-app.js", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
