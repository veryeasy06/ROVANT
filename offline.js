// Cache this release as a unit. Network-first avoids stale development previews.
const prefix='rovant-41:'+self.registration.scope+':';
const cacheName=prefix+'43-field-3';
const files=['models/scout.glb','vendor/loaders/GLTFLoader.js','vendor/utils/BufferGeometryUtils.js','vendor/utils/SkeletonUtils.js','textures/rough.webp','textures/bricks.webp','textures/oak.webp','textures/stucco.webp','textures/tiles.webp','textures/road-normal.webp','textures/asphalt.webp','textures/bark.webp','textures/cliff.webp','./','textures/day.webp','textures/terrain.webp','textures/field-normal.webp','index.html','style.css','lobby.css','textures/arrival.webp','vendor/build/three.module.min.js',
  ...'expedition hangar lobby fieldwear coachwork workshop junctions avatar meadow relief performance profiles water vegetation terrain lighting surfaces scenery battle-ui housing preferences controls atlas routes audio editor enemies interface inventory main player safezone vehicles weapons world'.split(' ').map(n=>n+'.js')];
const urls=new Set(files.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key!==cacheName&&key.startsWith(prefix))await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!urls.has(event.request.url))return;
  event.respondWith(fetch(event.request).catch(()=>caches.open(cacheName).then(c=>c.match(event.request))));
});
