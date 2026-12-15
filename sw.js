const key='motion-lab-1.1.0',base=['./','index.html','app.js','engine.js','vision.js','store.js','style.css','app.webmanifest','192.png','512.png','logo.png']
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(base)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(a=>Promise.all(a.filter(k=>k.startsWith('motion-lab-')&&k!=key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 let u=new URL(e.request.url)
 if(e.request.method!='GET'||!(u.href.startsWith(self.registration.scope)||['cdn.jsdelivr.net','storage.googleapis.com'].includes(u.hostname)))return
 e.respondWith(caches.open(key).then(async c=>{
 let hit=await c.match(e.request);if(hit)return hit
 let r=await fetch(e.request)
 if(r.ok&&r.status==200&&u.origin!=location.origin)await c.put(e.request,r.clone())
 return r
 }))
}
