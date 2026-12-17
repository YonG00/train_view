// All distances in metres. The clearing, the edge of the ice, and the
// tributary in the audio mix use the same river centreline.
const {cos,sin,abs,max,min}=Math
export const settlements=[[6260,98],[6680,74],[6990,179],[7470,-96],[7920,232]]
export function fade(x,a,b){
 const p=max(0,min(1,(x-a)/(b-a)))
 return p*p*(3-2*p)
}
const reach=(x,a,b,r)=>fade(x,a-r,a)*(1-fade(x,b,b+r))

export function channel(x){
 const narrows=reach(x,1310,2130,520)
 const oxbow=reach(x,4840,5620,680)
 const meander=cos(.0124*x+.53*sin(.0079*x))
 const turn=cos(.0055*(x-5210))
 const normal=388+116*sin(x*.004)+56*cos(.009*x)
 const middle=normal*(1-narrows-oxbow)+(115+49*meander)*narrows+
  (257-86*turn+32*sin(x*.014))*oxbow
 const width=31+5*sin(.009*x)+6*cos(.017*x)+13*narrows+72*oxbow
 return [middle,-55+(width+55)*fade(x,961,1190)]
}
export function winterRelief(dem,noise){
 // Cache cross sections. The mesh builder visits the same x on many rows.
 const sections=new Map()
 function cross(x){
  if(sections.has(x))return sections.get(x)
  const [river,width]=channel(x)
  const high=reach(x,2630,4200,480)
  const view=reach(x,-350,980,378)
  const houses=reach(x,6030,7270,295)
  const row={river,width,high,view,houses}
  if(Number.isInteger(x)&&x%5===0)sections.set(x,row)
  return row
 }
 return (x,d)=>{
  const r=abs(d),{river,width,high,view,houses}=cross(x)
  const bluff=noise(x*.0068,d*.0087)
  const drift=noise(x*.037,d*.042)*.45+bluff*.93
  const shore=abs(d-river)-width
  // On the opening stretch the train is riding a ridge above a fog sea.
  // Short overlapping spurs rise out of it. Their bases meet the valley
  // before the river starts, so the water level stays constant.
  const lookout=1-fade(x,692,960)
  const fall=lookout*fade(r,14,241)
  const ledges=fall*(-124+33*noise(x*.0026,d*.0022)+
   71*Math.sin(r*.0091+.82*Math.sin(x*.0026)+.87*noise(x*.0021,d*.0035)))
  const warp=shore+bluff*6+sin(.057*x+.061*d)*1.4
  // A high bank at the birches brings the canopy up to eye level.
  const floor=5.4+high*13.3+2.35*noise(x*.002,d*.0024)+drift
  if(warp<19)return min(floor,.157*warp+drift*.27)
  const swell=7.1+6.4*noise(x*.0044,d*.0048)
  const rolls=(1-.81*houses)*fade(r,16,175)*swell*(1-.84*view)
  const low=(floor+rolls)*fade(warp,17,133)
  const land=low+(1-fade(warp,17,133))*min(floor,.157*warp+drift*.27)
  if(r<235)return land+ledges
  // Several rounded spurs spread across the DEM instead of one wall.
  const ridge=dem(x,d)
  const ridge2=dem(4540+.84*x,430+.77*d)
  const rim=fade(r,235,780)
  const peak=fade(r,614,2560)
  const shoulder=sin(.0058*r+.65*sin(x*.0019)+1.38*noise(.0014*x,.0016*d))
  const bank=fade(shore,50,259)
  const relief=(36+29*shoulder+max(0,ridge-764)*.48+17*bluff)*rim
    +(74+max(0,ridge2-739)*.75+max(0,ridge-750)*.34+35*noise(x*.002,d*.0023))*peak
  return land+ledges+bank*max(0,relief)*(.93-.23*view*(1-peak))*(.67+.33*fade(x,1700,2470))
 }
}
