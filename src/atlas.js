import {randomStream} from './random.js'
import {MathUtils} from './three.module.min.js'
const {lerp:mix,smoothstep:fade,clamp}=MathUtils
const {sin,cos,abs,min,max}=Math
const width=768,rows=512

// Smooth non-repeating ridges on the scale of a pass. A lookup table
// avoids one trigonometric hash for every octave of every height sample.
const seed=randomStream(3343)
const nodes=Float32Array.from({length:65536},()=>seed()*2-1)
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),k=(i+257*j)&65535
 const u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v)
 return mix(mix(nodes[k],nodes[(k+1)&65535],a),
  mix(nodes[(k+257)&65535],nodes[(k+258)&65535],a),b)
}
function ridge(x,d){
 let h=0,w=1
 for(let j=0;j<4;j++){
  const n=1-abs(noise(x,d))
  h+=w*(n*n-.48)
  w*=.46*(.68+.45*n)
  const u=x
  x=1.79*x+1.136*d+3.4
  d=1.79*d-1.136*u+7.55
 }
 return h
}

// The high chain, deeply cut lower spurs and glacier troughs need
// different wavelengths. Keep the floor low around the line itself.
function icefield(x,d,r,ice,fold){
 const bend=290*noise(.00079*x,.00051*d)+29*fold
 const cross=(x+bend*.46)*.00107,along=d*.00084
 const cirque=abs(noise(x*.00054+2.1,d*.00041))
 const facets=ridge(cross,along)
 const crag=ridge(cross*2.18-.27*along,along*1.45)
 const principal=max(0,(ice-2930)*.61+252*facets+84*crag+144*cirque)
 const pass=fade(r,810+bend*.35,3550+148*fold)
 return principal*pass+fade(r,420,1410)*max(0,86+83*facets+32*crag+20*fold)
}

// Tapered residual towers on wider limestone bases. Neighbouring cells
// overlap on the valley floor and separate higher up.
function towers(x,d){
 const X=x/314,D=d/381,i=Math.floor(X),j=Math.floor(D)
 let top=0
 for(let k=i-1;k<=i+1;k++)for(let l=j-1;l<=j+1;l++){
  const a=(k*31+l*177)&65535,b=nodes[a]
  if(b<-.35)continue
  const dx=X-k-.5-.29*nodes[a^2125],dz=D-l-.5-.28*nodes[a^5386]
  const distance=(dx*dx+dz*dz*.89)/( .148+.063*nodes[a^1003])
  if(distance>=1.45)continue
  const cap=(1-fade(distance,.03,1.45))**1.38
  top=max(top,(.87*cap+.13*(1-fade(distance,0,.32)))*(76+139*b))
 }
 return top
}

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
   const rills=ridge(x*.009,d*.011)
   const rock=dem(x-4450+17*fold+17*rills,d*.99+22*fold)
   const knoll=max(0,rock-192+8*fold)
   const pillars=knoll*(.16+.88*fade(knoll,61,142))
   const cove=122+94*sin(.0025*x)+54*cos(.0043*x)
   const wall=fade(behind,76,max(226,cove+275+29*fold))
   const shoulder=fade(behind,1400,2910)*max(0,base-195)*.21
   const tower=behind<3650?towers(x+19*fold,d+22*fold):0
   const relief=pillars*.78+tower*(1-.49*fade(pillars,85,260))
   return bed+wall*max(0,relief+fade(relief,4,91)*(31*rills+6*roll)+3)+shoulder
  }
  if(mountain){
   const ice=dem(2140+.93*x,d*.82)
   const drift=noise(x*.014,d*.023)+.31*noise(x*.039,d*.053)
   const foot=7.6+roll*1.68+drift*.91+fade(r,112,820)*(29+18*fold+11*drift)
   const stream=abs(d-185-54*sin(.007*x)-21*cos(.018*x)-8*sin(.012*x+.017*d))
   const floor=mix(min(foot,(stream-19)*.155+.32*drift),foot,fade(stream,21,98))
   return floor+(r>400?icefield(x,d,r,ice,fold):0)
  }
  if(lake){
   const coast=88+42*sin(.0038*x)+18*sin(.012*x)+12*cos(.023*x)+76*fade(sin(.002*x),-.52,.71)
   const beach=coast-d
   const meadow=4.87+1.68*roll+fade(-d,52,1400)*(24+11*fold)
   const bank=mix(min(12,.138*beach)+.31*roll,meadow,fade(beach,9,72))
   if(d<0)return bank+fade(-d,480,3560)*(48+1.73*max(0,dem(x+1730,-d)-3230)+33*fold)
   const far=d-4060-540*sin(.0016*x)-212*cos(.0044*x)
   const mountains=fade(far,-55,2170)*max(0,max(0,base-3210)*2.79+85+27*fold+126*ridge(x*.002,d*.002))
   return max(bank, min(0,far*.18)+mountains)
  }
  if(desert){
   // An asymmetric transverse wave places the sharp brink downwind.
   // Height from the regional grid controls the long dune chains.
   const swell=noise(x*.00145,d*.0018),spur=noise(x*.004,d*.003)
   const u=.00135*x+.00278*d+.35*sin(.0042*x-.0023*d)+.155*spur+.38*swell
   const p=u-Math.floor(u)
   const crest=p<.736?p/.736:(1-p)/.264
   const curl=noise(.009*x+.002*d,.011*d)
   const bank=crest**(p<.736?1.82:1.11)
   const lip=fade(r,36,410)*(22+14*swell+(58+21*spur+11*swell)*bank)
   const height=3.5+.53*roll+.95*curl+lip+fade(r,310,1460)*max(0,base-1193)*.75
       +fade(r,106,540)*(10+11*noise(.005*x,.003*d))*(1-bank)
   const water=min(Math.hypot((x-1420)*.49,d-259)-144,
     Math.hypot((x-5160)*.41,d-249)-153,
     Math.hypot((x-3540)*.52,d+246)-127)
   return mix(min(height,(water+8*fold)*.23),height,fade(water,22,196))
  }
  const channel=forest?197+108*sin(x*.006)+42*cos(x*.013):
   245+111*sin(x*.0053)+54*cos(x*.011)+24*sin(.019*x)
  const bend=x+(forest?23:66)*sin(d*.019+.001*x)
  const bank=abs(d-channel-(forest?18:52)*sin(.021*bend+.004*d))-
    (forest?25:40)-12*cos(x*.008)-6*sin(d*.047)
  const river=bank*.17+tufts
  if(forest){
   const opening=fade(cos(.003*x),-.65,.7)
   const ridge=max(0,(base-748)*1.33+fold*13+35*noise(.002*x,.003*d))
   const floor=6+1.55*roll+ridge*fade(r,190+260*opening,840+320*opening)
   return mix(min(floor,river),floor,fade(bank,49,230))
  }
  const flood=1-fade(abs(d-channel),95,380)
  const hill=(max(0,base-597)*1.47+14+11*fold)*fade(r,230,1560)
  const meadow=5.6+roll*(1.15-.64*flood)+max(0,hill)*(1-.95*flood)
    +(1-.75*flood)*fade(r,45,385)*(11+10*noise(.0031*x,.0043*d))
  return mix(min(meadow,river),meadow,fade(bank,45,141))
 }
}
