import test from 'node:test'
import assert from 'node:assert/strict'
import {sharedTrip} from '../src/share.js'
import {readPose} from '../src/lens.js'
import {journeys} from '../src/stations.js'

const trip={scene:'coast',time:152.456,light:'sunset',weather:'seaFog',travel:'auto',
 sound:'nature',camera:{view:'train',zoom:2.4,pose:[1.519,.148,-.082,.04]}}

test('sharing starts at the live stop, time, weather, view and sound under the original site path',()=>{
 const {text,preview}=sharedTrip('https://example.com/train_view/?scene=east&t=0&ref=private&angle=side#test',trip)
 assert.equal(preview,false)
 assert.match(text,/南澳海岸.*青澳沙湾.*黄昏.*海雾/)
 assert.match(text,/和谐号/)
 const url=new URL(text.split('\n').at(-1))
 assert.equal(url.origin+url.pathname,'https://example.com/train_view/')
 assert.equal(url.hash,'')
 assert.deepEqual(Object.fromEntries(url.searchParams),{scene:'coast',t:'152.46',light:'sunset',
  weather:'seaFog',view:'train',mode:'auto',sound:'nature',zoom:'2.4',pose:'1519_148_-82_40'})
 assert.deepEqual(readPose(url.searchParams.get('pose'),'train'),trip.camera.pose)
})

test('a signed preview keeps access parameters private and uses the public site for friends',()=>{
 const {text,preview}=sharedTrip('https://example.edgeone.cool/?eo_token=secret&eo_time=20',trip)
 assert.equal(preview,true)
 assert.ok(!text.includes('secret')&&!text.includes('eo_time')&&!text.includes('edgeone.cool'))
 assert.equal(new URL(text.split('\n').at(-1)).origin,'https://railview.yonglab.site')
})

test('all eight landscapes include a description with a valid name and no stale orbit data',()=>{
 for(const [scene,{title}] of Object.entries(journeys)){
  const {text}=sharedTrip('https://example.org/?view=train&zoom=3',{...trip,scene,camera:{zoom:1},weather:'clear',aurora:false})
  assert.ok(text.includes(title)&&!text.includes('undefined'))
  const params=new URL(text.split('\n').at(-1)).searchParams
  assert.equal(params.get('scene'),scene)
  assert.ok(!params.has('zoom')&&!params.has('view'))
  assert.equal(params.get('aurora'),scene==='forest'?'off':null)
 }
})

test('camera coordinates restore both seat and nose, discarding malformed or unsafe poses',()=>{
 for(const view of ['nose',undefined]){
  const {text}=sharedTrip('https://example.org/',{...trip,camera:{view,zoom:4,pose:[-.9,.22]}})
  const params=new URL(text.split('\n').at(-1)).searchParams
  assert.deepEqual(readPose(params.get('pose'),view),[-.9,.22])
 }
 for(const raw of ['-','bad','0_9999','9999_0','Infinity_0','1_1_1_1',null])
  assert.equal(readPose(raw,'nose'),null)
 assert.equal(readPose('55_21','train'),null)
})
