const V='cn-app-v1';
const SHELL=['./','index.html','app.css','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png',
'fonts/Cairo-Arabic-600.ttf','fonts/Cairo-Arabic-800.ttf','fonts/Cairo-Latin-600.ttf','fonts/Cairo-Latin-800.ttf'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.pathname.endsWith('news.json')){
    // network first, fall back to last saved feed when offline
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put('feed',c));return r})
      .catch(()=>caches.open(V).then(x=>x.match('feed'))));
    return;
  }
  if(u.origin===location.origin){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
  }
});
