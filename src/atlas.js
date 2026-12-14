import {MathUtils} from './three.module.min.js'
const {lerp:mix,smoothstep:fade,clamp}=MathUtils
const {sin,cos,abs,min,max}=Math
const width=768,rows=512

// Elevations are signed whole metres. The middle 8.1 km runs along x.
// Bend the sampling transect gently and compress the distant relief.
export async function elevation(id){
 const url=new URL('../assets/ranges/'+id+'.bin',import.meta.url)
 const res=await fetch(url)
 if(!res.ok)throw Error('无法加载高程 '+id)
 const samples=new Int16Array(await res.arrayBuffer())
 if(samples.length!==width*rows)throw Error('高程数据长度不正确')
 return samples
}
export function profile(id,grid){
 function dem(x,d){
  const u=clamp(383.5+(x-4050)/29+.009*d,0,width-1.01)
  const v=clamp(255.5-d/39,0,rows-1.01)
  const i=u|0,j=v|0,s=i+j*width
  return mix(mix(grid[s],grid[s+1],u-i),mix(grid[s+width],grid[s+width+1],u-i),v-j)
 }
 const forest=id==='forest'
 return (x,d)=>{
  const r=abs(d)
  const base=dem(x,d)
  const fold=sin(.0053*x+.0072*d)+.45*sin(x*.0161-d*.014)+.26*cos(x*.034+d*.028)
  const tufts=.13*cos(x*.083+d*.097)+.19*sin(.052*d-.028*x)
  const roll=fold+tufts
  const channel=forest?235+123*sin(x*.006)+47*cos(x*.013):
   292+144*sin(x*.0053)+78*cos(x*.011)+24*sin(.019*x)
  const bend=x+(forest?23:66)*sin(d*.019+.001*x)
  const bank=abs(d-channel-(forest?22:79)*sin(.021*bend+.004*d))-
    (forest?28:43)-12*cos(x*.008)-6*sin(d*.047)
  const river=bank*.17+tufts
  if(forest){
   const opening=fade(cos(.003*x),-.65,.7)
   const ridge=max(0,(base-750)*1.06+fold*12)
   const floor=6+1.72*roll+ridge*fade(r,190+260*opening,840+320*opening)
   return mix(min(floor,river),floor,fade(bank,49,230))
  }
  const flood=1-fade(abs(d-channel),95,380)
  const hill=(max(0,base-597)*1.47+14+11*fold)*fade(r,230,1560)
  const meadow=4.9+roll*(1.36-.55*flood)+max(0,hill)*(1-.95*flood)
  return mix(min(meadow,river),meadow,fade(bank,45,141))
 }
}
