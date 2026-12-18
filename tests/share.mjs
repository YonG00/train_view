import test from 'node:test'
import assert from 'node:assert/strict'
import {reloadTrip} from '../src/updates.js'
import {invitation,tripQuery} from '../src/share.js'
import {readPose} from '../src/lens.js'
import {journeys} from '../src/stations.js'

const trip={scene:'coast',time:152.456,light:'sunset',weather:'seaFog',travel:'auto',
 sound:'nature',camera:{view:'train',zoom:2.4,pose:[1.519,.148,-.082,.04]}}

test('public invitation contains just one sentence and the canonical homepage',()=>{
 const [line,link,...extra]=invitation.split('\n')
 assert.ok(line.includes('高铁')&&line.length<32)
 assert.equal(link,'https://railview.yonglab.site/')
 assert.deepEqual(extra,[])
})

test('refresh snapshots the current view locally and still works if the player failed',()=>{
 let reloads=0
 const history={state:{key:1},replaceState(state){this.state=state}}
 globalThis.history=history
 globalThis.document={body:{classList:{contains:x=>x==='inside'}}}
 globalThis.location={reload(){reloads++}}
 try{
  reloadTrip(()=>trip)
  assert.equal(history.state.key,1)
  const {inside,query}=history.state.journeyUpdate
  assert.equal(inside,true)
  assert.deepEqual(Object.fromEntries(new URLSearchParams(query)),{scene:'coast',t:'152.46',light:'sunset',
   weather:'seaFog',view:'train',mode:'auto',sound:'nature',zoom:'2.4',pose:'1519_148_-82_40'})
  reloadTrip(()=>{throw Error('player not ready')})
  assert.equal(reloads,2)
 }finally{delete globalThis.location;delete globalThis.history;delete globalThis.document}
})

test('all eight landscapes restore without stale orbit data',()=>{
 for(const scene of Object.keys(journeys)){
  const params=tripQuery({...trip,scene,camera:{zoom:1},weather:'clear',aurora:false})
  assert.equal(params.get('scene'),scene)
  assert.ok(!params.has('zoom')&&!params.has('view'))
  assert.equal(params.get('aurora'),scene==='forest'?'off':null)
 }
})

test('camera coordinates restore both seat and nose, discarding malformed or unsafe poses',()=>{
 for(const view of ['nose',undefined]){
  const params=tripQuery({...trip,camera:{view,zoom:4,pose:[-.9,.22]}})
  assert.deepEqual(readPose(params.get('pose'),view),[-.9,.22])
 }
 for(const raw of ['-','bad','0_9999','9999_0','Infinity_0','1_1_1_1',null])
  assert.equal(readPose(raw,'nose'),null)
 assert.equal(readPose('55_21','train'),null)
})
