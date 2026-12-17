import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Scene} from '../src/three.module.min.js'
import {profile} from '../src/atlas.js'
import {iceAxis} from '../src/alpine-valley.js'
import {reliefMap} from '../src/alpine-light.js'
import {applyWeather,journeyClimate} from '../src/local-weather.js'
import {habitat} from '../src/groves.js'
import {seaLevel} from '../src/swell.js'
import {featured} from '../src/stations.js'

const bytes=await readFile(new URL('../assets/ranges/tianshan.bin',import.meta.url))
const h=profile('tianshan',new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2))

test('the alpine transect opens over a lake, climbs to the spruce belt and looks across a glacial trough',()=>{
 const width=x=>Array.from({length:600},(_,i)=>h(x,i)).filter(y=>y<0).length
 assert.ok(width(230)>250)
 assert.equal(width(2330),0)
 assert.ok(width(4010)>60&&width(4010)<160)
 const altitude=Array.from({length:180},(_,j)=>h(3930,50*j))
 assert.ok(Math.max(...altitude)>1200)
 const inner=d=>h(iceAxis(d),d)
 assert.ok(inner(1450)>inner(825)+48)
 for(let x=-6400;x<=14400;x+=55){
  assert.ok(h(x,0)>0)
  for(const d of [-2800,-120,-25,1580,3440,5200])assert.ok(h(x,d)>=0)
 }
})

test('the packed mountain shadow texture follows the same terrain in both directions',()=>{
 const map=reliefMap(h)
 const {width,data}=map.image
 for(const [i,j] of [[218,402],[350,131],[383,471],[107,310],[558,237]]){
  const k=2*(j*width+i)
  const value=(data[k]*256+data[k+1])/32
  const terrain=h((i+.5)*25-5150,7800-(j+.5)*25)
  assert.ok(Math.abs(value-Math.max(0,terrain))<.016)
 }
 map.dispose()
})

test('the mountain sun stays normalised after sunrise and resets when returning to sea',()=>{
 const air=journeyClimate(),sun=air.uniforms.sunDir.value
 for(const light of ['sunrise','day','sunset','night']){
  applyWeather(air,'tianshan','clear',light)
  for(const t of [0,18,78,152]){
   air.tick(t)
   assert.ok(Math.abs(sun.length()-1)<1e-6)
  }
 }
 applyWeather(air,'coast','clear','day')
 assert.equal(sun.x,.55)
})

test('wave sharpening preserves the mean level and raises the crest above the trough amplitude',()=>{
 const heights=Array.from({length:10000},(_,i)=>seaLevel(1,-200,i/10,0))
 assert.ok(Math.abs(heights.reduce((a,b)=>a+b)/heights.length)<.002)
 assert.ok(Math.max(...heights)>-Math.min(...heights))
})

test('non-winter ground cover still builds and follows the camera for a manual preview',()=>{
 const scene=new Scene()
 const update=habitat(scene,()=>1.74,'badain',{clock:{value:0}})
 update(1790,1,38)
 const grass=scene.children.filter(m=>m.visible&&m.geometry?.attributes.shade)
 assert.ok(grass.length>0)
 for(const mesh of grass)assert.equal(mesh.geometry.attributes.root.getY(0),Math.fround(1.74))
})

test('every featured route has its own small local WebP preview',async()=>{
 for(const id of featured){
  const file=await readFile(new URL('../assets/scenes/'+id+'.webp',import.meta.url))
  assert.equal(file.toString('ascii',8,12),'WEBP')
  assert.ok(file.length<90000)
 }
})
