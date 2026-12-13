// Count completed, nearby taps. Apply 2× immediately on tap two and promote
// to 4× on tap three. Both decisions use the snapshot before the first tap.
export function tapSequence(read,onZoom){
 let finger=null,series=null
 function cancel(){finger=series=null}
 function down(e){
  finger={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp}
 }
 function moved(e){
  return finger?.id!==e.pointerId||Math.hypot(finger.x-e.clientX,finger.y-e.clientY)>11
 }
 function up(e){
  if(moved(e)||e.timeStamp-finger.t>295){cancel();return}
  const {x,y}=finger
  finger=null
  const now=e.timeStamp
  if(!series||now-series.time>315||Math.hypot(x-series.x,y-series.y)>34){
   series={time:now,x,y,initial:read(),count:1}
   return
  }
  series.count++;series.time=now
  onZoom(series.initial,series.count===2?2:4,series.x,series.y)
  if(series.count===3)series=null
 }
 return {down,moved,up,cancel}
}
