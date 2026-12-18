import test from 'node:test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {signage,endTime,journeys} from '../src/stations.js'
import {reminderBetween} from '../src/announcer.js'
import {lookAround} from '../src/lens.js'

test('eight continuous journeys change their internal signage without arrival speech',()=>{
 assert.deepEqual(Object.keys(journeys),['east','guilin','forest','prairie','tianshan','qinghai','badain','coast'])
 for(const [id,{title,points}] of Object.entries(journeys)){
  assert.equal(points[0][0],0)
  points.forEach(([t,name],i)=>{
   const board=signage(id,t)
   assert.equal(board.title,title)
   assert.equal(board.current,name)
   assert.ok(board.next.includes(points[i+1]?.[1]||name))
   if(i)assert.equal(signage(id,t-.01).current,points[i-1][1])
   assert.equal(reminderBetween(t-.1,t+.1),undefined)
  })
  assert.equal(signage(id,endTime).current,'旅程结束')
 }
})
test('only a welcome and short courtesy message on the active playback clock',()=>{
 const messages=[]
 for(let t=0;t<172;t++) {
  const item=reminderBetween(t,t+1)
  if(item)messages.push(item)
 }
 assert.deepEqual(messages.map(m=>m.at),[18,108])
 assert.ok(messages[0].zh.includes('欢迎搭乘'))
 assert.ok(messages[0].en.includes('welcome aboard'))
 assert.equal(reminderBetween(18,18),undefined)
})
function camera(query='view=side'){
 const element=()=>({animate(){},setPointerCapture(){},setAttribute(){},getAttribute(){},querySelector(){return {}},addEventListener(){},classList:{toggle(){}}})
 const nodes=Object.fromEntries(['#zoom','#view','#train','#perspective'].map(k=>[k,element()]))
 const el=element()
 Object.assign(globalThis,{innerWidth:390,innerHeight:844,document:{querySelector:id=>nodes[id],addEventListener(){}},window:element()})
 const listeners={}
 window.addEventListener=(name,fn)=>{listeners[name]=fn}
 const rotate=()=>{
  const w=globalThis.innerWidth
  globalThis.innerWidth=globalThis.innerHeight
  globalThis.innerHeight=w
  listeners.resize()
 }
 const lens=lookAround(el,new URLSearchParams(query),()=>{},()=>{})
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
 return {send,settle,taps,nodes,rotate,changeRoute:lens.changeRoute,lens}
}
test('double tap goes straight to 4× and the next pair restores the exact eye or orbit',()=>{
 const {settle,taps,nodes}=camera()
 for(const outside of [false,true]){
  if(outside)nodes['#train'].onclick()
  const start=settle()
  taps(2)
  assert.equal(settle().zoom,4)
  taps(2)
  assert.deepEqual(settle(),start)
 }
})
test('orientation changes preserve a 4× close-up and its pre-zoom sightline',()=>{
 const {taps,settle,rotate}=camera()
 const start=settle()
 taps(2)
 const zoomed=settle()
 rotate()
 const wide=settle()
 assert.equal(wide.zoom,4)
 assert.equal(wide.pitch,zoomed.pitch)
 assert.ok(Math.abs((wide.yaw-.754)-(zoomed.yaw-.994))<1e-9)
 taps(2)
 assert.ok(Math.abs((settle().yaw-.754)-(start.yaw-.994))<1e-9)
 assert.equal(settle().zoom,1)
})

test('two consecutive pairs and a double tap after pinch preserve the original zoom',()=>{
 const {settle,send,taps}=camera()
 const start=settle()
 taps(4)
 assert.deepEqual(settle(),start)
 send('down',90);send('down',190,440,2);send('move',290,440,2);send('up',290,440,2);send('up',90)
 const partial=settle()
 assert.equal(partial.zoom,2)
 taps(2);assert.equal(settle().zoom,4)
 taps(2);assert.deepEqual(settle(),partial)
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
 for(const batch of people)for(let i=0;i<batch.count;i++){
  const matrix=new T.Matrix4()
  batch.getMatrixAt(i,matrix)
  assert.ok(matrix.elements[13]<.14)
  assert.ok(Math.abs(matrix.elements[14]-1.434)>.24)
 }
 assert.ok(portrait.far.index.count<portrait.near.index.count/2)
 const capture=()=>people.flatMap(m=>Array.from(m.instanceMatrix.array))
 update(0)
 const initial=capture()
 update(2)
 assert.notDeepEqual(capture(),initial)
 update(0)
 assert.deepEqual(capture(),initial)
 update(14);update(15);update(75);update(125);update(endTime);update(0,'coast')
 const signs=messages.filter(t=>t.startsWith('02 车    '))
 assert.equal(signs.length,6)
 assert.deepEqual(signs.map(t=>t.slice(-4)),['河畔石桥','山脊林海','稻田村落','鱼塘镇街','一路相伴','风车山岬'])
 assert.ok(messages.includes('长山尾灯塔'))
 assert.ok(messages.some(t=>t.includes('下一站  风车山岬')))
 assert.ok(!messages.some(t=>t.includes('下一景')))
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
 const first=reminderBetween(17,18)
 audio.say(first)
 assert.equal(queue.length,1)
 assert.equal(queue[0].lang,'zh-CN')
 assert.equal(queue[0].text,first.zh)
 queue[0].onend()
 assert.equal(queue[1].lang,'en-US')
 assert.equal(queue[1].text,first.en)
 audio.say(first)
 assert.equal(queue.length,1)
 const stale=queue[0]
 audio.cancel()
 stale.onend()
 assert.equal(queue.length,0)
 synth.getVoices=()=>[{lang:'de-DE'}]
 audio.say(first)
 assert.equal(queue.length,0)
})

test('a cancelled bell never speaks over a new view and the three moving loops stay live',async()=>{
 const originalFetch=globalThis.fetch
 const started=[],heard=[],gains=[]
 const param=()=>({
  value:0,cancelScheduledValues(){},
  setValueAtTime(v){this.value=v},
  linearRampToValueAtTime(v){this.value=v},
  setTargetAtTime(v){this.value=v}
 })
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
  const {travelSound}=await import('../src/soundscape.js')
  const sound=travelSound()
  sound.select('train','east',0)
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
  sound.select('mute','east',0)
  assert.equal(gains[0].value,0)
  sound.select('train','east',0)
  assert.ok(gains[0].value>0)
  for(let i=0;i<50&&started.filter(s=>s.loop).length<3;i++)await new Promise(r=>setTimeout(r,10))
  const loops=started.filter(s=>s.loop&&!s.stopped)
  assert.equal(loops.length,3)
  assert.ok(loops.some(s=>s.buffer.size>600000))
 }finally{globalThis.fetch=originalFetch}
})

test('portrait coast frames open water without overriding a manual turn on route changes',()=>{
 const {settle,send,rotate,changeRoute}=camera('scene=coast')
 const coast=settle()
 assert.ok(coast.yaw>0&&coast.yaw<.994)
 rotate()
 assert.equal(settle().yaw,0)
 rotate()
 assert.deepEqual(settle(),coast)
 changeRoute('east')
 assert.equal(settle().yaw,0)
 send('down',20);send('move',185);send('up',185)
 const manual=settle()
 changeRoute('coast')
 assert.deepEqual(settle(),manual)
})

test('an outside drag crosses both cab ends and re-entry defaults to a birds-eye view',()=>{
 const {send,settle,nodes}=camera('view=train&angle=inland')
 const start=settle()
 assert.equal(start.angle,Math.PI)
 for(let i=0;i<3;i++){
  send('down',332);send('move',38);send('up',38)
 }
 const turned=settle()
 assert.ok(turned.angle>start.angle+2*Math.PI)
 nodes['#train'].onclick();settle()
 nodes['#train'].onclick()
 assert.equal(settle().lift,1.16)
})

test('the forward camera supports touch rotation and a reversible zoom',()=>{
 const {settle,send,taps,nodes}=camera('view=nose')
 assert.equal(settle().nose,true)
 send('down',55);send('move',214);send('up',214)
 const turned=settle()
 assert.ok(turned.offset.x>0)
 taps(2);assert.equal(settle().zoom,4)
 taps(2);assert.deepEqual(settle(),turned)
 for(let i=0;i<4;i++){send('down',35);send('move',365);send('up',365)}
 const rear=settle()
 assert.ok(rear.offset.x>Math.PI*2)
 taps(2);assert.equal(settle().zoom,4)
 taps(2);assert.deepEqual(settle(),rear)
 nodes['#perspective'].onclick();assert.equal(settle().nose,undefined)
 nodes['#perspective'].onclick();assert.equal(settle().nose,true)
 nodes['#train'].onclick();assert.equal(settle().lift,1.16)
})

test('the mountain preset lifts an untouched seat without moving a manually aimed camera',()=>{
 const {settle,send,changeRoute}=camera('scene=coast')
 const coast=settle()
 changeRoute('tianshan')
 assert.ok(settle().pitch>coast.pitch)
 changeRoute('coast')
 assert.deepEqual(settle(),coast)
 send('down',204);send('move',147,380);send('up',147,380)
 const manual=settle()
 changeRoute('tianshan')
 assert.deepEqual(settle(),manual)
})

test('panorama starts overhead and returns to the original window or nose with its zoom',()=>{
 for(const query of ['ride=high&view=side','ride=ground&view=nose']){
  const {lens,settle,send,taps}=camera(query)
  send('down',30);send('move',210,470);send('up',210,470)
  taps(2)
  const original=settle()
  assert.equal(original.zoom,4)
  lens.togglePanorama()
  assert.equal(settle().lift,1.16)
  assert.equal(settle().zoom,1)
  send('down',40);send('move',300);send('up',300)
  assert.notEqual(settle().angle,.24)
  lens.togglePanorama()
  assert.deepEqual(settle(),original)
 }
})

test('switching to free travel leaves panorama and forgets the old cab camera',()=>{
 const {lens}=camera('ride=ground&view=nose')
 lens.togglePanorama()
 assert.equal(lens.shareView().view,'train')
 lens.setRide('free')
 lens.togglePanorama()
 assert.equal(lens.exterior(),null)
 lens.setRide('high')
 lens.togglePanorama()
 lens.togglePanorama()
 assert.equal(lens.exterior(),null)
})
