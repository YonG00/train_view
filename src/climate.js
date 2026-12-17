import {visibilityCode} from './horizon.js?v=range8'
import {lightning} from './storm.js?v=li11'
import {ripples} from './ripples.js'
import * as T from './three.module.min.js'

export const times={sunrise:'日出',day:'白天',sunset:'黄昏',night:'夜晚'}
const order=Object.keys(times)
export function nextLight(light){
 return order[(order.indexOf(light)+1)%order.length]
}
export const skies={clear:'晴天',cloud:'阴天',fog:'雾天',rain:'雨天',storm:'雷阵雨'}
const weatherValues={
 // Cloud cover, mist extinction, rain strength
 clear:[0,0,0],cloud:[.92,.00034,0],fog:[.76,.0039,0],
 rain:[.96,.00104,.47],storm:[1,.00165,1]
}
const solar={
 // Horizontal bearing, height, night blend, warm light, evening blend.
 sunrise:[.355,-.0165,0,1,0],day:[.55,.283,0,0,0],
 sunset:[.49,.056,0,1,1],night:[.32,.177,1,0,0]
}
// Linear depth ramp in the water shader uses independent shelf and offshore
// colours. Overcast seas lose transmitted green light before losing depth.
const seaPalette={
 clear:[[.154,.542,.554],[.051,.242,.346]],
 cloud:[[.286,.534,.516],[.139,.303,.372]],
 fog:[[.502,.648,.605],[.33,.472,.508]],
 rain:[[.224,.432,.409],[.075,.207,.271]],
 storm:[[.233,.316,.294],[.054,.098,.146]]
}
export function climate(random=Math.random){
 const values={
  mirrored:0,discharge:new T.Vector4(),cloudForm:new T.Vector4(),morning:1,sunDir:new T.Vector3(),skyTint:new T.Vector3(),overcast:0,mist:0,rain:0,
  night:0,twilight:0,dusk:0,shoal:new T.Vector3(),deep:new T.Vector3()
 }
 const uniforms=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
 // One draw on entry, stable across all render passes and scrubbing.
 function changeSky(){
  values.cloudForm.set(random()*6.283185,random()*179,random()*163,Math.floor(random()*4))
 }
 changeSky()
 let dawn=false,base=0,bearingX=0
 const horizon=new T.Vector3()
 const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 function tick(seconds){
  if(uniforms.rain.value===1)lightning(seconds,values.discharge,reduce?.matches)
  if(!dawn)return
  // First light at the horizon. Playback, pause and seeking share one clock.
  const sun=values.sunDir
  sun.y=base+Math.min(173,Math.max(seconds,0))*.000316
  const gain=T.MathUtils.smoothstep(sun.y-base,0,.053)
  uniforms.morning.value=gain
  values.skyTint.copy(horizon).multiplyScalar(.59+.41*gain)
  sun.x=bearingX*Math.sqrt(1-sun.y*sun.y)
  sun.z=-Math.sqrt(1-sun.x*sun.x-sun.y*sun.y)
 }
 function update(light,weather,coast,alpine=false){
  const [bearing,alt,n,w,e]=solar[light]||solar.day
  const [cloud,fog,rain]=weatherValues[weather]||weatherValues.clear
  // The alpine transect runs nearly along the low sun. Side light grazes
  // the exposed arêtes before reaching the bottom of the valley.
  const x=alpine?(light==='day'?.924:.96):coast?bearing:light==='day'?.767:bearing+.16
  const y=alt+(!coast&&light!=='day'?.091:0)
  values.discharge.set(0,0,0,0)
  dawn=light==='sunrise'
  uniforms.morning.value=dawn?0:1
  base=y
  bearingX=x
  const [shallow,deep]=seaPalette[weather]||seaPalette.clear
  values.shoal.set(...shallow)
  values.deep.set(...deep)
  values.sunDir.set(x,y,-Math.sqrt(1-x*x-y*y))
  values.skyTint.set(.79,.853,.899)
  if(w)values.skyTint.set(e?.885:1,e?.713:.769,e?.591:.625)
  if(cloud)values.skyTint.lerp(new T.Vector3(.78-.28*rain,.818-.261*rain,.84-.236*rain),cloud*(w?.65+.15*rain:1))
  if(n)values.skyTint.set(.09,.144,.226).multiplyScalar(1-.31*rain)
  horizon.copy(values.skyTint)
  if(dawn)tick(0)
  for(const [k,v] of Object.entries({night:n,twilight:w,dusk:e,overcast:cloud,mist:fog,rain}))
   uniforms[k].value=v
 }
 update('day','clear',true)
 return {uniforms,update,tick,changeSky}
}

export const skyUniforms=`
 uniform float night,twilight,dusk,overcast,mist,rain,morning;
 uniform vec4 cloudForm,discharge;
 uniform vec3 sunDir,skyTint;
`

// The terrain, foliage and imported train materials have different shading
// models. Apply the same aerial perspective to each, before drawing the cabin.
export const aerial=skyUniforms+`
 vec3 outdoor(vec3 pixel,float range){
  float lum=dot(pixel,vec3(.24,.66,.10));
  vec3 evening=pixel*mix(vec3(.91,.763,.75),vec3(.902,.744,.644),dusk)
              +vec3(.047,.032,.047)*(.4+lum);
  vec3 dawnColor=mix(pixel*vec3(.395,.437,.554)+vec3(.016,.018,.036),
      pixel*vec3(1.,.906,.815)+vec3(.064,.036,.019),morning);
  vec3 color=mix(pixel,mix(dawnColor,evening,dusk),twilight);
  vec3 grey=mix(vec3(lum),pixel,.51)*vec3(.83,.898,.97);
  color=mix(color,grey*(1.-.29*rain),overcast);
  color=mix(color,(pixel*.47+vec3(lum)*.53)*vec3(.122,.216,.359)+vec3(.009,.014,.026),night);
  float flash=discharge.x;
  color+=vec3(.159,.192,.248)*flash*(.55+lum);
  float opticalDepth=range*mist;
  if(opticalDepth>5.)return skyTint+vec3(.069,.081,.101)*flash;
  float haze=1.-exp(-opticalDepth);
  return mix(color,skyTint+vec3(.069,.081,.101)*flash,haze);
 }`
export function atmosphere(scene,uniforms,dome,water){
 const seen=new Set()
 return ()=>{
  scene.traverse(o=>{
   const mat=o.material
   if(!mat||o===dome||o===water||seen.has(mat)||o.userData.luminous)return
   seen.add(mat)
   const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey()
   mat.customProgramCacheKey=()=>key+'-aerial'
   mat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    const code=shader.fragmentShader
    shader.fragmentShader=aerial+'\n'+code.slice(0,code.lastIndexOf('}'))+`
     gl_FragColor.rgb=outdoor(gl_FragColor.rgb,1./gl_FragCoord.w);
    }`
   }
  })
 }
}

export const waterLight=aerial+ripples+visibilityCode+`
 vec3 waterFinish(vec3 base,vec3 ray,vec3 reflected,float dist,float wave,vec2 point){
  float facingSun=max(0.,dot(reflected,sunDir));
  float horizon=max(0.,dot(ray,sunDir));
  float along=pow(max(0.,dot(normalize(ray.xz),normalize(sunDir.xz))),45.);
  vec3 c=outdoor(base,dist);
  vec3 glow=mix(vec3(1.,.855,.58),vec3(1.,.487,.215),twilight);
  glow=mix(glow,vec3(.66,.82,1.),night);
  float scatter=(.085+.13*twilight)*pow(horizon,9.)+.08*along;
  float sparkle=pow(facingSun,1100.)*(1.15+.59*wave)+.27*pow(facingSun,161.);
  float sunTransmission=pow(1.-overcast,1.87);
  float beam=(scatter+sparkle*smoothstep(.004,.06,-ray.y))*sunTransmission*(.97-.39*night);
  float dawn=twilight*(1.-dusk);
  float red=pow(max(0.,dot(normalize(ray.xz),normalize(sunDir.xz))),196.);
  float glint=pow(facingSun,325.)*(.66+.42*wave);
  float glitter=.18*pow(facingSun,69.)+.46*glint+.26*pow(facingSun,1030.);
  vec3 path=vec3(1.,.367,.14)*red*(.087+glitter)*sunTransmission;
  vec3 sunriseWater=mix(vec3(.19,.191,.257),vec3(.727,.407,.332),smoothstep(.57,1.,1.+ray.y));
  c=mix(c,sunriseWater*(.48+.52*morning),dawn*(1.-overcast)*(.25+.15*along));
  if(twilight>.0){
   float lit=directLight(point);
   path*=lit*(.08+.86*smoothstep(.0,.058,sunDir.y));
   // Keep the sky reflected in shadow and remove the sharp glints.
   beam*=lit*.67;
   c=mix(c,c*vec3(1.03,.98,.963)+vec3(.022,.017,.012),dusk*(1.-overcast));
  }
  c+=mix(glow*beam,path,dawn);
  return mix(c,skyTint,smoothstep(1600.,12900.,dist)*.93);
 }`

// Bring the conventional materials (train, buildings, piers) along with
// the height of the sun. Shader terrain receives the same morning gain.
export function skyLighting(scene,uniforms){
 const direct=scene.children.filter(o=>o.isDirectionalLight).map(o=>[o,o.position.clone(),o.intensity])
 return ()=>{
  for(const [lamp,initial,power] of direct){
   lamp.position.copy(uniforms.twilight.value?uniforms.sunDir.value:initial)
   lamp.intensity=power*(.15+.85*uniforms.morning.value)*(1-.6*uniforms.overcast.value)
  }
 }
}

// A single batch of lamps, with perspective falloff and a soft aureole.
export function lamps(scene,uniforms,points){
 if(!points.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.slice(0,3)),3))
 g.setAttribute('size',new T.Float32BufferAttribute(points.map(p=>p[3]),1))
 const lights=new T.Points(g,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:skyUniforms+`
    attribute float size;varying float bright;
    void main(){
     vec4 pos=modelViewMatrix*vec4(position,1.);
     float a=size*projectionMatrix[1][1]*400./max(1.,-pos.z);
     bright=(night+.49*twilight+.16*rain)*exp(pos.z*mist)*smoothstep(.15,1.5,a);
     gl_PointSize=clamp(3.8*a,3.,94.);
     gl_Position=projectionMatrix*pos;
    }`,
  fragmentShader:`varying float bright;void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float light=exp(-r*r*35.)+.38*exp(-r*4.);
    gl_FragColor=vec4(1.,.682,.307,light*bright);
  }`
 }))
 lights.userData.luminous=true
 scene.add(lights)
 return lights
}
