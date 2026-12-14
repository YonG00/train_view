import test from 'node:test'
import assert from 'node:assert/strict'
import {climate,times,skies,nextLight} from '../src/climate.js'
import {seaLevel,seaMesh} from '../src/swell.js'

test('both routes support 20 light and weather combinations with stable shader bindings',()=>{
 assert.equal(Object.keys(times).length,4)
 assert.equal(Object.keys(skies).length,5)
 const {uniforms:u,update}=climate(),binding=u.sunDir
 for(const coast of [false,true]){
  const directions=new Set()
  for(const light in times)for(const weather in skies){
   update(light,weather,coast)
   assert.equal(u.sunDir,binding)
   assert.ok(Math.abs(u.sunDir.value.length()-1)<1e-6)
   directions.add(String(u.sunDir.value.toArray()))
   assert.ok(u.skyTint.value.toArray().every(n=>n>=0&&n<=1))
   assert.equal(u.rain.value>0,['rain','storm'].includes(weather))
   assert.equal(u.night.value,Number(light==='night'))
   assert.equal(u.twilight.value,Number(light==='sunrise'||light==='sunset'))
   if(weather==='clear')assert.equal(u.mist.value+u.overcast.value,0)
  }
  assert.equal(directions.size,4)
 }
 update('day','rain',true)
 const wet=u.rain.value,mist=u.mist.value
 update('day','storm',true)
 assert.ok(u.rain.value>wet&&u.mist.value>mist)
 update('day','fog',true)
 assert.ok(u.mist.value>mist&&u.rain.value===0)
})

test('waves move at a stationary world point, grow in storms and reproduce after seeking',()=>{
 const heights=new Set()
 for(let i=0;i<80;i++){
  const t=i/10
  const h=seaLevel(43,-235,t,0)
  heights.add(h)
  assert.ok(Number.isFinite(h))
  assert.ok(Math.abs(seaLevel(43,-235,t,1))>Math.abs(h))
  assert.equal(seaLevel(43,-235,t,0),h)
 }
 assert.equal(heights.size,80)
 const surface=seaMesh({},'','')
 const p=surface.geometry.attributes.position
 assert.ok(p.count>50000)
 let near=0,far=0
 for(let i=0;i<p.count;i++){
  const d=Math.hypot(p.getX(i),p.getZ(i))
  if(d<450)near++
  if(d>10000)far++
 }
 assert.ok(near>far&&far>0)
 surface.geometry.dispose()
 surface.material.dispose()
})

test('sunrise emerges from sea level, advances on the journey clock, and rewinds on seek',()=>{
 const air=climate(),dir=air.uniforms.sunDir.value
 air.update('sunrise','clear',true)
 air.tick(0)
 assert.ok(dir.y<0&&dir.y>-.0235)
 const first=dir.clone()
 air.tick(15)
 assert.ok(dir.y<0&&dir.y>first.y)
 const startGain=air.uniforms.morning.value
 air.tick(60)
 assert.ok(dir.y>0&&dir.y<.0145)
 assert.ok(air.uniforms.morning.value>startGain)
 assert.ok(Math.abs(dir.length()-1)<1e-7)
 air.tick(152)
 assert.ok(dir.y>.03&&dir.y<.05)
 assert.ok(air.uniforms.morning.value>.88)
 air.tick(0)
 assert.deepEqual(dir,first)
 air.update('night','cloud',true)
 const night=dir.clone()
 air.tick(12)
 assert.deepEqual(dir,night)
})

test('each weather has a distinct shelf and offshore palette',()=>{
 const {update,uniforms:u}=climate()
 const deep=new Set(),shallow=new Set()
 for(const weather of Object.keys(skies)){
  update('day',weather,true)
  deep.add(u.deep.value.toArray().join())
  shallow.add(u.shoal.value.toArray().join())
  assert.ok(u.shoal.value.length()>u.deep.value.length())
 }
 assert.equal(deep.size,5)
 assert.equal(shallow.size,5)
})

test('finishing four rides preserves weather throughout a full day',()=>{
 for(const weather in skies){
  const {update,uniforms}=climate()
  let light='night'
  update(light,weather,true)
  const {rain,mist,overcast}=uniforms
  const start=[rain.value,mist.value,overcast.value]
  for(const expected of ['sunrise','day','sunset','night']){
   light=nextLight(light)
   assert.equal(light,expected)
   update(light,weather,true)
   assert.deepEqual([rain.value,mist.value,overcast.value],start)
  }
 }
})

test('skies vary only on entry and sunrise exposure follows the clock in both directions',()=>{
 let n=0
 const a=climate(()=>++n*.086)
 const {morning,cloudForm,skyTint}=a.uniforms
 const first=cloudForm.value.clone()
 a.update('sunrise','clear',true);a.tick(0)
 const tint=skyTint.value.clone()
 a.tick(80)
 assert.ok(morning.value>.2&&morning.value<.6)
 assert.ok(skyTint.value.length()>tint.length())
 a.tick(0)
 assert.deepEqual(skyTint.value,tint)
 assert.deepEqual(first,cloudForm.value)
 a.changeSky()
 assert.notDeepEqual(first,cloudForm.value)
})
