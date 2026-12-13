import * as T from './three.module.min.js'
import {randomStream} from './random.js'

export async function woodlandData(){
 const raw=await (await fetch('assets/wood/canopy.bin')).arrayBuffer()
 if(raw.byteLength!==4*1024*1024)throw Error('Invalid canopy data')
 const texture=new T.DataTexture(new Uint8Array(raw),1024,1024)
 texture.generateMipmaps=true
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.needsUpdate=true
 return texture
}

// Contiguous forest on a separate spatial grid. Instances overlap, vary in
// shape, and follow the actual surface normal and baked solar occlusion. The
// raised centre and shoulders of each stand occlude neighbouring crowns.
export function woodland(scene,land,uniforms){
 const mat=new T.ShaderMaterial({
  uniforms:{atlas:uniforms.canopy,grain:uniforms.grain},
  side:T.DoubleSide,
  alphaToCoverage:true,
  vertexShader:`
   attribute vec4 root;
   attribute vec2 climate;
   attribute vec4 growth;
   varying vec2 st;
   varying vec2 local;
   varying vec4 sun;
   varying vec3 pos;
   void main(){
    vec2 eye=normalize(cameraPosition.xz-root.xz);
    vec2 tangent=vec2(eye.y,-eye.x);
    vec2 tile=vec2(mod(growth.x,4.),floor(growth.x*.25));
    vec2 tc=uv;
    if(fract(climate.y*72.)<.5)tc.x=1.-tc.x;
    st=(tc*.988+.006+tile)*.25;local=vec2(climate.y,uv.y);
    float h=root.w;
    float span=position.x*h*growth.y;
    float bulge=(1.-abs(2.*position.x))*(1.-abs(2.*position.y));
    float dist=length(cameraPosition.xz-root.xz);
    float parallax=h*(.238*bulge-.10);
    vec2 change=tangent*span+eye*parallax;
    pos=root.xyz+vec3(change.x,h*(uv.y-.166),change.y);
    float shear=fract(climate.y*57.6)-.5;
    pos.y+=dot(change,vec2(growth.z,growth.w))*.108+span*.285*shear;
    pos.y-=h*smoothstep(1450.,2380.,dist);
    sun=vec4(normalize(vec3(-growth.z,1.,-growth.w)),climate.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:`
   uniform sampler2D atlas,grain;
   varying vec2 st,local;
   varying vec4 sun;
   varying vec3 pos;
   void main(){
    vec2 w=pos.xy+pos.z*vec2(.47,-.23);
    vec2 jitter=vec2(texture2D(grain,w*.0029).r,texture2D(grain,w*.0032+.44).r)-.5;
    vec4 card=texture2D(atlas,st+jitter*.00236,-.26);
    if(card.a<.22)discard;
    vec3 leaf=card.rgb/card.a;
    vec3 view=pos-cameraPosition;
    float dist=length(view);
    const vec3 lightDir=vec3(.767,.276,-.579);
    float diffuse=dot(lightDir,sun.xyz);
    float backlight=max(0.,dot(view/dist,lightDir));
    float slope=smoothstep(-.27,.76,diffuse)*sun.w;
    float aspect=clamp(.48+.56*sun.x+.33*sun.y,0.,1.);
    float scattered=texture2D(grain,pos.xz*.000083+pos.y*vec2(.000024,-.000065)).r;
    float block=texture2D(grain,pos.xz*.000032+pos.y*.000026).r;
    float mixSpecies=texture2D(grain,pos.xz*.00013-pos.y*.00003).r;
    float hue=clamp(leaf.b*.41+local.x*.208+block*.33+mixSpecies*.23-.064,0.,1.);
    float leafLight=texture2D(grain,(pos.xy+vec2(.33,-.27)*pos.z)*.017).r;
    float ao=leaf.r*(.55+.62*smoothstep(.06,.83,local.y));
    vec3 shade=mix(vec3(.018,.046,.052),vec3(.166,.233,.128),hue);
    vec3 cool=shade*(.31+.96*ao)*mix(.81,1.32,local.x);
    vec3 glow=mix(vec3(.149,.257,.108),vec3(.51,.528,.188),hue);
    float direct=pow(leaf.g,.56)*(.31+.71*ao)+.31*max(0.,ao-.37);
    float opening=smoothstep(.22,.84,scattered*.8+.47*block);
    vec3 c=cool*(.74+.41*aspect+.19*opening)
       +glow*(.095+.37*aspect*opening+.85*slope)*direct;
    c+=vec3(.068,.071,.021)*pow(max(0.,local.y),3.)*opening*aspect;
    c*=.71+.56*leafLight;
    c*=mix(vec3(.68,.78,.87),vec3(1.19,1.1,.93),mixSpecies);
    c*=.79+.21*smoothstep(2.,26.,pos.y);
    float humidity=exp(-max(0.,pos.y-12.)*.008);
    float haze=1.-exp(-dist*(.000184+.000031*backlight+.00019*humidity));
    vec3 mist=mix(vec3(.485,.624,.73),vec3(.856,.877,.815),pow(backlight,6.));
    c=mix(c,mist,haze);
    c+=vec3(1.,.807,.49)*.049*pow(backlight,7.);
    gl_FragColor=vec4(c,smoothstep(.22,.7,card.a));
   }`
 })
 const base=new T.PlaneGeometry(1,1,2,2)
 const tiles=[]
 const rand=randomStream(35289)
 // Stagger the planting grid. Crown size varies slowly by stand, and
 // independently for each instance. No elevation or slope cutoff.
 for(let tx=-8;tx<=39;tx++)for(let tz=1;tz<=6;tz++){
  const x0=tx*256,d0=tz*256
  const roots=[],growth=[],climate=[]
  const spacing=tz>4?8.5:tz>3?6.6:5.15
  const count=Math.ceil(256/spacing)
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
   const x=x0+(i+rand())*256/count,d=d0+(j+rand())*256/count
   const y=land.sample(x,d)
   if(y<6)continue
   const a=(land.sample(x+5,d)-land.sample(x-5,d))*.1
   const b=(land.sample(x,d-5)-land.sample(x,d+5))*.1
   const density=T.MathUtils.smoothstep(y+rand()*5,6.4,16.8)
   const border=1-T.MathUtils.smoothstep(d+rand()*140,1530,1790)
   const h=(.59+.66*rand())*(.82+.14*Math.sin(.034*x+.017*d)+.12*Math.cos(.065*d-.028*x))*(.63+.37*border)*(.29+.71*density)
   if(rand()>border*density)continue
   roots.push(x,y,-d,(tz>4?22:tz>3?18:15.8)*h)
   growth.push(Math.floor(rand()*16),.86+rand()*.63,a,b)
   climate.push(land.sun(x,d),rand())
  }
  if(!roots.length)continue
  const geom=new T.InstancedBufferGeometry()
  geom.index=base.index
  geom.setAttribute('position',base.attributes.position)
  geom.setAttribute('uv',base.attributes.uv)
  for(const [name,list,n] of [['root',roots,4],['growth',growth,4],['climate',climate,2]])
   geom.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(list),n))
  geom.instanceCount=roots.length/4
  const limits=new T.Box3()
  const point=new T.Vector3()
  for(let i=0;i<roots.length;i+=4)limits.expandByPoint(point.fromArray(roots,i))
  geom.boundingSphere=limits.expandByScalar(38).getBoundingSphere(new T.Sphere())
  const mesh=new T.Mesh(geom,mat)
  scene.add(mesh);tiles.push(mesh)
 }
 return x=>{for(const tile of tiles)tile.visible=Math.abs(tile.geometry.boundingSphere.center.x-x)<2510}
}
