import {fleetShells} from './train.js?v=range8'
import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'

// Arc length parameterisation of d=213+(x-3670)^2/1000. Keep the carriages
// equally spaced through the bend. The track enters the hillside at both ends.
function station(s){
 let u=s/620
 for(let n=0;n<4;n++){
  const h=Math.sqrt(1+u*u)
  u-=(250*(u*h+Math.asinh(u))-s)/(500*h)
 }
 return {x:3670+500*u,d:213+250*u*u,angle:Math.atan(u)}
}
const span=38, level=33, bow=76
export function crossing(scene,box,stamp,uniforms){
 const stone=0x9b988b,rim=0xd9d4c3,shadow=0x575853
 const axis=(s,y,w,h,depth,color,offset=0,tilt=0)=>{
  const {x,d,angle}=station(s)
  box(x+Math.sin(angle)*offset,y,d-Math.cos(angle)*offset,w,h,depth,color,tilt,angle)
 }
 for(let s=-span*21;s<=span*21;s+=span){
   if(Math.abs(s)>=bow){
     axis(s,12,4.6,36,7.2,stone)
     axis(s,1,6.4,2.7,9.1,0x75766c)
     axis(s,27.7,6,1.7,10.8,stone)
     axis(s,29,7.1,1.35,11.9,shadow)
     const {x,d}=station(s)
     stamp(x,d,7,30)
   }
   axis(s,37,.24,8,.24,shadow,-5.2)
   axis(s,40,.22,.24,6.6,shadow,-2.7)
   if(s===span*21)break
   for(let j=0;j<4;j++){
    const a=s+(j+.5)*span/4
    axis(a,30.75,10,2.85,10.5,stone)
    axis(a,32.43,10,.69,12.1,rim)
    axis(a,32.91,10,.25,11.77,shadow)
    for(let k of [-1,1])axis(a,33.41,10,.78,.24,rim,k*5.85)
   }
 }
 // Tied arch above the navigation channel, with two ribs and vertical hangers.
 const y=s=>level+34*(1-s*s/(bow*bow))
 for(const sign of [-1,1]){
  for(let s=-bow;s<bow;s+=4){
   const slope=y(s+4)-y(s)
   axis(s+2,(y(s+4)+y(s))*.5,Math.hypot(4,slope)+.22,1.94,1.19,0xe9e2cf,sign*6.2,Math.atan2(slope,4))
   if(s%8===0&&s>-bow)axis(s,(y(s)+level)*.5,.19,y(s)-level,.19,0x69675e,sign*6.2)
   if(sign===1&&s%16===0&&Math.abs(s)<56)axis(s,y(s),.71,.73,12.8,rim)
  }
 }
 const train=new T.Group()
 scene.add(train)
 const shell=fleetShells(uniforms.sky.value,uniforms)
 const black=new T.MeshStandardMaterial({color:0x1e303e,roughness:.24})
 const edging=new T.MeshStandardMaterial({color:0x717575})
 const gasket=new T.MeshStandardMaterial({color:0x383b38})
 const cars=[]
 for(let i=0;i<8;i++){
  const coach=new T.Group()
  function shape(geo,material,x,y,z){
    const m=new T.Mesh(geo,material)
    m.position.set(x,y,z);coach.add(m);return m
  }
  const end=i===0||i===7
  const carriage=shell(end,i===7)
  if(i===0)carriage.rotation.y=Math.PI
  coach.add(carriage)
  if(i<7)shape(new T.BoxGeometry(.49,3.03,2.68),gasket,12.48,2.09,0)
  for(const u of end?[i===0?6:-6]:[-6.64,6.64]){
   shape(new RoundedBoxGeometry(5.61,.28,2.02,2,.12),edging,u,4.03,0)
  }
  if(i===2||i===5){
   const sign=i===2?-1:1
   for(const side of [-1,1]){
    const arm=shape(new T.BoxGeometry(2.74,.087,.16),gasket,1.3*sign,4.85+.37*side,0)
    arm.rotation.z=side*sign*.27
   }
   shape(new T.BoxGeometry(.17,.087,2.17),gasket,2.63*sign,5.61,0)
  }
  shape(new T.BoxGeometry(16.5,.43,2.77),black,0,.32,0)
  for(const u of [-8.45,8.45])shape(new T.BoxGeometry(3.38,.57,2.84),gasket,u,.27,0)
  cars.push(coach);train.add(coach)
 }
 return (x,t)=>{
  train.visible=Math.abs(t-78)<26 && Math.abs(x-3670)<1280
  if(!train.visible)return
  for(let i=0;i<cars.length;i++){
   const s=(78-t)*35+(i-3.5)*25
   const {x,d,angle}=station(s)
   cars[i].visible=Math.abs(s)<810
   cars[i].position.set(x,level+.05,-d)
   cars[i].rotation.y=angle
  }
 }
}
