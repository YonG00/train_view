import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'
import {randomStream} from './random.js'

// The channel bridge has two opposing traffic streams. One instanced draw
// per body style includes the tyres, trim, mirrors and glass.
function body(cargo,paint){
 const xyz=[],normal=[],rgb=[]
 function part(g,c,x,y,z,a=0){
  if(g.index)g=g.toNonIndexed()
  g.rotateZ(a);g.translate(x,y,z)
  const tint=new T.Color(c)
  xyz.push(...g.attributes.position.array)
  normal.push(...g.attributes.normal.array)
  for(let i=0;i<g.attributes.position.count;i++)rgb.push(tint.r,tint.g,tint.b)
 }
 const box=(x,y,z,l,h,w,c,r=0,a=0)=>part(r?new RoundedBoxGeometry(l,h,w,1,r):new T.BoxGeometry(l,h,w),c,x,y,z,a)
 const glass=0x26353c,tyre=0x23252a,trim=0x879292
 const l=cargo?4.28:2.28,w=cargo?1.2:.92
 box(0,.21,0,2*l-.22,.11,w*1.81,tyre)
 if(cargo){
  box(-1.1,2.02,0,6.19,2.43,2.39,0xb6bbb6,.071)
  box(3,1.26,0,2.26,1.36,2.38,paint,.17)
  box(3,2.17,0,2.11,.74,2.27,glass,.081)
  box(2.85,2.68,0,2.08,.49,2.36,paint,.139)
  for(let j=0;j<12;j++)box(-4+j*.52,2.05,0,.042,2.27,2.43,trim)
 }else{
  box(0,.657,0,4.55,.76,1.84,paint,.203)
  box(-.19,1.16,0,2.59,.66,1.62,glass,.21)
  box(-.25,1.49,0,2.04,.107,1.51,paint,.052)
  box(1.05,1.21,0,.96,.132,1.51,glass,.05,-.61)
  box(-1.47,1.21,0,.84,.132,1.45,glass,.043,.66)
  box(-.27,1.2,0,.096,.56,1.63,tyre)
  box(2.244,.57,0,.076,.27,.92,tyre)
 }
 for(const s of [-1,1]){
  box(l-.032,cargo?1.06:.74,s*w*.69,.084,.174,.385,0xfff7c8)
  box(-l+.043,.74,s*w*.69,.093,.219,.366,0xb6311b)
  box(cargo?3.77:.86,cargo?1.99:1.12,s*w,.26,.128,.245,paint,.059)
  for(const x of cargo?[-3.13,-2.12,3.12]:[-1.49,1.47]){
   const r=cargo?.478:.335
   for(const [size,offset,c] of [[r,w-.13,tyre],[r*.63,w-.103,trim]]){
    part(new T.CylinderGeometry(size,size,.278,12).rotateX(Math.PI/2),c,x,r,offset*s)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,a] of [['position',xyz],['normal',normal],['color',rgb]])g.setAttribute(name,new T.Float32BufferAttribute(a,3))
 return g
}

export function bridgeTraffic(scene,deck){
 const rand=randomStream(6692),frame=new T.Object3D()
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.12})
 const types=[0xe2e0d6,0x475260,0x9ba5ab,0x2a3540,0x9f4737].map((paint,i)=>{
  const mesh=new T.InstancedMesh(body(i===4,paint),material,12)
  mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
 })
 const drivers=Array.from({length:40},(_,i)=>({
  mesh:types[i%5],offset:i*62+27*rand(),sign:i%2?1:-1
 }))
 return t=>{
  for(const m of types)m.count=0
  if(t>14&&t<140)for(const {mesh,offset,sign} of drivers){
   const x=2460+((offset+sign*19*t+4960)%2480)
   if(x<2466||x>4704)continue
   const g=.00048*(x-3660),y=deck(x)+2.98
   frame.position.set(x,y,-356-.00024*(x-3660)**2+sign*3.14)
   frame.rotation.set(0,Math.atan(g)+(sign<0?Math.PI:0),sign*Math.atan((deck(x+1)-deck(x-1))*.5),'YXZ')
   frame.updateMatrix()
   mesh.setMatrixAt(mesh.count++,frame.matrix)
  }
  for(const m of types){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
 }
}
