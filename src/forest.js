import {canopyHeight} from './sightlines.js'
import * as T from './three.module.min.js'
import {randomStream} from './random.js'
import {dataFile} from './landscape-data.js'

let shared
export function woodlandData(){
 if(!shared)shared=loadTrees().catch(error=>{shared=null;throw error})
 return shared
}
async function loadTrees(){
 const raw=await dataFile('wood/canopy.bin',4*1024*1024)
 const texture=new T.DataTexture(new Uint8Array(raw),1024,1024)
 texture.generateMipmaps=true
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.needsUpdate=true
 return texture
}

export function crowns(uniforms,coastal=false){
 const mat=new T.ShaderMaterial({
  defines:{COASTAL:coastal?1:0},
  uniforms:{atlas:uniforms.canopy,grain:uniforms.grain},
  side:T.DoubleSide,
  alphaToCoverage:!coastal,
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
    float lean=(fract(13.8*climate.y)-.5)*.28;
    float widthBias=1.+(uv.y-.5)*(.44*fract(climate.y*17.47)-.22);
    float span=h*(position.x*growth.y*widthBias+lean*(uv.y-.27));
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
    vec2 curl=vec2(texture2D(grain,w*.0092).r,texture2D(grain,w*.0139+.32).r)-.5;
    vec4 card=texture2D(atlas,st+jitter*.0057+curl*.0029,-.34);
    if(card.a<.22)discard;
    vec3 leaf=card.rgb/card.a;
    vec3 view=pos-cameraPosition;
    float dist=length(view);
    #if COASTAL
     const vec3 lightDir=vec3(.55,.248,-.797);
    #else
     const vec3 lightDir=vec3(.767,.276,-.579);
    #endif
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
    // Pockets of shade span multiple crowns, while highlights break up
    // the silhouette within each stand. Avoid repeated bright round tops.
    float patchLight=texture2D(grain,w*.0003+pos.y*.00003).r;
    float twig=texture2D(grain,w*.028-.23).r;
    float cluster=texture2D(grain,w*.00243+.37).r;
    c*=.65+.46*leafLight+.24*(twig-.5);
    c*=.72+.32*patchLight+.32*cluster;
    c+=vec3(.071,.076,.021)*smoothstep(.54,.87,twig)*smoothstep(.41,.77,cluster)*slope;
    c=mix(c,vec3(.044,.109,.084),.21*(1.-cluster));
    c+=vec3(.043,.023,-.018)*(block-.5);

    c*=mix(vec3(.68,.78,.87),vec3(1.19,1.1,.93),mixSpecies);
    c*=.79+.21*smoothstep(2.,26.,pos.y);
    float humidity=exp(-max(0.,pos.y-12.)*.008);
    float haze=1.-exp(-dist*(.000184+.000031*backlight+.00019*humidity));
    vec3 mist=mix(vec3(.485,.624,.73),vec3(.856,.877,.815),pow(backlight,6.));
    #if COASTAL
     haze=1.-exp(-dist*(.00029+.00021*humidity+.00022*smoothstep(1160.,2280.,dist)));
     mist=mix(vec3(.52,.68,.791),vec3(.96,.916,.805),pow(backlight,5.)*.72);
     c=mix(c,vec3(.15,.249,.14),.065);
     c*=.82+.24*patchLight+.18*slope;
     mist=mix(mist,vec3(.506,.64,.746),.64*smoothstep(1160.,2280.,dist));
    #endif
    c=mix(c,mist,haze);
    c+=vec3(1.,.807,.49)*.049*pow(backlight,7.);
    #if COASTAL
     // A fractional alpha after the fog pass leaves dark pinholes when
     // the premultiplied WebGL canvas is composed over the cabin.
     gl_FragColor=vec4(c,1.);
    #else
     gl_FragColor=vec4(c,smoothstep(.22,.7,card.a));
    #endif
   }`
 })
 const base=new T.PlaneGeometry(1,1,2,2)
 return function stand(roots,growth,climate){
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
  return new T.Mesh(geom,mat)
 }
}

// Skip whole stands once fog transmits less than one percent of their colour.
export function visibility(tiles,uniforms,limit){
 return x=>{
  const range=4.61/(uniforms.mist?.value||0)
  for(const tile of tiles){
   const {center,radius}=tile.geometry.boundingSphere
   const dx=center.x-x
   tile.visible=Math.abs(dx)<limit&&dx*dx+center.z*center.z<(range+radius)**2
  }
 }
}

// Contiguous forest on a separate spatial grid. Instances overlap, vary in
// shape, and follow the actual surface normal and baked solar occlusion. The
// raised centre and shoulders of each stand occlude neighbouring crowns.
export function woodland(scene,land,uniforms){
 const stand=crowns(uniforms)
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
   const h=(.48+.85*rand())*(.82+.14*Math.sin(.034*x+.017*d)+.12*Math.cos(.065*d-.028*x))*(.63+.37*border)*(.29+.71*density)
   if(rand()>border*density)continue
   roots.push(x,y,-d,(tz>4?20:tz>3?16:13.2)*h)
   growth.push(Math.floor(rand()*16),.79+rand()*.79,a,b)
   climate.push(land.sun(x,d),rand())
  }
  if(!roots.length)continue
  const mesh=stand(roots,growth,climate)
  scene.add(mesh);tiles.push(mesh)
 }
 return visibility(tiles,uniforms,2510)
}

// Only the foreground needs individual crowns. Keep the sand and exposed
// granite clear, and use the same height functions as the actual collision mesh.
export function coastWoodland(scene,uniforms,{islets,highland},shore,shoreHeight){
 const stand=crowns(uniforms,true),rand=randomStream(17337),groups=new Map()
 function shrub(x,d,y,h,a,b,light){
  const size=canopyHeight('coast',x,d,h)
  if(size>.42)plant(x,d,y,size,a,b,light)
 }
 function plant(x,d,y,h,a,b,light){
  if(Math.abs(d)<9)return
  const id=Math.floor(x/320)+':'+Math.floor(d/320)
  if(!groups.has(id))groups.set(id,{roots:[],growth:[],climate:[]})
  const {roots,growth,climate}=groups.get(id)
  roots.push(x,y,-d,h)
  growth.push(Math.floor(rand()*16),1.05+rand()*.63,a,b)
  climate.push(light,rand())
 }
 for(const {cx,cd,rx,rd,height} of islets){
  const cape=cx===238,step=cape?1.85:cd<400?3.6:5.15
  for(let i=-rx*1.14;i<rx*1.14;i+=step)for(let j=-rd*1.16;j<rd*.8;j+=step){
   const x=cx+i+rand()*step,d=cd+j+rand()*step
   const y=height(x,d)
   if(y<2.4||cape&&Math.hypot((x-cx-5)*.76,d-cd)<13)continue
   const a=(height(x+step,d)-height(x-step,d))/(step*2)
   const b=(height(x,d-step)-height(x,d+step))/(step*2)
   const patch=.71+.24*Math.sin(x*.117+d*.056)+.18*Math.cos(d*.21-x*.054)
   const density=T.MathUtils.smoothstep(y,2.5,cape?7:15)*patch
   if(rand()>density||a*a+b*b>.96)continue
   const h=step*(.87+rand()*1.54)*(.57+density*.52)
   const exposure=height(x+6,d+9)-y
   plant(x,d,y,h,a,b,.99-.8*T.MathUtils.smoothstep(exposure,1,5))
  }
 }
 for(let i=-450;i<8700;i+=1.34){
  const x=i+rand(),gap=Math.sin(x*.024)+Math.cos(x*.095)*.44
  const d=shore(x)-34-rand()*23-5*gap
  if(d<13||gap<-.81)continue
  const size=(1.38+rand()*4.6)*(.94+.29*gap)
  shrub(x,d,shoreHeight(x,d),size,0,.17,.89)
  // Keep the exposed high bank of the long eastern cove vegetated too.
  if(d>58)for(let j=0;j<3;j++){
   const depth=10+rand()*(d-13)
   shrub(x,depth,shoreHeight(x,depth),2+rand()*4,0,.12,.75)
  }
  if(gap>.08){
   const depth=d-5.5*rand()
   shrub(x+1,depth,shoreHeight(x+1,depth),.93*size,0,.14,.76)
  }
 }
 // Low maritime thickets bind the sandy strip to the railway embankment.
 for(let i=-500;i<8650;i+=3.2)for(let j=3;j<shore(i)-37;j+=3.7){
  const x=i+rand()*3.2,d=j+rand()*3.7
  const cover=.5+.31*Math.sin(.057*x+.078*d)+.33*Math.cos(.026*x-.12*d)
  if(rand()>cover)continue
  const h=2.2+rand()*4.8
  shrub(x,d,shoreHeight(x,d),h,0,.06,.88)
 }
 highland(plant,rand)
 const trees=[]
 for(const {roots,growth,climate} of groups.values()){
  const mesh=stand(roots,growth,climate)
  scene.add(mesh);trees.push(mesh)
 }
 return visibility(trees,uniforms,2490)
}
