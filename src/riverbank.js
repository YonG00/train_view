import * as T from './three.module.min.js'
import {randomStream} from './random.js'
import {channel,waterLevel} from './boreal-valley.js?v=ridge14'

// The CPU bed is a sampled height field. Anchor the smallest objects to
// the actual triangles, including the coarser grid across the lower bend.
function bed(height,x,d){
 const step=d<300?5:10
 const a=step*Math.floor(x/step),b=step*Math.floor(d/step)
 const u=(x-a)/step,v=(d-b)/step
 if(u+v<1)return height(a,b)*(1-u-v)+u*height(a+step,b)+v*height(a,b+step)
 return height(a+step,b+step)*(u+v-1)+(1-u)*height(a,b+step)+(1-v)*height(a+step,b)
}

// Small eroded outcrops at the water's edge. The lower faces are wet
// basalt and granite. Settled snow follows the local top of each stone.
export function shoreDetails(scene,height,stamp){
 const rng=randomStream(1093),stone=new T.IcosahedronGeometry(1,1)
 const rock=new T.ShaderMaterial({
  vertexShader:`
   varying vec3 normalAt,point;
   varying float crown;
   void main(){
    float shift=dot(instanceMatrix[3].xz,vec2(8.43,5.83));
    float ragged=sin(dot(position,vec3(6.,7.7,13.3))+shift);
    vec3 local=position*(.975+.092*ragged);
    point=(instanceMatrix*vec4(local,1.)).xyz;
    normalAt=normalize(mat3(instanceMatrix)*normal);
    crown=local.y+.11*ragged;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`,
  fragmentShader:`
   varying vec3 normalAt,point;
   varying float crown;
   void main(){
    float cap=smoothstep(.23,.45,crown+.11*sin(point.z*5.));
    float sun=clamp(.5+.5*dot(sunDir,normalize(normalAt)),0.,1.);
    vec3 slope=mix(vec3(.089,.112,.118),vec3(.316,.298,.27),sun);
    vec3 snow=mix(vec3(.495,.632,.763),vec3(.942,.944,.943),sun);
    gl_FragColor=vec4(mix(slope,snow,cap),1.);
   }`
 })
 const temp=new T.Object3D(),patches=new Map()
 for(const centre of [0,300,600,1200,1500,1800,2100,4800,5100,5400]){
  const rocks=[],shrubs=[]
  for(let i=0;i<6;i++){
   const start=centre+296*rng(),side=rng()>.5?1:-1
   const rocksOnly=rng()>.49
   const count=5+Math.floor(rng()*12)
   for(let j=0;j<count;j++){
    const x=start+31*(rng()-.5)
    const [mid,w]=channel(x),level=waterLevel(x)
    if(w<26)continue
    let lo=mid,hi=mid+side*(w+29)
    if(bed(height,x,lo)>level||bed(height,x,hi)<=level)continue
    for(let m=0;m<9;m++){
     const d=(lo+hi)*.5
     if(bed(height,x,d)>level)hi=d
     else lo=d
    }
    const bush=!rocksOnly&&rng()<.63
    const d=hi+side*(bush?1.5+8*rng():4.5*rng()-1.15)
    const y=bed(height,x,d)
    if(d<11||d>762||y<level-.36)continue
    if(bush){
     if(y>level+.03)shrubs.push([x,y,-d,1.5+2.9*rng(),10+Math.floor(6*rng()),.93+.49*rng(),rng(),.4*(rng()-.5)])
     continue
    }
    const size=.36+1.02*rng()**2
    temp.position.set(x,y-.08*size,-d)
    temp.rotation.set(.13*rng(),rng()*Math.PI,.08*rng())
    temp.scale.set(size*(.82+.63*rng()),size*(.52+.35*rng()),size*.95)
    temp.updateMatrix()
    rocks.push(temp.matrix.clone())
    stamp(x,-d,size*1.8,189)
   }
  }
  const mesh=new T.InstancedMesh(stone,rock,rocks.length)
  rocks.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
  scene.add(mesh)
  patches.set(centre,{shrubs,mesh})
 }
 return {
  at(x){return patches.get(x)?.shrubs||[]},
  update(x,look){
   for(const [start,patch] of patches)
    patch.mesh.visible=look!==-1&&Math.abs(start+150-x)<1060
  }
 }
}
