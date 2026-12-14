// Fit the bearings to the two cab tips in the viewport at 1x. For a
// button zoom, favour the nearer cab. Manual zoom can override this offset.
export function exteriorFrame({angle,lift,zoom,offset,nose},aspect){
  // Just above the sloped windscreen, facing the direction of travel (+X).
  if(nose)return {cx:98.1,cz:0,h:1.86,yaw:-Math.PI/2+offset.x,
    pitch:-.104+offset.y,fov:Math.min(.775,Math.max(.475,Math.atan(1.12/aspect)))}
  // Fit in a half-plane, then reflect the bearing for the other side.
  // At either end the camera clears the nose by at least 18 metres.
  const c=Math.cos(angle),cx=120*Math.sin(angle)
  const cz=138*c*c+(30+Math.max(0,1-aspect)*46)*Math.tanh(5.8*Math.abs(c))
  const h=(.12+lift)*Math.hypot(cz,Math.max(0,Math.abs(cx)-101))
  const minFov=Math.min(.55,2*Math.atan(.15/aspect))
  const a=Math.atan2(cx-101.5,cz),b=Math.atan2(cx+101.5,cz)
  const first=Math.atan2(h,Math.hypot(cx-101.5,cz))
  const last=Math.atan2(h,Math.hypot(cx+101.5,cz))
  // At the end of the train the horizontal span shrinks to zero. Fit
  // the height of the near cab and the elevation of the distant roof too.
  const endFit=.5*Math.abs(first-last)+Math.atan(3.3/Math.hypot(Math.abs(cx)-101.5,cz))
  const fov=Math.max(minFov,endFit,Math.atan(Math.tan((b-a)*.59)/Math.min(aspect,2.08)))
  const mid=(a+b)*.5,down=(first+last)*.5
  const focus=101.5*Math.sin(angle)
  const close=Math.atan2(cx-focus,cz)
  const profile=Math.atan2(h,Math.hypot(cx-focus,cz))
  const k=1-1/zoom
  const bearing=mid+k*1.077*(close-mid)
  const yaw=(c<0?Math.PI-bearing:bearing)+offset.x
  const pitch=-down-k*1.19*(profile-down)+offset.y
  return {cx,cz:c<0?-cz:cz,h,fov,yaw,pitch}
}
