import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../src/three.module.min.js'
import {splitBanks} from '../src/river-mesh.js'

// A triangle straddles the water. Land and water must partition its area
// exactly, without cracks, reversed triangles or a second surface below it.
function triangle(levels){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,levels[0],0,5,levels[1],0,0,levels[2],5],3))
 g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3))
 g.setAttribute('basin',new T.Float32BufferAttribute([.1,.4,.6],1))
 g.setIndex([0,1,2])
 return g
}
function inspect(g,isWater){
 const p=g.attributes.position,t=g.index.array,seam=new Set()
 let area=0
 for(let i=0;i<t.length;i+=3){
  const [a,b,c]=t.slice(i,i+3)
  const cross=(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))
  assert.ok(cross>0)
  area+=cross/2
 }
 for(const v of t){
  assert.ok(p.getY(v)>=0)
  if(isWater){
   assert.equal(p.getY(v),0)
   assert.ok(g.attributes.depthMetres.getX(v)>=0)
   if(g.attributes.depthMetres.getX(v)!==0)continue
  }else if(p.getY(v)!==0)continue
  seam.add([p.getX(v),p.getY(v),p.getZ(v)].join('/'))
 }
 return {area,seam}
}
test('clipped shore has matching Float32 coordinates and conserves projected area',()=>{
 for(const y1 of [-1.72,0,1.1])for(const y2 of [-2,0,.27])for(const y3 of [-.23,0,2.7]){
  const terrain=triangle([y1,y2,y3])
  const river=splitBanks(terrain,()=>0)
  const bank=inspect(terrain,false)
  if(!river){
   assert.ok(Math.min(y1,y2,y3)>=0)
   assert.equal(bank.area,12.5)
   continue
  }
  const wet=inspect(river,true)
  assert.ok(Math.abs(wet.area+bank.area-12.5)<.000002)
  if(wet.area&&bank.area)assert.deepEqual(wet.seam,bank.seam)
 }
})
test('a cut shared by adjacent triangles uses one vertex on each side',()=>{
 const g=triangle([-2,1,-1])
 g.setAttribute('position',new T.Float32BufferAttribute([0,-2,0,5,1,0,0,-1,5,5,1,5],3))
 g.setAttribute('normal',new T.Float32BufferAttribute(Array(4).fill([0,1,0]).flat(),3))
 g.setAttribute('basin',new T.Float32BufferAttribute([0,1,0,1],1))
 g.setIndex([0,1,2,2,1,3])
 const stream=splitBanks(g,()=>0)
 const dry=inspect(g,false),wet=inspect(stream,true)
 assert.ok(Math.abs(dry.area+wet.area-25)<.000002)
 assert.deepEqual(dry.seam,wet.seam)
 assert.equal(dry.seam.size,3)
 assert.equal(stream.attributes.position.count,5)
 assert.equal(g.attributes.position.count,7)
})
