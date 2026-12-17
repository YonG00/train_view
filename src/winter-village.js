import * as T from './three.module.min.js'
import {randomStream} from './random.js'
import {lamps} from './climate.js?v=li11'
import {settlements,villageLane} from './boreal-valley.js?v=ridge14'

// Timber houses grouped around snow-covered lanes. Each village shares
// one batch of solids, a luminous batch, and a handful of smoke particles.
export function villages(scene,height,uniforms,stamp){
 const detail=randomStream(7802),random=randomStream(19143),box=new T.BoxGeometry(),dummy=new T.Object3D()
 const plank=new T.MeshLambertMaterial()
 // A metre-scale timber grain on the walls, wind-scoured stripes on roofs.
 plank.onBeforeCompile=shader=>{
  shader.uniforms.grain=uniforms.grain
  shader.vertexShader='varying vec3 locationInSnow;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',
   'locationInSnow=(instanceMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  shader.fragmentShader='varying vec3 locationInSnow; uniform sampler2D grain;\n'+shader.fragmentShader.replace(
   '#include <color_fragment>', `#include <color_fragment>
    vec3 p=locationInSnow;
    float wood=texture2D(grain,vec2(.006*(p.x+p.z),p.y*.165)).r;
    float snow=texture2D(grain,p.xz*.016).r;
    diffuseColor.rgb*=mix(.68+.57*wood,.79+.31*snow,step(.49,diffuseColor.b));`)
 }
 const warm=new T.ShaderMaterial({
  uniforms,vertexShader:`
   varying vec3 colorIn;
   void main(){
    colorIn=instanceColor;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float night,twilight,mist;
   uniform vec3 skyTint;
   varying vec3 colorIn;
   void main(){
    float d=1./gl_FragCoord.w;
    vec3 amber=colorIn*(.51+.54*night+.41*twilight);
    gl_FragColor=vec4(mix(amber,skyTint,1.-exp(-d*(.00076+mist))),1.);
   }`
 })
 const lights=[],chimneys=[],groups=[],plots=[]
 // One texel per metre near the village, additive amber pools in the snow.
 const lampsOnSnow=new Uint8Array(2560*768)
 const lightField=new T.DataTexture(lampsOnSnow,2560,768,T.RedFormat)
 lightField.magFilter=lightField.minFilter=T.LinearFilter
 lightField.needsUpdate=true
 uniforms.warmSnow={value:lightField}
 function spill([x,,z]){
  const u=x-5800,v=z+384
  for(let j=Math.floor(v-8);j<=v+8;j++)for(let i=Math.floor(u-8);i<=u+8;i++){
   const p=j*2560+i
   if(j<0||j>=768||i<0||i>=2560)continue
   const r2=(i+.5-u)**2+(j+.5-v)**2
   lampsOnSnow[p]=Math.min(255,lampsOnSnow[p]+248*Math.exp(-.11*r2))
  }
 }
 const snow=0xe1eaf5,fascia=0x433027
 for(const [cx,cd] of settlements){
  const group=new T.Group(),timber=[],glow=[]
  groups.push({group,x:cx})
  scene.add(group)
  function block(x,y,z,w,h,b,c,tilt=0,azimuth=0,lit=false){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,b)
   dummy.rotation.set(tilt,azimuth,0,'YXZ');dummy.updateMatrix()
   const rgb=new T.Color(c)
   if(lit)rgb.convertLinearToSRGB()
   ;(lit?glow:timber).push([dummy.matrix.clone(),rgb])
  }
  for(let row=-1;row<=1;row++)for(let i=-4;i<=4;i++){
   if((row===-1&&i%2)||random()<.16&&i!==0)continue
   const x=cx+i*32+13*(random()-.5),d=cd+Math.sign(cd)*(row*32+17*(random()-.5)+6*Math.sin(i*.86))
   const y=height(x,d),z=-d
   if(y<2.4||Math.abs(height(x+6,d)-y)>1.86)continue
   const angle=(random()-.5)*.63+(random()<.21?1.57:0)+(cd<0?Math.PI:0)
   const u=Math.cos(angle),v=Math.sin(angle)
   function at(a,h,b){return [x+a*u+b*v,y+h,z+b*u-a*v]}
   function piece(a,h,b,w,m,l,c,pitch=0,lit=false){
    block(...at(a,h,b),w,m,l,c,pitch,angle,lit)
   }
   const width=8.7+random()*7.2,depth=6.45+random()*2.6,wall=3.09+random()*1.14
   plots.push([x,d])
   const paint=[0x74442a,0x875239,0x584642,0x754c30,0x4a3631][random()*5|0]
   const lit=random()>.26||!i
   const glass=[0xffbd64,0xff9d41,0xffd29c,0xffd37a][Math.floor(detail()*4)]
   const half=depth*.5,eaves=half+.72,slope=.49+random()*.17
   const top=wall+Math.tan(slope)*half
   piece(0,wall*.5-.94,0,width,wall+1.88,depth,paint)
   for(let j=0;j<11;j++){
    const h=(top-wall)/11
    piece(0,wall+h*(j+.5),0,width,h+.02,depth*(1-j/11),paint)
   }
   for(const side of [-1,1]){
    const h=top-Math.tan(slope)*eaves*.5
    const run=eaves/Math.cos(slope)+.15
    piece(0,h,side*eaves*.5,width+1.35,.25,run,fascia,side*slope)
    piece(0,h+.28,side*eaves*.5,width+1.54,.47,run+.24,snow,side*slope)
    piece(0,wall*.5-.41,side*half,width+.33,.15,.26,fascia)
    for(let j=0;j<12;j++)piece(0,j*.283,side*half,width+.11,.038,.08,0x41291d)
    for(const offset of [-.347,.317]){
     const a=width*offset,b=side*half
     piece(a,1.8,b,2.01,1.92,.23,fascia)
     piece(a,1.8,b+side*.14,1.65,1.56,.09,lit?glass:0x233341,0,lit)
     piece(a,1.8,b+side*.213,.086,1.58,.07,fascia)
     piece(a,2.12,b+side*.212,1.69,.089,.08,fascia)
     piece(a,.911,b+side*.15,2.03,.104,.43,snow)
     if(lit&&side===1){
      lights.push([...at(a,1.81,b+.37),1.32])
      spill(at(a,0,b+1.31))
     }
    }
   }
   // Snow accumulates in uneven lips at the eaves and over the lean-to.
   for(let j=0;j<5;j++){
    piece(width*(detail()-.5),wall-.12+detail()*.1,eaves-.12,1+detail()*1.62,.26+detail()*.17,.36,snow,slope)
   }
   if(detail()<.61){
    const side=detail()<.5?-1:1,dx=side*(width*.5+1.69)
    piece(dx,1.03,-.65,3.47,2.83,depth*.73,0x573e31)
    piece(dx,2.59,-.65,3.98,.21,depth*.78,fascia,.16)
    piece(dx,2.82,-.65,4.04,.32,depth*.79,snow,.16)
    for(let j=-1;j<=1;j++)piece(dx+j*1.48,1.16,depth*.33,.14,2.62,.13,0x4a3528)
    for(let k=0;k<5;k++)piece(dx,.21*k+.15,depth*.31,2.49-.29*k,.2,.39,0x895d42)
   }
   piece(0,top+.23,0,width+1.52,.57,.74,snow)
   piece(0,1.24,half,1.78,2.62,.28,0x332824)
   piece(0,2.66,half+.72,3.26,.29,2.28,snow,.24)
   for(const s of [-1,1]){
    piece(s*1.33,1.02,half+1.4,.16,2.4,.16,fascia)
    if(lit)piece(s*1.07,2.06,half+1.39,.39,.55,.39,0xff4213,0,true)
   }
   if(lit)spill(at(0,0,half+2.1))
   for(const side of [-1,1]){
    // Small recessed attic window on the gable, with a timber lintel.
    piece(side*width*.5,wall+.64,0,.15,1.11,1.24,fascia)
    piece(side*(width*.5+.11),wall+.64,0,.12,.81,.89,lit?0xd67935:0x30353c,0,lit)
    piece(side*(width*.5+.18),wall+.64,0,.05,.82,.09,fascia)
    for(const end of [-1,1])piece(side*width*.5,wall*.46,end*half,.28,wall*1.1,.28,fascia)
   }
   const stack=width*(random()>.5?.278:-.278)
   piece(stack,top+.25,-1,.65,3.42,.78,0x764231)
   piece(stack,top+1.87,-1,.86,.21,.97,0xa07662)
   if(lit&&random()>.33)chimneys.push(at(stack,top+2.,-1))
   for(let j=0;j<6;j++)stamp(x-j*1.36,-d+j*.87,width*.51,203-j*8)
   if(random()<.28)continue
   // Fence enclosing each plot. Sink posts individually into the terrain.
   const f=d-Math.sign(d)*(10+2*random())
   for(let j=-6;j<=6;j++){
    if(Math.abs(j)<2||random()<.086)continue
    const xx=x+1.88*j,yy=height(xx,f)
    if(xx>6000&&xx<7140&&Math.abs(f-villageLane(xx))<3.8)continue
    block(xx,yy+.46,-f,.16,1.55,.17,0x54463e)
    block(xx,yy+1.28,-f,.24,.13,.24,snow)
    if(j===-2||j===6)continue
    for(const off of [.39,.87])block(xx+.94,yy+off,-f,2.02,.127,.084,0x755a4b)
   }
  }
  for(const [parts,mat] of [[timber,plank],[glow,warm]]){
   const mesh=new T.InstancedMesh(box,mat,parts.length)
   parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   mesh.userData.luminous=mat===warm
   group.add(mesh)
  }
 }
 lamps(scene,uniforms,lights)
 const smoke=chimneySmoke(scene,uniforms,chimneys)
 function update(x){
  for(const c of groups)c.group.visible=Math.abs(x-c.x)<1270
  smoke.visible=x>5130
 }
 update.clearance=(x,d,u)=>{
  if(x>6000&&x<7140&&Math.abs(d-villageLane(x))<5.4)return true
  if(!settlements.some(([a,b])=>Math.abs(a-x)<175&&Math.abs(b-d)<100))return false
  return u<.72||plots.some(([a,b])=>Math.abs(a-x)<12.4&&Math.abs(b-d)<11.8)
 }
 return update
}

export function chimneySmoke(scene,uniforms,chimneys){
 const random=randomStream(937)
 const p=[],phases=[]
 for(const xyz of chimneys)for(let k=0;k<12;k++){
  p.push(...xyz);phases.push(k/12,random())
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('phase',new T.Float32BufferAttribute(phases,2))
 const smoke=new T.Points(g,new T.ShaderMaterial({
  depthWrite:false,transparent:true,uniforms,
  vertexShader:`
   uniform float clock; attribute vec2 phase; varying float age;
   void main(){
    age=fract(phase.x+clock*.081);
    vec3 p=position+vec3(-13.*age*age+1.23*age*sin(phase.y*6.+clock),age*14.,age*1.7);
    vec4 eye=viewMatrix*vec4(p,1.);
    gl_PointSize=clamp((.52+4.*age)*459.*projectionMatrix[1][1]/max(1.,-eye.z),1.,110.);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying float age;
   void main(){
    float a=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(vec3(.765,.793,.841)*(1.-night*.56),a*.259*sin(age*3.14159));
   }`
 }))
 scene.add(smoke)
 return smoke
}
