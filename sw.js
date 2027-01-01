/* 電波がなくても ひらけるようにする。つながるときは いつも新しいファイルを使う */
const NAME='frienda-zukan-v4',FILES=['./','./css/style.css','./js/app.js','./js/storage.js','./js/sync.js','./js/share.js','./js/config.js','./js/photo.js','./js/vision.js','./js/vision-worker.js','./pick-vision.bin','./picks.json','./manifest.json','./icons/icon-192.png','./icons/apple-touch-icon.png'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
/* 同じドメインに ほかのサイトがあっても消さないよう、自分の名前のものだけ整理する */
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('frienda-zukan-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>clients.claim())));
async function fresh(r){const c=await caches.open(NAME),key=r.mode==='navigate'?'./':r,old=await c.match(key,{ignoreSearch:true});
 const net=fetch(r.url,{cache:'no-cache'}).then(async a=>{if(a.ok)await c.put(key,a.clone());return a});
 if(!old)return net;net.catch(()=>{});
 return Promise.race([net.then(a=>a.ok?a:old,()=>old),new Promise(s=>setTimeout(()=>s(old),3000))])}
async function font(r){const c=await caches.open(NAME),old=await c.match(r);if(old)return old;const a=await fetch(r);if(a.ok)c.put(r,a.clone());return a}
/* ピックの画像（外部サイト）は保存せず、いつもそのまま表示する */
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(u.origin===location.origin)e.respondWith(fresh(r));else if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(font(r))});
