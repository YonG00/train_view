import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../src/three.module.min.js'
import {glassFillsView} from '../src/ride.js'
import {dataFile} from '../src/landscape-data.js'

test('all nine arch centres sit over water, with dry approaches',async()=>{
 const grid=await readFile(new URL('../assets/east/valley.bin',import.meta.url))
 const height=t=>{
  const col=Math.round((3666+Math.cos(1.035)*t)/5)
  const row=Math.round((112+Math.sin(1.035)*t)/5)
  return grid.readInt16LE((3001*row+col)*4)/10
 }
 assert.ok(height(-12.5)>0)
 for(let i=0;i<9;i++)assert.ok(height(25*i+12.5)<-.5,'arch '+(i+1))
 assert.ok(height(237.5)>0)
})

test('packed terrain and foliage are exact copies of the deployable binaries',async()=>{
 for(const [name,size] of [['east/valley',3001*381*4],['east/horizon',1351*341*4],
   ['wood/canopy',1024*1024*4],['coast/nanao',768*337*2]]){
  const raw=await readFile(new URL('../assets/'+name+'.bin',import.meta.url))
  assert.equal(raw.length,size)
  const packed=await readFile(new URL('../assets/'+name+'.bin.gz',import.meta.url))
  assert.ok(packed.length<raw.length)
  assert.ok(gunzipSync(packed).equals(raw))
 }
})

test('static hosts may decode gzip, serve it unchanged or only have raw data',async()=>{
 const original=globalThis.fetch
 const raw=await readFile(new URL('../assets/coast/nanao.bin',import.meta.url))
 const packed=await readFile(new URL('../assets/coast/nanao.bin.gz',import.meta.url))
 try{
  for(const response of [packed,raw,Buffer.from('bad')]){
   const urls=[]
   globalThis.fetch=async url=>{
    urls.push(String(url))
    return new Response(String(url).includes('.gz')?response:raw)
   }
   const data=await dataFile('coast/nanao.bin',raw.length)
   assert.ok(Buffer.from(data).equals(raw))
   assert.equal(urls.length,response.length===3?2:1)
  }
 }finally{globalThis.fetch=original}
})

test('skip the cabin only when the entire frustum fits through the near pane',()=>{
 const eye=new T.PerspectiveCamera(62,1.78,.01,24)
 eye.position.y=.137
 function through(yaw,pitch,zoom){
  eye.rotation.set(pitch,yaw,0,'YXZ')
  eye.zoom=zoom;eye.updateProjectionMatrix();eye.updateMatrixWorld()
  return glassFillsView(eye)
 }
 assert.equal(through(0,-.056,4),true)
 assert.equal(through(.016,-.056,1),false)
 assert.equal(through(0,.37,4),false)
 assert.equal(through(-2.45,.11,4),false)
 assert.equal(through(0,-.83,4),false)
 assert.equal(through(-.754,-.153,1),false)
})
