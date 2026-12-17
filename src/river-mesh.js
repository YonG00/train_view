import * as T from './three.module.min.js'

// Split a terrain tile at the real waterline once during construction. Copy
// each intersection into both meshes so the depth buffer never has to choose
// between a horizontal sheet and a nearly co-planar strip of snow.
export function splitBanks(terrain,level){
 const p=terrain.attributes.position
 const depth=new Float32Array(p.count)
 let hasWater=false
 for(let i=0;i<p.count;i++){
  depth[i]=level(p.getX(i))-p.getY(i)
  if(depth[i]>0)hasWater=true
 }
 if(!hasWater)return null

 const land=[],wet=[],crossings=new Map()
 const positions=Array.from(p.array)
 const normals=Array.from(terrain.attributes.normal.array)
 const basin=Array.from(terrain.attributes.basin.array)
 const surface=[],column=[],waterIndex=new Map()
 function cut(a,b){
  if(depth[a]===0)return a
  if(depth[b]===0)return b
  if(a>b)[a,b]=[b,a]
  const key=a*p.count+b
  if(crossings.has(key))return crossings.get(key)
  const t=depth[a]/(depth[a]-depth[b])
  const v=positions.length/3
  const interpolate=(data,i,j)=>data[i]+t*(data[j]-data[i])
  for(let k=0;k<3;k++){
   positions.push(interpolate(positions,3*a+k,3*b+k))
   normals.push(interpolate(normals,3*a+k,3*b+k))
  }
  basin.push(interpolate(basin,a,b))
  crossings.set(key,v)
  return v
 }
 function waterVertex(i){
  if(waterIndex.has(i))return waterIndex.get(i)
  const id=column.length
  const x=positions[3*i],y=positions[3*i+1]
  // Retain the interpolated edge exactly, including at changes of level.
  surface.push(x,depth[i]>0?level(x):y,positions[3*i+2])
  column.push(depth[i]||0)
  waterIndex.set(i,id)
  return id
 }
 const index=terrain.index.array
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  const count=Number(depth[a]>0)+Number(depth[b]>0)+Number(depth[c]>0)
  if(count===0){land.push(a,b,c);continue}
  if(count===3){wet.push(waterVertex(a),waterVertex(b),waterVertex(c));continue}
  const dry=[],liquid=[]
  for(let j=0;j<3;j++){
   const u=index[i+j],v=index[i+(j+1)%3]
   if(depth[u]<=0)dry.push(u)
   if(depth[u]>=0)liquid.push(waterVertex(u))
   if(depth[u]*depth[v]<0){
    const shore=cut(u,v)
    dry.push(shore)
    liquid.push(waterVertex(shore))
   }
  }
  for(let k=2;k<dry.length;k++)land.push(dry[0],dry[k-1],dry[k])
  for(let k=2;k<liquid.length;k++)wet.push(liquid[0],liquid[k-1],liquid[k])
 }
 terrain.setIndex(land)
 terrain.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 terrain.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 terrain.setAttribute('basin',new T.Float32BufferAttribute(basin,1))
 const water=new T.BufferGeometry()
 water.setAttribute('position',new T.Float32BufferAttribute(surface,3))
 water.setAttribute('depthMetres',new T.Float32BufferAttribute(column,1))
 water.setIndex(wet)
 return water
}
