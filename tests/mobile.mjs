import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inventory} from '../tools/pwa.mjs'
import {noticeInset} from '../src/viewport.js'
import {Scene} from '../src/three.module.min.js'
import {journeyClimate,applyWeather} from '../src/local-weather.js'
import {profile} from '../src/atlas.js'
import {animalClearing,itinerants,trackPose,wayside} from '../src/wayside.js'

const read=path=>readFile(new URL('../'+path,import.meta.url))

test('a bottom notice clears the entire control row and reflows on rotation',()=>{
 const box={left:0,right:380,width:380,top:589,bottom:650,height:61}
 assert.equal(noticeInset(box,380,650),71)
 assert.equal(noticeInset({...box,width:650,right:650,top:337,bottom:380,height:43},650,380),53)
 for(const other of [
  {height:0}, {top:0,bottom:61}, {top:0,height:650}, {width:62},
  {top:659,bottom:720}, {top:395,bottom:456}, {left:-380,right:0}
 ])assert.equal(noticeInset({...box,...other},380,650),0)
})

test('PWA start, scope, icons and shortcuts stay within the Pages project',async()=>{
 const manifest=JSON.parse(await read('app.webmanifest'))
 assert.equal(manifest.display,'standalone')
 for(const key of ['start_url','id','scope'])assert.equal(manifest[key],'./')
 for(const link of manifest.shortcuts)assert.ok(link.url.startsWith('./?scene='))
 for(const icon of [...manifest.icons,{src:'assets/icons/journey-180.png',sizes:'180x180'},{src:'assets/icons/journey-64.png',sizes:'64x64'}]){
  const png=await read(icon.src)
  assert.equal(png.readUInt32BE(0),0x89504e47)
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes)
 }
})

test('offline version matches the files that will ship, including audio and optional terrain',async()=>{
 const html=String(await read('index.html'))
 for(const size of [64,180])assert.ok(html.includes('assets/icons/journey-'+size+'.png'))
 const imports=html.match(/journey\.min\.js\?v=\w+/g)
 assert.equal(imports.length,2)
 assert.equal(imports[0],imports[1])
 const stored=JSON.parse(String(await read('pwa-files.js')).split('self.journeysOffline=')[1])
 assert.deepEqual(stored,await inventory(),'Refresh the offline inventory with node tools/pwa.mjs')
 for(const file of ['index.html','src/journey.min.js','src/three.module.min.js','src/install.js','assets/east/valley.bin.gz'])
  assert.ok(stored.shell.includes(file))
 for(const file of ['assets/audio/tide.mp3','assets/ranges/tianshan.bin','assets/coast/nanao.bin.gz'])
  assert.ok(stored.extras.includes(file))
})

test('the bridge deck, beach and dry clearings carry the passing walkers and herds',async()=>{
 const bridge=itinerants('east').filter(p=>p.deck)
 assert.ok(bridge.length>0)
 for(const path of bridge){
  const a=trackPose(path,14,()=>-2),b=trackPose(path,16,()=>-2)
  assert.equal(a.y,10.39)
  assert.equal(b.y,a.y)
  assert.notEqual(a.d,b.d)
 }
 for(const path of itinerants('coast',()=>88)){
  const {d}=trackPose(path,path.x/47,()=>1)
  assert.ok(d<80&&d>70)
 }
 for(const [id,species] of [['forest','deer'],['tianshan','horse']]){
  const bytes=await read('assets/ranges/'+id+'.bin')
  const h=profile(id,new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2))
  const paths=itinerants(id)
  assert.ok(paths.some(p=>p.kind===species))
  for(const p of paths)for(const dt of [-7,0,7]){
   const {x,y,d}=trackPose(p,p.x/47+dt,h)
   assert.ok(y>1.6&&d>8)
   if(p.kind===species)assert.ok(animalClearing(id,x,d))
  }
 }
})

test('the journey clock drives the limbs reproducibly, and blizzards clear the pasture',()=>{
 const air=journeyClimate(),scene=new Scene()
 applyWeather(air,'tianshan','clear','day')
 const tick=wayside(scene,'tianshan',()=>4,air.uniforms)
 const batch=scene.children[0]
 function pose(t){
  air.tick(t)
  tick(t)
  return batch.instanceMatrix.array.slice(0,batch.count*16)
 }
 const first=pose(35.45)
 assert.ok(first.length&&first.every(Number.isFinite))
 assert.notDeepEqual(pose(35.7),first)
 assert.deepEqual(pose(35.45),first)
 applyWeather(air,'tianshan','blizzard','day')
 assert.equal(pose(35.45).length,0)
 assert.equal(batch.visible,false)
})

test('quick switches are centred as a group and direct mode choices stay in the route menu',async()=>{
 const html=String(await read('index.html'))
 const menu=html.split('<details id="route">')[1].split('</details>')[0]
 assert.ok(menu.includes('id="updateApp"')&&menu.includes('aria-controls="viewChoice"'))
 assert.deepEqual([...menu.matchAll(/data-ride="(\w+)"/g)].map(m=>m[1]),['high','ground','free'])
 const buttons=group=>[...html.split('<div class="'+group+'">')[1].split('</div>')[0].matchAll(/button id="(\w+)"/g)].map(m=>m[1])
 assert.deepEqual(buttons('quick'),['weatherStep','timeStep','shuffle','panorama'])
 assert.match(menu,/id="viewTab"[^>]*>模式<\/button>/)
 assert.match(html,/id="train"[^\n]*>模式<\/button>/)
 assert.deepEqual(buttons('viewTools'),['perspective','train'])
})

test('a single tap toggles controls once, while double taps, drags and cancellation leave them alone',async t=>{
 const {tapSequence}=await import('../src/taps.js')
 t.mock.timers.enable({apis:['setTimeout']})
 let singles=0,doubles=0
 const tap=tapSequence(()=>1,()=>doubles++,()=>singles++)
 const point=(x,time)=>({pointerId:3,clientX:x,clientY:40,timeStamp:time})
 const click=ms=>{tap.down(point(35,ms));tap.up(point(36,ms+50))}
 click(0)
 t.mock.timers.tick(400)
 assert.equal(singles,1)
 click(500)
 t.mock.timers.tick(90)
 click(590)
 t.mock.timers.tick(400)
 assert.equal(doubles,1)
 tap.down(point(20,1000));tap.up(point(70,1130))
 click(1800);tap.cancel()
 t.mock.timers.tick(400)
 assert.equal(singles,1)
})
