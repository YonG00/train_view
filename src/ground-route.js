import * as T from './three.module.min.js'

// Keep one vertical alignment for the ballast, rail heads, wheelsets and eye.
// A low causeway carries the train through tidal inlets. The free camera
// instead follows the original surface, including open water.
const STEP=8, START=-4000, COUNT=2048
const {sin,cos,max,min,abs}=Math
export function alignment(height){
 const levels=new Float32Array(COUNT)
 for(let i=0;i<COUNT;i++){
  const x=START+i*STEP
  // A shallow, continuous earth embankment clears verge grasses without
  // raising a bridge over the valley. Keep the causeway low over open water.
  const y=height(x,0)
  levels[i]=max(1.3,y+2.15*T.MathUtils.smoothstep(y,-1,3))+.56
 }
 // Limit gradients before rounding the crests and sags.
 for(let i=1;i<COUNT;i++)levels[i]=min(levels[i],levels[i-1]+.035*STEP)
 for(let i=COUNT-2;i>=0;i--)levels[i]=min(levels[i],levels[i+1]+.035*STEP)
 for(let pass=0;pass<3;pass++){
  const src=levels.slice()
  for(let i=9;i<COUNT-9;i++){
   let sum=0
   for(let j=-9;j<=9;j++)sum+=src[i+j]
   levels[i]=sum/19
  }
 }
 function rail(x){
  const v=max(0,min(COUNT-1,(x-START)/STEP)),i=Math.floor(v)
  return levels[i]+(levels[min(i+1,COUNT-1)]-levels[i])*(v-i)
 }
 function bed(x,z,y){
  const d=abs(z),f=T.MathUtils.smoothstep(d,5,16)
  return T.MathUtils.lerp(rail(x)-.52-.12*max(0,d-3),y,f)
 }
 // Use the local terrain envelope rather than tracking every 5 m mesh vertex.
 // The soft maximum anticipates rises without snapping at a crest.
 function drift(x){
  // Glide along the meadow on the scenic side, clear of the drainage
  // ditch and a few metres before the first saplings.
  const d=13.5+3.7*sin(x*.004)+1.95*cos(.011*x)
  const origin=5*Math.floor(x/5)
  let sum=0
  for(let i=-10;i<=11;i++){
   const u=origin+5*i
   const w=max(0,1-((u-x)/55)**2)
   const ground=max(0,height(u,d),height(u,d-4),height(u,d+4))
   sum+=w*w*w*Math.exp(.7*(ground-.0016*(x-u)**2))
  }
  return {z:-d,y:5.65+.44*sin(.0057*x)+Math.log(sum/7.4)/.7}
 }
 return {rail,levels,bed,height,drift}
}

// Only the first few rows of the terrain tiles change when switching modes.
// Retain the original vertices so leaving the railway restores natural ground.
export function groundRoute(scene,height,{walk,cover}={}){
 const path=alignment(height)
 let patches,active=false
 function collect(){
  patches=[]
  scene.traverse(mesh=>{
   if(!mesh.userData.corridor)return
   const p=mesh.geometry.attributes.position,rows=[]
   for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    if(abs(z)>=16)continue
    const x=p.getX(i),y=p.getY(i)
    rows.push([i,y,path.bed(x,z,y)])
   }
   if(rows.length)patches.push({mesh,p,rows})
  })
 }
 function adjust(low){
  if(active===low)return
  if(!patches)collect()
  for(const {mesh,p,rows} of patches){
   for(const [i,y,bed] of rows)p.setY(i,low?bed:y)
   p.needsUpdate=true
   mesh.geometry.computeBoundingSphere()
  }
  active=low
 }
 let train
 return (cam,x,external,mode,build)=>{
  const low=mode==='ground',free=mode==='free'
  adjust(low)
  // A full-train orbit sees no detail at blade scale.
  cover?.(x,path,external&&!external.nose&&!free?'high':mode)
  if(external&&!free&&!train)train=build(path)
  if(free){
   const {y,z}=walk?walk(x):path.drift(x)
   cam.position.set(x,y,z)
  }else if(low)cam.position.set(x,path.rail(x)+2.2,0)
  train?.(cam,x,free?null:external,low)
 }
}

// Vertex lookup gives every part of the 200 m train the local track height,
// even across a change of slope. Use explicit interpolation on mobile GPUs.
export function railMap(path){
 const texture=new T.DataTexture(path.levels,COUNT,1,T.RedFormat,T.FloatType)
 texture.needsUpdate=true
 const uniforms={railMap:{value:texture},grounded:{value:0}}
 const glsl=`
  uniform sampler2D railMap;
  uniform float grounded;
  float railShift(float x){
   if(grounded<.5)return 0.;
   float u=clamp((x+4000.)/8.,0.,2047.);
   int i=int(floor(u));
   return mix(texelFetch(railMap,ivec2(i,0),0).r,
    texelFetch(railMap,ivec2(min(i+1,2047),0),0).r,fract(u))-32.8;
  }`
 function follow(group){
  const seen=new Set()
  group.traverse(mesh=>{
   const mat=mesh.material
   if(!mat)return
   mesh.frustumCulled=false
   if(seen.has(mat))return
   seen.add(mat)
   if(mat.isShaderMaterial){
    Object.assign(mat.uniforms,uniforms)
    mat.vertexShader=glsl+mat.vertexShader
     .replace('v=cameraPosition-pt.xyz;', 'pt.y+=railShift(pt.x);v=cameraPosition-pt.xyz;')
     .replace('gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);',
      'vec4 pt=modelMatrix*vec4(position,1.);pt.y+=railShift(pt.x);gl_Position=projectionMatrix*viewMatrix*pt;')
   }else{
    const old=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-profile'
    mat.onBeforeCompile=function(shader,renderer){
     old.call(this,shader,renderer)
     Object.assign(shader.uniforms,uniforms)
     shader.vertexShader=glsl+'\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 pt=modelMatrix*instanceMatrix*vec4(transformed,1.);
      pt.y+=railShift(pt.x);
      vec4 mvPosition=viewMatrix*pt;
      gl_Position=projectionMatrix*mvPosition;`)
    }
   }
  })
 }
 return {follow,uniforms}
}
