import * as T from './three.module.min.js'

// Shear the terrain along low-angle sunlight. Each column now points towards
// the sun. At each water sample store the sine of its highest obstruction.
const width=2048,rows=672,dx=8,step=16,x0=-4096,d0=-512
export const sunriseRadius=.0145

// Sweep towards the viewer. A nearer peak hides every shorter one behind it.
// Keep the crossing depths of the remaining sight lines on a monotone stack.
export function skyline(samples,spacing){
 const n=samples.length,stack=new Int32Array(n),cross=new Float64Array(n)
 const result=new Float32Array(n)
 let k=-1
 for(let i=n-1;i>=0;i--){
  while(k>0&&i<=cross[k])k--
  const h=samples[i]
  if(h>0){
   let cut
   while(k>=0){
    const j=stack[k],other=samples[j]
    if(h<other){
     cut=i-h*(j-i)/(other-h)
     if(k===0||cut>cross[k])break
    }
    k--
   }
   stack[++k]=i
   cross[k]=k?cut:-Infinity
  }
  if(k<0)continue
  const j=stack[k],y=samples[j],r=(j-i)*spacing
  result[i]=y/Math.sqrt(y*y+r*r)
 }
 return result
}

// Store just the terrain buffers, before the train and vegetation are added.
// Build one map lazily, only when a low sun needs it. Reuse the texture.
export function localHorizon(scene,dome,uniforms){
 const land=scene.children.filter(mesh=>mesh.isMesh&&mesh!==dome).map(mesh=>mesh.geometry.attributes.position)
 const texture=new T.DataTexture(new Uint8Array(width*rows),width,rows,T.RedFormat)
 texture.minFilter=texture.magFilter=T.LinearFilter
 uniforms.ridge={value:texture}
 let last
 return ()=>{
  if(!uniforms.twilight.value)return
  const {x,z}=uniforms.sunDir.value
  const bearing=x/Math.hypot(x,z)
  if(Math.abs(bearing-last)<1e-6)return
  last=bearing
  fill(land,bearing,texture.image.data)
  texture.needsUpdate=true
 }
}
function fill(land,bearing,pixels){
 const cos=Math.sqrt(1-bearing*bearing)
 const heights=new Float32Array(width*rows)
 for(const p of land){
  for(let i=0;i<p.count;i++){
   const h=p.getY(i)
   if(h<=0)continue
   const d=-p.getZ(i),j=Math.round((d-d0)/step)
   const u=Math.round((p.getX(i)-d*bearing/cos-x0)/dx)
   if(j<0||j>=rows)continue
   // Wider splats for the decimated outer rings.
   const span=d>=5400?3:d>=1550?2:1
   for(let x=Math.max(0,u-span);x<=Math.min(width-1,u+span);x++){
    const a=x*rows+j
    heights[a]=Math.max(h,heights[a])
   }
  }
 }
 for(let x=0;x<width;x++){
  const slope=skyline(heights.subarray(x*rows,(x+1)*rows),step/cos)
  for(let j=0;j<rows;j++)pixels[j*width+x]=Math.min(255,Math.ceil(slope[j]*1020))
 }
}

export const visibilityCode=`
 uniform sampler2D ridge;
 float directLight(vec2 p){
  float d=-p.y;
  vec2 cell=vec2((p.x+d*sunDir.x/sunDir.z-(${x0}.))/${dx}.,(d-(${d0}.))/${step}.);
  vec2 uv=(cell+.5)/vec2(${width}.,${rows}.);
  float blocked=0.;
  if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))
   blocked=.25*texture2D(ridge,uv).r;
  // The lower limb clears the local ridge last. A thin sliver of sun
  // only produces a few faint glints, not the full band.
  float radius=${sunriseRadius}/(1.+.069*exp(-max(sunDir.y,0.)*37.));
  float fraction=smoothstep(-radius,radius,sunDir.y-blocked);
  return fraction*fraction;
 }`
