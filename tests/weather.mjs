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

test('the sunrise starts entirely below the sea and clears it gradually without bearing drift',async()=>{
 const {sunriseRadius}=await import('../src/horizon.js')
 const {uniforms,update,tick}=climate()
 update('sunrise','clear',true)
 const v=uniforms.sunDir.value,slope=v.x/v.z
 assert.ok(v.y < -sunriseRadius)
 for(let t=0;t<=172;t++){
  tick(t)
  assert.ok(Math.abs(v.x/v.z-slope)<1e-7)
  if(t<90)assert.ok(v.y<sunriseRadius)
  if(t>100)assert.ok(v.y>sunriseRadius)
 }
})

test('each water sample sees the highest sunward obstruction, including a distant ridge beyond a saddle',async()=>{
 const {skyline}=await import('../src/horizon.js')
 const rows=[Array(40).fill(0),[0,0,6,0,0,0,16,0,28,0,0,0,0,78]]
 for(let n=0;n<12;n++)rows.push(Array.from({length:151},(_,i)=>Math.max(0,33*Math.sin(i*.104+n)+17*Math.cos(i*.47-.5*n))))
 for(const row of rows){
  const angles=skyline(row,16)
  row.forEach((_,i)=>{
   let expected=0
   for(let j=i;j<row.length;j++)if(row[j]>0)
    expected=Math.max(expected,row[j]/Math.hypot((j-i)*16,row[j]))
   assert.ok(Math.abs(angles[i]-expected)<1e-6)
  })
 }
})

test('the Nan’ao fishing harbour is in shade, even when a sliver of sun shows above the ridge',async()=>{
 const {headlands}=await import('../src/headlands.js')
 const {localHorizon,sunriseRadius}=await import('../src/horizon.js')
 const {readFile}=await import('node:fs/promises')
 const data=await readFile(new URL('../assets/coast/nanao.bin',import.meta.url))
 const scene={children:[]}
 headlands(data,(nx,ny,sample)=>{
  const grid=Array.from({length:(nx+1)*(ny+1)},(_,k)=>sample(k%(nx+1)/nx,Math.floor(k/(nx+1))/ny))
  const position={count:grid.length,getX:i=>grid[i][0],getY:i=>grid[i][1],getZ:i=>grid[i][2]}
  scene.children.push({isMesh:true,geometry:{attributes:{position}}})
 })
 const air=climate(),u=air.uniforms
 const refresh=localHorizon(scene,null,u)
 air.update('sunrise','clear',true)
 const image=u.ridge.value.image
 const sample=(t,d)=>{
  air.tick(t);refresh()
  const x=Math.round((t*47+4096)/8),z=Math.round((d+512)/16)
  return image.data[z*image.width+x]/1020
 }
 assert.ok(sample(116,227)>u.sunDir.value.y+sunriseRadius)
 for(const t of [94,104,120])assert.ok(sample(t,224)>u.sunDir.value.y)
 assert.equal(sample(149,250),0)
 const first=u.ridge.value.version
 sample(0,50)
 assert.equal(first,u.ridge.value.version)
 air.update('sunset','clear',true);refresh()
 assert.equal(first+1,u.ridge.value.version)
 u.ridge.value.dispose()
})

test('lightning, reduced motion and sound share a seekable, non-strobing clock',async()=>{
 const {lightning,strikes,thunderBetween}=await import('../src/storm.js')
 const air=climate(),cloud=air.uniforms.discharge.value
 assert.equal(skies.storm,'雷阵雨')
 air.update('night','storm',true)
 for(const [t,delay] of strikes){
  air.tick(t-.01);assert.equal(cloud.x,0)
  air.tick(t+.08);assert.ok(cloud.x>0)
  lightning(t+.08,cloud,false);const peak=cloud.x
  lightning(t+.73,cloud,true);assert.ok(cloud.x>0&&cloud.x<peak)
  assert.equal(thunderBetween(t,t+.15),undefined)
  assert.ok(thunderBetween(t+delay-.04,t+delay+.04))
  assert.equal(thunderBetween(t-.4,t+delay+.04),undefined)
  air.tick(t+1.6);assert.equal(cloud.x,0)
 }
 air.update('night','rain',false);air.tick(4.27)
 assert.equal(cloud.x,0)
})
