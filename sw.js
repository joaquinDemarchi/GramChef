/* ============================================================
   GramChef — service worker (funcionar sin conexión)
   - Archivos de la app: primero la red (así llegan las
     actualizaciones), y si no hay conexión, la copia guardada.
   - Tipografías de Google: primero la copia guardada.
   - Google Sheets / Apps Script: no se tocan (pasan directo).
   Si agregás un archivo nuevo a la app, sumalo a APP_FILES.
   ============================================================ */
const CACHE='gramchef-v2';
const APP_FILES=[
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/base.css",
  "css/components.css",
  "css/editor.css",
  "css/home.css",
  "css/ingredients.css",
  "css/recipe.css",
  "css/responsive.css",
  "css/variables.css",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/icon-maskable.svg",
  "icons/icon.svg",
  "js/catalog.js",
  "js/config.js",
  "js/main.js",
  "js/router.js",
  "js/storage.js",
  "js/ui.js",
  "js/views/config.js",
  "js/views/editor.js",
  "js/views/home.js",
  "js/views/ingredients.js",
  "js/views/recipe.js",
];
const NET_TIMEOUT=4000; // con señal muy mala, no esperar más que esto

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP_FILES)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gramchef-')&&k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

function fromNetwork(req){
  return new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(new Error('timeout')),NET_TIMEOUT);
    fetch(req).then(res=>{ clearTimeout(t); resolve(res); },err=>{ clearTimeout(t); reject(err); });
  });
}

async function networkFirst(req){
  const cache=await caches.open(CACHE);
  try{
    const res=await fromNetwork(req);
    if(res && res.ok) cache.put(req,res.clone());
    return res;
  }catch(e){
    const hit=await cache.match(req,{ignoreSearch:true})
      || (req.mode==='navigate' && (await cache.match('./') || await cache.match('index.html')));
    if(hit) return hit;
    throw e;
  }
}

async function cacheFirst(req){
  const cache=await caches.open(CACHE);
  const hit=await cache.match(req);
  if(hit) return hit;
  const res=await fetch(req);
  if(res && (res.ok || res.type==='opaque')) cache.put(req,res.clone());
  return res;
}

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.origin===self.location.origin){ e.respondWith(networkFirst(req)); return; }
  if(url.hostname==='fonts.googleapis.com' || url.hostname==='fonts.gstatic.com'){ e.respondWith(cacheFirst(req)); return; }
  // todo lo demás (Apps Script, etc.) va directo a la red
});
