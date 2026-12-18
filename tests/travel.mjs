import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Mesh,PlaneGeometry,PerspectiveCamera} from '../src/three.module.min.js'
import {profile} from '../src/atlas.js'
import {shoreHeight,coastalGlide} from '../src/coast.js'
import {canopyHeight} from '../src/sightlines.js'
import {groundCover} from '../src/ground-cover.js'
import {alignment,groundRoute} from '../src/ground-route.js'
import {featured,journeys} from '../src/stations.js'
import {speedRange,speedFor,rideFor,surprise,nextWeather} from '../src/itinerary.js'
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
 assert.deepEqual(speedRange,{min:.25,max:2,step:.05})
 const speeds=Array.from({length:36},(_,i)=>(i+5)/20)
 assert.equal(speedFor('1.351'),1.35)
 assert.equal(speedFor('0.79'),.8)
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

test('the two folded range controls have separate triggers and share speed limits',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
 const transport=html.slice(html.indexOf('<div id="transport"'),html.indexOf('<main>'))
 assert.ok(html.indexOf('</header>')<html.indexOf('<div id="transport"'))
 assert.match(transport,/id="transport"[^>]* hidden>/)
 for(const [id,target] of [['seek','scrub'],['speed','pace']]){
  assert.match(html,new RegExp('id="'+id+'Toggle"[^>]*aria-expanded="false" aria-controls="'+target+'"'))
  assert.ok(html.includes('<label id="'+target+'" hidden>'))
  assert.match(transport,new RegExp('<input id="'+id+'"[^>]*type="range"'))
  assert.equal(html.split('id="'+id+'"').length,2)
 }
 const speed=transport.match(/<input id="speed"[^>]+>/)[0]
 for(const [name,value] of Object.entries(speedRange))assert.ok(speed.includes(name+'="'+value+'"'))
 assert.doesNotMatch(html,/speedChoice|id="speeds"/)
})

test('the low viewing corridor leaves gaps at the bridge and retains the distant forest',()=>{
 for(const id of ['east','forest','tianshan','coast']){
  for(let x=0;x<8100;x+=47){
   assert.equal(canopyHeight(id,x,18,12),0)
   assert.equal(canopyHeight(id,x,260,12),12)
   if(id==='coast')assert.ok(canopyHeight(id,x,45,6)<3)
  }
 }
 for(let x=668;x<=748;x+=4)for(let d=10;d<85;d+=3){
  assert.ok(canopyHeight('east',x,d,12)<4.6)
 }
})

test('near grass roots follow the surface and return to the same place after a seek',()=>{
 const scene=new Scene(),slope=(x,d)=>5+x*.003+d*.017
 const path=alignment(slope)
 const show=groundCover(scene,{clock:{value:0}},'east')
 show(65,path,'free')
 const samples=()=>{
  const geometry=scene.children[1].geometry
  return geometry.attributes.clump.array.slice(0,4*geometry.instanceCount)
 }
 const roots=samples()
 assert.ok(roots.length>1500)
 for(let i=0;i<roots.length;i+=4){
  const [x,y,z]=roots.subarray(i,i+3)
  assert.ok(Math.abs(slope(x,-z)-y)<.001)
 }
 show(7265,path,'ground')
 show(65,path,'free')
 assert.deepEqual(samples(),roots)
 show(65,path,'high')
 assert.ok(scene.children.every(mesh=>!mesh.visible))
})
