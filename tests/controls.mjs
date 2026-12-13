import test from 'node:test'
import assert from 'node:assert/strict'
import {stationAt,notice,endTime,stops} from '../src/stations.js'
import {lookAround} from '../src/lens.js'

test('the first, intermediate and final arrival cues match the travel clock',()=>{
 assert.equal(stationAt(0),0)
 assert.equal(stops.at(-1).time,endTime)
 stops.forEach((s,i)=>{
  assert.equal(stationAt(s.time),i)
  if(i)assert.equal(stationAt(s.time-.0001),i-1)
  assert.ok(notice(i).speech.includes(s.name+'站'))
  assert.ok(notice(i).title.includes(s.name+'站'))
 })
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

test('the cabin builds with two window banks, 21 rows and the destination display',async()=>{
 const T=await import('../src/three.module.min.js')
 const {coach}=await import('../src/coach.js')
 const messages=[]
 const ctx={fillRect(){},fillText(s){messages.push(s)}}
 globalThis.document={createElement(){return {getContext(){return ctx}}}}
 const scene=new T.Scene()
 const update=coach(scene,null)
 const parts=scene.children.filter(m=>m.isInstancedMesh)
 assert.ok(parts.some(m=>m.count===22))
 assert.ok(parts.some(m=>m.count===21*5))
 for(const part of parts)assert.ok(part.instanceMatrix.array.every(Number.isFinite))
 update(0);update(14);update(15);update(endTime)
 assert.equal(messages.filter(t=>t.includes('惠阳站')).length,1)
 assert.ok(messages.some(t=>t.includes('惠东南站')))
 assert.ok(messages.some(t=>t.includes('终点站')&&t.includes('潮汕站')))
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
 audio.say('深圳北站')
 audio.say('汕尾站')
 assert.equal(queue.length,1)
 assert.equal(queue[0].lang,'zh-CN')
 assert.equal(queue[0].text,'汕尾站')
 audio.cancel()
 assert.equal(queue.length,0)
 synth.getVoices=()=>[{lang:'de-DE'}]
 audio.say('下一站')
 assert.equal(queue.length,0)
})
