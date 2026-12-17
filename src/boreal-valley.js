// Metres along the rails and away from the viewing window. The high pass at
// kilometre one separates the lower valley from the upper river and oxbow.
const {cos,sin,abs,max,min}=Math
export const settlements=[[6225,121],[6650,107],[6960,228],[7440,-131],[7805,186]]
export function fade(x,a,b){
 const p=max(0,min(1,(x-a)/(b-a)))
 return p*p*(3-2*p)
}
// Packed snow on the lane below the cabins. Shared with tree placement.
export const villageLane=x=>52+9*sin(.015*x)+3.6*cos(.029*x)
const reach=(x,a,b,r)=>fade(x,a-r,a)*(1-fade(x,b,b+r))
export const waterLevel=x=>-83*(1-fade(x,923,1150))
export function channel(x){
 if(x<1020){
  const bend=.0079*x+.67*sin(x*.0047-.3)
  const centre=451+143*sin(bend+.62)+49*cos(.004*x-.16)+13*sin(.021*x)
  return [centre,(123+22*cos(bend-.56)+15*sin(.016*x))*(1-fade(x,661,973))]
 }
 const narrows=reach(x,1310,2130,520)
 const oxbow=reach(x,4840,5620,680)
 const meander=cos(.0124*x+.53*sin(.0079*x))
 const turn=cos(.0055*(x-5210))
 const normal=388+116*sin(x*.004)+56*cos(.009*x)
 const middle=normal*(1-narrows-oxbow)+(115+49*meander)*narrows+
  (257-86*turn+32*sin(x*.014))*oxbow
 const width=31+5*sin(.009*x)+6*cos(.017*x)+13*narrows+72*oxbow
 return [middle,width*fade(x,1100,1210)]
}

export function winterRelief(dem,noise){
 const sections=new Map()
 function cross(x){
  if(sections.has(x))return sections.get(x)
  const [river,width]=channel(x)
  const row={river,width,high:reach(x,2630,4200,480),view:1-fade(x,756,1040),
   houses:reach(x,6000,7950,275),level:waterLevel(x)}
  if(Number.isInteger(x)&&x%5===0)sections.set(x,row)
  return row
 }
 return (x,d)=>{
  const r=abs(d),{river,width,high,view,houses,level}=cross(x)
  const bluff=noise(x*.0068,d*.0087)
  const drift=noise(x*.037,d*.042)*.58+bluff*1.05
  const shore=abs(d-river)-width
  const warp=shore+bluff*7+sin(.057*x+.061*d)*1.7+view*11*noise(x*.018,d*.009)
  const floor=5.4+high*13.3+2.35*noise(x*.002,d*.0024)+drift
  const swell=7.1+6.4*noise(x*.0044,d*.0048)
  const rolls=(1-.82*houses)*fade(r,16,175)*swell
  // Flat inside banks; broad snow shelves on the outside of each bend.
  const lip=level+min(floor,.176*warp+drift*.32)
  let land=lip+(floor+rolls-lip)*fade(warp,13,129)
  if(x<1200){
   const plunge=fade(r,8,164+27*bluff)
   const spur=24*noise(x*.006,d*.003)+18*bluff+8*noise(x*.024,d*.012)
   const bottom=level+9+spur*.29+drift
   const cut=min(fade(warp,2,102),1-fade(warp,214,454))
   land=lip+(floor-lip)*(1-plunge)+plunge*((bottom-lip)*cut+
    (floor+rolls-lip)*fade(warp,214,454))
   if(d>0&&d<river&&warp>0){
    const run=fade(r,12,148+28*bluff)
    const gully=level+8+spur*.24+drift
    const bench=lip+(gully-lip)*fade(warp,3,43)
    land=floor+(bench-floor)*run
   }
   if(d<0)land=floor+rolls+plunge*view*(-42+spur)
   if(d>river)land+=view*plunge*fade(warp,52,262)*(spur+9)
   // Gravel spits divide the current. Their tops are exposed in winter.
   if(warp<0){
    const shoal=1-((x-171)/164)**2-((d-543+.34*(x-171)-24*cos(.018*x))/43)**2
    const islet=1-((x-564)/125)**2-((d-384-.51*(x-564))/32)**2
    land=max(land,level+max(shoal,islet)*6+drift+.8*bluff)
   }
   if(shore>14)land=max(land,level+min(shore*.045,6)+max(-.5,drift*.54))
   if(x>710&&d>0){
    const crest=floor+rolls+fade(r,15,255)*(16+spur*.36)
    const low=fade(x+28*bluff,727,982)*(1-fade(x,1066,1200))
    land+=(crest-land)*low
   }
  }
  if(r<235)return land
  // Multiple transects preserve natural drainage and broken ridge lines.
  const dx=x+215*noise(x*.0012,d*.001)+78*bluff
  const ridge=dem(dx,d),back=dem(4620+.89*dx,410+.81*d)
  const mid=fade(r,340,1020)
  const peak=fade(r,1120,3160)
  const divide=reach(x,984,1068,139)
  const bank=fade(shore+(r-shore)*divide,65,328)
  const shoulder=sin(.0064*r+.82*sin(x*.0024)+1.42*noise(.0013*x,.0019*d))
  const crease=abs(noise(dx*.00193+d*.00074,d*.0028))
  const ribs=abs(noise(x*.0045,d*.0043))+.54*abs(noise(x*.009,d*.009))
  const highland=max(0,74+52*shoulder+max(0,ridge-740)*.64+22*bluff-42*crease-18*ribs)
  const skyline=max(0,254+max(0,back-690)*1.12+max(0,ridge-763)*.59+
    118*noise(dx*.0013,d*.0009)-82*crease-25*ribs+11*bluff)
  // A notch in the eastern ridge lets the first dawn reach the window.
  const pass=fade(abs(x-.60*d-209),148+.056*r,535+.32*r)
  const valley=(.27+.73*pass)*(.87+.13*noise(x*.002,d*.002))
  return land+bank*valley*(highland*mid+skyline*peak)
 }
}

// Visible fraction of the solar disc along the window's sight line. The
// canopy thins at the crest. The terrain itself still occludes the sky.
export function ridgeLight(height,x,eyeY,z,sun){
 const horizontal=Math.hypot(sun.x,sun.z)
 const dx=sun.x/horizontal,dd=-sun.z/horizontal
 let skyline=0
 for(let r=54;r<5250;r+=r<900?16:45){
  const h=height(x+dx*r,dd*r-z)+max(0,15-.007*r)
  skyline=max(skyline,(h-eyeY)/r)
 }
 return fade(sun.y/horizontal-skyline,-.013,.018)
}
