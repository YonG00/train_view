import {localHorizon} from './horizon.js?v=range8'
import {inland,coastSlope} from './inland.js?v=ridge9'
import {headlands} from './headlands.js?v=land5'
import * as T from './three.module.min.js'
import {bridgeTraffic} from './vehicles.js'
import {flock} from './countryside.js?v=sea3'
import {fishing} from './fishing.js?v=land5'
import {daylight,dataFile} from './landscape-data.js'
import {coastWoodland,woodlandData} from './forest.js?v=land5'
import {seaMesh} from './swell.js?v=land5'
import {skyCode} from './sky.js?v=range8'
import {atmosphere,lamps,waterLight,skyLighting} from './climate.js?v=range8'
import {basicVertex} from './gorge-shaders.js?v=range8'
import {randomStream} from './random.js'
import {outsideTrain} from './train.js?v=ridge9'

// Nan'ao-inspired visual itinerary. x runs along the viaduct, d out to sea.
// The beach profile is shared by the ground mesh and the moving surf.
const coastLine=`float shore(float x){
 return 67.+29.*sin(x*.006)+14.*sin(x*.017)+12.*cos(x*.031)-27.*exp(-.000093*(x-232.)*(x-232.))
 -152.*smoothstep(2420.,3130.,x)*(1.-smoothstep(4180.,4780.,x))
 +82.*smoothstep(6260.,6770.,x)*(1.-smoothstep(6880.,7450.,x));
}`
const smooth=(a,b,x)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)}
const shore=x=>67+29*Math.sin(x*.006)+14*Math.sin(x*.017)+12*Math.cos(x*.031)-27*Math.exp(-.000093*(x-232)**2)
 -152*smooth(2420,3130,x)*(1-smooth(4180,4780,x))
 +82*smooth(6260,6770,x)*(1-smooth(6880,7450,x))

const ocean=waterLight+coastLine+`
 varying vec3 P,swellData;
 uniform float clock;
 uniform sampler2D grain,mirror;
 uniform vec2 screen;
 uniform vec3 shoal,deep;
 float noise(vec2 p){return texture2D(grain,p/256.,-.7).r-.5;}
 // A fixed LOD turns into crawling pixels at grazing angles, while automatic
 // isotropic mip selection turns the whole bay into a flat mirror. Integrate
 // the long footprint only partially and fade unresolved waves to sky colour.
 float ripple(vec2 p){
  vec2 footprint=fwidth(p);
  float lod=clamp(log2(.54+.24*length(footprint)),0.,1.65);
  return textureLod(grain,p/256.,lod).r-.5;
 }
 void main(){
  vec3 ray=normalize(P-cameraPosition);
  float t=clock,dist=distance(P,cameraPosition);
  vec2 q=P.xz;
  float depth=-q.y-shore(q.x);
  mat2 rotate=mat2(.82,.572,-.572,.82);
  vec2 swellUV=rotate*q;
  float swell=noise(swellUV*vec2(.052,.121)+t*vec2(.085,.25));
  float wind=noise(q*.013+t*.022)+.6*noise(swellUV*.035);
  float wave=ripple((q+.29*swellUV)*vec2(.19,.52)+t*vec2(-.11,.66));
  float chop=ripple((q-.42*swellUV)*vec2(.91,1.88)-t*vec2(.5,1.13));
  float crossSea=ripple(swellUV*vec2(.48,1.17)+vec2(t*.4,-.58*t));
  float fleck=ripple(q*vec2(2.75,3.21)+swellUV.yx-.79*t);
  float gust=clamp(.86+.48*wind,.51,1.14);
  vec2 slope=vec2(.128*crossSea+.076*chop-.043*wave,
                  .146*wave+.072*swell+.092*chop+.056*crossSea);
  slope=gust*(slope+fleck*vec2(.057,.085))*(.84+.63*rain)-swellData.xy;
  vec4 impacts=waterRain(q,t,fleck);
  slope+=.16*impacts.xy;
  float foamTop=swellData.z+.34*chop+.16*crossSea;
  slope+=.024*vec2(wave,swell)*sin(.182*q.y+.116*q.x+t*.77);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 ref=reflect(ray,n);
  vec2 uv=gl_FragCoord.xy/screen;uv.y=1.-uv.y;
  uv+=slope*vec2(.17,.64)*smoothstep(.0,.15,-ray.y);
  vec3 reflection=texture2D(mirror,clamp(uv,.002,.998)).rgb;

  float shelf=noise(q*.0038)+.56*noise(q*.0096)+.4*wind;
  float basin=smoothstep(-7.,118.,depth+28.*shelf+8.*swell);
  vec3 shallows=mix(shoal+vec3(.36,.193,.108)*(1.-.57*overcast),shoal,basin);
  vec3 blue=deep+vec3(.025,.087,.079)*(1.-smoothstep(240.,1200.,dist))*(1.-rain);
  vec3 color=mix(shallows,blue,smoothstep(44.,386.,depth+139.*shelf));
  color+=vec3(.029,.077,.075)*(shelf+.35*swell);
  color+=vec3(.013,.057,.068)*(swellData.z+wave*.5);
  color*=1.-.21*smoothstep(.026,.149,swellData.y);
  float fres=pow(clamp(1.+dot(n,ray),0.,1.),4.);
  // Rain breaks up reflections. Retain cool shadows and the foamy shore.
  float reflectance=(.094+.344*fres)*(1.-.57*rain);
  color=mix(color,reflection,reflectance);
  color+=overcast*vec3(.006,.016,.011)*shelf;
  color+=vec3(.078,.114,.126)*(wave*.52+chop*.42+crossSea*.42+fleck*.49)*gust;

  // Overlapping breakers roll towards the beach. Foam decays in patches
  // after each crest. The local shoreline normal sets their actual spacing.
  float dx=(shore(q.x+1.)-shore(q.x-1.))*.5;
  float beach=depth*inversesqrt(1.+dx*dx);
  float advance=depth+5.17*t+2.*swell+.84*wave+1.2*wind+chop;
  float phase=fract(advance/17.75+.11*sin(q.x*.109+t*.31)+.065*sin(q.x*.057)+.42);
  float crest=smoothstep(.38,.68,phase)*(1.-smoothstep(.71,.97,phase));
  float air=1.21*chop+.9*fleck+.66*crossSea+.62*wave+.23*wind;
  float foam=smoothstep(.28,.98,crest+.77*air)*(1.-smoothstep(0.,36.+14.*wind,abs(beach)));
  foam+=1.-smoothstep(.18,3.6,abs(beach+1.6*swell+.76*chop));
  float reef=length((vec2(q.x,-q.y)-vec2(238.,215.))/vec2(89.,109.));
  float wash=1.-smoothstep(.02,.186,abs(reef-1.+swell*.17));
  color*=1.-.36*wash;
  foam+=wash*smoothstep(-.32,.57,air+.17*sin(t*1.33+q.x*.33));
  foam+=.46*smoothstep(.71,1.14,air+swell*.45);
  foam+=smoothstep(.41,.94,foamTop)*smoothstep(-.12,.69,air+.32)*(.53+.31*rain);
  foam+=smoothstep(.14,.46,foamTop)*(1.-smoothstep(2.,38.,abs(depth)))*(.7+.44*air);
  color=mix(color,vec3(.951,.992,.982),clamp(foam,0.,.91));
  // The shadow follows the curved, rising road deck.
  float y=21.+19.*exp(-pow(abs(q.x-3610.)*.00291,2.));
  float distBridge=abs(-q.y+.99*y-356.-.00024*(q.x+.76*y-3660.)*(q.x+.76*y-3660.));
  color*=1.-.24*(1.-smoothstep(4.,14.,distBridge))*(1.-smoothstep(1015.,1130.,abs(q.x-3585.)));
  vec3 oceanLight=waterFinish(color,ray,ref,dist,fleck,q);
  // Overcast skies desaturate foam, but light still passes through the
  // shallow shelf and the unbroken parts of a crest.
  vec3 pigment=color-vec3(dot(color,vec3(.24,.66,.1)));
  oceanLight+=pigment*.36*overcast*(1.-night)*exp(-dist*mist)*(1.-.58*rain);
  gl_FragColor=vec4(wetSurface(oceanLight,impacts,dist),1.);
 }`

const stone=`
 uniform sampler2D grain;
 varying vec3 pos,norm;
 varying float wooded,light;
 float n(vec2 q){return texture2D(grain,q/256.,-.52).r-.5;}
 void main(){
  if(pos.y<-.015&&cameraPosition.y<0.)discard;
  vec3 N=normalize(norm);
  vec2 u=vec2(pos.x+.37*pos.z,pos.z*.77+pos.y);
  vec2 v=vec2(pos.x-.25*pos.z+.38*pos.y,.47*pos.z+pos.y*1.4-pos.x*.86);
  float broad=n(u*.014)+.48*n(v*.031);
  float moss=n(u*.051)+.59*n(v*.16)+.38*n(u*.77)+.26*n(v*1.96);
  float flecks=n(v*.88)+n(u*1.77)*.53;
  float ridges=n(u*.29)+n(v*.58)*.52;
  vec3 green=mix(vec3(.042,.113,.088),vec3(.329,.427,.196),clamp(.37+.37*broad+.67*moss+.17*flecks,0.,1.));
  vec3 rock=mix(vec3(.192,.168,.153),vec3(.676,.641,.57),clamp(.65+moss*.47+.51*flecks+.34*ridges,0.,1.));
  float plants=smoothstep(.42,.79,N.y+.25*moss)*smoothstep(2.4,9.,pos.y+moss*5.);
  vec3 c=mix(rock,green,plants);
  vec3 sun=vec3(.55,.248,-.797);
  float direct=light*smoothstep(-.12,.77,dot(N,sun)+.11*ridges);
  c*=vec3(.61,.683,.78)+vec3(.79,.68,.49)*direct+.088*flecks+.158*ridges;
  c*=.81+.19*smoothstep(.14,1.64,pos.y+.43*moss);
  // Contact shade and the taper of the light tower on the sloping ground.
  vec2 delta=pos.xz-vec2(238.,-214.);
  float along=clamp(dot(delta,-sun.xz),0.,52.);
  float penumbra=length(delta+along*sun.xz);
  c*=.99-.41*(1.-smoothstep(3.1,6.6+along*.059,penumbra));
  c*=.75+.25*smoothstep(5.,11.,length(delta));
  float dist=distance(pos,cameraPosition);
  float alignment=max(0.,dot(normalize(pos-cameraPosition),sun));
  vec3 mist=mix(vec3(.52,.68,.791),vec3(.96,.916,.805),pow(alignment,5.)*.72);
  float humidity=exp(-pos.y*.006);
  float canopy=n(pos.xy*.159+pos.z*vec2(.089,-.13))+.74*n(pos.xy*.301);
  c+=(.12*canopy+.046*broad)*smoothstep(22.,64.,pos.y);
  c*=.82+.32*N.y+.25*direct;
  if(wooded>.5){
   // Stands continue down the shaded slopes. Expose weathered granite
   // at the waterline and where the face is too steep for a deep canopy.
   float glade=smoothstep(-.27,.49,broad+.49*moss);
   float rim=smoothstep(-.22,.72,dot(N,sun)+.21*canopy)*light;
   vec3 leaf=mix(vec3(.028,.092,.077),vec3(.112,.196,.128),glade);
   leaf+=mix(vec3(.153,.226,.115),vec3(.305,.322,.142),glade)*rim;
   float slopeLight=dot(N,vec3(.78,.21,.59));
   float aspect=smoothstep(-.04,.62,slopeLight+.1*moss);
   leaf+=vec3(.091,.109,.058)*aspect*light;
   leaf*=.73+.32*light+.41*canopy+.33*flecks+.28*ridges;
   float cover=smoothstep(.46,.78,N.y+.11*moss)*smoothstep(.9,5.7,pos.y+2.*moss);
   c=mix(rock*(.58+.37*direct),leaf,cover);
  }
  float haze=1.-exp(-dist*(.00036+.00024*humidity));
  if(wooded>.5){
   // Layer cooler silhouettes beyond the near forest in the humid sea air.
   float farBank=smoothstep(1160.,2280.,dist);
   mist=mix(mist,vec3(.506,.64,.746),.64*farBank);
   haze=1.-exp(-dist*(.00029+.00021*humidity+.00022*farBank));
  }
  c=mix(c,mist,haze);
  c+=vec3(.86,.91,.89)*.057*smoothstep(620.,2400.,dist)*exp(-abs(pos.y-44.-broad*40.)*.022);
  gl_FragColor=vec4(c,1.);
 }`
export function shoreHeight(x,d){
 const offset=shore(x)-d,high=Math.max(0,offset-26)
 const y=.105*Math.min(offset,32)+Math.min(9,high*.115)*(.67+.12*Math.cos(x*.035)+.08*Math.sin(d*.23))
 return y+.1*Math.sin(x*.53+d*.09)
}

// Gridded landforms with independent slopes, coves and eroded granite edges.
function terrain(scene,uniforms,relief){
 const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
  attribute float forest,exposure;varying vec3 pos,norm;varying float wooded,light;
  void main(){wooded=forest;light=exposure;pos=position;norm=normal;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,fragmentShader:stone})
 function grid(nx,ny,coords,forest){
  const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position
  const light=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
   const [x,y,z,sun=1]=coords((i%(nx+1))/nx,Math.floor(i/(nx+1))/ny)
   p.setXYZ(i,x,y,z);light[i]=sun
  }
  g.setAttribute('exposure',new T.BufferAttribute(light,1))
  g.setAttribute('forest',new T.BufferAttribute(new Float32Array(p.count).fill(forest),1))
  g.computeVertexNormals()
  const normal=g.attributes.normal
  for(let i=0;i<p.count;i++)if(normal.getY(i)<0)normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i))
  // Fully submerged triangles cannot contribute in either the main view
  // or the mirror. Preserve the original normals at the trimmed shoreline.
  const index=g.index.array
  let count=0
  for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   if(p.getY(a)<-1&&p.getY(b)<-1&&p.getY(c)<-1)continue
   index[count++]=a;index[count++]=b;index[count++]=c
  }
  if(!count){g.dispose();return}
  g.setDrawRange(0,count)
  scene.add(new T.Mesh(g,material))
 }
 const hills=headlands(relief,grid)
 const islets=[]
 function island(cx,cd,rx,rd,h,phase=0){
  function height(x,d){
   const a=(x-cx)/rx,b=(d-cd)/rd
   const ridge=Math.hypot(a,b+.13*Math.sin(4*a+phase))
   const crest=1-ridge*ridge+.12*Math.sin(9*a+phase+3*b)+.089*Math.cos(14*b+5*a)+.055*Math.sin(21*a+19*b)+.025*Math.sin(36*a-13*b+phase)
   return h*(.95*crest+.02*Math.sin(.13*x+.06*d)+.016*Math.cos(.073*x-.15*d))
  }
  islets.push({cx,cd,rx,rd,height})
  grid(h>45?136:82,h>45?84:62,(u,v)=>{
   const x=cx+(u-.5)*2.57*rx,d=cd+(v-.5)*2.62*rd
   return [x,height(x,d),-d]
  },0)
  return height
 }
 const cape=island(238,215,85,105,13)
 // Low abutments where the road bridge meets the water.
 island(2440,710,166,92,16,1)
 island(4740,623,184,94,19,5)
 island(6100,442,88,64,15,2.17)
 return {cape,islets,...hills}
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
 const bark=new T.MeshLambertMaterial({flatShading:true})
 bark.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wp; varying vec3 local;\n'+s.vertexShader.replace('#include <project_vertex>',`
    wp=(instanceMatrix*vec4(transformed,1.)).xyz;local=position;
    #include <project_vertex>`)
  s.fragmentShader='varying vec3 wp; varying vec3 local;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 p=floor(wp*12.);
    float grain=fract(sin(dot(p,vec3(.172,8.368,2.58)))*43675.238);
    float stratum=sin(7.*wp.y+.26*wp.z+2.*sin(3.*wp.x));
    outgoingLight*=(.74+.23*grain+.094*stratum)*(.52+.65*smoothstep(-.92,.54,local.y));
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
  const y=h(x,d),red=0xe43b21,cream=0xffebcd
  const drum=(offset,r,height,c,g=pole)=>place(g,c,x,y+offset,d,r,height,r)
  drum(-1,8,5,0x9c9689)
  drum(1.65,6.3,.61,cream)
  drum(16.7,4.89,30,red,tower)
  drum(2.37,5.09,1.3,0xa83221)
  drum(30.63,4.28,.36,cream)
  drum(31.01,4.63,.38,0xb3321f)
  drum(36.97,3.41,.19,0xd3c6b4)
  for(const i of [4,10,16,22,28]){
   const r=4.89-1.39*i/30
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    for(const [offset,w,h,c] of [[.02,1.12,1.81,0xeaa875],[.13,.79,1.48,0x202d34]]){
     place(box,c,x+(r+offset)*Math.sin(a),y+i,d-(r+offset)*Math.cos(a),w,h,.24,0,a)
    }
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
  const lens=new T.Mesh(new T.SphereGeometry(.61,12,8),new T.MeshBasicMaterial({color:0xffebae}))
  lens.position.set(x,y+35,-d+3.18)
  scene.add(lens)
  // Granite landing and a low service house on the promontory.
  place(box,0xf4e6c9,x+14,y+.87,d,13.2,4.8,7.8)
  place(box,0xb76342,x+14,y+3.4,d,14,.79,8.5)
  for(let j=0;j<3;j++)place(box,0x566369,x+10+j*4,y+1.27,d-3.98,1.7,1.9,.1)
  for(let i=0;i<364;i++){
   const a=random()*6.28,r=.72+random()*.41,s=.38+random()**2*6.4
   place(boulder,random()>.55?0x645953:0x988978,x+80*r*Math.cos(a),.63,d+108*r*Math.sin(a),s,s*.86,s*1.3,random()-.51,a,random()-.42)
  }
 }
 beacon(238,214,heights.cape)
 // Scatter ridges of weathered stone along the actual waterline, using
 // grouped boulders at the foot of the slopes instead of a continuous ring.
 const scatter=randomStream(43102)
 for(const {cx,cd,rx,rd,height} of heights.islets){
  if(cd>720)continue
  for(let j=0;j<rx*.48;j++){
   const a=(scatter()-.5)*3.14,dx=rx*Math.sin(a),dd=-rd*Math.cos(a)
   let low=.5,high=1.3
   for(let k=0;k<7;k++){
    const r=(low+high)*.5
    if(height(cx+dx*r,cd+dd*r)>1.5)low=r
    else high=r
   }
   const size=(1.1+scatter()*3.7)*(cx===238?.71:1)
   for(let k=0;k<4;k++){
    const x=cx+dx*low+size*(scatter()-.5)*3,d=cd+dd*low+size*(scatter()-.5)*2
    const s=size*(.32+scatter()*.91),y=Math.max(0,height(x,d))
    if(y>11||d<shore(x)+2)continue
    place(boulder,k===2?0x756861:0x938b7d,x,y-.1*s,d,s,s*.93,s*1.4,.4*scatter(),a,.59*scatter())
   }
  }
 }
 // Leave sheltered coves clear, with broken groups of rocks along points.
 for(const [x,d] of heights.shoreline){
  if(.38+.28*Math.cos(.038*x)+.22*Math.sin(.069*d)<scatter())continue
  const scale=1.2+scatter()*3.8
  for(let k=0;k<5;k++){
   const s=scale*(.36+scatter()*.84)
   place(boulder,k%2?0x736f66:0x91857b,x+(scatter()-.5)*12,.17*s,d-scatter()*5,
    1.54*s,.91*s,1.15*s,scatter()*.62,scatter()*3,scatter()-.5)
  }
 }
 const rotors=[]
 for(let i=0;i<9;i++){
  const [x,d,y]=heights.crest(1340+i*143)
  const c=0xc9c9c1
  place(tower,c,x,y+31.5,d,2.48,75,2.48)
  place(box,c,x,y+69,d,4.3,4,8.9)
  const rotor=new T.Group()
  rotor.position.set(x,y+69,-d+4)
  const blade=new T.CylinderGeometry(.18,1.69,36,8)
  const white=new T.MeshLambertMaterial({color:c})
  for(let j=0;j<3;j++){
   const m=new T.Mesh(blade,white),a=j*2.094395
   m.position.set(-18*Math.sin(a),18*Math.cos(a),0)
   m.rotation.z=a;m.scale.z=.38
   rotor.add(m)
  }
  scene.add(rotor);rotors.push(rotor)
 }
 // Sweeping road bridge with a navigation span in the middle.
 const deck=x=>21+19*Math.exp(-((x-3630)**2)/118000)
 const traffic=bridgeTraffic(scene,deck)
 for(let x=2460;x<4710;x+=45){
  const a=deck(x),b=deck(x+45),d=356+.00024*(x-3660)**2,e=356+.00024*(x+45-3660)**2
  const y=(a+b)*.5,angle=Math.atan2(e-d,45)
  for(const [dy,w,h,c] of [[0,10,3.4,0x999b97],[2,14,.74,0xe3ded5],[2.78,13,.38,0x9aafba]]){
   place(box,c,x+22.5,y+dy,(d+e)*.5,Math.hypot(45,e-d)+.38,h,w,0,angle,Math.atan2(b-a,45))
  }
  // Expansion joints, paired bearings, salt marks and a flared pier cap.
  const span=Math.hypot(45,e-d),tilt=Math.atan2(b-a,span)
  for(const side of [-1,1]){
   const s=side*6.43
   for(const [dy,h,w,c] of [[2.85,.36,.34,0xb5b5ae],[3.42,.084,.12,0x6a7378]]){
    place(box,c,x+22.5+s*Math.sin(angle),y+dy,(d+e)*.5-s*Math.cos(angle),span+.2,h,w,0,angle,tilt)
   }
   place(box,0x525356,x,a-1.91,d+side*2.47,2.2,.65,1.71)
   place(box,0x77736e,x,a-2.18,d+side*2.47,2.47,.31,2.24)
  }
  place(box,0xb7af9d,x,a*.5-1,d,3.3,a-2,7.5)
  place(box,0xaaa798,x,a-2.68,d,5.85,1.02,9.18)
  place(box,0x696258,x,.85,d,4.33,2.97,8.67)
  place(box,0x7e8889,x,a+9.53,d-5.05,.19,.19,2.08)
  place(box,0xb9bcb7,x,a+9.47,d-3.94,.52,.32,1.11)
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
  // Deck planks, net floats, pitched shelters and a short radio mast.
  place(box,0x867159,x+45,.65,d+54,100,.44,.78)
  place(box,0x867159,x-5,.65,d+27,.68,.44,54)
  const blue=0x247997,roof=i%2?blue:0xad4936
  const a=x+9+(i%3)*19,b=d+10
  place(box,0x504b42,a,.65,b,17,.67,10)
  place(box,0xc6c5ac,a,2.47,b,11,3.12,6)
  for(const sign of [-1,1]){
   place(box,roof,a,4.41,b+sign*1.76,12.5,.22,3.72,-sign*.249)
   place(box,0xddd6be,a,4.12,b+sign*1.33,10.98,.61,2.81,-sign*.24)
   for(const off of [-3.88,2.48,3.86]){
    place(box,0x27434b,a+off,2.59,b+sign*3.04,1.21,1.47,.11)
    place(box,0xf5eac8,a+off,1.8,b+sign*3.14,1.38,.16,.32)
   }
   place(box,blue,a-1.15,2.12,b+sign*3.04,1.46,2.4,.19)
   place(pole,0x6c6357,a+sign*7,3.73,b-3.9,.087,6.5,.087)
   place(pole,blue,a+sign*6.64,1.54,b-1.86,.62,1.27,.62)
  }
  for(let j=0;j<20;j++){
   const f=x-2.8+j*5
   place(box,j%4?0x225263:0x297f9e,f,.19,d,3.94,.65,1.02)
   place(pole,j%3?0xd1b770:0xe67836,f,.95,d+.47,.21,.46,.21)
  }
  for(let j=0;j<4;j++)place(box,0x394d5a,a-4+j*1.26,4.76,b-1.42,1.18,.13,2.58,.248)
  place(pole,0x574e43,a+4.64,5.3,b,.093,7.5,.093)
  place(box,0xd55333,a+3.49,8.42,b,2.31,1.23,.074)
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
  const instances=new T.InstancedMesh(g,g===boulder?bark:light,items.length)
  items.forEach(([m,c],i)=>{instances.setMatrixAt(i,m);instances.setColorAt(i,c)})
  scene.add(instances)
  clusters.push({mesh:instances,x:key*1000+500})
  }
 }
 return t=>{
  traffic(t)
  for(const group of clusters)group.mesh.visible=Math.abs(t*47-group.x)<4100
  rotors.forEach((m,i)=>m.rotation.z=i*3.15-t*(.74+i*.013))
 }
}

export async function coast(scene,climate){
 const [sky,canopy,raw]=await Promise.all([daylight(),woodlandData(),dataFile('coast/nanao.bin',768*337*2)])
 const rand=randomStream(1809)
 const grain=new T.DataTexture(Uint8Array.from({length:65536},()=>rand()*256),256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 const reflection=new T.WebGLRenderTarget(512,288)
 const uniforms={...climate.uniforms,canopy:{value:canopy},sky:{value:sky},grain:{value:grain},mirror:{value:reflection.texture},screen:{value:new T.Vector2()},clock:{value:0}}
 const shader=code=>new T.ShaderMaterial({uniforms,vertexShader:basicVertex,fragmentShader:code,side:T.DoubleSide,defines:{EAST:1}})
 const dome=new T.Mesh(new T.SphereGeometry(25000,40,25),shader(skyCode))
 dome.material.depthWrite=false;dome.renderOrder=-1;scene.add(dome)
 const relief=new Uint8Array(raw)
 const land=terrain(scene,uniforms,relief)
 const updateHorizon=localHorizon(scene,dome,uniforms)
 const animate=landmarks(scene,land)
 const boats=fishing(scene,uniforms),birds=flock(scene,true)
 const forest=coastWoodland(scene,uniforms,land,shore,shoreHeight)
 const water=seaMesh(uniforms,coastLine,ocean)
 scene.add(water)
 const points=[[238,land.cape(238,214)+35,-210,3.15]]
 for(let x=2460;x<4710;x+=45)
  points.push([x,30+19*Math.exp(-((x-3630)**2)/118000),-350-.00024*(x-3660)**2,1.33])
 const right=inland(scene,uniforms,coastSlope(relief,shoreHeight),points,true)
 lamps(scene,climate.uniforms,points)
 const shade=atmosphere(scene,climate.uniforms,dome,water)
 shade()
 scene.fog=new T.FogExp2(0xc5dbe6,.00058)
 const sun=new T.DirectionalLight(0xffefd6,2.12);sun.position.set(5,7,-4)
 scene.add(sun,new T.HemisphereLight(0xf6fcff,0xb0c3d9,1.76))
 let train
 const lighting=skyLighting(scene,climate.uniforms)
 const mirror=new T.PerspectiveCamera()
 const render=(renderer,camera,t,moving,external=null,target=null,farWindow=false)=>{
  const x=t*47
  lighting();updateHorizon()
  camera.position.set(x,35,0)
  if(external&&!train){train=outsideTrain(scene,sky,climate.uniforms);shade()}
  train?.(camera,x,external)
  dome.position.copy(camera.position)
  uniforms.clock.value=t
  animate(t);forest(x);right(x,farWindow||!!external);boats(t);birds(t)
  if(target)uniforms.screen.value.set(target.width,target.height)
  else renderer.getDrawingBufferSize(uniforms.screen.value)
  if((camera.aspect<1)!==(reflection.width<reflection.height))reflection.setSize(reflection.height,reflection.width)
  mirror.copy(camera)
  mirror.position.y*=-1;mirror.rotation.x*=-1;mirror.rotation.z*=-1
  uniforms.mirrored.value=1
  water.visible=false
  renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
  uniforms.mirrored.value=0
  water.visible=true
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  if(target)renderer.setRenderTarget(null)
 }
 render.dispose=()=>reflection.dispose()
 return render
}
