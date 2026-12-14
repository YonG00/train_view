import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {natureMix,soundDetail} from '../src/nature.js'
import {journeys,endTime} from '../src/stations.js'
import {travelSound} from '../src/soundscape.js'

test('the nature mix follows all viewpoints smoothly and changes after seeking',()=>{
 for(const [id,journey] of Object.entries(journeys)){
  const distinct=new Set()
  let last=natureMix(id,0)
  for(let i=0;i<endTime*10;i++){
   const mix=natureMix(id,i/10)
   for(const [name,gain] of Object.entries(mix)){
    assert.ok(gain>=0&&gain<=1)
    assert.ok(Math.abs(gain-last[name])<.02)
   }
   if(id==='coast')assert.equal(mix.grove+mix.summer,0)
   else if(!['qinghai','badain'].includes(id))assert.equal(mix.tide,0)
   if(id==='badain')assert.equal(mix.grove+mix.stream+mix.summer,0)
   last=mix
  }
  for(const [at] of journey.points)distinct.add(JSON.stringify(natureMix(id,at+6)))
  assert.equal(distinct.size,journey.points.length)
 }
 assert.ok(natureMix('east',18).stream>natureMix('east',55).stream)
 assert.ok(natureMix('east',55).grove>natureMix('east',130).grove)
 assert.ok(natureMix('east',130).summer>natureMix('east',55).summer)
 assert.ok(natureMix('coast',150).tide>natureMix('coast',110).tide)
 assert.ok(natureMix('coast',36).wind>natureMix('coast',4).wind)
})

function harness(t){
 const gains=[],sources=[],urls=[]
 const param=()=>({
  value:0,cancelScheduledValues(){},
  setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},
  setTargetAtTime(v){this.value=v}
 })
 function node(props){
  return {connect(dest){this.output=dest;return dest},disconnect(){this.output=null},...props}
 }
 class Audio{
  state='running'
  destination={}
  currentTime=1
  sampleRate=4096
  createGain(){
   const n=node({gain:param()})
   gains.push(n)
   return n
  }
  createBiquadFilter(){return node({frequency:param()})}
  createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)}}
  createBufferSource(){
   return node({
    playbackRate:param(),start(offset,where){this.startAt=where;sources.push(this)},
    stop(){this.stopped=true}
   })
  }
  async decodeAudioData(b){return {bytes:b.byteLength}}
 }
 const original=globalThis.window
 t.after(()=>{globalThis.window=original})
 globalThis.window={AudioContext:Audio}
 const fetch=t.mock.method(globalThis,'fetch',async url=>{
  urls.push(url.pathname.split('/').at(-1))
  return new Response(await readFile(url))
 })
 const wait=async n=>{
  for(let i=0;i<100&&sources.length<n;i++)await delay(5)
  assert.equal(sources.length,n)
 }
 const sound=travelSound()
 return {sound,sources,urls,wait,fetch,train:gains[0],nature:gains[1]}
}

test('starting on the coast requests no railway sounds and reuses loops when switching',async t=>{
 const {sound,sources,urls,wait,train,nature}=harness(t)
 sound.select('nature','coast',0)
 await wait(3)
 assert.deepEqual(urls.sort(),['stream.mp3','tide.mp3'])
 assert.equal(train.gain.value,0)
 assert.equal(nature.gain.value,1)
 for(const s of sources){
  assert.equal(s.output.output,nature)
  assert.ok(s.loop)
 }
 sound.select('nature','east',43)
 await wait(5)
 assert.deepEqual(urls.sort(),['grove.mp3','stream.mp3','summer.mp3','tide.mp3'])
 for(const s of sources.filter(s=>s.buffer.bytes)){
  assert.ok(s.buffer.bytes>60000)
  assert.equal(s.startAt,.25)
  assert.ok(s.loopEnd>s.loopStart+7)
 }
 const sea=sources.find(s=>s.loopEnd===37.25)
 assert.equal(sea.output.gain.value,0)
 sound.select('nature','coast',149)
 assert.ok(sea.output.gain.value>.5)
 assert.equal(urls.length,4)
 sound.select('mute','coast',149)
 assert.equal(nature.gain.value+train.gain.value,0)
})

test('changing mode cancels both a sounding bell and a queued reminder',async t=>{
 const {sound,train,nature,sources,wait}=harness(t)
 const spoken=[]
 sound.select('train','east',0)
 await sound.chime(()=>spoken.push('stale'))
 const bell=sources.find(s=>!s.loop)
 assert.ok(bell)
 const late=bell.onended
 sound.select('nature','east',15)
 assert.equal(bell.stopped,true)
 late()
 await sound.chime(()=>spoken.push('unexpected'))
 assert.deepEqual(spoken,[])
 assert.equal(train.gain.value,0)
 assert.equal(nature.gain.value,1)
 await wait(8)
 sound.select('train','east',35)
 assert.equal(nature.gain.value,0)
 assert.ok(train.gain.value>0)
 const starting=sound.chime(()=>spoken.push('late'))
 sound.select('nature','coast',42)
 await starting
 assert.deepEqual(spoken,[])
 assert.equal(train.gain.value,0)
})

test('a late train recording is still behind a zero gain, with wind available offline',async t=>{
 const {sound,fetch,wait,sources,train,nature}=harness(t)
 let release
 const pending=new Promise(resolve=>{release=resolve})
 fetch.mock.mockImplementation(async url=>{
  if(!url.pathname.endsWith('g80-ride.mp3'))throw Error('offline')
  await pending
  return new Response(await readFile(url))
 })
 sound.select('train','east',0)
 sound.select('nature','coast',0)
 release()
 await wait(4)
 const recording=sources.find(s=>s.buffer.bytes)
 assert.equal(recording.output.output.output,train)
 assert.equal(train.gain.value,0)
 assert.equal(nature.gain.value,1)
 const wind=sources.find(s=>s.output.output===nature)
 assert.ok(wind.output.gain.value>0)
})

test('rain is synthesized on demand only in the nature mix and stops on clearing',async t=>{
 const {sound,sources,wait,train,nature,urls}=harness(t)
 sound.select('nature','coast',0)
 await wait(3)
 sound.select('nature','coast',0,'rain')
 await wait(4)
 const rain=sources.at(-1).output
 const wet=rain.gain.value
 assert.ok(wet>0)
 assert.equal(rain.output,nature)
 sound.select('nature','east',120,'storm')
 await wait(6)
 assert.ok(rain.gain.value>wet)
 assert.equal(train.gain.value,0)
 assert.ok(urls.every(url=>!url.startsWith('g80')))
 sound.select('nature','east',120,'clear')
 assert.equal(rain.gain.value,0)
 sound.select('nature','east',120,'storm')
 assert.equal(sources.length,6)
 sound.select('mute','east',120,'storm')
 assert.equal(nature.gain.value,0)
})

test('each landscape responds to light, fog, changing rain and loss of daylight',()=>{
 for(const id in journeys){
  const keys=['sunrise','day','sunset','night']
  const conditions=['clear','cloud','fog','rain','storm']
  for(const t of [0,47,109,162]){
   for(const light of keys){
    const mixes=conditions.map(s=>natureMix(id,t,s,light))
    assert.equal(new Set(mixes.map(m=>JSON.stringify(m))).size,5,id)
    assert.ok(mixes[3].rain>0&&mixes[4].rain>mixes[3].rain)
    assert.equal(mixes[4].grove+mixes[4].summer+mixes[4].crickets,0)
    if(light==='night')assert.equal(mixes[0].grove+mixes[0].summer,0)
    for(const m of mixes)for(const g of Object.values(m))assert.ok(g>=0&&g<=1)
   }
   assert.equal(new Set(keys.map(l=>JSON.stringify(natureMix(id,t,'clear',l)))).size,4,id)
  }
 }
 assert.ok(natureMix('guilin',120,'clear','night').crickets>0)
 assert.equal(natureMix('tianshan',109,'clear','night').crickets,0)
 for(const id of ['qinghai','badain','guilin'])assert.ok(natureMix(id,32).lap>0)
 assert.equal(natureMix('guilin',0).tide,0)
})
test('daylight and weather changes retune a running mix without railway audio',async t=>{
 const {sound,wait,sources,urls}=harness(t)
 sound.select('nature','guilin',15,'clear','sunrise')
 await wait(4)
 const birds=sources.find(s=>s.loopEnd===29.25)
 assert.ok(birds.output.gain.value>0)
 sound.select('nature','guilin',15,'clear','night')
 assert.equal(birds.output.gain.value,0)
 sound.select('nature','guilin',15,'storm','night')
 await wait(5)
 sound.select('nature','guilin',15,'clear','day')
 assert.ok(birds.output.gain.value>0)
 assert.deepEqual(urls.sort(),['grove.mp3','lap.mp3'])
})
test('thunder is delayed and stops on pause, clearing, muting or seeking',async t=>{
 const {sound,sources,wait,train,nature}=harness(t)
 sound.select('nature','coast',4.1,'storm','day')
 await wait(4)
 sound.move('coast',4.26,0)
 assert.ok(sources.every(s=>s.loop))
 for(const [mode,condition] of [['mute','storm'],['nature','clear'],['train','storm']]){
  sound.select('nature','coast',5.35,'storm','night')
  sound.move('coast',5.5,0)
  const shot=sources.at(-1)
  assert.ok(!shot.loop&&shot.output.output===nature)
  sound.select(mode,'coast',5.53,condition,'night')
  assert.ok(shot.stopped)
 }
 sound.select('train','coast',5.28,'storm','day')
 sound.move('coast',5.5,0)
 const shot=sources.at(-1)
 assert.equal(shot.output.output,train)
 sound.move('coast',75,0)
 assert.ok(shot.stopped)
 assert.equal(sources.at(-1),shot)
})

test('winter has no meltwater, dry dunes have no water, and calls follow habitat',()=>{
 for(let t=0;t<endTime;t+=.5){
  const m=natureMix('tianshan',t)
  assert.ok(m.snow>0)
  assert.equal(m.grove+m.lap+m.tide+m.summer+m.stream+m.lark+m.gull,0)
 }
 assert.ok(natureMix('forest',45).pine>0)
 assert.ok(natureMix('prairie',45).lark>0)
 assert.equal(natureMix('prairie',45,'clear','night').lark,0)
 assert.ok(natureMix('qinghai',3).gull>0)
 assert.equal(natureMix('qinghai',65).gull,0)
 assert.equal(natureMix('badain',60).lap,0)
 assert.ok(natureMix('badain',110).lap>0)
 assert.equal(natureMix('badain',60,'rain').sand,0)
 assert.doesNotMatch(soundDetail('tianshan',20,'clear','day'),/水|溪流|虫鸣/)
})
test('changing from winter to grassland silences the blizzard and reuses the right clips',async t=>{
 const {sound,sources,urls,wait}=harness(t)
 sound.select('nature','tianshan',5)
 await wait(2)
 const snow=sources.at(-1)
 assert.ok(snow.output.gain.value>0)
 sound.select('nature','prairie',29)
 await wait(3)
 assert.equal(snow.output.gain.value,0)
 assert.ok(sources.at(-1).output.gain.value>0)
 assert.deepEqual(urls,['snow.mp3','lark.mp3'])
})
