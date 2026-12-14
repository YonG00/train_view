import test from 'node:test'
import assert from 'node:assert/strict'
import {climate,times,skies} from '../src/climate.js'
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
