import * as T from './three.module.min.js'
import {rainPass} from './weather.js?v=rain4'
import {climate} from './climate.js?v=rain4'
import {gorge} from './gorge.js?v=rain4'
import {halfView} from './lens.js?v=sea3'
import {loadPortrait} from './travellers.js?v=rain4'
import {coach} from './coach.js?v=rain4'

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
// Rail-side objects occupy a separate near pass. Integrate the post silhouettes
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
  float pole=mod(x+5.,68.)-34.;
  float post=mod(x,3.6)-1.8;
  float base=1.-smoothstep(-3.31,-3.22,h);
  float cap=1.-smoothstep(.025,.046,abs(h+2.36));
  float steel=max(cap,base);
  float bars=band(post,.052)*step(h,-2.36);
  vec3 c=mix(vec3(.115,.146,.166),vec3(.39,.43,.45),smoothstep(-3.31,-3.20,h));
  c+=vec3(.29)*smoothstep(-2.36,-2.30,h);
  float p=band(pole,.075);
  c=mix(c,vec3(.14,.16,.17)+vec3(.20,.21,.22)*smoothstep(-.22,.17,pole),p);
  gl_FragColor=vec4(c*light,max(max(steel,bars),p));
 }`
}))
wall.position.z=-10.5;rail.add(wall)
const plateau=location.pathname.split('/').pop().startsWith('plateau-')
const fields=location.pathname.split('/').pop().startsWith('fields')
 const air=climate(),wet=rainPass(air.uniforms)
 let light='day',weather='clear'
 function environment(time,sky){
  light=time;weather=sky
  air.update(light,weather,selected==='coast')
 }
 const routes=new Map()
 let draw,selected
 async function select(id){
  if(!routes.has(id)){
   const scene=new T.Scene()
   const render=plateau ? await (await import('./lake.js')).mountains(scene)
    :fields ? await (await import('./lingnan.js')).lingnan(scene)
    :id==='coast'?await (await import('./coast.js?v=rain4')).coast(scene,air)
    :await gorge(scene,air)
   routes.set(id,render)
  }
  draw=routes.get(id)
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
 function render(time,yaw=0,pitch=0,moving=true,zoom=1,outside=null){
  air.tick(time)
  if(outside&&!plateau&&!fields){
   wet(renderer,chase,time,true,null,target=>draw(renderer,chase,time,moving,outside,target))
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
  // Project a reverse traversal of the same 3D valley through the far windows.
  // The opposite gaze and direction of travel both reverse. Never pay for an
  // additional terrain pass when those windows are outside the field of view.
  if(!plateau&&!fields&&frustum.intersectsBox(right)){
   back.copy(cam)
   back.rotation.y+=Math.PI
   wet(renderer,back,time,false,across,target=>draw(renderer,back,8100/47-time,moving,null,target))
  }
  if(frustum.intersectsBox(left)){
   // The handrail and poles are outside the glass too. Include them in
   // the refracted view, then draw the frame and seats over the wet pane.
   wet(renderer,cam,time,false,null,target=>{
    draw(renderer,cam,time,moving,null,target)
    wall.material.uniforms.light.value=1-.75*air.uniforms.night.value-.15*air.uniforms.overcast.value
    wall.position.z=cam.position.z-4.25;wall.position.x=cam.position.x;wall.position.y=cam.position.y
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
