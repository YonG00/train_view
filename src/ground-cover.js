import * as T from './three.module.min.js'
import {randomStream} from './random.js'

// Reuse three small patches along the near bank. Bunches have stable world
// coordinates and independent depth, even when scrubbing in reverse.
const span=60,dx=5
export function groundCover(scene,uniforms,id){
 const winter=id==='tianshan'||id==='forest',coast=id==='coast'
 const count=winter?1080:6700,dz=coast?4:5
 const material=new T.ShaderMaterial({
  uniforms:{clock:uniforms.clock},side:T.DoubleSide,
  vertexShader:`
   uniform float clock;
   attribute vec4 clump;
   attribute vec3 colorLeaf;
   varying vec3 blade;
   void main(){
    vec2 v=cameraPosition.xz-clump.xz;
    float range=length(v);
    float h=clump.w*(1.-smoothstep(27.,59.,range))*smoothstep(2.,6.,range);
    float tip=max(0.,position.y);
    float wind=.08*sin(clump.x*.67+.43*clump.z+1.3*clock);
    vec2 across=vec2(v.y,-v.x)/max(.01,range);
    float lean=fract(clump.w*73.1)-.5;
    vec2 offset=position.x*across+position.z*v/max(.01,range)+vec2(wind+lean*.33,.03)*tip;
    vec3 p=clump.xyz+h*vec3(offset.x,position.y,offset.y);
    blade=colorLeaf*(.53+.71*tip);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 blade;
   void main(){gl_FragColor=vec4(blade,1.);}`
 })
 const stalks=[]
 for(let i=-3;i<4;i++){
  const a=i*.205,b=Math.sin(i*17)*.31,w=winter?.026:.064
  const tip=.56+.31*Math.cos(i*1.35)+.14*Math.sin(i*4.51)
  stalks.push(a-w,-.21,b,a+w,-.21,b,a*1.51+.17*tip,tip,b*1.29)
 }
 const patches=Array.from({length:3},()=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(stalks,3))
  for(const [name,size] of [['clump',4],['colorLeaf',3]]){
   const a=new T.InstancedBufferAttribute(new Float32Array(size*count),size)
   g.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
  }
  const mesh=new T.Mesh(g,material)
  mesh.visible=false
  scene.add(mesh)
  return {mesh}
 })
 function populate(patch,key,path,low){
  const x0=key*span,rng=randomStream(84191+key*128539)
  const {geometry}=patch.mesh,{clump,colorLeaf}=geometry.attributes
  // Match the actual triangulation of the 5 m ground grid (4 m on the beach).
  const stride=span/dx+1,grid=new Float32Array(stride*(Math.ceil(74/dz)+1))
  for(let i=0;i<grid.length;i++){
   const x=x0+dx*(i%stride),d=dz*Math.floor(i/stride),y=path.height(x,d)
   grid[i]=low?path.bed(x,-d,y):y
  }
  let n=0
  const box=new T.Box3(),point=new T.Vector3()
  for(let j=0;j<count;j++){
   const x=x0+rng()*span,d=7+64*rng()**1.6
   const u=(x-x0)/dx,v=d/dz,k=Math.floor(u)+stride*Math.floor(v)
   const a=u%1,b=v%1
   const y=a+b<=1?grid[k]*(1-a-b)+a*grid[k+1]+b*grid[k+stride]:
    grid[k+stride+1]*(a+b-1)+(1-a)*grid[k+stride]+(1-b)*grid[k+1]
   if(y<(coast?3.86:winter?1.2:.65))continue
   const mass=.56+.29*Math.sin(x*.42+d*.61)+.24*Math.sin(x*.97-d*.4)+.16*Math.cos(x*.18-.16*d)
   if(rng()>(winter?mass-.52:mass))continue
   const h=(winter?.13:coast?.21:.29)*(.53+.54*mass+rng())
   const tint=.72+.45*rng(),sun=.5+.5*Math.cos(.13*x+.21*d)
   clump.setXYZW(n,x,y,-d,h)
   if(winter)colorLeaf.setXYZ(n,.568*tint,.493*tint,.392*tint)
   else colorLeaf.setXYZ(n,(.29+.21*sun)*tint,(.41+.1*sun)*tint,(.08+.054*sun)*tint)
   box.expandByPoint(point.set(x,y,-d))
   n++
  }
  geometry.instanceCount=n
  geometry.boundingSphere=box.expandByScalar(2).getBoundingSphere(new T.Sphere())
  clump.needsUpdate=colorLeaf.needsUpdate=true
  patch.key=key
  patch.low=low
 }
 return (x,path,mode)=>{
  if(mode==='high'){
   for(const p of patches)p.mesh.visible=false
   return
  }
  const low=mode==='ground',index=Math.floor(x/span)
  for(let i=index-1;i<=index+1;i++){
   const p=patches[(i%3+3)%3]
   if(p.key!==i||p.low!==low)populate(p,i,path,low)
   p.mesh.visible=p.mesh.geometry.instanceCount>0
  }
 }
}
