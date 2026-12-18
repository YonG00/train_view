// Keep foliage fixed in world space, including when the camera turns or a
// reflection is rendered. Plan breaks in the tree line along the viewing bank.
// d is positive towards the landmarks, negative on the inland side.
const {sin,cos,abs,min,max}=Math
const ramp=(a,b,x)=>{
 const t=max(0,min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
export function canopyHeight(id,x,d,height){
 const r=abs(d)
 if(r>=205)return height
 if(r<(d<0?17:27))return 0
 const roll=.48+.26*sin(.027*x+.018*d)+.21*cos(.061*x-.042*d)+.11*sin(.144*x+.108*d)
 const patch=ramp(.32,.88,roll)
 const scatter=abs(sin(77.91*x+33.73*d)*3172.44)%1
 if(d<0){
  const maturity=ramp(18,72-27*patch,r)
  return scatter<.18+.82*maturity?height*(.27+.73*maturity):0
 }
 // Sunlit low marine scrub between the beach and the ballast. Tall stands
 // belong on the headlands, outside the sandy foreshore.
 if(id==='coast'){
  if(scatter>.19+.6*patch)return 0
  return min(height,(.12+.36*patch)*height*(.52+.48*ramp(26,85,r)))
 }
 const east=id==='east',forest=id==='forest'
 const stoneBridge=east?1-ramp(64,193,abs(x-705)):0
 const clearing=forest?(1-ramp(775,1020,x))+.7*ramp(5550,6150,x):stoneBridge
 const edge=(east?89:forest?66:64)+(east?54:41)*clearing-(east?33:27)*patch
 const mature=ramp(edge-20,edge+49,r)
 const retain=.026+.18*patch*patch+.83*mature
 // Leave a few young trees to give a sense of motion. Vary the transition
 // width so the forest edges do not follow a line parallel to the track.
 const scale=.11+.14*patch+.12*scatter
 const blend=ramp(148,205,r)
 if(scatter>retain+(1-retain)*blend)return 0
 return height*(scale+(1-scale)*mature)
}
