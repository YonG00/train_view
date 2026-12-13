import test from 'node:test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {stationAt,notice,endTime,stops} from '../src/stations.js'
import {lookAround} from '../src/lens.js'

test('four scenic chapters have distinct cues and the end is not a menu stop',()=>{
 assert.equal(stationAt(0),0)
 assert.deepEqual(stops.map(s=>s.name),['山前水乡','河畔石桥','跨江交会','稻田村落'])
 assert.equal(notice(0).speech,'下一景是，河畔石桥。未到站的朋友，请不要下车。')
 assert.ok(stops.at(-1).time<endTime)
 stops.forEach((s,i)=>{
  assert.equal(stationAt(s.time),i)
  if(i)assert.equal(stationAt(s.time-.0001),i-1)
  assert.ok(notice(i).title.includes(s.name))
  if(i)assert.ok(notice(i).speech.includes(s.name))
  if(stops[i+1])assert.ok(notice(i).speech.includes(stops[i+1].name))
  assert.doesNotMatch(JSON.stringify(notice(i)),/深圳北|惠阳|惠东南|汕尾|普宁|潮阳|潮汕/)
 })
 assert.equal(notice(stationAt(endTime),true).title,'旅程结束')
})
function camera(){
 const element=()=>({animate(){},setPointerCapture(){},setAttribute(){},getAttribute(){},querySelector(){return {}},addEventListener(){},classList:{toggle(){}}})
 const nodes=Object.fromEntries(['#zoom','#view','#train','#aisle'].map(k=>[k,element()]))
 const el=element()
 Object.assign(globalThis,{innerWidth:390,innerHeight:844,document:{querySelector:id=>nodes[id],addEventListener(){}},window:element()})
 const lens=lookAround(el,new URLSearchParams('view=side'),()=>{},()=>{})
 let ts=0
 function send(type,x,y=440,id=1){
  ts+=45
  el['onpointer'+type]({pointerType:'touch',pointerId:id,clientX:x,clientY:y,button:0,timeStamp:ts})
 }
 function taps(n){
  ts+=500
  for(let i=0;i<n;i++){send('down',138);send('up',139);el.onlostpointercapture({pointerId:1})}
 }
 function settle(){
  for(let i=0;i<150;i++)lens.step(1/60)
  return JSON.parse(JSON.stringify(lens.exterior()||lens.eye))
 }
 return {send,settle,taps,nodes}
}
test('double and triple tap toggle zoom and restore the exact eye or orbit',()=>{
 const {settle,taps,nodes}=camera()
 for(const outside of [false,true]){
  if(outside)nodes['#train'].onclick()
  const start=settle()
  for(const [first,second] of [[2,2],[2,3],[3,2],[3,3]]){
   taps(first)
   assert.equal(settle().zoom,first===2?2:4)
   taps(second)
   assert.deepEqual(settle(),start)
  }
 }
})
test('pinch, cancelled touches and drag do not count as taps, rotation can exceed 360 degrees',()=>{
 const {send,settle}=camera()
 send('down',90);send('down',190,440,2);send('move',290,440,2);send('up',290,440,2)
 send('move',110);send('up',110)
 assert.equal(settle().zoom,2)
 send('down',100);send('cancel',100);send('down',100);send('up',100)
 assert.equal(settle().zoom,2)
 const yaw=settle().yaw
 for(let i=0;i<13;i++){send('down',20);send('move',362);send('up',362)}
 assert.ok(settle().yaw-yaw>2*Math.PI)
 assert.equal(settle().zoom,2)
})

test('the cabin builds with two window banks, 18 rows, people and synchronized displays',async()=>{
 const T=await import('../src/three.module.min.js')
 const {coach}=await import('../src/coach.js')
 const messages=[]
 const ctx={fillRect(){},fillText(s){messages.push(s)}}
 globalThis.document={createElement(){return {getContext(){return ctx}}}}
 const scene=new T.Scene()
 const {loadPortrait}=await import('../src/travellers.js')
 const originalFetch=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 let portrait
 try{portrait=await loadPortrait()}finally{globalThis.fetch=originalFetch}
 const update=coach(scene,null,portrait)
 const parts=scene.children.filter(m=>m.isInstancedMesh)
 assert.ok(parts.some(m=>m.count===18))
 assert.ok(parts.some(m=>m.count===18*5))
 for(const part of parts)assert.ok(part.instanceMatrix.array.every(Number.isFinite))
 const people=parts.filter(m=>m.geometry===portrait.near||m.geometry===portrait.far)
 const count=people.reduce((n,m)=>n+m.count,0)
 assert.ok(count>30&&count<=91)
 assert.equal(people.filter(m=>m.instanceMatrix.array[13]>.35).reduce((sum,m)=>sum+m.count,0),2)
 assert.ok(portrait.far.index.count<portrait.near.index.count/2)
 update(0);update(14);update(15);update(75);update(125);update(endTime)
 const signs=messages.filter(t=>t.startsWith('02 车    '))
 assert.equal(signs.length,5)
 assert.deepEqual(signs.map(t=>t.slice(-4)),['河畔石桥','跨江交会','稻田村落','稻田村落','旅程结束'])
 assert.ok(!messages.some(t=>t.includes('下一站')))
})

test('a new cue replaces the old voice, mute cancels it and missing voices are safe',async()=>{
 const {announcer}=await import('../src/announcer.js')
 const queue=[]
 const synth={
  getVoices:()=>[{lang:'en-US'},{lang:'zh-CN',localService:true}],
  speak(voice){queue.push(voice)},cancel(){queue.length=0}
 }
 globalThis.window={speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(s){this.text=s}}}
 const audio=announcer()
 audio.say('河畔石桥')
 audio.say('跨江交会')
 assert.equal(queue.length,1)
 assert.equal(queue[0].lang,'zh-CN')
 assert.equal(queue[0].text,'跨江交会')
 audio.cancel()
 assert.equal(queue.length,0)
 synth.getVoices=()=>[{lang:'de-DE'}]
 audio.say('下一景')
 assert.equal(queue.length,0)
})

test('a cancelled bell never speaks over a new view and the three moving loops stay live',async()=>{
 const originalFetch=globalThis.fetch
 const started=[],heard=[],gains=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}})
 const connect=node=>node
 class Audio{
  state='running'
  currentTime=1
  sampleRate=2048
  createGain(){
   const gain=param()
   gains.push(gain)
   return {connect,gain}
  }
  createBiquadFilter(){return {connect,frequency:param()}}
  createBuffer(channels,n){return {getChannelData:()=>new Float32Array(n)}}
  createBufferSource(){
   return {connect,disconnect(){},start(){started.push(this)},stop(){this.stopped=true}}
  }
  async decodeAudioData(b){return {size:b.byteLength}}
 }
 globalThis.window={AudioContext:Audio}
 globalThis.fetch=async url=>new Response(await readFile(url))
 try{
  const {trainSound}=await import('../src/soundscape.js')
  const sound=trainSound()
  sound.enable(true)
  const first=sound.chime(()=>heard.push('old'))
  sound.silence()
  await first
  await sound.chime(()=>heard.push('second'))
  const second=started.find(s=>!s.loop)
  assert.ok(second.buffer.size>70000)
  await sound.chime(()=>heard.push('new'))
  assert.ok(second.stopped)
  const third=started.filter(s=>!s.loop).at(-1)
  third.onended()
  assert.deepEqual(heard,['new'])
  sound.enable(false)
  assert.equal(gains[1].value,0)
  sound.enable(true)
  assert.ok(gains[1].value>0)
  for(let i=0;i<50&&started.filter(s=>s.loop).length<3;i++)await new Promise(r=>setTimeout(r,10))
  const loops=started.filter(s=>s.loop&&!s.stopped)
  assert.equal(loops.length,3)
  assert.ok(loops.some(s=>s.buffer.size>600000))
 }finally{globalThis.fetch=originalFetch}
})
