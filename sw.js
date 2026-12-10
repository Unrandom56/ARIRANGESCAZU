try{importScripts('fanchants.js')}catch{}
const V='arirang-v3'; // súbelo (v2, v3...) cada vez que cambies archivos
const BASE=['./','index.html','style.css','app.js','fanchants.js','manifest.webmanifest','assets/marco.png','assets/bebas.woff2','assets/icon-192.png','assets/icon-512.png'];
const EXTRA=['assets/fondo.mp4',...['rm','jin','suga','jhope','jimin','v','jungkook'].map(n=>`assets/integrantes/${n}.jpg`)];
EXTRA.push(...(self.FANCHANTS||[]).filter(f=>f.archivo).map(f=>'assets/fanchants/'+f.archivo));
const nueva=u=>new Request(u,{cache:'reload'});
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{
  await c.addAll(BASE.map(nueva));await Promise.allSettled(EXTRA.map(u=>c.add(nueva(u))));await self.skipWaiting();
})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith((async()=>{
    const hit=await caches.match(e.request.url,{ignoreSearch:true});
    if(!e.request.headers.get('range')){
      // Primero internet (para ver los cambios); sin conexión o muy lenta, la copia guardada
      const red=fetch(e.request,{cache:'no-cache'}).then(res=>{
        if(res.status===200){const copia=res.clone();caches.open(V).then(c=>c.put(e.request.url,copia))}
        return res;
      });
      if(!hit)return red;
      return Promise.race([red,new Promise(ok=>setTimeout(ok,3000,hit))]).catch(()=>hit);
    }
    if(!hit)return fetch(e.request);
    const r=e.request.headers.get('range');
    // El vídeo se pide por partes (necesario en Safari)
    const b=await hit.blob(),[,a,z]=/bytes=(\d+)-(\d*)/.exec(r)||[0,0,''];
    const fin=z?+z:b.size-1;
    return new Response(b.slice(+a,fin+1),{status:206,headers:{'Content-Type':b.type,'Content-Range':`bytes ${a}-${fin}/${b.size}`,'Content-Length':fin-a+1}});
  })());
});
