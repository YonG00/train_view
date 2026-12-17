import * as T from './three.module.min.js'
import {banks} from './atlas.js?v=window17'
import {randomStream} from './random.js'

// Sun awnings, lashings and raised bamboo bows share one draw per raft.
export function rafts(scene){
 const timber=new T.BoxGeometry(),wood=new T.MeshLambertMaterial()
 const matrix=new T.Object3D(),rand=randomStream(492)
 const launches=[]
 for(const [origin,lane] of [[102,.085],[227,.42],[838,.5],[1680,.31],[2010,.7],
  [3127,.45],[4148,.61],[4785,.16],[5004,.24],[5146,.27],[5860,.6],[7080,.28],[7780,.4]]){
  const parts=[]
  function plank(x,y,z,l,h,w,color,angle=0){
   matrix.position.set(x,y,z);matrix.rotation.set(0,0,angle)
   matrix.scale.set(l,h,w);matrix.updateMatrix()
   parts.push([matrix.matrix.clone(),new T.Color(color)])
  }
  for(let i=-6;i<=6;i++){
   const z=i*.169,c=rand()<.4?0xb29154:0x927342
   plank(0,.114,z,8.62,.187,.156,c)
   plank(4.98,.256,z,1.43,.17,.154,c,.21)
   plank(-4.67,.152,z,.82,.171,.154,c,-.1)
  }
  for(const x of [-4.12,-3,0,2,4,5])plank(x,x===5?.32:.18,0,.14,.16,2.21,0x503c29)
  const top=rand()>.43?0x9a3f22:0x33483b
  for(const z of [-.95,.95]){
   for(const x of [-3,-.42,2.16])plank(x,1.02,z,.063,1.97,.063,0x34281a)
   plank(-.42,.69,z,5.5,.068,.061,0x63391d)
   plank(-.42,1.91,z,5.81,.21,.053,top)
  }
  for(let i=-6;i<=6;i++)plank(-.42,2.24-.008*i*i,i*.177,5.81,.086,.19,top)
  for(const x of [-1.8,0,1.5]){
   plank(x,.575,0,.52,.17,1.64,0x85502e)
   plank(x-.24,.703,0,.127,.59,1.63,0x4c3221)
  }
  plank(-3.9,.57,0,.77,.51,.46,0x272a2c)
  plank(-4.92,.23,0,2.02,.074,.066,0x3a3830,.26)
  const boat=new T.InstancedMesh(timber,wood,parts.length)
  parts.forEach(([m,c],i)=>{boat.setMatrixAt(i,m);boat.setColorAt(i,c)})
  scene.add(boat)
  launches.push({boat,origin,lane,speed:.81+rand()*.61})
 }
 return (t,trainX)=>{
  for(const {boat,origin,lane,speed} of launches){
   if(!(boat.visible=Math.abs(origin-trainX)<1280))continue
   const x=origin+t*speed
   const path=u=>{const [a,b]=banks(u);return a+lane*(b-a)}
   boat.position.set(x,.047*Math.sin(1.7*t+origin),-path(x))
   boat.rotation.set(.026*Math.cos(.97*t+origin),Math.atan((path(x+6)-path(x-6))/12),.013*Math.sin(t+origin))
  }
 }
}

// Whitewashed riverside houses sit on the low terraces behind the bamboos.
export function hamlets(scene,height,stamp){
 const rng=randomStream(1645),block=new T.BoxGeometry(),mat=new T.MeshLambertMaterial()
 const frame=new T.Object3D(),lampPoints=[]
 for(const centre of [704,2450,4980,6660,7140]){
  const parts=[]
  function place(x,y,d,w,h,l,c,a=0){
   frame.position.set(x,y,-d);frame.rotation.x=a
   frame.scale.set(w,h,l);frame.updateMatrix()
   parts.push([frame.matrix.clone(),new T.Color(c)])
  }
  const bank=banks(centre)[1]
  for(let row=0;row<3;row++)for(let i=-6;i<=6;i++){
   if(rng()<.18)continue
   const x=centre+i*15+5*rng(),d=bank+35+20*row+rng()*3
   const y=height(x,d)
   if(y<3||y>12||d<banks(x)[1]+14||Math.abs(height(x-6,d-4)-y)>3)continue
   const w=8+4.3*rng(),walls=[0xc7bda4,0xb3a997,0xddd7c3,0xd9d5ca]
   const h=6.4+3*(rng()>.52?1:0)
   const tile=rng()>.18?0x424548:0x664536
   stamp(x-2,-d+3,w,172)
   place(x,y+h*.5-1,d,w,h+2,8,walls[Math.floor(4*rng())])
   for(const side of [-1,1]){
    place(x,y+h+.75,d+side*2.24,w+1.2,.36,5.04,tile,side*.36)
    place(x+side*(w*.5-.18),y+h+.39,d,.38,1.4,7.32,0xbfb7a4)
   }
   place(x,y+h+1.73,d,w+1.43,.38,.43,tile)
   for(let floor=0;floor<h-1;floor+=3){
    for(const f of [-.33,0,.33])place(x+f*w,y+1.7+floor,d-4.08,1.47,1.83,.23,0x343436)
    place(x,y+2.83+floor,d-4.22,w+.47,.22,.82,tile)
   }
   if(rng()<.36)lampPoints.push([x,y+h-1.95,4.35-d,1.32])
  }
  const g=new T.InstancedMesh(block,mat,parts.length)
  parts.forEach(([m,c],i)=>{g.setMatrixAt(i,m);g.setColorAt(i,c)})
  scene.add(g)
 }
 return lampPoints
}
