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
// Open sandbars and tighter reaches share a centreline with the boat paths.
export function banks(x){
 const shore=61+27*sin(.0041*x)+14*sin(.013*x)+8*cos(.027*x)
 const width=271+82*cos(.0027*x)+46*sin(.0073*x)+65*cos(.0013*x)
 return [shore,shore+width]
}
export function profile(id,grid){
 function dem(x,d){
  const u=clamp(383.5+(x-4050)/29+.009*d,0,width-1.01)
  const v=clamp(255.5-d/39,0,rows-1.01)
  const i=u|0,j=v|0,s=i+j*width
  return mix(mix(grid[s],grid[s+1],u-i),mix(grid[s+width],grid[s+width+1],u-i),v-j)
 }
 const mountain=id==='tianshan',lake=id==='qinghai',desert=id==='badain'
 const forest=id==='forest'
 return (x,d)=>{
  const r=abs(d)
  const base=dem(x,d)
  const fold=sin(.0053*x+.0072*d)+.45*sin(x*.0161-d*.014)+.26*cos(x*.034+d*.028)
  const tufts=.13*cos(x*.083+d*.097)+.19*sin(.052*d-.028*x)
  const roll=fold+tufts
  if(id==='guilin'){
   const [near,far]=banks(x)
   const shelf=near-d,bank=d-far
   const margin=max(shelf,bank)
   const field=4.6+.91*roll
   const bed=min(field,.119*margin+.3*roll)
   const behind=d<0?-d-45:bank
   if(behind<=0)return bed
   // Use the karst belt on the west side of the Xingping tiles. Preserve
   // the steep lower faces and reshape the floodplain next to the river.
   const rock=dem(x-4450+17*fold,d*.99+22*fold)
   const knoll=max(0,rock-192+8*fold)
   const pillars=knoll*(.24+.86*fade(knoll,46,133))
   const cove=122+94*sin(.0025*x)+54*cos(.0043*x)
   const wall=fade(behind,76,max(226,cove+275+29*fold))
   const shoulder=fade(behind,1400,2910)*max(0,base-195)*.21
   return bed+wall*(pillars+max(0,5+fold*7))+shoulder
  }
  if(mountain){
   const ice=dem(2140+.93*x,d*.82)
   const foot=5.7+roll*1.94+fade(r,120,900)*(17+14*fold)
   const stream=abs(d-215-63*sin(.009*x)-24*cos(.018*x)-13*sin(.012*x+.017*d))
   const flat=mix(min(foot,(stream-22)*.18+tufts),foot,fade(stream,34,116))
   const shoulder=fade(r,350+67*fold,1650+102*fold)*(52+21*fold+max(0,base-3530)*.058)
   const valleys=max(0,ice-3020+fold*27)*fade(r,1120,3810+186*fold)
   return flat+shoulder+valleys*.668
  }
  if(lake){
   const coast=115+51*sin(.0038*x)+26*sin(.012*x)+12*cos(.023*x)+64*fade(sin(.002*x),-.52,.71)
   const beach=coast-d
   const meadow=4.87+1.68*roll+fade(-d,52,1400)*(24+11*fold)
   const bank=mix(min(12,.138*beach)+.31*roll,meadow,fade(beach,9,72))
   if(d<0)return bank+fade(-d,480,3560)*(48+1.73*max(0,dem(x+1730,-d)-3230)+33*fold)
   const far=d-4060-540*sin(.0016*x)-212*cos(.0044*x)
   const mountains=fade(far,-55,2280)*(max(0,base-3210)*2.55+85+29*fold)
   return max(bank, min(0,far*.18)+mountains)
  }
  if(desert){
   // An asymmetric transverse wave places the sharp brink downwind.
   // Height from the regional grid controls the long dune chains.
   const u=.00196*x+.0031*d+.43*sin(.005*x-.0038*d)+.16*cos(.006*x+.006*d)+.057*sin(.003*x-.014*d)
   const p=u-Math.floor(u)
   const crest=p<.69?p/.69:(1-p)/.31
   const height=3.5+.59*roll+fade(r,28,430)*(10+(37+12*sin(.008*x-.005*d))*crest**1.42+3*fold)
      +fade(r,260,1450)*max(0,base-1193)*.82
   const water=min(Math.hypot((x-1420)*.49,d-259)-144,
     Math.hypot((x-5160)*.41,d-249)-153,
     Math.hypot((x-3540)*.52,d+246)-127)
   return mix(min(height,(water+8*fold)*.23),height,fade(water,22,196))
  }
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
