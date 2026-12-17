import test from 'node:test'
import assert from 'node:assert/strict'
import {journeys} from '../src/stations.js'
import {times} from '../src/climate.js'
import {applyWeather,journeyClimate,weatherMenu,routeWeather} from '../src/local-weather.js'
import {natureMix} from '../src/nature.js'

test('time is independent of regional weather and a change of route clears old effects',()=>{
 const air=journeyClimate(),u=air.uniforms
 for(const id in journeys)for(const light in times)for(const sky in weatherMenu(id)){
  applyWeather(air,id,sky,light)
  air.tick(55)
  assert.equal(u.night.value,Number(light==='night'))
  assert.equal(u.twilight.value,Number(light==='sunrise'||light==='sunset'))
  assert.equal(u.dusk.value,Number(light==='sunset'))
  assert.equal(u.aurora.value,Number(id==='forest'&&light==='night'&&sky==='clear'))
  assert.equal(u.dawnGlow.value,Number(id==='forest'&&light==='sunrise'&&sky==='clear'))
  assert.equal(u.golden.value,Number(id==='tianshan'&&sky==='clear'&&u.twilight.value===1))
  assert.equal(u.snowfall.value,sky==='blizzard'?2:sky==='snow'?1:0)
  assert.equal(u.dust.value>0,sky==='dust'||sky==='sandstorm')
  assert.equal(u.prairieCloud.value,Number(sky==='clouds'))
 }
 applyWeather(air,'forest','clear','night',false)
 assert.equal(u.aurora.value,0)
 assert.equal(u.night.value,1)
})

test('old rain links get the local equivalent without rain or lightning in snow',()=>{
 for(const id of ['forest','tianshan']){
  const air=journeyClimate(),u=air.uniforms
  assert.deepEqual(Object.keys(weatherMenu(id)),['clear','cloud','fog','snow','blizzard'])
  assert.equal(routeWeather(id,'rain'),'snow')
  assert.equal(routeWeather(id,'storm'),'blizzard')
  applyWeather(air,id,'rain','sunrise')
  const haze=u.mist.value
  assert.equal(u.rain.value,0)
  applyWeather(air,id,'storm','night')
  air.tick(4.36)
  assert.ok(u.mist.value>haze)
  assert.equal(u.rain.value,0)
  assert.equal(u.discharge.value.length(),0)
 }
 assert.equal(routeWeather('badain','storm'),'sandstorm')
 assert.equal(routeWeather('east','blizzard'),'clear')
})

test('winter forest has no summer chorus and only open water makes stream sounds',()=>{
 assert.equal(journeys.forest.points.length,7)
 for(const hour in times)for(const sky in weatherMenu('forest')){
  for(const [start] of journeys.forest.points){
   const m=natureMix('forest',start,sky,hour)
   assert.equal(m.grove+m.summer+m.crickets+m.rain,0)
  }
  assert.ok(natureMix('forest',33,sky,hour).stream>0)
  assert.equal(natureMix('forest',110,sky,hour).stream,0)
 }
 const heavy=natureMix('forest',83,'blizzard'),light=natureMix('forest',83,'snow')
 assert.ok(heavy.wind>light.wind&&heavy.snow>light.snow)
})

test('the lower ice river and snow pass have separate banks and a dry track bed',async()=>{
 const {readFile}=await import('node:fs/promises')
 const {profile}=await import('../src/atlas.js')
 const {waterLevel,channel}=await import('../src/boreal-valley.js')
 const b=await readFile(new URL('../assets/ranges/forest.bin',import.meta.url))
 const h=profile('forest',new Int16Array(b.buffer,b.byteOffset,b.byteLength/2))
 for(let x=-500;x<=8200;x+=5){
  assert.ok(h(x,0)>waterLevel(x)&&h(x,0)<28)
  assert.ok(h(x,-45)>waterLevel(x))
  if(x<0||x>750)continue
  const [mid,w]=channel(x),level=waterLevel(x)
  assert.ok(h(x,mid-w-28)>level&&h(x,mid+w+28)>level)
  assert.ok([-.6,-.3,0,.3,.6].some(u=>h(x,mid+w*u)<level))
 }
 for(let x=940;x<1100;x+=5)for(let d=0;d<800;d+=10)
  assert.ok(h(x,d)>waterLevel(x))
})
test('a ridge blocks low sun shafts until the sun clears it',async()=>{
 const {ridgeLight}=await import('../src/boreal-valley.js')
 const hill=(x,d)=>d>460&&d<640?115:0
 const light=(y,z=0)=>ridgeLight(hill,205,35,z,{x:0,y,z:-1})
 assert.equal(light(.075),0)
 assert.equal(light(.27),1)
 assert.ok(light(.197)>0&&light(.197)<1)
 assert.equal(light(.075,-710),1)
})
