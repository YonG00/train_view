import {tripQuery} from './share.js'

// Only the manifest is checked in the background. Dismissing a notice
// silences that release only, while its marker stays in the route menu.
function versionNotices(sw,button,note){
 const route=document.getElementById('route')
 const prompt=document.getElementById('newVersion')
 const key='travel-dismissed-version'
 let available=null,timer
 function hide(){
  clearTimeout(timer)
  prompt.hidden=true
 }
 function indicate(revision){
  if(available===revision)return
  available=revision
  hide()
  route.classList.toggle('has-update',!!revision)
  button.setAttribute('aria-label',revision?'更新，发现新版本':'更新')
  note.hidden=!revision
  note.textContent=revision?'发现新版本，点「更新」同步。':''
  if(!revision)return
  try{if(localStorage.getItem(key)===revision)return}catch{}
  prompt.hidden=false
  timer=setTimeout(hide,12000)
 }
 document.getElementById('dismissUpdate').onclick=()=>{
  try{localStorage.setItem(key,available)}catch{}
  hide()
 }
 document.getElementById('updateNow').onclick=()=>{
  route.open=true
  button.click()
 }
 sw.addEventListener('message',({data})=>{
  if(data?.kind==='journey-version'&&!button.disabled)indicate(data.available)
 })
 function check(){
  if(!document.hidden&&navigator.onLine&&!button.disabled)sw.controller?.postMessage('check-trip')
 }
 sw.ready.then(check)
 sw.addEventListener('controllerchange',check)
 addEventListener('online',check)
 addEventListener('pageshow',e=>{if(e.persisted)check()})
 document.addEventListener('visibilitychange',check)
 setInterval(check,30*60*1000)
 return {hide,clear:()=>indicate(null)}
}

// A refresh reopens the pinned release. A manual update calls this only after
// the new release is installed. Both leave playback paused for a fresh gesture.
export function reloadTrip(readTrip){
 try{
  const query=tripQuery(readTrip()).toString()
  const inside=document.body.classList.contains('inside')
  history.replaceState({...history.state,journeyUpdate:{query,inside}},'')
 }catch{ /* A broken player must not prevent reloading. */ }
 location.reload()
}

// The small recovery page and the player both use the existing worker's
// verified, user-initiated upgrade. Never remove the saved routes to update.
export function installRelease(worker,progress){
 return new Promise(resolve=>{
  const {port1,port2}=new MessageChannel()
  let timer
  function finish(state){
   clearTimeout(timer)
   port1.close()
   resolve(state)
  }
  function resetTimeout(){
   clearTimeout(timer)
   timer=setTimeout(()=>finish('error'),90000)
  }
  port1.onmessage=({data})=>{
   if(data.state!=='progress')return finish(data.state)
   resetTimeout()
   progress(data.percent)
  }
  resetTimeout()
  try{worker.postMessage('update-trip',[port2])}
  catch{finish('error')}
 })
}

export function manualUpdate(readTrip){
 const sw=navigator.serviceWorker
 if(!sw||!window.isSecureContext)return
 const button=document.getElementById('updateApp')
 const note=document.getElementById('updateStatus')
 const label=button.querySelector('span')
 const notice=versionNotices(sw,button,note)
 const show=text=>{
  note.hidden=false
  note.textContent=text
  if(document.getElementById('route').open)note.scrollIntoView({block:'nearest'})
 }
 button.hidden=false
 document.getElementById('appActions').hidden=false
 button.onclick=async()=>{
  notice.hide()
  if(!navigator.onLine)return show('当前离线，联网后再点更新。')
  if(document.getElementById('saveTrips').dataset.state==='saving')return show('正在离线保存，请完成后再更新。')
  button.disabled=true
  label.textContent='检查中'
  show('正在检查新版本…')
  const done=text=>{
   button.disabled=false
   label.textContent='更新'
   show(text)
  }
  const fail=()=>done('更新未完成，请检查网络后重试。')
  try{
   const reg=await sw.getRegistration()
   if(!reg?.active)return done('正在准备离线功能，请稍后再试。')
   const state=await installRelease(reg.active,percent=>{
    label.textContent='更新中'
    show('正在更新 · '+percent+'%')
   })
   if(state==='current'){notice.clear();return done('已是最新版本。')}
   if(state==='busy')return done('正在保存或更新，请稍后重试。')
   if(state!=='installed')return fail()
   reloadTrip(readTrip)
  }catch{fail()}
 }
}
