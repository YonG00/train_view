import {journeyClimate,applyWeather} from './local-weather.js?v=pass16'
import * as T from './three.module.min.js'
import {rainPass} from './weather.js?v=li11'
import {gorge} from './gorge.js?v=window17'
import {halfView} from './lens.js?v=window17'
import {loadPortrait} from './travellers.js?v=rain4'
import {coach} from './coach.js?v=window17'

// The camera stays at the seat. If all four corners project inside a
// conservative rectangle on the glass, no seat, blind or trim can be seen.
const corner=new T.Vector3()
export function glassFillsView(eye){
 for(let i=0;i<4;i++){
  corner.set(i&1?1:-1,i&2?1:-1,.5).unproject(eye).sub(eye.position)
  if(corner.z>=0)return false
  const s=-.47/corner.z
  const x=corner.x*s,y=eye.position.y+corner.y*s
  if(x<-.21||x>.53||y<-.24||y>.26)return false
 }
 return true
}

export async function createRide(canvas,initial='east'){
 const cam=new T.PerspectiveCamera(56,1,2,35000)
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const chase=new T.PerspectiveCamera(46,1,.45,35000)
 const inner=new T.Scene(),eye=new T.PerspectiveCamera(56,1,.01,24)
 const across=new T.WebGLRenderTarget(1,1)
 const back=new T.PerspectiveCamera()
 const portrait=loadPortrait().catch(()=>null)
 const frustum=new T.Frustum(),clip=new T.Matrix4()
 const openings=z=>new T.Box3(new T.Vector3(-10,-.34,z-.03),new T.Vector3(10,.34,z+.03))
 const left=openings(-.461),right=openings(2.86)
// Rail-side objects occupy a separate near pass. Integrate the parapet uprights
// over a short shutter interval so that fast movement remains easy on the eyes.
const rail=new T.Scene()
const wall=new T.Mesh(new T.PlaneGeometry(140,30),new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{light:{value:1},metres:{value:0},blur:{value:.23}},
 vertexShader:`
 varying vec2 pt;
 void main(){pt=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec2 pt;
 uniform float metres,blur,light;
 float band(float x,float w){
  return clamp((min(x+blur,w)-max(x-blur,-w))/(2.*blur),0.,1.);
 }
 void main(){
  float x=pt.x+metres;
  float h=pt.y;
  float post=mod(x+1.,2.)-1.;
  float base=1.-smoothstep(-3.31,-3.22,h);
  float cap=1.-smoothstep(.025,.046,abs(h+2.36));
  float steel=max(cap,base);
  float bars=band(post,.032)*step(h,-2.36);
  vec3 c=mix(vec3(.115,.146,.166),vec3(.39,.43,.45),smoothstep(-3.31,-3.20,h));
  c+=vec3(.29)*smoothstep(-2.36,-2.30,h);
  gl_FragColor=vec4(c*light,max(steel,bars));
 }`
}))
wall.position.z=-10.5;rail.add(wall)
const plateau=location.pathname.split('/').pop().startsWith('plateau-')
const fields=location.pathname.split('/').pop().startsWith('fields')
 const air=journeyClimate(),wet=rainPass(air.uniforms)
 let light='day',weather='clear',aurora=true
 function environment(time,sky,showAurora=aurora){
  light=time;weather=sky;aurora=showAurora
  applyWeather(air,selected,weather,light,aurora)
 }
 // Retain only the current world. The sky, train lettering and foliage
 // atlas are shared. Ground textures, buffers and reflection targets are local.
 function release(scene,render){
  const geometry=new Set(),materials=new Set(),textures=new Set()
  scene.traverse(o=>{
   if(o.geometry)geometry.add(o.geometry)
   if(o.isInstancedMesh)o.dispose()
   if(o.material)materials.add(o.material)
  })
  for(const m of materials){
   for(const [name,{value}] of Object.entries(m.uniforms||{})){
    if(value?.isTexture&&!value.isRenderTargetTexture&&!['sky','canopy','atlas','clouds','label'].includes(name))
     textures.add(value)
   }
   m.dispose()
  }
  geometry.forEach(g=>g.dispose())
  textures.forEach(t=>t.dispose())
  render.dispose?.()
  scene.clear()
 }
 let draw,selected,world
 async function select(id){
  if(selected===id)return
  const scene=new T.Scene()
  let render
  try{
   render=plateau ? await (await import('./lake.js')).mountains(scene)
    :fields ? await (await import('./lingnan.js')).lingnan(scene)
    :id==='coast'?await (await import('./coast.js?v=window17')).coast(scene,air)
    :id==='east'?await gorge(scene,air)
    :await (await import('./lands.js?v=window17')).landscape(scene,air,id)
  }catch(error){
   release(scene,{})
   throw error
  }
  if(world){release(world,draw);air.changeSky()}
  world=scene
  draw=render
  selected=id
  environment(light,weather)
 }
 await select(initial)
 const updateLight=coach(inner,across.texture,await portrait)
 function resize(w,h){
  chase.aspect=cam.aspect=eye.aspect=w/h
  cam.fov=eye.fov=halfView(cam.aspect)*360/Math.PI
  eye.updateProjectionMatrix();cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2200000/w/h)))
  renderer.setSize(w,h,false)
  const density=Math.min(1.25,Math.sqrt(600000/(w*h)))
  across.setSize(Math.round(w*density),Math.round(h*density))
 }
 function render(time,yaw=0,pitch=0,moving=true,zoom=1,outside=null,mode='high'){
  air.tick(time)
  air.uniforms.raisedTrack.value=mode==='high'?1:0
  if(mode==='free'){
   chase.fov=cam.fov;chase.near=.16;chase.zoom=zoom;chase.updateProjectionMatrix()
   chase.rotation.set(pitch-.153,yaw-(cam.aspect<1?.994:.754),0,'YXZ')
   wet(renderer,chase,time,true,null,target=>draw(renderer,chase,time,moving,null,target,false,mode))
   return
  }
  if(outside&&!plateau&&!fields){
   wet(renderer,chase,time,true,null,target=>draw(renderer,chase,time,moving,outside,target,false,mode))
   return
  }
  if(cam.zoom!==zoom){
   eye.zoom=cam.zoom=zoom
   eye.updateProjectionMatrix();cam.updateProjectionMatrix()
  }
  const dist=time*47
  const gaze=yaw-(cam.aspect<1?.994:.754)
  const tilt=pitch-.153
  const sway=.003*Math.sin(time*.51)+.00034*Math.sin(time*24.)+.00083*Math.sin(time*2.69)
  cam.position.set(dist-3070,120,-200)
  cam.rotation.set(tilt+sway/zoom,gaze+.005*Math.sin(time*.35)/zoom,0,'YXZ')
  eye.rotation.copy(cam.rotation)
  eye.position.set(0,.137,0)
  eye.updateMatrixWorld()
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  const glassOnly=zoom>1&&glassFillsView(eye)
  eye.layers.set(glassOnly?1:0)
  updateLight(time,selected,glassOnly,air.uniforms)
  // Both windows share one world, time and gaze. The far pane samples
  // screen coordinates, so reversing the camera here would mirror the trip.
  if(!plateau&&!fields&&frustum.intersectsBox(right)){
   back.copy(cam)
   wet(renderer,back,time,false,across,target=>draw(renderer,back,time,moving,null,target,true,mode))
  }
  if(frustum.intersectsBox(left)){
   // The handrail and poles are outside the glass too. Include them in
   // the refracted view, then draw the frame and seats over the wet pane.
   wet(renderer,cam,time,false,null,target=>{
    draw(renderer,cam,time,moving,null,target,false,mode)
    if(mode==='ground')return
    wall.material.uniforms.light.value=1-.75*air.uniforms.night.value-.15*air.uniforms.overcast.value
    wall.position.z=cam.position.z-2.94;wall.position.x=cam.position.x;wall.position.y=cam.position.y
    wall.material.uniforms.metres.value=dist
    wall.material.uniforms.blur.value=moving?.36:.012
    if(target)renderer.setRenderTarget(target)
    renderer.autoClear=false
    renderer.render(rail,cam)
    renderer.autoClear=true
    if(target)renderer.setRenderTarget(null)
   })
   renderer.autoClear=false
   renderer.clearDepth()
  }
  renderer.render(inner,eye)
  renderer.autoClear=true
 }
 return {resize,render,select,environment}
}
