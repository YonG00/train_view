import * as T from './three.module.min.js'
import {skyCode,basicVertex} from './gorge-shaders.js'
import {randomStream} from './random.js'
import {outsideTrain} from './train.js'

// Nan'ao-inspired visual itinerary. x runs along the viaduct, d out to sea.
// The beach profile is shared by the ground mesh and the moving surf.
const coastLine=`float shore(float x){
 return 67.+29.*sin(x*.006)+14.*sin(x*.017)+12.*cos(x*.031)
 -152.*smoothstep(2420.,3130.,x)*(1.-smoothstep(4180.,4780.,x))
 +82.*smoothstep(6260.,6770.,x)*(1.-smoothstep(6880.,7450.,x));
}`
const smooth=(a,b,x)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)}
const shore=x=>67+29*Math.sin(x*.006)+14*Math.sin(x*.017)+12*Math.cos(x*.031)
 -152*smooth(2420,3130,x)*(1-smooth(4180,4780,x))
 +82*smooth(6260,6770,x)*(1-smooth(6880,7450,x))

const ocean=coastLine+`
 varying vec3 P;
 uniform float clock;
 uniform sampler2D grain,mirror;
 uniform vec2 screen;
 float noise(vec2 p){return texture2D(grain,p/256.,-.8).r-.5;}
 void main(){
  vec3 ray=normalize(P-cameraPosition);
  float t=clock,dist=distance(P,cameraPosition);
  vec2 q=P.xz;
  float depth=-P.z-shore(P.x);
  float chop=noise(q*vec2(1.9,3.6)+t*vec2(.4,.75))+.61*noise(q*vec2(.67,2.28)-t*.59);
  float swell=noise(q*vec2(.056,.16)+t*vec2(.08,.33));
  float wave=noise(q*vec2(.16,.53)+vec2(.14,-.56)*t)+.52*noise(vec2(.79*q.x,q.y*2.12)+t*.97);
  float r=noise(q.yx*vec2(.43,.085)+t*.13);
  vec3 n=normalize(vec3(r*.153+.062*chop,1.,.195*wave+.061*swell+.112*chop));
  vec3 ref=reflect(ray,n);
  vec2 uv=gl_FragCoord.xy/screen;uv.y=1.-uv.y;
  uv+=n.xz*vec2(.12,.61)*smoothstep(.01,.17,-ray.y);
  vec3 reflected=texture2D(mirror,clamp(uv,.002,.998)).rgb;
  float fine=noise(q*.005+vec2(t*.008,0.))+.44*noise(q*.016);
  vec3 shallow=mix(vec3(.455,.728,.68),vec3(.118,.534,.582),smoothstep(-6.,74.,depth+26.*fine));
  vec3 deep=mix(vec3(.105,.36,.49),vec3(.085,.249,.388),smoothstep(200.,1640.,dist));
  vec3 base=mix(shallow,deep,smoothstep(58.,475.,depth+116.*fine));
  base+=vec3(.054,.086,.093)*(fine+.63*wave+swell*.25);
  float fres=pow(1.-max(0.,-dot(n,ray)),4.);
  vec3 color=mix(base,reflected,clamp(.08+.35*fres,.08,.46));
  float ridges=sin(.56*depth+1.63*t+3.7*swell+wave+chop+.93*sin(.07*P.x));
  color+=vec3(.072,.098,.113)*chop;
  color-=vec3(.07,.052,.053)*smoothstep(.18,.45,fine+swell*.3);
  float reef=length((vec2(P.x,-P.z)-vec2(238.,215.))/vec2(89.,109.));
  float wash=1.-smoothstep(.017,.165,abs(reef-1.+swell*.13));
  color*=1.-.24*wash;
  float foam=(1.-smoothstep(1.,49.,abs(depth)))*smoothstep(.32,1.16,ridges+wave*.8+fine*.45);
  foam+=1.-smoothstep(.6,5.9,abs(depth+wave*3.));
  foam+=wash*smoothstep(.01,.43,chop+wave+.08*sin(t*1.62));
  foam+=smoothstep(.49,.91,wave+swell*.24+chop*.46)*.52;
  color=mix(color,vec3(.925,.986,.977),clamp(foam,0.,.92));
  float b=max(0.,dot(ref,normalize(vec3(.55,.248,-.797))));
  float sparkle=smoothstep(.04,.39,-ray.y);
  color+=vec3(1.,.852,.61)*(.115*pow(b,43.)+sparkle*(1.54*pow(b,1390.)+.34*pow(b,183.)));
  color=mix(color,vec3(.77,.866,.925),1.-exp(-dist*.00032));
  gl_FragColor=vec4(color,1.);
 }`

const stone=`
 uniform sampler2D grain;
 varying vec3 pos,norm;
 varying float beach;
 float n(vec2 q){return texture2D(grain,q/256.,-.38).r-.5;}
 void main(){
  vec3 N=normalize(norm);
  vec2 u=vec2(pos.x+.37*pos.z,pos.z*.77+pos.y);
  vec2 v=vec2(-pos.z+.053*pos.y,pos.y*1.4+pos.x*.86);
  float moss=n(u*.051)+.59*n(v*.16)+.38*n(u*.77)+.26*n(v*1.96);
  float flecks=n(v*.88)+n(u*1.77)*.53;
  vec3 green=mix(vec3(.047,.123,.103),vec3(.41,.531,.254),clamp(.39+.62*moss+.23*flecks,0.,1.));
  vec3 rock=mix(vec3(.247,.247,.226),vec3(.717,.679,.58),clamp(.73+moss*.5+.38*flecks,0.,1.));
  float plants=smoothstep(.47,.835,N.y+.29*moss)*smoothstep(3.,13.,pos.y+moss*7.);
  vec3 c=mix(rock,green,plants);
  vec3 sand=mix(vec3(.788,.665,.49),vec3(1.,.922,.745),smoothstep(0.,1.17,pos.y+flecks*.17));
  sand+=vec3(.06,.08,.09)*moss+flecks*.068;
  c=mix(c,sand,beach*(1.-smoothstep(2.52,4.06,pos.y+moss*.42)));
  c*=.728+.32*max(dot(N,normalize(vec3(.55,.78,-.39))),0.)+.096*flecks;
  c=mix(vec3(.856,.95,.946),c,smoothstep(.02,.56,pos.y+flecks*.19));
  float dist=distance(pos,cameraPosition);
  c=mix(c,vec3(.659,.803,.88),1.-exp(-dist*.00065));
  gl_FragColor=vec4(c,1.);
 }`

function shoreHeight(x,d){
 const offset=shore(x)-d,high=Math.max(0,offset-26)
 const y=.105*Math.min(offset,32)+Math.min(9,high*.139)*(.74+.2*Math.cos(x*.035)+.11*Math.sin(d*.23))
 return y+.1*Math.sin(x*.53+d*.09)
}

// Gridded landforms with independent slopes, coves and eroded granite edges.
function terrain(scene,uniforms){
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
  attribute float sand;varying vec3 pos,norm;varying float beach;
  void main(){beach=sand;pos=position;norm=normal;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,fragmentShader:stone})
 function grid(nx,ny,coords,sand){
  const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...coords((i%(nx+1))/nx,Math.floor(i/(nx+1))/ny))
  g.setAttribute('sand',new T.BufferAttribute(new Float32Array(p.count).fill(sand),1))
  g.computeVertexNormals()
  const normal=g.attributes.normal
  for(let i=0;i<p.count;i++)if(normal.getY(i)<0)normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i))
  scene.add(new T.Mesh(g,material))
 }
 for(let chunk=-1;chunk<10;chunk++){
  grid(268,44,(u,v)=>{
   const x=1000*(chunk+u),offset=420*v*v-15
   const d=shore(x)-offset
   return [x,shoreHeight(x,d),-d]
  },1)
 }
 function island(cx,cd,rx,rd,h,phase=0){
  function height(x,d){
   const a=(x-cx)/rx,b=(d-cd)/rd
   const ridge=Math.hypot(a,b+.13*Math.sin(4*a+phase))
   const crest=1-ridge*ridge+.12*Math.sin(9*a+phase+3*b)+.089*Math.cos(14*b+5*a)+.055*Math.sin(21*a+19*b)+.025*Math.sin(36*a-13*b+phase)
   return h*(.95*crest+.02*Math.sin(.13*x+.06*d)+.016*Math.cos(.073*x-.15*d))
  }
  grid(h>45?98:44,h>45?51:28,(u,v)=>{
   const x=cx+(u-.5)*2.57*rx,d=cd+(v-.5)*2.62*rd
   return [x,height(x,d),-d]
  },0)
  return height
 }
 for(const [i,x] of [-800,540,1750,3450,4900,6240,8050,9300].entries()){
  island(x,2070+570*Math.sin(i*3.97),830+235*Math.cos(i*3),540,147+104*Math.sin(i*1.67),i*5)
 }
 const cape=island(238,215,85,105,13)
 const wind=island(1880,620,697,318,113,2.4)
 island(1120,1014,313,184,69,2)
 island(3180,1390,232,116,44,1)
 island(4650,442,404,207,78,5)
 island(5870,990,507,283,119,3.7)
 island(6800,242,223,143,39,4)
 island(7920,556,265,175,88,6)
 island(375,749,117,89,28,3)
 island(7260,838,125,74,27,2)
 return {cape,wind}
}

function landmarks(scene,heights){
 const random=randomStream(307),matrix=new T.Object3D(),batches=new Map()
 const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,14)
 const tower=new T.CylinderGeometry(.72,1,1,40)
 const boulder=new T.IcosahedronGeometry(1,1)
 const rockPos=boulder.attributes.position
 for(let i=0;i<rockPos.count;i++){
  const x=rockPos.getX(i),y=rockPos.getY(i),z=rockPos.getZ(i)
  rockPos.setXYZ(i,x+.26*y,Math.min(.52+.1*z,y+.11*Math.sin(7*x+z)),z+.28*Math.sin(x*3+y*2))
 }
 boulder.computeVertexNormals()
 const scrub=new T.IcosahedronGeometry(1,0)
 const leaves=scrub.attributes.position
 for(let i=0;i<leaves.count;i++){
  const x=leaves.getX(i),y=leaves.getY(i),z=leaves.getZ(i)
  leaves.setXYZ(i,x+y*.26,y*.77+z*.22,z+x*.27)
 }
 scrub.computeVertexNormals()
 const bark=new T.MeshLambertMaterial({flatShading:true})
 bark.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wp; varying vec3 local;\n'+s.vertexShader.replace('#include <project_vertex>',`
    wp=(instanceMatrix*vec4(transformed,1.)).xyz;local=position;
    #include <project_vertex>`)
  s.fragmentShader='varying vec3 wp; varying vec3 local;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 p=floor(wp*12.);
    float grain=fract(sin(dot(p,vec3(.172,8.368,2.58)))*43675.238);
    float stratum=sin(7.*wp.y+.26*wp.z+2.*sin(3.*wp.x));
    outgoingLight*=(.61+.52*grain+.1*stratum)*(.52+.65*smoothstep(-.92,.54,local.y));
    outgoingLight*=.54+.46*smoothstep(.31,1.88,wp.y);
    #include <opaque_fragment>`)
 }
 const light=new T.MeshLambertMaterial()
 function place(g,c,x,y,d,w,h,l,rx=0,ry=0,rz=0){
  matrix.position.set(x,y,-d);matrix.scale.set(w,h,l)
  matrix.rotation.set(rx,ry,rz);matrix.updateMatrix()
  if(!batches.has(g))batches.set(g,[])
  batches.get(g).push([matrix.matrix.clone(),new T.Color(c)])
 }
 function beacon(x,d,h){
  const y=h(x,d),red=0xdc3e2a,cream=0xffebcd
  const drum=(offset,r,height,c,g=pole)=>place(g,c,x,y+offset,d,r,height,r)
  drum(-1,8,5,0x9c9689)
  drum(1.65,6.3,.61,cream)
  drum(16.7,4.89,30,red,tower)
  for(const i of [4,10,16,22,28]){
   const r=4.89-1.39*i/30
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    place(box,0x3c4846,x+r*Math.sin(a),y+i,d-r*Math.cos(a),.73,1.41,.35,0,a)
   }
  }
  drum(31.7,5.13,1,cream);drum(32.5,4.83,.6,red)
  drum(34.94,3.3,4.6,0x334b58)
  drum(37.37,4,.56,cream)
  drum(38.41,3.7,1.63,red,tower)
  drum(39.77,.131,2.9,0x503b31)
  for(let j=0;j<24;j++){
   const a=j*Math.PI/12
   place(pole,cream,x+4.51*Math.sin(a),y+33.34,d-4.51*Math.cos(a),.064,1.14,.064)
   place(box,cream,x+4.51*Math.sin(a),y+33.9,d-4.51*Math.cos(a),1.21,.083,.087,0,a)
   if(j%3===0)place(box,red,x+3.32*Math.sin(a),y+35.16,d-3.32*Math.cos(a),.16,4.31,.21,0,a)
  }
  // Granite landing and a low service house on the promontory.
  place(box,0xf4e6c9,x+14,y+.87,d,13.2,4.8,7.8)
  place(box,0xb76342,x+14,y+3.4,d,14,.79,8.5)
  for(let j=0;j<3;j++)place(box,0x566369,x+10+j*4,y+1.27,d-3.98,1.7,1.9,.1)
  for(let i=0;i<364;i++){
   const a=random()*6.28,r=.72+random()*.41,s=.38+random()**2*6.4
   place(boulder,random()>.55?0x806f60:0xb8a58e,x+80*r*Math.cos(a),.63,d+108*r*Math.sin(a),s,s*.86,s*1.3,random()-.51,a,random()-.42)
  }
 }
 beacon(238,214,heights.cape)
 // Individual crowns clump at the edges of the island and hillside.
 for(let i=0;i<8400;i++){
  const near=i<1200,x=near?238+(random()-.5)*158:1880+(random()-.5)*1460
  const d=near?215+(random()-.5)*195:620-random()*350
  const h=near?heights.cape(x,d):heights.wind(x,d)
  if(h<(near?3:8)||near&&Math.hypot(x-238,d-214)<21)continue
  const size=near?.87+random()*2.56:1.94+random()*6.5
  const tint=near?[0x65733f,0x6f793a,0x687535,0x516238]:[0x3e5944,0x425f46,0x547048,0x496248]
  place(scrub,tint[i%4],x,h+.049*size,d,size*1.31,size,size*1.27,.27,random()*3)
 }
 for(let i=0;i<3600;i++){
  const x=random()*8400,offset=42+random()*22
  const d=shore(x)-offset
  if(d<15||d>165)continue
  const size=.53+random()*1.57
  place(scrub,i%3?0x728143:0x405e34,x,shoreHeight(x,d)+.12*size,d,size*1.6,size,size*1.22,.18,x)
 }
 const rotors=[]
 for(let i=0;i<9;i++){
  const x=1370+i*123,d=600+54*Math.cos(i*2.63)
  const y=heights.wind(x,d)
  const c=0xf5f4ec
  place(tower,c,x,y+26,d,1.66,62,1.66)
  place(box,c,x,y+57,d,3.4,3,6.8)
  const rotor=new T.Group()
  rotor.position.set(x,y+57,-d+4)
  const blade=new T.CylinderGeometry(.14,1.15,27,8)
  const white=new T.MeshLambertMaterial({color:c})
  for(let j=0;j<3;j++){
   const m=new T.Mesh(blade,white),a=j*2.094395
   m.position.set(-13.5*Math.sin(a),13.5*Math.cos(a),0)
   m.rotation.z=a;m.scale.z=.38
   rotor.add(m)
  }
  scene.add(rotor);rotors.push(rotor)
 }
 // Sweeping road bridge with a navigation span in the middle.
 const deck=x=>21+19*Math.exp(-((x-3630)**2)/118000)
 for(let x=2460;x<4710;x+=45){
  const a=deck(x),b=deck(x+45),d=356+.00024*(x-3660)**2,e=356+.00024*(x+45-3660)**2
  const y=(a+b)*.5,angle=Math.atan2(e-d,45)
  for(const [dy,w,h,c] of [[0,10,3.4,0x999b97],[2,14,.74,0xe3ded5],[2.78,13,.38,0x9aafba]]){
   place(box,c,x+22.5,y+dy,(d+e)*.5,Math.hypot(45,e-d)+.38,h,w,0,angle,Math.atan2(b-a,45))
  }
  place(box,0xb7af9d,x,a*.5-1,d,3.3,a+1,7.5)
  place(box,0x85857c,x,.7,d,5.2,2,9.6)
  place(pole,0x797d7d,x,a+6,d-6,.14,7,.14)
 }
 // Fishing rafts and timber walkways near the harbour.
 for(let i=0;i<7;i++){
  const x=4830+i*179,d=200+random()*190
  for(let j=0;j<10;j++)for(let k=0;k<6;k++){
   const a=x+10*j,b=d+9*k
   place(box,0x795c44,a,.69,b,10,.36,.71)
   place(box,0xa27e59,a+5,.68,b+4.5,.69,.47,9)
   place(pole,0x3284a0,a+4.4,.27,b,.66,.72,.66)
  }
  place(box,0xf1e2c8,x+9,2.26,d+12,11,3.4,6)
  place(box,i%2?0x2b80b5:0xb8452c,x+9,4.1,d+12,12,.51,7)
 }
 const craft=[]
 for(const [x,d] of [[39,258],[362,473],[915,215],[1200,334],[2310,277],[2810,205],[3550,570],[3921,214],[4150,290],[5210,153],[5420,340],[5670,347],[6210,255],[6400,450],[7100,235],[7350,187],[7650,414],[8030,247]]){
  const boat=new T.Group()
  boat.position.set(x,0,-d)
  const hull=(color,x,y,z,l,h,w)=>{
   const m=new T.Mesh(box,new T.MeshLambertMaterial({color}))
   m.scale.set(l,h,w);m.position.set(x,y,z);boat.add(m)
   return m
  }
  const blue=0x187299,red=0xc44529
  hull(0x463d3a,0,.45,0,18,1.38,5)
  hull(random()>.46?red:blue,0,1.48,0,18,.86,5.1)
  hull(0xffedd0,0,1.982,0,18.5,.22,5.22)
  hull(0xeeeade,2,3,0,5,2.3,4.23)
  hull(0x324657,2,3.53,0,5.2,.94,4.31)
  hull(blue,2,4.3,0,5.77,.44,4.56)
  hull(0x63594e,1,6,0,.134,10,.134)
  hull(red,2,10,0,2.02,1.36,.08)
  hull(0x6b6460,-4,5,0,.143,6,.143).rotation.z=.62
  boat.rotation.y=random()*.91-.51
  scene.add(boat)
  craft.push({boat,x,d})
 }
 // Partition by kilometre so the GPU can skip hot spots behind the seat.
 const clusters=[]
 for(const [g,all] of batches){
  const buckets=new Map()
  for(const item of all){
   const key=Math.floor(item[0].elements[12]/1000)
   if(!buckets.has(key))buckets.set(key,[])
   buckets.get(key).push(item)
  }
  for(const [key,items] of buckets){
  const instances=new T.InstancedMesh(g,g===boulder||g===scrub?bark:light,items.length)
  items.forEach(([m,c],i)=>{instances.setMatrixAt(i,m);instances.setColorAt(i,c)})
  scene.add(instances)
  clusters.push({mesh:instances,x:key*1000+500})
  }
 }
 return t=>{
  for(const group of clusters)group.mesh.visible=Math.abs(t*47-group.x)<4100
  rotors.forEach((m,i)=>m.rotation.z=i*3.15-t*(.74+i*.013))
  craft.forEach(({boat,x,d},i)=>{
   boat.position.set(x+18*Math.sin(t*.027+i),.24*Math.sin(t*1.91+i),-d)
   boat.rotation.z=.04*Math.sin(t*1.4+i)
  })
 }
}

export async function coast(scene){
 const sky=await new T.TextureLoader().loadAsync(new URL('../assets/lake/light.jpg',import.meta.url).href)
 const rand=randomStream(1809)
 const grain=new T.DataTexture(Uint8Array.from({length:65536},()=>rand()*256),256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 const reflection=new T.WebGLRenderTarget(512,288)
 const uniforms={sky:{value:sky},grain:{value:grain},mirror:{value:reflection.texture},screen:{value:new T.Vector2()},clock:{value:0}}
 const shader=code=>new T.ShaderMaterial({uniforms,vertexShader:basicVertex,fragmentShader:code,side:T.DoubleSide,defines:{EAST:1}})
 const dome=new T.Mesh(new T.SphereGeometry(25000,40,25),shader(skyCode.replace('.767,.276,-.579','.55,.248,-.797')))
 dome.material.depthWrite=false;dome.renderOrder=-1;scene.add(dome)
 const land=terrain(scene,uniforms),animate=landmarks(scene,land)
 const water=new T.Mesh(new T.PlaneGeometry(48000,31000),shader(ocean))
 water.rotation.x=-Math.PI/2
 water.position.set(4000,0,-11500);scene.add(water)
 scene.fog=new T.FogExp2(0xc5dbe6,.00082)
 const sun=new T.DirectionalLight(0xffefd6,2.12);sun.position.set(5,7,-4)
 scene.add(sun,new T.HemisphereLight(0xf6fcff,0xb0c3d9,1.76))
 let train
 const mirror=new T.PerspectiveCamera()
 return (renderer,camera,t,moving,external=null,target=null)=>{
  const x=t*47
  camera.position.set(x,35,0)
  if(external&&!train)train=outsideTrain(scene,sky)
  train?.(camera,x,external)
  dome.position.copy(camera.position)
  uniforms.clock.value=t
  animate(t)
  if(target)uniforms.screen.value.set(target.width,target.height)
  else renderer.getDrawingBufferSize(uniforms.screen.value)
  mirror.copy(camera)
  mirror.position.y*=-1;mirror.rotation.x*=-1
  water.visible=false
  renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
  water.visible=true
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  if(target)renderer.setRenderTarget(null)
 }
}
