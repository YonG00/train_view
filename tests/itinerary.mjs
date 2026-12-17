import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {weatherMenu} from '../src/local-weather.js'
import {nextPass} from '../src/itinerary.js'
import {journeys,featured,previews} from '../src/stations.js'
import {profile} from '../src/atlas.js'

test('fixed trips retain route and weather, even after a full day',()=>{
 for(const scene in journeys)for(const weather of Object.keys(weatherMenu(scene))){
  let light='sunrise'
  for(const after of ['day','sunset','night','sunrise']){
   const step=nextPass('fixed',scene,light,weather,new Map([[scene,weather]]))
   assert.deepEqual(step,{scene,weather,light:after})
   light=step.light
  }
 }
})
test('previews remain selectable and automatic switching returns to the main circuit',()=>{
 assert.deepEqual(featured,['east','coast','tianshan','forest'])
 assert.deepEqual(previews,['guilin','prairie','qinghai','badain'])
 for(const id of previews){
  assert.equal(nextPass('auto',id,'night','clear',new Map()).scene,featured[0])
  assert.equal(nextPass('fixed',id,'day','clear',new Map()).scene,id)
 }
})
test('auto cycles only the four main journeys and changes local weather on each return',()=>{
 const order=featured
 for(const first of order){
  let current={scene:first,light:'sunrise',weather:'clear'}
  const history=new Map()
  for(let i=0;i<order.length*6;i++){
   const {scene,light,weather}=current
   history.set(scene,weather)
   const next=nextPass('auto',scene,light,weather,history)
   assert.ok(Object.hasOwn(weatherMenu(next.scene),next.weather))
   assert.notEqual(next.scene,scene)
   assert.notEqual(next.light,light)
   if(history.has(next.scene))assert.notEqual(next.weather,history.get(next.scene))
   else assert.equal(next.weather,weather)
   if(i===order.length-1)assert.equal(next.scene,first)
   current=next
  }
  assert.equal(history.size,order.length)
 }
})
test('metre grids have coverage on both sides with clearance below the track',async()=>{
 for(const id of Object.keys(journeys).filter(s=>!['east','coast'].includes(s))){
  const file=await readFile(new URL('../assets/ranges/'+id+'.bin',import.meta.url))
  assert.equal(file.byteLength,768*512*2)
  const height=profile(id,new Int16Array(file.buffer,file.byteOffset,file.length/2))
  for(let x=-6400;x<=14400;x+=37){
   assert.ok(height(x,0)<28)
   for(const d of [-10080,-3000,-250,-45,0,5,650,2890,10080])
    assert.ok(Number.isFinite(height(x,d)),id)
  }
  for(const side of [-1,1]){
   const heights=Array.from({length:810},(_,i)=>height(i*10,side*2800))
   assert.ok(Math.max(...heights)-Math.min(...heights)>5)
  }
 }
})

test('the Li river channel stays open across the whole journey',async()=>{
 const {banks}=await import('../src/atlas.js')
 const bytes=await readFile(new URL('../assets/ranges/guilin.bin',import.meta.url))
 const y=profile('guilin',new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2))
 for(let x=0;x<=8100;x+=9){
  const [a,b]=banks(x)
  assert.ok(a>8&&b>a+70)
  assert.ok(y(x,(a+b)*.5)<0)
  assert.ok(y(x,b+26)>0)
  assert.ok(y(x,0)>0)
 }
})
