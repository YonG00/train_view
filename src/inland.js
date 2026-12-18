import {canopyHeight} from './sightlines.js'
import * as T from './three.module.min.js'
import {randomStream} from './random.js'
import {crowns,visibility} from './forest.js?v=pass16'
import {groundVertex,landCode} from './gorge-shaders.js?v=pass16'
import {blocks} from './river-life.js?v=snow12'
import {towns} from './town.js?v=land5'

const {smoothstep,lerp:mix}=T.MathUtils

// Positive z is the inland side. Sample a separate transect, joining the
// existing roadbed at z=0. Keep the bridge crossing open on both sides.
export function coastSlope(relief,shoreHeight){
 const at=(i,j)=>relief[2*(j*768+i)]
 function ridge(i,j){
  const a=Math.floor(i),b=Math.floor(j)
  return mix(mix(at(a,b),at(a+1,b),i-a),mix(at(a,b+1),at(a+1,b+1),i-a),j-b)
 }
 return (x,z)=>{
  if(z<42)return shoreHeight(x,-z)
  const edge=z<198?shoreHeight(x,-z):4
  const terrace=5+.68*Math.cos(x*.021+z*.013)+.86*Math.sin(.038*z-.009*x)
  const flat=mix(edge,terrace,smoothstep(z,42,198)*smoothstep(edge,1,4))
  const i=425+(x-4050)/24
  const j=35+z/11+15*Math.sin(.0021*x)
  const near=z>380&&z<3270?ridge(i,Math.min(322,j))*.77:0
  const far=z>1900?ridge(405-(x-4050)/28,Math.min(306,45+z/32))*1.47:0
  return flat+near*smoothstep(z,380,665)*(1-smoothstep(z,2150,3270))
    +far*smoothstep(z,1900,3680)
 }
}

export function valleySlope(land,horizon){
 return (x,z)=>{
  if(z<15)return land(x,-z)
  const along=8300-.79*x
  if(z>=1980)return horizon(along,z)
  const near=land(along,.94*z)
  if(z>=1790)return mix(near,horizon(along,z),smoothstep(z,1790,1980))
  if(z>=177)return near
  const plain=3.54+.38*Math.cos(.019*x+.041*z)
  const bank=mix(land(x,-Math.min(z,35)),plain,smoothstep(z,15,56))
  return mix(bank,near,smoothstep(z,68,177))
 }
}

// A single height function drives the mesh, planting and building foundations.
// Subdivide each band separately. At a change of resolution the last fine
// row follows the exact straight edges of the first coarse row.
function fields(scene,uniforms,height,coastal){
 const defines={EAST:1,INLAND:1}
 if(coastal)defines.COAST=1
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:groundVertex,fragmentShader:landCode,defines})
 const tiles=[]
 // Start, end, spacing along the railway, spacing across the railway.
 const bands=[[0,220,5,5],[220,650,10,10],[650,1490,10,15],
  [1490,2490,20,20],[2490,3490,20,40],[3490,7620,20,70]]
 // Use the same material across the entire beach, including beneath the
 // viaduct. Its seaward half stays visible in the near window pass.
 if(coastal)bands.unshift([-200,0,5,4])
 for(let x0=-3000;x0<12000;x0+=500){
  for(const [i,[start,end,dx,dz]] of bands.entries()){
   const nx=500/dx,nz=(end-start)/dz
   const geometry=new T.PlaneGeometry(1,1,nx,nz)
   geometry.deleteAttribute('uv')
   const {position,normal}=geometry.attributes
   const exposure=new T.BufferAttribute(new Uint8Array(position.count*2),2,true)
   geometry.setAttribute('exposure',exposure)
   const next=bands[i+1]?.[2]??dx
   for(let k=0;k<position.count;k++){
    const x=x0+k%(nx+1)*dx,z=start+Math.floor(k/(nx+1))*dz
    let y=height(x,z)
    if(z===end&&next>dx){
     const a=Math.floor(x/next)*next
     y=mix(height(a,z),height(a+next,z),(x-a)/next)
    }
    position.setXYZ(k,x,y,z)
   }
   for(let k=0;k<position.count;k++){
    const x=position.getX(k),z=position.getZ(k)
    const sx=((k%(nx+1)===nx?height(x+dx,z):position.getY(k+1))-
      (k%(nx+1)===0?height(x-dx,z):position.getY(k-1)))/(2*dx)
    const sz=((z===end?height(x,z+dz):position.getY(k+nx+1))-
      (z===start?height(x,z-dz):position.getY(k-nx-1)))/(2*dz)
    normal.setXYZ(k,-sx,1,-sz)
    exposure.array[k*2]=Math.round(255-144*smoothstep(.76*sx-.58*sz,.17,.64))
    exposure.array[k*2+1]=255
   }
   geometry.computeBoundingSphere()
   const mesh=new T.Mesh(geometry,material)
   mesh.userData.corridor=start<=0
   if(start<0)scene.parent.add(mesh)
   else {scene.add(mesh);tiles.push(mesh)}
  }
 }
 return visibility(tiles,uniforms,6600)
}

// Bake contact shadows once in world metres, independent of camera position.
function shadeMap(){
 const width=4096,depth=384,data=new Uint8Array(width*depth)
 const map=new T.DataTexture(data,width,depth,T.RedFormat)
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 function stamp(x,z,r,strength){
  const u=(x+1070)*.4,v=z*.5
  const a=.4*r,b=.5*r
  for(let j=Math.max(0,Math.floor(v-b));j<Math.min(depth,v+b);j++)
   for(let i=Math.max(0,Math.floor(u-a));i<Math.min(width,u+a);i++){
    const w=1-((i+.5-u)/a)**2-((j+.5-v)/b)**2
    if(w>0)data[j*width+i]=Math.max(data[j*width+i],strength*Math.min(1,w*1.6))
   }
 }
 return {map,stamp}
}

export function inland(parent,uniforms,height,windows,coastal=false){
 const scene=new T.Group()
 parent.add(scene)
 const {map,stamp}=shadeMap()
 const ground=fields(scene,{...uniforms,shadows:{value:map}},height,coastal)
 const {box,finish}=blocks(scene,uniforms.grain)
 const stand=crowns(uniforms,coastal),rand=randomStream(coastal?12018:88104)
 const tiles=[],lots=new Map(),lights=[]
 // Lots in the village builder face positive z. Rotate each district by
 // half a turn so balconies and their lights look out towards the railway.
 const districts=coastal?[[100,310,8,2],[595,186,12,2],[1180,298,9,2],
  [1890,245,7,3],[2640,153,11,2],[2850,237,8,2],[3700,356,12,3],
  [4400,290,17,3],[5000,297,9,2],[5730,193,8,3],[6530,274,10,2],
  [7200,163,8,1],[7900,244,14,3],[8210,175,8,2]]:
  [[155,247,9,2],[925,161,9,2],[1220,367,14,3],[2030,279,16,2],
   [2640,108,9,2],[3530,302,11,3],[4020,233,15,2],[4740,374,9,2],
   [5240,246,8,3],[6280,185,10,3],[6990,293,15,3],[7610,155,8,2],[8120,317,11,3]]
 towns((x,d)=>height(8100-x,d),
  (x,y,d,w,h,l,c,tilt,az)=>box(8100-x,y,-d,w,h,l,c,tilt,Math.PI+az),
  (u,z,w,h)=>{
   const x=8100-u,cell=Math.floor(x/32)
   if(!lots.has(cell))lots.set(cell,[])
   lots.get(cell).push([x,z])
   stamp(x,z,w,242);stamp(x-h*.6,z+h*.5,w,193)
  },lights,districts)
 for(const [x,y,z,size] of lights)windows.push([8100-x,y,-z,size])
 const villages=finish()
 function occupied(x,z){
  const cell=Math.floor(x/32)
  for(let j=cell-1;j<=cell+1;j++)
   if(lots.get(j)?.some(([a,b])=>Math.abs(x-a)<8&&Math.abs(z-b)<8))return true
  return false
 }
 for(let x0=-1200;x0<9450;x0+=300)for(const [z0,end,gap] of [[10,75,3.4],[75,375,6],[375,735,8],[735,1395,11]]){
  const roots=[],growth=[],climate=[]
  for(let i=x0;i<x0+300;i+=gap)for(let j=z0;j<end;j+=gap){
   const x=i+gap*rand(),z=j+gap*rand()
   const y=height(x,z)
   if(y<(coastal?3.5:1.5))continue
   const lane=Math.abs(z-82-25*Math.sin(.008*x)-14*Math.sin(.014*x-.6))
   if(lane<3.6||z<460&&occupied(x,z))continue
   const grove=Math.sin(x*.037+z*.061)+.66*Math.cos(z*.076-x*.082)+.73*Math.sin(.011*x-.043*z)
   const hills=smoothstep(y,7,27)
   const cover=(z<46?.49:lane<8?.56:.085)+.58*hills+.36*grove
   if(rand()>cover)continue
   const mature=(4+rand()*7.2)*(z<75?.87:z<375?1.08:1.63)*(.83+.34*hills)
   const size=canopyHeight('inland',x,-z,mature)
   if(!size)continue
   const dx=(height(x+4,z)-height(x-4,z))/8,dz=(height(x,z+4)-height(x,z-4))/8
   roots.push(x,y,z,size)
   growth.push(Math.floor(rand()*16),.96+rand()*.66,dx,dz)
   climate.push(.96-.57*smoothstep(dx-dz,.21,.73),rand())
   if(z<740){
    stamp(x,z,size*.71,205)
    stamp(x-.56*size,z+.43*size,size*.72,166)
   }
  }
  if(!roots.length)continue
  const mesh=stand(roots,growth,climate)
  tiles.push(mesh);scene.add(mesh)
 }
 const trees=visibility(tiles,uniforms,2050)
 return (x,visible)=>{
  scene.visible=visible
  if(visible){ground(x);villages(x);trees(x)}
 }
}
