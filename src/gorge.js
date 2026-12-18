import {groundCover} from './ground-cover.js'
import {wayside} from './wayside.js?v=window17'
import {localHorizon} from './horizon.js?v=range8'
import {inland,valleySlope} from './inland.js?v=pass16'
import * as T from './three.module.min.js'
import {daylight,dataFile} from './landscape-data.js'
import {skyCode} from './sky.js?v=pass16'
import {atmosphere,lamps,skyLighting} from './climate.js?v=pass16'
import {groundVertex,basicVertex,landCode,riverCode} from './gorge-shaders.js?v=pass16'
import {randomStream} from './random.js'
import {woodlandData,woodland} from './forest.js?v=pass16'
import {groundRoute} from './ground-route.js'
import {outsideTrain} from './train.js?v=snow12'
import {riverLife} from './river-life.js?v=snow12'

async function readGrid(folder,name,x0,d0,step,nx,nd){
 const file=folder+'/'+name+'.bin'
 const raw=folder==='east'?await dataFile(file,4*nx*nd):await (await fetch('assets/'+file)).arrayBuffer()
 if(raw.byteLength!==4*nx*nd)throw Error('地形数据不完整')
 const heights=new Int16Array(raw),values=new Uint8Array(raw)
 function index(x,d){
   return Math.min(nx-1,Math.max(0,x))+Math.min(nd-1,Math.max(0,d))*nx
 }
 const at=(x,d)=>heights[2*index(x,d)]*.1
 function sample(x,d){
   const u=(x-x0)/step,v=(d-d0)/step
   const a=Math.floor(u),b=Math.floor(v),i=u-a,j=v-b
   return (at(a,b)*(1-i)+at(a+1,b)*i)*(1-j)+(at(a,b+1)*(1-i)+at(a+1,b+1)*i)*j
 }
 function mesh(scene,material){
  // Fixed tile borders keep the surface watertight. Neighbour samples give
  // identical lighting at the shared vertices of adjacent tiles.
  for(let z=Math.max(0,-d0/step);z<nd-1;z+=76)for(let x=0;x<nx-1;x+=100){
   const w=Math.min(100,nx-1-x),h=Math.min(76,nd-1-z)
   const geo=new T.PlaneGeometry(1,1,w,h)
   const {position,normal}=geo.attributes
   const exposure=new T.BufferAttribute(new Uint8Array(position.count*2),2,true)
   geo.setAttribute('exposure',exposure)
   for(let k=0;k<position.count;k++){
    const i=x+k%(w+1),j=z+Math.floor(k/(w+1)),s=4*index(i,j)
    position.setXYZ(k,x0+i*step,at(i,j),-d0-j*step)
    normal.setXYZ(k,at(i-1,j)-at(i+1,j),2*step,at(i,j+1)-at(i,j-1))
    exposure.array[k*2]=values[s+2];exposure.array[k*2+1]=values[s+3]
   }
   geo.computeBoundingSphere()
   const surface=new T.Mesh(geo,material)
   surface.userData.corridor=d0+z*step===0
   scene.add(surface)
  }
 }
 function sun(x,d){
  return values[4*index(Math.round((x-x0)/step),Math.round((d-d0)/step))+2]/255
 }
 return {mesh,sample,sun}
}

export async function gorge(scene,climate){
 const east=!location.pathname.split('/').pop().startsWith('gorge')
 const folder=east?'east':'gorge'
 const [land,horizon,sky,canopy]=await Promise.all([
  readGrid(folder,'valley',-3000,-60,5,3001,381),
  readGrid(folder,'horizon',-9000,east?1840:1480,20,1351,341),
  daylight(),woodlandData()
 ])
 const rand=randomStream(959)
 const grain=new T.DataTexture(Uint8Array.from({length:65536},()=>rand()*256),256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 const reflection=new T.WebGLRenderTarget(640,360)
 let portrait=false
 const uniforms={...climate.uniforms}
 for(const [key,value] of Object.entries({sky,grain,canopy,clock:0,shutter:1,screen:new T.Vector2(),mirror:reflection.texture}))uniforms[key]={value}
 const shader=(fragmentShader,vertexShader=basicVertex)=>new T.ShaderMaterial({defines:{EAST:east?1:0},uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
 const dome=new T.Mesh(new T.SphereGeometry(27500,48,24),shader(skyCode))
 dome.material.depthWrite=false;dome.renderOrder=-2;scene.add(dome)
 const rock=shader(landCode,groundVertex)
 land.mesh(scene,rock);horizon.mesh(scene,rock)
 const updateHorizon=localHorizon(scene,dome,uniforms)
 const glass=new T.Mesh(new T.PlaneGeometry(24000,4800),shader(riverCode))
 glass.rotation.x=-Math.PI/2;glass.position.set(4000,0,-350)
 scene.add(glass)
 const windows=[]
 const walkers=east?wayside(scene,'east',land.sample,uniforms):null
 const update=riverLife(scene,land.sample,uniforms,east,windows)
 const right=inland(scene,uniforms,valleySlope(land.sample,horizon.sample),windows)
 lamps(scene,climate.uniforms,windows)
 const cover=east?groundCover(scene,uniforms,'east'):null
 const shade=atmosphere(scene,climate.uniforms,dome,glass)
 const updateForest=east?woodland(scene,land,uniforms):null
 shade()
 const lighting=skyLighting(scene,climate.uniforms)
 const mirrored=new T.PerspectiveCamera()
 const place=groundRoute(scene,land.sample,{cover})
 const render=(renderer,cam,t,moving,outside=null,target=null,farWindow=false,mode='high')=>{
   if(portrait!==(cam.aspect<1)){
    portrait=cam.aspect<1
    reflection.setSize(portrait?360:640,portrait?640:360)
   }
   const x=t*47
   lighting();updateHorizon()
   cam.position.set(x,east?35:43,0)
   place(cam,x,outside,mode,path=>outsideTrain(scene,sky,climate.uniforms,path,shade))
   uniforms.shutter.value=moving&&mode==='high'?1:0
   dome.position.copy(cam.position)
   uniforms.clock.value=t
   if(target)uniforms.screen.value.set(target.width,target.height)
   else renderer.getDrawingBufferSize(uniforms.screen.value)
   walkers?.(t);update(x,t)
   updateForest?.(x);right(x,farWindow||mode==='free'||!!outside)
   // Water is a horizontal mirror. Render it from the reflected eye, reversing
   // vertical orientation only when sampling the target, never the landscape.
   mirrored.copy(cam)
   mirrored.position.y*=-1
   mirrored.rotation.x*=-1;mirrored.rotation.z*=-1
   uniforms.mirrored.value=1
   glass.visible=false
   renderer.setRenderTarget(reflection)
   renderer.render(scene,mirrored)
   renderer.setRenderTarget(target)
   uniforms.mirrored.value=0
   glass.visible=true
   renderer.render(scene,cam)
   if(target)renderer.setRenderTarget(null)
 }
 render.dispose=()=>reflection.dispose()
 return render
}
