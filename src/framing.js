// Fit the bearings to the two cab tips in the viewport at 1x. For a
// button zoom, favour the nearer cab. Manual zoom can override this offset.
export function exteriorFrame({angle,lift,zoom,offset},aspect){
  const cx=120*Math.sin(angle),cz=30+138*Math.cos(angle)**2+Math.max(0,1-aspect)*46
  const h=(.12+lift)*Math.hypot(cz,Math.max(0,Math.abs(cx)-101))
  const minFov=Math.min(.55,2*Math.atan(.15/aspect))
  const a=Math.atan2(cx-101.5,cz),b=Math.atan2(cx+101.5,cz)
  const fov=Math.max(minFov,Math.atan(Math.tan((b-a)*.59)/Math.min(aspect,2.08)))
  const first=Math.atan2(h,Math.hypot(cx-101.5,cz))
  const last=Math.atan2(h,Math.hypot(cx+101.5,cz))
  const mid=(a+b)*.5,down=(first+last)*.5
  const focus=101.5*Math.sin(angle)
  const close=Math.atan2(cx-focus,cz)
  const profile=Math.atan2(h,Math.hypot(cx-focus,cz))
  const k=1-1/zoom
  const yaw=mid+k*1.077*(close-mid)+offset.x
  const pitch=-down-k*1.19*(profile-down)+offset.y
  return {cx,cz,h,fov,yaw,pitch}
}
