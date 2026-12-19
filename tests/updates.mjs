import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash,webcrypto} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {gzipSync} from 'node:zlib'
import {installRelease} from '../src/updates.js'

const scope='https://example.org/travel/'
const sha=data=>createHash('sha256').update(data).digest('hex')

test('player and recovery page receive progress and the final worker result',async()=>{
 for(const result of ['current','installed','busy','error']){
  const values=[]
  const worker={postMessage(message,[port]){
   assert.equal(message,'update-trip')
   if(result==='installed'){
    port.postMessage({state:'progress',percent:30})
    port.postMessage({state:'progress',percent:100})
   }
   port.postMessage({state:result})
   port.close()
  }}
  assert.equal(await installRelease(worker,n=>values.push(n)),result)
  assert.deepEqual(values,result==='installed'?[30,100]:[])
 }
})

test('an unresponsive old service worker allows retry after timeout',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const pending=installRelease({postMessage(){}},()=>{})
 t.mock.timers.tick(90000)
 assert.equal(await pending,'error')
})

// Cache Storage persists across workers, whereas runtime state does not.
function storage(){
 const store=new Map()
 return {
  keys:async()=>[...store.keys()],
  delete:async name=>store.delete(name),
  match:async(url,{cacheName})=>store.get(cacheName)?.match(url),
  open:async name=>{
   if(!store.has(name)){
    const entries=new Map()
    store.set(name,{
     match:async key=>entries.get(key)?.clone(),
     put:async(key,response)=>entries.set(key,response.clone()),
     keys:async()=>[...entries.keys()].map(url=>({url}))
    })
   }
   return store.get(name)
  }
 }
}
test('relaunch pins the previous app until a complete manual upgrade, including saved routes',async()=>{
 const source=String(await readFile(new URL('../sw.js',import.meta.url)))
 const caches=storage(),data=gzipSync('hills')
 let calls=0,online=true,version='a',broken=false
 async function fetch(url){
  calls++
  if(!online)throw Error('offline')
  const files={'index.html':version,'hill.bin.gz':data,'optional.mp3':'song'}
  const digest=Object.fromEntries(Object.entries(files).map(([key,bytes])=>[key,sha(bytes)]))
  const list={revision:version.repeat(16),digests:digest,shell:['index.html','hill.bin.gz'],extras:['optional.mp3']}
  if(broken)files['index.html']='incomplete'
  files['pwa-files.js']='self.journeysOffline='+JSON.stringify(list)
  return new Response(files[url.slice(scope.length)])
 }
 async function launch(){
  const events={}
  const self={registration:{scope},addEventListener:(name,fn)=>events[name]=fn,skipWaiting(){},clients:{claim(){}}}
  runInNewContext(source,{self,caches,fetch,Response,URL,crypto:webcrypto,DecompressionStream})
  const emit=(name,params={})=>new Promise(resolve=>events[name]({...params,waitUntil:resolve,respondWith:resolve}))
  await emit('install')
  await emit('activate')
  return {
   page:async(path='?scene=east')=>(await emit('fetch',{request:new Request(scope+path)})).text(),
   message:async data=>{
    let state
    const channel={postMessage:message=>state=message.kind==='journey-version'?message.available:message.state}
    await emit('message',{source:channel,ports:[channel],data})
    return state
   }
  }
 }
 let app=await launch()
 assert.equal(await app.message('save-trips'),'ready')
 const before=calls
 version='b'
 app=await launch()
 assert.equal(await app.page(),'a')
 assert.equal(calls,before)
 assert.equal(await app.message('check-trip'),'b'.repeat(16))
 assert.equal(calls,before+1,'only the lightweight version manifest is requested')
 assert.equal(await app.page(),'a','detecting an update cannot install it')
 broken=true
 assert.equal(await app.message('update-trip'),'error')
 assert.equal(await app.page(),'a')
 broken=false
 assert.equal(await app.message('update-trip'),'installed')
 assert.equal(await app.message('update-trip'),'current')
 assert.equal(await app.message('check-trip'),null)
 online=false
 app=await launch()
 assert.equal(await app.page(),'b')
 assert.equal(await app.message('trip-status'),'ready')
 assert.equal(await app.page('hill.bin?v=2'),'hills')
 assert.equal(await app.page('optional.mp3'),'song')
})
