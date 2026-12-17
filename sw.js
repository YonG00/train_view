importScripts('./pwa-files.js')
const {revision,mb,shell,extras}=self.journeysOffline
const scope=self.registration.scope
const url=file=>new URL(file,scope).href
const prefix='window-journey:'+scope+':',name=prefix+revision
// Older browsers without native gzip streams ask the terrain loader for .bin.
const asset=file=>typeof DecompressionStream==='undefined'?file.replace(/\.bin\.gz$/,'.bin'):file
const base=shell.map(asset),routes=extras.map(asset)
const files=new Set([...base,...routes].map(url))
const entry=url('index.html'),marker=url('.all-trips')
const send=(client,state,percent=0)=>client?.postMessage({kind:'journey-cache',state,mb,percent})
let saving

async function copy(cache,paths,source){
 let next=0,done=0
 async function fetchNext(){
  while(next<paths.length){
   const key=url(paths[next++])
   if(!await cache.match(key)){
    const r=await fetch(key,{cache:'no-cache'})
    if(!r.ok||r.redirected)throw Error('下载失败 '+key)
    await cache.put(key,r)
   }
   send(source,'saving',Math.floor(++done*100/paths.length))
  }
 }
 await Promise.all(Array.from({length:5},fetchNext))
}
async function complete(cache,client){
 await copy(cache,routes,client)
 await cache.put(marker,new Response('ready'))
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(name)
 // Never hand control to a partly installed update. Preserve the offline
 // selection across releases, leaving the old version available until then.
 await copy(cache,base)
 const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name)
 if((await Promise.all(old.map(k=>caches.match(marker,{cacheName:k})))).some(Boolean))await complete(cache)
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name)
 await Promise.all(old.map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(!['save-trips','trip-status'].includes(e.data))return
 e.waitUntil((async()=>{
  const cache=await caches.open(name)
  const all=await cache.match(marker)
  if(all){
   const present=new Set((await cache.keys()).map(r=>r.url))
   if([...files].every(file=>present.has(file)))return send(e.source,'ready')
  }
  if(e.data==='trip-status'&&!saving)return send(e.source,'idle')
  try{
   if(!saving)saving=(async()=>{await copy(cache,base);await complete(cache,e.source)})().finally(()=>{saving=null})
   await saving
   send(e.source,'ready')
  }catch{send(e.source,'error')}
 })())
})
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||req.headers.has('range'))return
 const u=new URL(req.url)
 if(!u.href.startsWith(scope))return
 u.search='';u.hash=''
 const key=u.href===scope?entry:u.href
 if(!files.has(key))return
 // All query strings of an entry share one app shell. The actual URL is
 // retained by the page so that route, camera and time links work offline.
 e.respondWith((async()=>{
  const cache=await caches.open(name)
  const hit=await cache.match(key)
  if(hit)return hit
  const r=await fetch(req)
  if(r.ok&&!r.redirected)await cache.put(key,r.clone()).catch(()=>{})
  return r
 })())
})
