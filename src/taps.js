// Wait for a possible second tap before hiding the controls. A second
// finger, a drag or an interrupted gesture cancels both actions.
export function tapSequence(read,onZoom,onSingle){
 let finger=null,series=null,timer
 function cancel(){
  clearTimeout(timer)
  finger=series=null
 }
 function down(e){
  clearTimeout(timer)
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
   series={time:now,x,y,initial:read()}
   if(onSingle)timer=setTimeout(()=>{series=null;onSingle()},315)
   return
  }
  const pair=series
  series=null
  onZoom(pair.initial,4,pair.x,pair.y)
 }
 return {down,moved,up,cancel}
}
