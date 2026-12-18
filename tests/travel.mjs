import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Mesh,PlaneGeometry,PerspectiveCamera} from '../src/three.module.min.js'
import {profile} from '../src/atlas.js'
import {shoreHeight,coastalGlide} from '../src/coast.js'
import {alignment,groundRoute} from '../src/ground-route.js'
import {featured,journeys} from '../src/stations.js'
import {speeds,speedFor,rideFor,surprise,nextWeather} from '../src/itinerary.js'
import {weatherMenu} from '../src/local-weather.js'
import {sharedTrip} from '../src/share.js'

test('random travel skips the current route and cycles only through local conditions',()=>{
 for(const id in journeys){
  const other=featured.filter(route=>route!==id)
  const draws=other.map((_,i)=>surprise(id,()=>(i+.5)/other.length))
  assert.deepEqual(draws,other)
  const sky=Object.keys(weatherMenu(id))
  assert.deepEqual(sky.map(current=>nextWeather(id,current)),[...sky.slice(1),sky[0]])
 }
})

test('speed and ride survive sharing and invalid parameters cannot stop or reverse the trip',()=>{
 assert.deepEqual(speeds,[.25,.5,.75,1,1.5,2])
 for(const speed of speeds)for(const ride of ['high','ground','free']){
  const {text}=sharedTrip('https://railview.yonglab.site/',{scene:'coast',time:22,weather:'clear',
   light:'day',camera:{zoom:1},speed,ride})
  const params=new URL(text.split('\n').at(-1)).searchParams
  assert.equal(speedFor(params.get('speed')),speed)
  assert.equal(rideFor(params.get('ride')),ride)
  assert.equal(text.includes('和谐号'),ride!=='free')
 }
 for(const bad of ['','-1','0','NaN','Infinity','3',null])assert.equal(speedFor(bad),1)
 assert.equal(rideFor('invalid'),'high')
})

test('ground alignment is continuous and free travel stays clear of terrain and sea',()=>{
 const valley=readFileSync(new URL('../assets/east/valley.bin',import.meta.url))
 const at=(x,d)=>valley.readInt16LE(4*((12+d)*3001+Math.max(0,Math.min(3000,x+600))))*.1
 const east=(x,d)=>{
  const i=Math.floor(x/5),j=Math.floor(d/5),u=x/5-i,v=d/5-j
  const line=k=>at(i,k)*(1-u)+at(i+1,k)*u
  return line(j)*(1-v)+line(j+1)*v
 }
 for(const id in journeys){
  const height=id==='east'?east:id==='coast'?shoreHeight:
   profile(id,new Int16Array(readFileSync(new URL('../assets/ranges/'+id+'.bin',import.meta.url)).buffer))
  const {rail,bed,drift}=alignment(height)
  for(let x=0;x<=8100;x+=4){
   const y=rail(x)
   assert.ok(y>=1.85&&Math.abs(y-rail(x-4))<.141,id+' slope at '+x)
   assert.ok(bed(x,0,0)<y-.5&&bed(x,16,12)===12)
   const eye=id==='coast'?coastalGlide(x):drift(x)
   assert.ok(eye.y>Math.max(0,height(x,-eye.z))+1,id+' free camera at '+x)
  }
 }
})

test('switching away from ground restores the surface and hides train geometry in free mode',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera()
 const tile=new Mesh(new PlaneGeometry(16,36,2,2).rotateX(-Math.PI/2))
 tile.userData.corridor=true
 scene.add(tile)
 const positions=tile.geometry.attributes.position
 const before=positions.array.slice()
 const place=groundRoute(scene,()=>-2)
 const exterior={nose:true}
 let visible,created=0
 const build=()=>{created++;return (_,x,out)=>{visible=!!out}}
 place(camera,0,null,'ground',build)
 assert.equal(created,0)
 assert.ok(positions.getY(4)>1)
 assert.ok(camera.position.y>positions.getY(4)+2)
 place(camera,1,exterior,'ground',build)
 assert.equal(visible,true)
 place(camera,2,exterior,'free',build)
 assert.equal(visible,false)
 assert.deepEqual(positions.array,before)
 place(camera,3,exterior,'high',build)
 assert.equal(visible,true)
 assert.equal(created,1)
})
