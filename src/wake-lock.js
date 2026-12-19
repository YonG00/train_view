// Only an active journey in a visible document should keep the screen on.
// A wake lock belongs to the page, independent of audio, controls and scene.
export function playbackWakeLock(page=document){
 const view=page.defaultView
 const api=view.navigator.wakeLock
 const status=page.getElementById('screenStatus')
 const report=text=>{if(status)status.textContent=text}
 if(!api?.request){
  report('当前浏览器不支持常亮，屏幕会按系统设置休眠。')
  return ()=>{}
 }
 let playing=false,away=false,pending=false,lock=null
 let retry,attempt=0
 const wanted=()=>playing&&!away&&page.visibilityState==='visible'

 function lost(){
  if(!wanted())return
  report('暂未开启常亮。请检查省电设置，轻点画面重试。')
  // A system release can be transient. Avoid polling a device that
  // repeatedly refuses the request, e.g. when power is low.
  const wait=[1000,5000,15000][attempt++]
  if(wait)retry=setTimeout(sync,wait)
 }
 async function sync(){
  clearTimeout(retry)
  if(!wanted()){
   attempt=0
   report('前台播放时自动保持亮屏，暂停或切到后台后恢复系统设置。')
   const previous=lock
   lock=null
   if(previous)await previous.release().catch(()=>{})
   return
  }
  if(pending||(lock&&!lock.released))return
  lock=null
  pending=true
  report('正在申请保持亮屏…')
  let next
  try{
   next=await api.request('screen')
  }catch{
   lost()
   return
  }finally{
   pending=false
  }
  // The user may have paused or left while the request was in flight.
  if(!wanted()){
   await next.release().catch(()=>{})
   return
  }
  if(next.released){lost();return}
  lock=next
  const acquired=performance.now()
  report('已开启常亮。暂停或切到后台后恢复系统设置。')
  next.addEventListener('release',()=>{
   if(lock!==next)return
   lock=null
   if(performance.now()-acquired>15000)attempt=0
   lost()
  },{once:true})
 }
 page.addEventListener('visibilitychange',sync)
 view.addEventListener('pagehide',()=>{away=true;sync()})
 view.addEventListener('pageshow',()=>{away=false;sync()})
 const recover=()=>{
  if(wanted()&&!pending&&!lock){
   attempt=0
   sync()
  }
 }
 view.addEventListener('focus',recover)
 page.addEventListener('click',recover)
 return running=>{playing=running;sync()}
}
