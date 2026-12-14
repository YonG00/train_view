// The two lobes of the Nan'ao DEM have different shorelines and catchments.
// Use local metres for both hill shadows and tree placement after rescaling.
export function headlands(relief,grid){
 const patches=[],shoreline=[]
 function patch(i0,i1,j0,j1,x0,d0,dx,dd,scale){
  const w=i1-i0,h=j1-j0,stride=w+1
  const heights=new Float32Array(stride*(h+1)),light=new Float32Array(heights.length)
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const cell=(j0+j)*768+i0+i
   // Feather only where the crop cuts through land, keeping the inlets.
   const k=Math.min(1,i/27,(w-i)/27,j/16,(h-j)/16)
   heights[j*stride+i]=scale*k*k*(3-2*k)*relief[2*cell]-2.8
  }
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const index=j*stride+i,y=heights[index]
   if(y<0)continue
   let occlusion=0
   for(let r=12;r<680;r*=1.48){
    const a=i+Math.round(.567*r/dx),b=j+Math.round(.824*r/dd)
    if(a>w||b>h)break
    occlusion=Math.max(occlusion,(heights[b*stride+a]-y)/r)
   }
   // The visible sky narrows in gullies. Estimate local relief over two
   // scales so a shaded saddle reads differently from the ridge above it.
   let hollow=0
   for(const r of [3,9]){
    if(i<r||i+r>w||j<r||j+r>h)continue
    const around=heights[index+r]+heights[index-r]+heights[index+r*stride]+heights[index-r*stride]
    hollow+=Math.max(0,(around-4*y)/(r*(dx+dd)))
   }
   light[index]=(1-.82*Math.min(1,Math.max(0,(occlusion-.17)*5.5)))*(1-.48*Math.min(1,hollow*2))
   // Locate the actual water crossings on the ocean-facing triangles.
   if(j>0&&y>0&&heights[index-stride]<=0&&d0+j*dd<1260){
    const t=y/(y-heights[index-stride])
    shoreline.push([x0+dx*i,d0+dd*(j-t)])
   }
  }
  for(let start=0;start<w;start+=80){
   const width=Math.min(w-start,80)
   grid(width,h,(u,v)=>{
    const i=start+Math.round(u*width),j=Math.round(v*h),idx=j*stride+i
    return [x0+dx*i,heights[idx],-d0-dd*j,light[idx]]
   },1)
  }
  patches.push({w,h,stride,x0,d0,dx,dd,heights,light})
 }
 // Wind farm. Keep its surveyed crest under the turbine foundations.
 patch(160,272,78,247,1880-56*16.4,234+78*8,16.4,8,.68)
 // The harbour opens between low forested points. A longer, more distant
 // ridgeline remains visible behind the saddles, with water in between.
 patch(366,717,29,322,4250,408,6.95,7.8,.51)
 patch(123,322,75,254,3900,1390,13.8,11.2,1.15)
 function crest(x){
  const {w,h,stride,x0,d0,dx,dd,heights}=patches[0]
  const i=Math.max(0,Math.min(w,Math.round((x-x0)/dx)))
  let j=0
  for(let b=1;b<=h;b++)if(heights[b*stride+i]>heights[j*stride+i])j=b
  return [x0+dx*i,d0+dd*j,heights[j*stride+i]]
 }
 function highland(plant,rand){
  for(const {w,h,stride,x0,d0,dx,dd,heights,light} of patches){
   for(let j=0;j<h&&d0+j*dd<1870;j++)for(let i=0;i<w;i++){
    const idx=j*stride+i
    const a=heights[idx],b=heights[idx+1],c=heights[idx+stride],e=heights[idx+stride+1]
    if(Math.max(a,b,c,e)<2)continue
    const count=Math.ceil(dx*dd/(d0+j*dd<1180?24:52))
    for(let n=0;n<count;n++){
     // Interpolate on exactly the two triangles used by PlaneGeometry.
     const u=(n+rand())/count,v=rand(),front=u+v<1
     const y=front?a+u*(b-a)+v*(c-a):e+(1-u)*(c-e)+(1-v)*(b-e)
     if(y<2.8)continue
     const x=x0+(i+u)*dx,d=d0+(j+v)*dd
     const sx=(front?b-a:e-c)/dx,sz=(front?a-c:b-e)/dd
     const patch=.85+.18*Math.sin(x*.037+d*.029)+.13*Math.cos(d*.071-x*.018)
     const cover=patch*Math.min(1,(y-2)/8)/(1+.23*(sx*sx+sz*sz))
     if(rand()>cover)continue
     const size=(6+7*rand())*(.61+.5*cover)*Math.min(1.39,d/900+.27)
     plant(x,d,y,size,sx,sz,light[idx])
    }
   }
  }
 }
 return {crest,highland,shoreline}
}
