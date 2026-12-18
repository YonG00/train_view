// The browser can replace a worker whenever it checks sw.js. Keep the
// selected app release in Cache Storage, independent of that lifecycle.
const scope=self.registration.scope
const url=file=>new URL(file,scope).href
const prefix='window-journey:'+scope+':',catalog=prefix+'installed'
const entry=url('index.html'),marker=url('.all-trips'),pin=url('.release')
const canUnzip=typeof DecompressionStream==='function'
const asset=path=>canUnzip?path:path.replace(/\.bin\.gz$/,'.bin')
let active,busy=false

async function installed(){
 if(active)return active
 const hit=await caches.match(pin,{cacheName:catalog})
 if(hit)active=release(await hit.json())
 return active
}
function release(data){
 const base=data.shell.map(asset),routes=data.extras.map(asset)
 return {data,base,routes,name:prefix+data.revision,files:new Set([...base,...routes].map(url))}
}
async function latest(){
 const r=await fetch(url('pwa-files.js'),{cache:'no-store'})
 if(!r.ok||r.redirected)throw Error('清单不可用')
 const data=JSON.parse((await r.text()).split('self.journeysOffline=')[1])
 if(!/^[a-f0-9]{16}$/.test(data.revision)||!data.shell.includes('index.html'))throw Error('清单不完整')
 return release(data)
}
async function verified(response,path,digests){
 if(!response?.ok||response.redirected||!digests[path])return false
 const bytes=await response.clone().arrayBuffer()
 const hash=await crypto.subtle.digest('SHA-256',bytes)
 const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
 // Some static hosts deliver a transparently uncompressed file.
 return hex===digests[path]||path.endsWith('.bin.gz')&&hex===digests[path.slice(0,-3)]
}
async function copy(trip,paths,previous=[],progress){
 const cache=await caches.open(trip.name)
 let next=0,done=0
 async function fetchNext(){
  while(next<paths.length){
   const path=paths[next++],key=url(path)
   if(!await verified(await cache.match(key),path,trip.data.digests)){
    let response
    for(const name of previous){
     const hit=await caches.match(key,{cacheName:name})
     if(await verified(hit,path,trip.data.digests)){response=hit;break}
    }
    if(!response){
     response=await fetch(key,{cache:'reload'})
     if(!await verified(response,path,trip.data.digests))throw Error('文件校验失败 '+path)
    }
    await cache.put(key,response)
   }
   progress?.(Math.floor(++done*100/paths.length))
  }
 }
 const results=await Promise.allSettled(Array.from({length:5},fetchNext))
 const failed=results.find(r=>r.status==='rejected')
 if(failed)throw failed.reason
}
async function upgrade(progress){
 const old=await installed(),trip=await latest()
 if(old?.name===trip.name)return 'current'
 const previous=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==catalog&&k!==trip.name)
 const offline=await Promise.all(previous.map(cacheName=>caches.match(marker,{cacheName})))
 const full=offline.some(Boolean)
 // Keep already-viewed optional routes available after an update too.
 const stored=old?await (await caches.open(old.name)).keys():[]
 const available=new Set(stored.map(request=>request.url))
 const routes=trip.routes.filter(path=>full||available.has(url(path)))
 await copy(trip,[...trip.base,...routes],previous,progress)
 if(full)await (await caches.open(trip.name)).put(marker,new Response('ready'))
 // This single write commits the whole release. A failed update never
 // modifies the current cache or changes what a later launch will open.
 await (await caches.open(catalog)).put(pin,new Response(JSON.stringify(trip.data)))
 active=trip
 await Promise.allSettled(previous.map(k=>caches.delete(k)))
 return 'installed'
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 if(!await installed())await upgrade()
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))

self.addEventListener('message',e=>{
 if(!['check-trip','update-trip','save-trips','trip-status'].includes(e.data))return
 e.waitUntil((async()=>{
  const trip=await installed()
  if(e.data==='check-trip'){
   // Reading the small manifest never stages files or changes the pin.
   try{
    const next=await latest()
    e.source?.postMessage({kind:'journey-version',available:trip.name===next.name?null:next.data.revision})
   }catch{ /* A failed check must not clear an existing notice. */ }
   return
  }
  const send=(state,percent=0)=>e.source?.postMessage({kind:'journey-cache',state,mb:trip.data.mb,percent})
  if(e.data==='update-trip'){
   const reply=(state,percent)=>e.ports[0].postMessage({state,percent})
   if(busy)return reply('busy')
   busy=true
   try{reply(await upgrade(p=>reply('progress',p)))}
   catch{reply('error')}
   finally{busy=false}
   return
  }
  if(busy&&e.data==='save-trips')return send('busy')
  const save=e.data==='save-trips'
  if(save)busy=true
  try{
   const cache=await caches.open(trip.name)
   if(await cache.match(marker)){
    const present=new Set((await cache.keys()).map(r=>r.url))
    if([...trip.files].every(file=>present.has(file)))return send('ready')
   }
   if(e.data==='trip-status')return send('idle')
   await copy(trip,[...trip.base,...trip.routes],[],p=>send('saving',p))
   await cache.put(marker,new Response('ready'))
   send('ready')
  }catch{send('error')}
  finally{if(save)busy=false}
 })())
})

self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||req.headers.has('range')||!req.url.startsWith(scope))return
 const u=new URL(req.url)
 u.search='';u.hash=''
 const key=u.href===scope?entry:u.href
 e.respondWith((async()=>{
  const trip=await installed()
  if(!trip)return fetch(req)
  // When a browser retries the plain terrain URL it must also work offline.
  const fallback=key.endsWith('.bin')&&trip.files.has(key+'.gz')
  const file=fallback?key+'.gz':key
  if(!trip.files.has(file))return fetch(req)
  const cache=await caches.open(trip.name)
  let response=await cache.match(file)
  if(!response){
   if(fallback)return fetch(req)
   response=await fetch(req)
   if(await verified(response,file.slice(scope.length),trip.data.digests))
    await cache.put(file,response.clone()).catch(()=>{})
  }
  if(!fallback)return response
  const bytes=await response.arrayBuffer()
  const header=new Uint8Array(bytes,0,2)
  if(header[0]!==31||header[1]!==139)return new Response(bytes)
  return new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip')))
 })())
})
