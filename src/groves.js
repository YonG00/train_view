import {canopyHeight} from './sightlines.js'
import {winterCamps,homestead} from './alpine-camp.js?v=window17'
import {wayside,animalClearing} from './wayside.js?v=window17'
import {iceAxis,iceWidth} from './alpine-valley.js?v=window17'
import {taiga,flurries} from './taiga.js?v=window17'
import * as T from './three.module.min.js'
import {randomStream} from './random.js'
import {hamlets} from './li.js?v=window17'
import {lamps} from './climate.js?v=pass16'
import {flock} from './countryside.js?v=sea3'

// Build an atlas of branching larches and broadleaf birches once. Each
// instance has independent taper, colour, root, height and wind phase.
const atlases=[]
function foliage(bamboo){
 const slot=bamboo?1:0
 if(atlases[slot])return atlases[slot]
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d'),rand=randomStream(113)
 ctx.lineCap='round'
 for(let i=0;i<16;i++){
  ctx.save()
  ctx.translate((i%4)*256,Math.floor(i/4)*256)
  ctx.beginPath();ctx.rect(1,1,254,254);ctx.clip()
  const birch=i>=10,lean=rand()*14-7
  function branch(x,y,u,v,w,c){
   ctx.lineWidth=w;ctx.strokeStyle=c
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  }
  if(bamboo){
   for(let s=0;s<30;s++){
    const root=111+rand()*34,h=95+124*rand(),reach=(rand()-.5)*192
    let lastX=root,lastY=256
    for(let j=1;j<=18;j++){
     const t=j/18,x=root+reach*t*t,y=256-h*t+Math.abs(reach)*.24*t**4
     branch(lastX,lastY,x,y,2.2-t*1.6,'#716e57')
     lastX=x;lastY=y
     if(t<.32)continue
     const side=(j%2?1:-1),light=Math.round(65+86*t+58*rand())
     for(let k=0;k<18;k++){
      const px=x+side*rand()*22,py=y-rand()*25
      branch(px,py,px+side*(4+rand()*9),py+rand()*18,1+rand()*2,'rgb('+light+','+light+','+light+')')
     }
    }
   }
   ctx.restore()
   continue
  }
  branch(128,255,128+lean,18,4,birch?'#b9b7a4':'#4b4336')
  // Crooked whorls leave space between boughs. Bright upward facing
  // twigs in the atlas also act as the mask for fresh snow on spruce.
  const span=birch?95:80+rand()*31
  for(let j=0;j<(birch?98:142);j++){
   const f=1-(j+rand())/(birch?98:142),y=15+f*(birch?171:209),a=j*2.399
   const width=span*(birch?Math.sin(.21+f*2.73)**.65:f**.78)*(.62+.46*rand())
   const stem=128+lean*(1-f),end=stem+Math.cos(a)*width
   const top=y+(birch?-19:width*.23-5)+6*rand()
   branch(stem,y,end,top,1.65,'#49443b')
   const shade=89+36*Math.sin(a)+31*rand()-27*f
   for(let k=0;k<16;k++){
    const s=.11+.89*rand(),x=stem+(end-stem)*s,v=y+(top-y)*s+3*(rand()-.5)
    const h=rand()*(birch?16:8)+4
    for(let l=0;l<10;l++){
     const u=rand(),off=(rand()-.5)*(birch?21:9)*(1-.66*u)
     const tone=Math.max(34,Math.min(244,Math.floor(shade+53*s+79*u+24*rand())))
     ctx.fillStyle='rgb('+tone+','+tone+','+tone+')'
     ctx.fillRect(x+off+(end-stem)*u*.073,v-h*u,1.5+2.1*rand(),1.6+2.1*rand())
    }
   }
  }
  ctx.restore()
 }
 atlases[slot]=new T.CanvasTexture(canvas)
 return atlases[slot]
}

function standMaterial(uniforms,karst,winter){
 return new T.ShaderMaterial({
  defines:winter?{WINTER:1}:{},
  uniforms:{atlas:winter?uniforms.winterAtlas:{value:foliage(karst)},grain:uniforms.grain,clock:uniforms.clock},
  side:T.DoubleSide,alphaToCoverage:!winter,
  vertexShader:`
    attribute vec4 root,habit;
    attribute vec3 tint;
    uniform float clock;
    varying vec2 st; varying vec3 P,leaf;
    void main(){
     vec2 toEye=normalize(cameraPosition.xz-root.xz);
     vec2 tangent=vec2(toEye.y,-toEye.x);
     vec2 tile=vec2(mod(habit.x,4.),floor(habit.x*.25));
     st=(tile+.007+.986*uv)*.25;
     float sway=sin(clock*1.23+habit.y*196.)*.005*uv.y*uv.y;
     float h=root.w;
     float gap=distance(root.xz,cameraPosition.xz);
     float curve=.052*(1.-abs(position.x*2.));
     #ifdef WINTER
      curve*=smoothstep(.087,.32,uv.y);
     #endif
     vec2 offset=h*(tangent*(position.x*habit.z+habit.w*uv.y+sway)+toEye*curve);
     P=root.xyz+vec3(offset.x,h*(uv.y-.075-.98*smoothstep(1300.,1820.,gap)),offset.y);
     leaf=tint;
     gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
  fragmentShader:`
    uniform sampler2D atlas,grain;
    varying vec2 st; varying vec3 P,leaf;
    void main(){
     vec4 pixel=texture2D(atlas,st,-.3);
     if(pixel.a<.24)discard;
     float level=fract(st.y*4.);
     float light=clamp(.48+.55*sunDir.x*(fract(st.x*4.)-.5)+sunDir.y,.19,1.);
     float noise=texture2D(grain,(P.xy+.28*P.z)*.0046).r;
     float mottled=.75+.42*noise+.23*texture2D(grain,P.xz*.000024).r;
     vec3 col=leaf*(.19+.98*pixel.r+.23*level);
     col*=mottled*(.56+.59*light)*(.45+.61*smoothstep(.05,.83,level));
     float hollow=texture2D(grain,(P.xz+P.y*.48)*.000073).r;
     col*=.64+.58*hollow+.23*noise;
     col=mix(col,vec3(dot(col,vec3(.26,.6,.14))),.09);
     col+=vec3(.019,.034,.05);
     #ifdef WINTER
      vec3 mat=clamp(pixel.rgb/max(.27,pixel.a),0.,1.);
      float crown=.72*mat.r+.28*level;
      float powder=smoothstep(.197,1.02,mat.g+.19*(noise-.5)+.24*(leaf.g-.18));
      vec3 shade=vec3(.061,.122,.139)+leaf*.71*crown;
      vec3 frost=mix(vec3(.344,.464,.617),vec3(.99,.994,1.),.43*mat.b+.45*light+.12*level);
      col=mix(shade,frost,powder)*(.54+.61*crown+.19*hollow);
      pixel.a=1.;
     #endif
     float dist=length(cameraPosition-P);
     col=mix(col,vec3(.55,.672,.761),1.-exp(-dist*.00033));
     gl_FragColor=vec4(col,smoothstep(.24,.71,pixel.a));
    }`
 })
}
function groves(scene,height,id,uniforms,stamp){
 const karst=id==='guilin',random=randomStream(51843)
 const winter=id==='tianshan'
 const mat=standMaterial(uniforms,karst,winter),base=new T.PlaneGeometry(1,1,2,1)
 const stands=[]
 for(let k=-5;k<33;k++)for(const side of [-1,1])for(let zone=0;zone<4;zone++){
  const start=[9,195,515,965][zone],end=[195,515,965,1470][zone]
  const step=[4.7,6.4,8.7,11.3][zone]
  const roots=[],habits=[],colors=[]
  for(let i=0;i<300;i+=step)for(let j=start;j<end;j+=step){
   const x=300*k+i+random()*step,d=side*(j+random()*step)
   const y=height(x,d)
   if(y<1.28)continue
   if(karst&&(y>9.3||j<16||j>820))continue
   if(karst&&d>160&&y>2.3&&[704,2450,4980,6660,7140].some(c=>Math.abs(x-c)<99))continue
   if(karst&&Math.abs(d)<120&&Math.cos(x*.012+d*.048)<.58)continue
   if(winter&&(y>183||y<1.98||j<32))continue
   const patch=Math.sin(.019*x+.028*d)+.77*Math.cos(.031*x-.013*d)+.32*Math.sin(d*.13+x*.084)
   const opening=karst?-.23+.53*Math.sin(.016*x+.033*d):.28+.45*Math.cos(.0052*x+.008*d)
   const clearing=opening*(.82+.17*Math.sin(x*.033+d*.05))
   if(winter){
    if(animalClearing(id,x,d)||homestead(x,d))continue
    if(d>362&&Math.abs(x-iceAxis(d))<iceWidth(d)*1.34)continue
    const wood=Math.exp(-(((x-2530)/899)**2)),glacier=Math.exp(-(((x-6830)/769)**2))
    const shelf=Math.min(1,j/371)
    const line=1.82-1.39*wood+2.4*glacier-1.34*shelf+.35*Math.sin(.0023*x+.014*d)
    const edge=patch+.58*Math.sin(.034*x-.046*d)+.39*Math.cos(.12*x+d*.17)-clearing*1.1
    if(edge+.88*(random()-.5)<line&&random()>.029*(1+wood-glacier)*(.16+shelf))continue
    if(random()<.15)continue
   }else if(random()>.55+.25*patch-clearing)continue
   const mature=karst?.89*(1-.36*clearing)*Math.min(zone?26:19,(9.7+random()*10+zone*1.7)*.83*(.9+.09*patch)):
    (4.7+14*random()+2.4*zone)*(.96+.105*patch-.14*clearing)
   const h=canopyHeight(id,x,d,mature)
   if(h<1.15)continue
   const hue=random(),lux=(.77+.45*random())*(.88+.17*Math.cos(.016*x-.028*d))
   const rgb=karst?[.125+.139*hue,.22+.12*hue,.083+.049*hue]:
    [.096+.087*hue,.137+.114*hue,.086+.046*hue]
   colors.push(...rgb.map(v=>v*lux))
   roots.push(x,y-(winter?.17:0),-d,h)
   habits.push(karst?10+(random()*6|0):random()*8|0,random(),(karst?1.04:.281)+random()*.153,(random()-.5)*.072)
   stamp(x,-d,Math.max(2.8,h*.22),208)
   stamp(x-.24*h,-d+.16*h,h*.315,171)
   if(winter){
    for(let s=.32;s<=1.74;s+=.24)stamp(x-s*h,-d+.28*s*h,h*(.22-.058*s),149-23*s)
   }
  }
  if(!roots.length)continue
  const g=new T.InstancedBufferGeometry()
  g.index=base.index
  for(const key of ['position','uv'])g.setAttribute(key,base.attributes[key])
  for(const [key,values,size] of [['root',roots,4],['habit',habits,4],['tint',colors,3]])
   g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(values),size))
  g.instanceCount=roots.length/4
  const bounds=new T.Box3(),point=new T.Vector3()
  for(let i=0;i<roots.length;i+=4)bounds.expandByPoint(point.fromArray(roots,i))
  g.boundingSphere=bounds.expandByScalar(33).getBoundingSphere(new T.Sphere())
  const mesh=new T.Mesh(g,mat)
  scene.add(mesh);stands.push({x:300*k+150,side,mesh})
 }
 return (x,look)=>{
  const range=Math.min(2050,5/Math.max(.0001,uniforms.mist.value)+175)
  for(const tile of stands)tile.mesh.visible=(!look||tile.side===look)&&Math.abs(tile.x-x)<range
 }
}

function pastures(scene,height,stamp){
 const rand=randomStream(1334),batches=new Map(),object=new T.Object3D()
 const hut=new T.CylinderGeometry(.99,1,1,32),roof=new T.CylinderGeometry(.21,1,1,32)
 const block=new T.BoxGeometry(),body=new T.SphereGeometry(1,10,7)
 function place(g,x,y,d,w,h,l,color,yaw=0,tilt=0){
  const key=Math.floor(x/420)
  if(!batches.has(key))batches.set(key,new Map())
  const batch=batches.get(key)
  if(!batch.has(g))batch.set(g,[])
  object.position.set(x,y,-d);object.rotation.set(0,yaw,tilt,'YXZ');object.scale.set(w,h,l)
  object.updateMatrix();batch.get(g).push([object.matrix.clone(),new T.Color(color)])
 }
 for(const [u,v] of [[185,112],[926,-160],[1890,113],[2850,412],[4215,-202],[5120,173],[6540,126],[7860,-220]]){
  for(let i=0;i<10;i++){
   const x=u+21*(i%4)+rand()*5,d=v+Math.floor(i/4)*19+rand()*6
   const y=height(x,d),r=3.7+rand()*1.9
   if(y<2.4||Math.abs(height(x,d+r)-y)>.95)continue
   const trim=rand()<.66?0x305580:0x9e401d
   place(hut,x,y+.72,d,r,2.9,r,0xe4dfd2)
   place(roof,x,y+2.99,d,r+.17,1.66,r+.17,0xf6f2e6)
   for(const off of [.28,1.68,2.11])place(hut,x,y+off,d,r+.045,.105,r+.045,trim)
   place(hut,x,y+3.84,d,r*.224,.19,r*.224,trim)
   place(block,x,y+.93,d-Math.sign(d)*r,1.35,2.1,.29,trim)
   place(block,x,y+.91,d-Math.sign(d)*(r+.17),1.11,1.8,.12,0x482a1f)
   stamp(x-2,-d+2,r*1.6,199)
  }
  for(let i=-13;i<32;i++){
   const x=u+i*4.5,d=v-Math.sign(v)*(22+5*Math.sin(i*.18)),y=height(x,d)
   if(y<1.7)continue
   place(block,x,y+.57,d,.12,1.56,.12,0x645243)
   const next=height(x+4.5,d)
   place(block,x+2.25,(y+next)*.5+.95,d,4.57,.065,.074,0x6d5442,0,Math.atan2(next-y,4.5))
  }
 }
 for(let j=0;j<31;j++){
  const cx=125+j*266,cd=(j%3===1?-1:1)*(57+rand()*102)
  for(let k=0;k<84;k++){
   const x=cx+rand()*92,d=cd+rand()*38+11*Math.sin(x*.071),y=height(x,d)
   if(y<2.1)continue
   const a=rand()*6.28,black=rand()<.09
   place(body,x,y+.66,d,.71,.415,.396,black?0x493628:0xede6da,a)
   place(body,x+.62*Math.cos(a),y+.63+.37*rand(),d+.62*Math.sin(a),.26,.24,.18,0x574636,a)
   for(const s of [-1,1])place(block,x+s*.37*Math.cos(a),y+.26,d+s*.37*Math.sin(a),.139,.52,.145,0x6c604a,a)
   stamp(x,-d,1.77,183)
  }
 }
 const mat=new T.MeshLambertMaterial(),clusters=[]
 for(const [k,group] of batches)for(const [g,items] of group){
  const mesh=new T.InstancedMesh(g,mat,items.length)
  items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  scene.add(mesh);clusters.push({x:k*420+210,mesh})
 }
 return x=>{for(const c of clusters)c.mesh.visible=Math.abs(c.x-x)<1760}
}

export function habitat(scene,height,id,uniforms){
 const data=new Uint8Array(4096*768)
 const shade=new T.DataTexture(data,4096,768,T.RedFormat)
 shade.magFilter=shade.minFilter=T.LinearFilter;shade.needsUpdate=true
 uniforms.shadeMap={value:shade}
 function stamp(x,z,r,strength){
  if(Math.abs(z)>765)return
  const u=(x+1070)*.4,v=(z+768)*.5,a=r*.4,b=r*.5
  for(let j=Math.max(0,Math.floor(v-b));j<Math.min(768,v+b);j++)
   for(let i=Math.max(0,Math.floor(u-a));i<Math.min(4096,u+a);i++){
    const w=1-((i+.5-u)/a)**2-((j+.5-v)/b)**2
    if(w>0)data[j*4096+i]=Math.max(data[j*4096+i],strength*Math.min(1,w*1.7))
   }
 }
 const update=id==='forest'?taiga(scene,height,uniforms,stamp)
  :['tianshan','guilin'].includes(id)?groves(scene,height,id,uniforms,stamp)
  :id==='prairie'?pastures(scene,height,stamp):()=>{}
 if(id==='tianshan')winterCamps(scene,height,uniforms,stamp)
 if(id==='guilin')lamps(scene,uniforms,hamlets(scene,height,stamp))
 const tufts=id==='tianshan'||id==='forest'?()=>{}:groundCover(scene,height,id,uniforms)
 const snow=id==='tianshan'?flurries(scene,uniforms):null
 const life=['tianshan','forest'].includes(id)?wayside(scene,id,height,uniforms):null
 const birds=['badain','tianshan','forest','prairie'].includes(id)?null:flock(scene,id==='qinghai')
 return (x,look,t)=>{update(x,look);tufts(x,look);birds?.(t);snow?.();life?.(t)}
}

// Tufts close to the embankment and rushes beside slow water. One instanced
// draw per stretch, with a common wind phase in world space.
function groundCover(scene,height,id,uniforms){
 const bloom=id==='qinghai',dunes=id==='badain',rng=randomStream(457)
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock:uniforms.clock},
  vertexShader:`
   attribute vec4 root;
   attribute vec3 shade;
   varying vec3 leaf;
   uniform float clock;
   void main(){
    float sweep=.22*sin(.21*root.x+.33*root.z+1.28*clock);
    vec3 dir=normalize(vec3(cameraPosition.z-root.z,0.,root.x-cameraPosition.x));
    vec3 p=root.xyz+root.w*(dir*(position.x+sweep*position.y)+vec3(0.,position.y,position.z));
    leaf=shade*(.43+.72*position.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 leaf;
   void main(){
    gl_FragColor=vec4(mix(leaf,vec3(.55,.62,.67),.0011/gl_FragCoord.w),1.);
   }`})
 const pos=[]
 for(let i=0;i<7;i++){
  const x=(i-3)*.17,z=rng()*.6-.3
  pos.push(x-.13,-.14,z,x+.11,-.14,z,x*1.56+.07,.46+.71*rng(),z)
 }
 const blade=new T.Float32BufferAttribute(pos,3)
 const list=[]
 for(let i=-2;i<43;i++)for(const side of [-1,1]){
  const roots=[],colors=[]
  for(let j=0;j<(dunes?800:2850);j++){
   const x=200*(i+rng()),d=side*(4+390*rng()**2)
   const y=height(x,d)
   if(y<.02||y>7||dunes&&y>2.3||Math.abs(d)<7&&Math.abs(x%32)<3)continue
   const bank=y<1.48,seed=rng()
   const patch=.56+.28*Math.sin(x*.19+d*.24)+.18*Math.sin(x*.33-d*.077)
   if(!bank&&seed>patch)continue
   const h=(bank?1.31:.31+.48*seed)*(.64+patch*.67)
   roots.push(x,y,-d,h)
   const k=.65+.54*rng()
   if(bloom&&y>2)colors.push(.82+.22*seed,.62+.27*seed,.053)
   else colors.push(k*(.32+.24*patch),k*.47,k*.153)
  }
  if(!roots.length)continue
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',blade)
  g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(roots),4))
  g.setAttribute('shade',new T.InstancedBufferAttribute(new Float32Array(colors),3))
  g.instanceCount=roots.length/4
  const mesh=new T.Mesh(g,material),x=i*200+100
  mesh.frustumCulled=false
  scene.add(mesh);list.push({mesh,x,side})
 }
 return (x,look)=>{
  for(const item of list)item.mesh.visible=Math.abs(item.x-x)<550&&(!look||item.side===look)
 }
}
