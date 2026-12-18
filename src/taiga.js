import {canopyHeight} from './sightlines.js'
import {animalClearing} from './wayside.js?v=window17'
import {shoreDetails} from './riverbank.js'
import {villages} from './winter-village.js?v=window17'
import * as T from './three.module.min.js'
import {randomStream} from './random.js'
import {mistCode} from './winter-light.js?v=ice15'
import {channel,fade,waterLevel} from './boreal-valley.js?v=ridge14'

const {sin,cos,abs}=Math
const trees=`
 attribute vec4 root,form;
 varying vec2 st;
 varying vec3 P;
 varying vec4 props;
 uniform float clock;
 void main(){
  vec2 turn=normalize(cameraPosition.xz-root.xz);
  vec2 tile=vec2(mod(form.x,4.),floor(form.x*.25));
  vec2 tc=uv;
  if(form.z>.5)tc.x=1.-tc.x;
  st=(tile+.008+.984*tc)*.25;
  float gap=distance(cameraPosition.xz,root.xz);
  float volume=(1.-dot(position.xy,position.xy)*2.)*.147;
  float h=root.w;
  float stem=uv.y*(1.-uv.y);
  float habit=(form.z-.5)*stem*1.52;
  float span=position.x*form.y*(1.+habit)+form.w*uv.y+.003*sin(clock*.76+root.x)*uv.y;
  vec2 offset=vec2(turn.y,-turn.x)*span+turn*(volume-.076);
  P=root.xyz+h*vec3(offset.x,uv.y-.038-smoothstep(1260.,1690.,gap),offset.y);
  props=vec4(uv.y,form.z,form.x,uv.x);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
const needles=`
 uniform sampler2D winterAtlas,grain;
 uniform float clock;
 varying vec2 st;
 varying vec3 P;
 varying vec4 props;
 ${mistCode}
 void main(){
  vec2 w=P.xy+P.z*vec2(.26,-.48);
  vec2 shift=vec2(texture2D(grain,w*.0065).r,texture2D(grain,w*.0053+.39).r)-.5;
  vec4 tex=texture2D(winterAtlas,st+.0032*shift,-.34);
  // Alpha-to-coverage leaks dark samples in dense fog on some WebGL
  // backends. Keep the surviving needles opaque in both render targets.
  if(tex.a<.291)discard;
  vec3 mat=clamp(tex.rgb/max(.27,tex.a),0.,1.);
  float tall=props.x;
  float birch=step(9.5,props.z);
  float larch=step(7.5,props.z)-birch;
  float speck=texture2D(grain,w*.011).r;
  float wide=.58*texture2D(grain,P.xz*.000019+clock*.000086).r+
     .27*texture2D(grain,P.xz*.000061-clock*.00005).r+.15*texture2D(grain,P.xz*.00017).r;
  float mottled=texture2D(grain,w*.00038).r;
  float openSky=smoothstep(.15,.85,wide+.23*(props.y-.5));
  float horizon=clamp(.43*mat.b+.35*mat.r+.29*tall+.23*(props.w-.5),0.,1.);
  float direct=(.14+1.13*openSky)*horizon;
  vec3 toward=normalize(P-cameraPosition);
  float turn=dot(toward.xz,sunDir.xz);
  float edge=dot(vec2(-toward.z,toward.x),sunDir.xz)*(props.w-.5)*2.;
  float front=clamp(.45-.37*turn+.81*edge,0.,1.);
  float sideLight=clamp(.49*mat.b+.32*tall+.54*front+.34*openSky-.355,0.,1.);
  direct=clamp(mix(direct,sideLight,.6),.02,1.2);
  float coverage=smoothstep(.115,1.06,mat.g+.29*(speck-.5)+.212*(props.y-.5));
  coverage=mix(.08,.98,coverage)+.13*(mottled-.5)+.29*(props.y-.42);
  coverage=clamp(coverage-.156*birch+.21*larch*(.27+speck),.02,.949);
  vec3 wood=mix(vec3(.061,.107,.146),vec3(.16,.186,.217),birch+.16*props.y);
  vec3 ice=mix(vec3(.34,.481,.649),vec3(.987,.982,.986),direct);
  ice+=vec3(.381,.166,.042)*twilight*pow(max(.0,tall),2.)*(.31+.71*direct);
  vec3 col=mix(wood,ice,coverage);
  col*=.42+.47*mat.r+.139*speck+.169*mottled;
  col*=.59+.49*smoothstep(.03,.81,tall)+.16*props.y;
  float back=smoothstep(.36,1.,turn)*pow(max(tall,.0),2.);
  col+=vec3(.428,.33,.2)*back*(.27+.64*twilight)*mat.g*(1.-overcast);
  col*=mix(.73,1.06,smoothstep(.39,.62,wide+.06*tall));
  col*=1.-.21*birch*(1.-.47*direct);
  col+=vec3(.056,.081,.11)*overcast;
  float d=length(P-cameraPosition);
  float rim=smoothstep(.56,1.,tall+.28*(mottled-.56));
  col+=rim*vec3(.228,.118,.047)*twilight*(1.-overcast)*(.33+.67*openSky);
  col+=vec3(.036,.051,.073)*(.36+.64*openSky);
  // Light penetrates the leading edge of the canopy.
  float clump=smoothstep(.31,.66,.63*wide+.37*mottled);
  col*=.79+.22*clump+.08*tall;
  float floorLight=(1.-smoothstep(.016,.146,tall))*(1.-birch);
  col=mix(col,ice,.47*floorLight);
  col=mix(col,vec3(.35,.446,.538),smoothstep(780.,1640.,d)*.29);
  gl_FragColor=vec4(winterAir(col,P,wide),1.);
 }`

// Open sightlines across the river, dense slopes and eye-level birch trunks
// use the same placement function on both banks and in the mirror pass.
export function taiga(scene,height,uniforms,stamp){
 const homes=villages(scene,height,uniforms,stamp)
 const bank=shoreDetails(scene,height,stamp)
 const random=randomStream(53237)
 const mat=new T.ShaderMaterial({
  uniforms:{ridgeLight:uniforms.ridgeLight,winterAtlas:uniforms.winterAtlas,grain:uniforms.grain,clock:uniforms.clock},
  side:T.DoubleSide,vertexShader:trees,fragmentShader:needles
 })
 const plane=new T.PlaneGeometry(1,1,2,3)
 const farPlane=new T.PlaneGeometry(1,1)
 const chunks=[]
 const zones=[[10,137,4.65],[137,365,5.3],[365,800,7.15],[800,1560,10.6]]
 for(let k=-6;k<34;k++)for(const side of [-1,1])for(const [lo,hi,step] of zones){
  const roots=[],forms=[],bounds=new T.Box3(),point=new T.Vector3()
  for(let a=0;a<300;a+=step)for(let j=lo;j<hi;j+=step){
   const x=k*300+a+step*random(),d=side*(j+step*random())
   const [river,width]=channel(x)
   const margin=abs(d-river)-width
   if(x>950&&margin<6+3*random())continue
   const birches=fade(x,2130,2670)*(1-fade(x,3350,3800))
   const village=x>5860&&x<8300
   const opening=fade(x,1050,1290)*(1-fade(x,2280,2520))+
      fade(x,4480,4850)*(1-fade(x,5550,5960))
   if(animalClearing('forest',x,d))continue
   if(village&&homes.clearance(x,d,random()))continue
   const patch=.54*sin(.029*x+.017*d)+.43*cos(.012*x-.039*d)+.24*sin(.126*x+.075*d)
   let chance=.89+.33*patch
   if(j<185){
    if(d>0&&d<river)chance-=opening*.84
    if(village)chance-=.13
    if(x<950&&j<105)chance-=.73
    if(j<23&&x>3550&&x<4370)chance-=.57
   }
   if(birches>.4&&j<128)chance*=.3+.19*patch
   if(birches>.4&&j<25)continue
   if(random()>chance)continue
   const base=height(x,d)
   if(base<waterLevel(x)+1.35)continue
   if(x<940&&d>0&&d<river&&patch<.09&&random()<.31)continue
   const frost=margin<29||base<-71
   const birch=random()<.088+.84*birches+.21*patch+(frost?.32:0)
   const larch=!birch&&random()<.17+.2*patch
   const tile=birch?10+(6*random()|0):larch?8+(2*random()|0):8*random()|0
   const h=(6+17*random()+.005*j)*(1+.168*patch)*(frost?.56:1)*(1-.39*opening*(d<river?1:0))
   const mature=(village&&j<250?.45+.31*random():1)*h*(birch?.93:larch?.79:1)*(1+.033*birches)*(x<800&&j<125?.74:1)
   const size=canopyHeight('forest',x,d,mature)
   if(size<1.15)continue
   const taper=(birch?.57:larch?.41:.31)+.23*random()
   roots.push(x,base-.23,-d,size)
   forms.push(tile,taper,random(),.127*(random()-.5))
   bounds.expandByPoint(point.set(x,base,-d))
   if(j<765){
    stamp(x,-d,size*.242,195)
    stamp(x-.28*size,-d+.23*size,size*.289,164)
    stamp(x-.61*size,-d+.445*size,size*.267,155)
    stamp(x-.9*size,-d+.67*size,size*.191,129)
   }
  }
  if(side===1&&lo===10)for(const [x,y,z,h,tile,w,flip,bend] of bank.at(k*300)){
   roots.push(x,y-.14,z,h)
   forms.push(tile,w,flip,bend)
   bounds.expandByPoint(point.set(x,y,z))
   stamp(x,z,h*.63,167)
  }
  if(!roots.length)continue
  const g=new T.InstancedBufferGeometry()
  const geometry=lo>300?farPlane:plane
  g.index=geometry.index
  g.setAttribute('position',geometry.attributes.position)
  g.setAttribute('uv',geometry.attributes.uv)
  g.setAttribute('root',new T.InstancedBufferAttribute(Float32Array.from(roots),4))
  g.setAttribute('form',new T.InstancedBufferAttribute(Float32Array.from(forms),4))
  g.boundingSphere=bounds.expandByScalar(41).getBoundingSphere(new T.Sphere())
  g.instanceCount=roots.length/4
  const mesh=new T.Mesh(g,mat)
  scene.add(mesh)
  chunks.push({mesh,x:k*300+150,side,lo})
 }
 const snow=flurries(scene,uniforms)
 return (x,look,t)=>{
  // Beyond five optical depths the aerial pass returns only the sky tint.
  const range=Math.min(1720,5/Math.max(.0001,uniforms.mist.value)+75)
  for(const c of chunks){
   const gap=Math.max(0,abs(c.x-x)-282)
   c.mesh.visible=(!look||look===c.side)&&gap*gap+c.lo*c.lo<range*range
  }
  bank.update(x,look)
  homes(x)
  snow(t)
 }
}

export function flurries(scene,uniforms){
 const rng=randomStream(834),g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from({length:17340},rng),3))
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock,snowfall;
    varying float strength;
    void main(){
     float flutter=position.z*183.;
     vec3 extent=vec3(124.,81.,122.);
     float gust=max(.0,snowfall-1.);
     vec3 wind=vec3(clock*(1.3-10.*gust)+sin(flutter+clock*.81),
       -clock*(.64+.89*position.x+gust),clock*(.37+2.9*gust));
     vec3 p=mod(position*extent+wind-cameraPosition+.5*extent,extent)-.5*extent;
     vec4 v=viewMatrix*vec4(p+cameraPosition,1.);
     float r=length(p);
     strength=min(1.18,snowfall)*step(fract(position.x*105.61+position.z*71.43),.48+.52*gust)*smoothstep(3.7,12.,r)*(1.-smoothstep(32.,59.,r));
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp((48.+35.*position.y)*projectionMatrix[1][1]/max(4.,-v.z),1.,7.);
    }`,
  fragmentShader:`
    uniform float night;
    varying float strength;
    void main(){
     float fade=1.-smoothstep(.05,.51,length(gl_PointCoord-.5));
     gl_FragColor=vec4(vec3(.96,.982,1.)*(1.-.4*night),fade*strength*.79);
    }`
 })
 const flakes=new T.Points(g,material)
 flakes.frustumCulled=false
 flakes.userData.luminous=true
 scene.add(flakes)
 return ()=>{flakes.visible=uniforms.snowfall.value>0}
}
