import {chimneySmoke} from './winter-village.js?v=window17'
import * as T from './three.module.min.js'
import {lamps} from './climate.js?v=pass16'

// Sheltered winter pastures below the spruce belt. The track-facing
// doorways, projecting roof and dark retaining bands share a single profile.
const camps=[
 [[1632,128,1.04,.35],[1654,143,.96,-.22],[1674,135,1.07,-.39],[1706,148,.91,.37]],
 [[3384,130,.95,.31],[3406,119,1.08,.17],[3431,114,.94,-.53]],
 [[7394,143,1.05,.29],[7424,133,.94,-.24]]
]
export function homestead(x,d){
 return camps.some(cluster=>Math.abs(cluster[1][0]-x)<85&&d>98&&d<178)
}
export function winterCamps(scene,height,uniforms,stamp){
 const rings=[[-2,4.31,0x69523e],[.27,4.31,0x644738],[.36,4.31,0xccbfa5],
  [.71,4.31,0xe0d3c0],[.73,4.33,0x77372c],[.85,4.33,0x6c3a31],[.87,4.31,0xe4d8bf],
  [1.96,4.32,0xefe5d2],[2,4.35,0x843832],[2.17,4.36,0x653022],[2.2,4.44,0xcac2b3],
  [2.31,4.51,0xb3a794],[2.36,4.54,0xebf1fa],[2.56,4.37,0xe4edf5],[2.74,4.1,0xcdd9e3],
  [3.66,2.16,0xe6e7e9],[4.06,1.19,0xedf3fc],[4.11,1.12,0x80513b],[4.13,0,0x453731]]
 const felt=new T.LatheGeometry(rings.map(([y,r])=>new T.Vector2(r,y)),44)
 const colors=[]
 for(let i=0;i<felt.attributes.position.count;i++){
  const c=new T.Color(rings[i%rings.length][2]).multiplyScalar(.971+.037*Math.sin(Math.floor(i/rings.length)*1.83))
  colors.push(c.r,c.g,c.b)
 }
 felt.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const shell=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const wood=new T.MeshLambertMaterial(),lampPoints=[],chimneys=[]
 const unit=new T.BoxGeometry(),post=new T.Object3D()
 for(const cluster of camps){
  const details=[]
  function piece(x,y,z,w,h,d,c,yaw=0,tilt=0){
   post.position.set(x,y,z);post.scale.set(w,h,d)
   post.rotation.set(0,yaw,tilt,'YXZ');post.updateMatrix()
   details.push([post.matrix.clone(),new T.Color(c)])
  }
  const huts=new T.InstancedMesh(felt,shell,cluster.length)
  cluster.forEach(([x,d,s,a],i)=>{
   const y=height(x,d),f=Math.sin(a),g=Math.cos(a)
   post.position.set(x,y,-d);post.rotation.set(0,a,0);post.scale.setScalar(s);post.updateMatrix()
   huts.setMatrixAt(i,post.matrix)
   function door(u,v,w,h,c){
    piece(x+s*(4.32*f+u*g),y+s*v,-d+s*(4.32*g-u*f),s*w,s*h,.12,c,a)
   }
   door(0,.92,1.36,2.34,0x422817)
   for(const side of [-1,1])door(.68*side,1.02,.13,2.08,0x9f452c)
   door(0,2.1,1.61,.16,0x9e4325)
   piece(x+.65,y+4.38*s,-d-.7,.19,1.86,.19,0x352e2d)
   piece(x+.65,y+5.32*s,-d-.7,.33,.1,.33,0x58463f)
   if(i!==0)chimneys.push([x+.65,y+5.34*s,-d-.7])
   lampPoints.push([x+s*4.52*f,y+1.31*s,-d+s*4.52*g,1.5])
   stamp(x,-d,5.92,239);stamp(x-3.61,-d+1.3,5.25,201)
   stamp(x-7.4,-d+2.3,4.61,163)
  })
  scene.add(huts)
  const cx=cluster[1][0],cd=Math.min(...cluster.map(([,d])=>d))-12
  let last
  for(let i=-13;i<=13;i++){
   const x=cx+i*2.42,d=cd+.037*i*i+1.3*Math.sin(i*.27)
   const y=height(x,d)
   if(Math.abs(i)<2||y<1.8){last=null;continue}
   piece(x,y+.61,-d,.15,1.88,.15,0x79543a,.1,.065*Math.sin(i*7))
   if(last){
    const [u,v,b]=last
    const len=Math.hypot(x-u,d-b),pitch=Math.atan2(y-v,len)
    for(const h of [.45,1.13])piece((x+u)/2,(y+v)/2+h,-(d+b)/2,len/Math.cos(pitch)+.07,.126,.09,0x785d48,Math.atan2(d-b,x-u),pitch)
   }
   last=[x,y,d]
  }
  const woodwork=new T.InstancedMesh(unit,wood,details.length)
  details.forEach(([m,c],i)=>{woodwork.setMatrixAt(i,m);woodwork.setColorAt(i,c)})
  scene.add(woodwork)
 }
 lamps(scene,uniforms,lampPoints)
 chimneySmoke(scene,uniforms,chimneys)
}
