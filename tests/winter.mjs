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
