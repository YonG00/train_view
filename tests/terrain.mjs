import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../src/three.module.min.js'
import {exteriorFrame} from '../src/framing.js'
import {headlands} from '../src/headlands.js'
import {coastSlope,valleySlope} from '../src/inland.js'
import {shoreHeight} from '../src/coast.js'

const relief=await readFile(new URL('../assets/coast/nanao.bin',import.meta.url))

test('the train remains inside the frame at both extremes of lift through a full orbit',()=>{
 const cam=new T.PerspectiveCamera(),point=new T.Vector3()
 for(const aspect of [.46,1,1.86,2.5])for(const lift of [-.11,.073,.27]){
  for(let i=0;i<=360;i++){
   const angle=i*Math.PI/180
   const {cx,cz,h,fov,pitch,yaw}=exteriorFrame({angle,lift,zoom:1,offset:{x:0,y:0}},aspect)
   if(i===180)assert.ok(cz<0)
   if(i===0)assert.ok(cz>0)
   if(i===90||i===270)assert.ok(Math.abs(cz)<.01)
   cam.position.set(cx,h,cz)
   cam.rotation.set(pitch,yaw,0,'YXZ')
   cam.aspect=aspect;cam.fov=fov*360/Math.PI
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   for(const s of [-1,1])for(const f of [-1,1]){
    for(const [x,y,z] of [[101.5,-1,.05],[99,-2,1.35],[94,1.91,1.68]]){
     point.set(s*x,y,f*z).project(cam)
     assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1&&point.z<1&&point.z>0)
    }
   }
  }
 }
})

test('inland terrain joins the existing bank and leaves the sea channel open',()=>{
 const coast=coastSlope(relief,shoreHeight)
 const land=(x,d)=>.00032*x+.009*d
 const valley=valleySlope(land,()=>127)
 for(let x=-3000;x<=12000;x+=25){
  assert.equal(coast(x,0),shoreHeight(x,0))
  assert.equal(valley(x,0),land(x,0))
  assert.ok(coast(x,220)>0)
  for(const z of [10,130,380,650,1450,2310,3930,7620])assert.ok(Number.isFinite(coast(x,z)))
 }
 assert.ok(coast(3610,25)<0)
 assert.ok(coast(3610,225)>0)
 assert.ok(coast(235,20)>0)
 assert.equal(valley(8100,4000),127)
})

test('the harbour has separate foreground and background relief, with the channel and sand bay clear',()=>{
 const peaks=new Map()
 const {crest,shoreline}=headlands(relief,(width,depth,coords)=>{
  for(let i=0;i<=width;i++)for(let j=0;j<=depth;j++){
   const [x,y,z,sun]=coords(i/width,j/depth)
   if(y<=0)continue
   assert.ok(sun>=0&&sun<=1)
   if(x>3000&&x<3750||x>6650)assert.fail('headland in open water')
   if(x<4600||x>6100)continue
   const band=z> -1500?'near':'far'
   peaks.set(band,Math.max(peaks.get(band)||0,y))
  }
 })
 assert.ok(peaks.get('near')>50&&peaks.get('far')>200)
 assert.ok(shoreline.length>50)
 for(let i=0;i<9;i++)assert.ok(crest(1340+i*143)[2]>0)
})

test('valley tiles end at one continuous line across near and far terrain bands',async()=>{
 const {ground}=await import('../src/lands.js')
 const scene=new T.Scene(),material=new T.MeshBasicMaterial()
 const draw=ground(scene,material,(_,d)=>Math.abs(d)*.1)
 for(const x of [0,1147,3666,5011,8100]){
  draw(x,0,12000)
  const limits=new Map()
  for(const {visible,geometry} of scene.children){
   if(!visible)continue
   const p=geometry.attributes.position
   const band=(p.getZ(0)+p.getZ(p.count-1))/2
   const [lo,hi]=limits.get(band)||[Infinity,-Infinity]
   limits.set(band,[Math.min(lo,p.getX(0)),Math.max(hi,p.getX(p.count-1))])
  }
  assert.equal(limits.size,12)
  const common=limits.values().next().value
  for(const range of limits.values())assert.deepEqual(range,common)
  assert.ok(x-common[0]>5580+120&&common[1]-x>5580+120)
 }
 scene.children.forEach(o=>o.geometry.dispose())
 material.dispose()
})
