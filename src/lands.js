import {groundCover} from './ground-cover.js'
import * as T from './three.module.min.js'
import {localHorizon} from './horizon.js?v=range8'
import {elevation,profile} from './atlas.js?v=window17'
import {randomStream} from './random.js'
import {daylight} from './landscape-data.js'
import {skyCode} from './sky.js?v=pass16'
import {skyLighting,atmosphere,waterLight} from './climate.js?v=pass16'
import {basicVertex} from './gorge-shaders.js?v=pass16'
import {groundRoute} from './ground-route.js'
import {outsideTrain} from './train.js?v=snow12'
import {rafts} from './li.js?v=window17'
import {habitat} from './groves.js?v=window17'
import {winterSky,winterGround,iceVertex,iceWater} from './winter-light.js?v=ice15'
import {splitBanks} from './river-mesh.js'
import {waterLevel,ridgeLight} from './boreal-valley.js?v=ridge14'
import {alpineRock,alpineIce,reliefMap} from './alpine-light.js?v=window17'
import {landSurface} from './biomes.js?v=pass16'

// Close samples support narrow banks. Match the linear edge of each coarse
// band exactly before doubling the interval. The railway is at d=0.
const bands=[[0,300,5,5],[300,780,10,10],[780,1580,10,16],
 [1580,3180,20,20],[3180,5580,20,30],[5580,10080,40,50]]
// Continue the valley beyond both ends of the running track. Rotate a
// distant slice of the same relief across the end of the valley so the
// forward camera sees the ridge on the far side of the pass.
function valleyEnds(scene,material,height){
 for(const side of [-1,1]){
  const nx=244,nd=80
  const g=new T.PlaneGeometry(1,1,nx,nd)
  const p=g.attributes.position
  for(let j=0;j<=nd;j++)for(let i=0;i<=nx;i++){
   const z=(i/nx-.5)*21400,d=j/nd
   const x=side*(6460+d*5270)+(side>0?8100:0)
   const y=height(3720+z*.57,side*(900+5360*d))
   // Cross the main crest with smaller saddles sampled along a bent
   // transect. Both the spacing and the height vary with the relief.
   const spur=height(3410+1.12*z-1600*d,side*(3150+3380*d+580*Math.sin(.0017*z)))
   const rock=Math.abs(Math.sin(.005*z+.004*x+.009*spur))
   const chain=.83+.17*Math.cos(.0011*z+.0002*x)
   const fade=T.MathUtils.smoothstep(d,0,.29)*T.MathUtils.smoothstep(1-d,0,.19)
   p.setXYZ(j*(nx+1)+i,x,-12+fade*(96+1.47*y+.205*spur-82*rock)*chain,z)
  }
  g.computeVertexNormals()
  const n=g.attributes.normal
  if(side>0)for(let j=0;j<n.count;j++)n.setXYZ(j,-n.getX(j),-n.getY(j),-n.getZ(j))
  scene.add(new T.Mesh(g,material))
 }
}

export function ground(scene,material,height,river){
 const tiles=[]
 for(let k=-8;k<18;k++)for(const side of [-1,1]){
  const x0=k*800
  for(const [i,[near,far,dx,dd]] of bands.entries()){
   const nx=800/dx,nd=(far-near)/dd,step=bands[i+1]?.[2]||dx
   const g=new T.PlaneGeometry(1,1,nx,nd)
   g.deleteAttribute('uv')
   const {position:p,normal:n}=g.attributes
   for(let j=0;j<=nd;j++)for(let a=0;a<=nx;a++){
    const x=x0+a*dx,d=(near+j*dd)*side
    const y=j===nd&&step!==dx&&a%2?(height(x-dx,d)+height(x+dx,d))*.5:height(x,d)
    p.setXYZ(j*(nx+1)+a,x,y,-d)
   }
   for(let j=0;j<=nd;j++)for(let a=0;a<=nx;a++){
    const b=j*(nx+1)+a,x=p.getX(b),d=-p.getZ(b)
    const sx=((a?p.getY(b-1):height(x-dx,d))-(a<nx?p.getY(b+1):height(x+dx,d)))/(2*dx)
    const sz=((j<nd?p.getY(b+nx+1):height(x,d+side*dd))-(j?p.getY(b-nx-1):height(x,d-side*dd)))/(2*dd*side)
    n.setXYZ(b,sx,1,sz)
   }
   // Neighbouring slopes occlude the open sky at the base of a ridge.
   // Use symmetric samples so curved saddles retain detail in deep shade.
   const basin=new Float32Array(p.count)
   const stride=nx+1
   for(let j=0;j<=nd;j++)for(let a=0;a<=nx;a++){
    const b=j*stride+a
    const radius=Math.min(4,a,nx-a,j,nd-j)
    if(!radius)continue
    const off=radius*stride,h=p.getY(b)
    const curve=(p.getY(b-radius)+p.getY(b+radius)-2*h)/dx+
     (p.getY(b-off)+p.getY(b+off)-2*h)/dd
    basin[b]=Math.max(-1,Math.min(1,curve/radius))
   }
   g.setAttribute('basin',new T.BufferAttribute(basin,1))
   let stream
   if(river&&near<1580){
    const bed=splitBanks(g,river.level)
    if(bed){
     stream=new T.Mesh(bed,river.material)
     stream.userData.luminous=true // water applies its own atmospheric attenuation
     river.group.add(stream)
    }
   }
   const mesh=new T.Mesh(g,material)
   mesh.userData.corridor=near===0
   scene.add(mesh)
   tiles.push({mesh,stream,side,x:x0+400,near})
  }
 }
 return (x,look,reach)=>{
  // One longitudinal cutoff for every resolution. Staggered cutoffs
  // leave holes under distant ridges when looking down either track.
  const range=Math.min(reach,5750)
  for(const tile of tiles){
   tile.mesh.visible=(!look||look===tile.side)&&Math.abs(x-tile.x)<range+520&&tile.near<reach
   if(tile.stream)tile.stream.visible=tile.mesh.visible
  }
 }
}

const colors={guilin:[.053,.336,.279],forest:[.083,.194,.178],prairie:[.118,.288,.304],tianshan:[.102,.375,.414],
 qinghai:[.028,.313,.543],badain:[.042,.373,.338]}
const lake=waterLight+`
uniform float clock;
uniform sampler2D grain,mirror;
uniform vec2 screen;
uniform vec3 waterColor;
varying vec3 P;
float wave(vec2 uv){return texture2D(grain,uv/256.,-.65).r-.5;}
void main(){
 vec2 p=P.xz;
 float dist=length(P-cameraPosition);
 vec3 ray=normalize(P-cameraPosition);
 float a=wave(p*vec2(.21,.74)+clock*vec2(.11,-.47));
 float b=wave(p.yx*vec2(.72,1.6)+clock*vec2(.54,.27));
 float foam=wave(p*vec2(2.,4.3)+clock*.66);
 vec4 impacts=waterRain(p,clock,foam);
 vec2 slope=vec2(.055*b+.02*foam,.11*a+.026*b)*(1.+.7*rain)+.14*impacts.xy;
 #ifdef GUILIN
  slope*=.14+.45*rain;
  slope.y+=.004*wave(p*vec2(.47,2.7)-clock*.19);
 #endif
 #if defined(BADAIN) || defined(PRAIRIE)
  slope*=.26+.48*rain;
 #endif
 vec3 reflected=reflect(ray,normalize(vec3(slope.x,1.,slope.y)));
 vec2 uv=gl_FragCoord.xy/screen;uv.y=1.-uv.y;
 vec3 reflection=texture2D(mirror,clamp(uv+slope*vec2(.22,.86),.003,.997)).rgb;
 float fresnel=pow(clamp(1.+ray.y,0.,1.),4.);
 vec3 color=waterColor+vec3(.037,.079,.063)*wave(p*.019);
 #ifdef GUILIN
  float light=wave(p*.0038)+.5*wave(p*.015+clock*.024);
  color+=vec3(.055,.128,.096)*light;
  color=mix(color,reflection,.28+.49*fresnel);
  color*=.87+.1*wave(p*vec2(.12,1.78)+clock*.15);
 #elif defined(QINGHAI)
  float band=wave(p*vec2(.002,.012))+.27*wave(p*.029);
  float shelf=1.-smoothstep(134.,845.,abs(p.y)+131.*band);
  color=mix(vec3(.014,.258,.534),vec3(.026,.702,.713),shelf);
  color+=vec3(.038,.132,.116)*band;
  float whitecap=smoothstep(.31,.54,a*.86+.46*b+.25*foam);
  color+=vec3(.42,.39,.31)*whitecap*(.37+rain);
  color=mix(color,reflection,.085+.345*fresnel);
  color=mix(color,skyTint,.47*smoothstep(720.,5750.,dist));
 #else
  color=mix(color,reflection,.24+.55*fresnel);
 #endif
 color+=vec3(.073,.093,.11)*(.43*a+.32*b+.39*foam);
 gl_FragColor=vec4(wetSurface(waterFinish(color,ray,reflected,dist,foam,p),impacts,dist),1.);
}`

export async function landscape(scene,air,id){
 const north=id==='forest',alpine=id==='tianshan',frozen=north||alpine
 const [data,sky,trees,relief]=await Promise.all([elevation(id),daylight(),
  frozen?new T.TextureLoader().loadAsync(new URL('../assets/ranges/taiga.webp?v=ridge14',import.meta.url).href):null,
  new T.TextureLoader().loadAsync(new URL('../assets/ranges/relief.jpg',import.meta.url).href)])
 relief.wrapS=relief.wrapT=T.RepeatWrapping
 relief.anisotropy=4
 const height=profile(id,data),random=randomStream(37)
 const grain=new T.DataTexture(Uint8Array.from({length:65536},()=>255*random()),256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 const reflection=new T.WebGLRenderTarget(frozen?768:512,frozen?432:288)
 const uniforms={...air.uniforms,ridgeLight:{value:1},winterAtlas:{value:trees},sky:{value:sky},relief:{value:relief},grain:{value:grain},clock:{value:0},
  screen:{value:new T.Vector2()},mirror:{value:reflection.texture},
  waterColor:{value:new T.Vector3(...colors[id])}}
 if(alpine)uniforms.topography={value:reliefMap(height)}
 const shader=(fragmentShader,vertexShader=basicVertex)=>new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,side:T.DoubleSide,defines:{[id.toUpperCase()]:1}
 })
 const skyDome=new T.Mesh(new T.SphereGeometry(26800,48,24),shader(north?winterSky:skyCode))
 skyDome.renderOrder=-1;skyDome.material.depthWrite=false;scene.add(skyDome)
 const surface=shader(north?winterGround:alpine?alpineRock:landSurface,`varying vec3 P,N;
 attribute float basin;
 varying float hollow;
 void main(){
  P=position;N=normal;hollow=basin;
  if(position.x>=-6400.&&position.x<=14400.){
   // Let the last rows meet the valley floor before their tiles unload.
   float end=smoothstep(4210.,5580.,abs(position.x-cameraPosition.x));
   P.y=mix(P.y,min(P.y,1.),end);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`)
 const river=frozen?{group:new T.Group(),level:north?waterLevel:()=>0,
  material:shader(north?iceWater:alpineIce,iceVertex)}:null
 const terrain=ground(scene,surface,height,river)
 // The alpine lake uses the mirrored mountains and has no direct sun path.
 const updateHorizon=alpine?null:north?cam=>{
  uniforms.ridgeLight.value=uniforms.twilight.value?
   ridgeLight(height,cam.position.x,cam.position.y,cam.position.z,uniforms.sunDir.value):1
 }:localHorizon(scene,skyDome,uniforms)
 if(alpine)valleyEnds(scene,surface,height)
 // Keep the reflection off the far bank when viewing from the high orbit.
 const water=frozen?river.group:new T.Mesh(new T.PlaneGeometry(24000,21000),shader(lake))
 if(!frozen){water.rotation.x=-Math.PI/2;water.position.x=4050}
 scene.add(water)
 const sun=new T.DirectionalLight(0xffedd0,2.13)
 sun.position.set(.76,.52,-.38)
 scene.add(sun,new T.HemisphereLight(0xe9f4ff,0xabb8b4,1.68))
 scene.fog=new T.FogExp2(0xbfcfda,.00044)
 const animate=habitat(scene,height,id,uniforms)
 const floatRafts=id==='guilin'?rafts(scene):null
 const cover=frozen?groundCover(scene,uniforms,id):null
 const shade=atmosphere(scene,air.uniforms,skyDome,water)
 const light=skyLighting(scene,air.uniforms)
 shade()
 const mirror=new T.PerspectiveCamera()
 const place=groundRoute(scene,height,{cover})
 function render(renderer,cam,t,moving,exterior,target,farWindow=false,mode='high'){
  const x=t*47,look=(exterior||mode==='free')?0:farWindow?-1:1
  cam.position.set(x,35,0)
  place(cam,x,exterior,mode,path=>outsideTrain(scene,sky,air.uniforms,path,shade))
  skyDome.position.copy(cam.position)
  uniforms.clock.value=t
  const reach=5.1/Math.max(air.uniforms.mist.value,.00042)
  floatRafts?.(t,x)
  terrain(x,look,reach);animate(x,look,t);light();updateHorizon?.(cam)
  if((cam.aspect<1)!==(reflection.width<reflection.height))reflection.setSize(reflection.height,reflection.width)
  if(target)uniforms.screen.value.set(target.width,target.height)
  else renderer.getDrawingBufferSize(uniforms.screen.value)
  mirror.copy(cam)
  mirror.position.y=(river?2*river.level(x):0)-cam.position.y;mirror.rotation.x*=-1;mirror.rotation.z*=-1
  uniforms.mirrored.value=1
  water.visible=false
  renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
  uniforms.mirrored.value=0
  water.visible=true
  renderer.setRenderTarget(target);renderer.render(scene,cam)
  if(target)renderer.setRenderTarget(null)
 }
 render.dispose=()=>reflection.dispose()
 return render
}
