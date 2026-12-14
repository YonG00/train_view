import * as T from './three.module.min.js'

export const times={sunrise:'日出',day:'白天',sunset:'黄昏',night:'夜晚'}
export const skies={clear:'晴天',cloud:'阴天',fog:'雾天',rain:'雨天',storm:'暴雨'}
const weatherValues={
 // Cloud cover, mist extinction, rain strength
 clear:[0,0,0],cloud:[.92,.00034,0],fog:[.76,.0039,0],
 rain:[.96,.00104,.47],storm:[1,.00265,1]
}
const solar={
 // Horizontal bearing, height, night blend, warm light, evening blend.
 sunrise:[.31,.078,0,1,0],day:[.55,.283,0,0,0],
 sunset:[.49,.056,0,1,1],night:[.32,.177,1,0,0]
}
export function climate(){
 const values={
  sunDir:new T.Vector3(),skyTint:new T.Vector3(),overcast:0,mist:0,rain:0,
  night:0,twilight:0,dusk:0
 }
 const uniforms=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
 function update(light,weather,coast){
  const [bearing,alt,n,w,e]=solar[light]||solar.day
  const [cloud,fog,rain]=weatherValues[weather]||weatherValues.clear
  const x=coast?bearing:light==='day'?.767:bearing+.16
  const y=alt+(!coast&&light!=='day'?.091:0)
  values.sunDir.set(x,y,-Math.sqrt(1-x*x-y*y))
  values.skyTint.set(.79,.853,.899)
  if(w)values.skyTint.set(1,e?.607:.769,e?.42:.625)
  if(cloud)values.skyTint.lerp(new T.Vector3(.78-.28*rain,.818-.261*rain,.84-.236*rain),cloud*(w?.65+.15*rain:1))
  if(n)values.skyTint.set(.09,.144,.226).multiplyScalar(1-.31*rain)
  for(const [k,v] of Object.entries({night:n,twilight:w,dusk:e,overcast:cloud,mist:fog,rain}))
   uniforms[k].value=v
 }
 update('day','clear',true)
 return {uniforms,update}
}

export const skyUniforms=`
 uniform float night,twilight,dusk,overcast,mist,rain;
 uniform vec3 sunDir,skyTint;
`

// The terrain, foliage and imported train materials have different shading
// models. Apply the same aerial perspective to each, before drawing the cabin.
export const aerial=skyUniforms+`
 vec3 outdoor(vec3 pixel,float range){
  float lum=dot(pixel,vec3(.24,.66,.10));
  vec3 evening=pixel*mix(vec3(.91,.763,.75),vec3(.88,.56,.48),dusk)
              +vec3(.062,.029,.067)*(.4+lum);
  vec3 color=mix(pixel,evening,twilight);
  vec3 grey=mix(vec3(lum),pixel,.51)*vec3(.83,.898,.97);
  color=mix(color,grey*(1.-.29*rain),overcast);
  color=mix(color,(pixel*.47+vec3(lum)*.53)*vec3(.122,.216,.359)+vec3(.009,.014,.026),night);
  float opticalDepth=range*mist;
  if(opticalDepth>5.)return skyTint;
  float haze=1.-exp(-opticalDepth);
  return mix(color,skyTint,haze);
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

export const waterLight=aerial+`
 vec3 waterFinish(vec3 base,vec3 ray,vec3 reflected,float dist,float wave){
  float facingSun=max(0.,dot(reflected,sunDir));
  float horizon=max(0.,dot(ray,sunDir));
  float along=pow(max(0.,dot(normalize(ray.xz),normalize(sunDir.xz))),45.);
  vec3 c=outdoor(base,dist);
  vec3 glow=mix(vec3(1.,.855,.58),vec3(1.,.487,.215),twilight);
  glow=mix(glow,vec3(.66,.82,1.),night);
  float scatter=(.085+.13*twilight)*pow(horizon,9.)+.08*along;
  float sparkle=pow(facingSun,1100.)*(1.15+.59*wave)+.27*pow(facingSun,161.);
  float beam=(scatter+sparkle*smoothstep(.004,.06,-ray.y))*(1.-overcast)*(.97-.39*night);
  c+=glow*beam;
  return mix(c,skyTint,smoothstep(1600.,12900.,dist)*.93);
 }`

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
