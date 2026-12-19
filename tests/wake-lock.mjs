import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as settle} from 'node:timers/promises'
import {playbackWakeLock} from '../src/wake-lock.js'

function setup(t,request){
 t.mock.timers.enable({apis:['setTimeout']})
 const page=new EventTarget(),view=new EventTarget(),status={}
 const calls=t.mock.fn(request)
 page.defaultView=view
 page.visibilityState='visible'
 page.getElementById=()=>status
 view.navigator=request?{wakeLock:{request:calls}}:{}
 const play=playbackWakeLock(page)
 function visibility(state){
  page.visibilityState=state
  page.dispatchEvent(new Event('visibilitychange'))
 }
 return {play,visibility,page,view,status,count:()=>calls.mock.callCount()}
}
function sentinel(){
 const handle=new EventTarget()
 handle.released=false
 handle.release=async()=>{
  handle.released=true
  handle.dispatchEvent(new Event('release'))
 }
 return handle
}

test('one screen lock follows playback, foreground visibility and page restoration',async t=>{
 const locks=[]
 const {play,visibility,page,view,status}=setup(t,async type=>{
  assert.equal(type,'screen')
  locks.push(sentinel())
  return locks.at(-1)
 })
 assert.equal(locks.length,0)
 play(true)
 view.dispatchEvent(new Event('pageshow'))
 await settle()
 page.dispatchEvent(new Event('click'))
 assert.match(status.textContent,/已开启/)
 assert.equal(locks.length,1)
 visibility('hidden')
 assert.ok(locks[0].released)
 t.mock.timers.tick(60000)
 assert.equal(locks.length,1)
 visibility('visible')
 await settle()
 view.dispatchEvent(new Event('pagehide'))
 assert.ok(locks[1].released)
 visibility('visible')
 assert.equal(locks.length,2)
 view.dispatchEvent(new Event('pageshow'))
 await settle()
 play(false)
 assert.ok(locks[2].released)
 visibility('hidden')
 visibility('visible')
 t.mock.timers.tick(60000)
 assert.equal(locks.length,3)
})

test('a late grant cannot keep a paused or background page awake',async t=>{
 let grant
 const {play,visibility,count}=setup(t,()=>new Promise(resolve=>{grant=resolve}))
 for(const stop of [()=>play(false),()=>visibility('hidden')]){
  play(true)
  const lock=sentinel()
  stop()
  grant(lock)
  await settle()
  assert.ok(lock.released)
 }
 assert.equal(count(),2)
})

test('a system release recovers in the foreground but pause cancels pending retries',async t=>{
 const first=sentinel(),second=sentinel()
 const queue=[first,second]
 const {play,count}=setup(t,async()=>queue.shift())
 play(true)
 await settle()
 await first.release()
 t.mock.timers.tick(1000)
 await settle()
 assert.equal(count(),2)
 assert.ok(!second.released)
 await second.release()
 play(false)
 t.mock.timers.tick(60000)
 assert.equal(count(),2)
})

test('power saving does not cause endless retries and a later tap can recover',async t=>{
 let allowed=false
 const {page,play,count,status}=setup(t,async()=>{
  if(!allowed)throw new DOMException('Low battery','NotAllowedError')
  return sentinel()
 })
 play(true)
 for(let i=0;i<6;i++){
  await settle()
  t.mock.timers.tick(60000)
 }
 assert.equal(count(),4)
 assert.match(status.textContent,/暂未开启/)
 allowed=true
 page.dispatchEvent(new Event('click'))
 await settle()
 assert.match(status.textContent,/已开启/)
 play(false)
})

test('browsers without wake lock support can still start and pause',t=>{
 const {play,status}=setup(t)
 play(true)
 play(false)
 assert.match(status.textContent,/不支持/)
})
