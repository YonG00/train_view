import {MathUtils} from './three.module.min.js'
const {lerp:mix,smoothstep:fade}=MathUtils
const {sin,cos,abs,min,max}=Math

// Distances use the same metre scale as the route. The ice tongue flows
// downhill towards the track, with a bend where it leaves the cirque.
export const iceAxis=d=>6910-270*sin(d*.0024)+.16*d+39*cos(d*.008)
export const iceWidth=d=>173+213*fade(d,190,1650)+45*sin(d*.005)

// A lake at the foot of the peaks, a narrower hanging valley and then
// the high saddle. Keep the rock massif tied to the regional elevation
// grid, carving smaller tributaries along the fall line.
export function alpineRelief(dem,noise,ridge){
 return (x,d)=>{
  const r=abs(d)
  const forest=fade(x,1250,2030)*(1-fade(x,2940,3750))
  const lake=1-fade(x,930,1770)
  const spur=fade(x,4610,5450)*(1-fade(x,5680,6510))
  const drift=noise(x*.012,d*.017)+.32*noise(x*.035,d*.048)
  const roll=noise(x*.003,d*.004)+.29*noise(x*.007,d*.009)
  const fold=noise(x*.00147-.0009*d,d*.00182)
  const low=5.4+2.5*roll+1.22*drift
  // Offset the wooded toes of the lateral spurs from the centre of
  // each clearing, so that the near snowline rolls past at different speeds.
  const foothill=fade(r,47,259)*(1-fade(r,431,980))*
   (forest+.94*spur+.38*fade(-d,0,132))*(16+7*drift+12*roll+11*fold)
  const moraine=fade(r,59,492)*(8+4*roll+5*fold+2.5*drift+
   (forest+.78*spur)*(42+29*fold+11*roll))
  let floor=low+moraine+max(0,foothill)
  if(d>0&&r<800){
   const center=154+64*lake+51*sin(x*.0061)+21*cos(.017*x)+29*roll
   const basin=1-fade(abs(x-4050),185,733)
   const width=13+155*lake+34*basin+18*spur+13*noise(.004*x,6)+6*cos(x*.016)
   const edge=abs(d-max(width+35,center))-width+5.6*drift
   // In the spruce belt snow buries the tributary, exposing pockets
   // of blue ice again in the basin at the foot of the central peaks.
   const opening=1-fade(forest,.04,.74)
   const bed=.156*edge+.23*drift+.43*roll
   floor=mix(floor,min(floor,bed),opening*(1-fade(edge,12,96)))
  }
  // Bare headlands reach the opposite shore. At the second bend a
  // much closer spur briefly hides the high peaks. Its eastern edge
  // opens straight onto the icefall further down the line.
  if(d>54&&d<2400){
   const rock=ridge(.0047*x-.0013*d+.12*roll,d*.0031)
   if(x<2310&&d>378){
    const bank=fade(d,391+19*fold,943+133*fold)*(1-fade(d,1220,2340))
    const head=max(0,1-abs(x+342+.54*(d-850))/896,
     1-abs(x-1230+.47*(d-780))/724)
    const ledge=46+214*head+62*fold+57*rock+33*roll+11*drift
    floor+=bank*max(0,ledge)*(1-fade(x,1460,2290))
   }
   if(x>4630&&x<6550){
    const wall=1-fade(abs(x-5480-.21*(d-370)+81*fold+27*roll),95,800)
    const back=1-fade(d,634,1775)
    const front=194+56*fold+23*roll+55*cos(.008*x)
    const run=fade(d,front,front+83+39*fold)
    const cleft=noise(.008*x+.00048*d,.0014*d)
    const cliff=61+36*rock+23*fold+24*cleft+16*roll+8*drift+82*fade(d,210,715)
    floor+=max(0,cliff)*wall*run*back
   }
  }
  if(r<360)return floor
  const ice=dem(2140+.93*x,d*.82)
  const bend=noise(x*.00081,d*.0007)
  const apron=fade(r,385,1620)
  const base=max(0,47+36*fold+14*roll+6*drift)
  const ribs=ridge(x*.0018+d*.0005+fold*.08,d*.00079)
  const pass=fade(r,780+238*bend,3870+162*fold)
  const granite=max(0,(ice-2950)*.443+106*bend+51*fold)
  // Talus at the foot of the walls. Higher up, the broad arêtes
  // separate into branching wind-scoured ribs and shaded couloirs.
  const face=(x+118*bend+15*roll+.21*(d-3550)*sin(x*.0021))*.0026
  const ravine=ridge(face,d*.00119)
  const crag=ridge(face*2.26+.00054*d,d*.00268)
  const buttress=max(0,93*ribs+base+(forest+spur)*68)
  const ridgeLine=max(0,granite+149*ravine+66*crag)
  let height=floor+apron*buttress*(1-.57*pass)+pass*ridgeLine
  if(d>1350&&d<7300){
   // Broken cornices along the divide. The height grid feeds the
   // shoulders, while the steeper horns project above the saddle.
   const xx=x+51*fold+17*roll,dd=d+176*bend+39*roll
   const rib=94*ravine+36*crag+16*ribs+23*fold+11*roll
   const crown=(cx,cz,h,left,right,front)=>{
    const offset=xx-cx+(dd-cz)*.214
    const width=offset*(offset>0?right:left)
    const slope=(dd-cz)*(dd>cz?.47:front)
    return h-.64*Math.hypot(width,slope)-.36*(abs(width)+abs(slope))
   }
   const summit=max(crown(3860,4390,1500,.67,.95,.667),
     crown(4440,4200,1190,.92,.46,.81),crown(3040,3910,1020,.69,.76,.49),
     crown(662,4060,896,.51,.85,.56),crown(1440,3720,762,.72,.43,.51),
     crown(7280,4160,1180,.61,.85,.46),crown(7910,3960,958,.84,.57,.56))
   const cut=abs(noise((x-3860)*.007/(1+.0003*abs(d-4380)),d*.00126))
   height=max(height,.89*summit+.11*height+rib-42*cut)
  }
  if(d>360&&d<3370){
   const bank=(x-iceAxis(d))/iceWidth(d)
   const u=abs(bank+.19*fold+.107*roll)
   const tongue=fade(d,360,728)*(1-fade(d,1870,3370))
   const trough=9+.086*(d-360)+.000051*(d-360)**2
   const fracture=abs(noise(x*.017+.53*roll,d*.059+.63*fold))
   const icefall=fade(d,508,870)*(1-fade(d,1690,2780))
   const mid=trough+7*drift+12*roll+11*u*u+18*ribs+
      icefall*(30+.055*(d-508)+19*crag+23*fracture+12*roll+11*noise(.033*x,.042*d))
   const walls=fade(u,.58,1.54)*(1-fade(u,1.66,3.37))
   // Continue the ice bed beneath the flank so the tongue never
   // projects above the lower shoulder of the lateral moraine.
   height=max(height,tongue*(trough+27*fold+19*roll)*(1-fade(u,1.72,2.94)))
   height=mix(height,mid,tongue*(1-fade(u,.6,1.63)))+
    tongue*walls*max(0,54+71*ribs+64*ravine+23*crag+18*drift+36*fold+42*roll+24*bank)
  }
  return height
 }
}
