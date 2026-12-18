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
  let timer
  const {port1,port2}=new MessageChannel()
  const done=text=>{
   clearTimeout(timer)
   port1.close()
   button.disabled=false
   label.textContent='更新'
   show(text)
  }
  const fail=()=>done('更新未完成，请检查网络后重试。')
  const timeout=()=>{clearTimeout(timer);timer=setTimeout(fail,90000)}
  port1.onmessage=({data})=>{
   if(data.state==='current'){notice.clear();return done('已是最新版本。')}
   if(data.state==='progress'){
    timeout()
    label.textContent='更新中'
    show('正在更新 · '+data.percent+'%')
    return
   }
   if(data.state==='busy')return done('正在保存或更新，请稍后重试。')
   if(data.state!=='installed')return fail()
   clearTimeout(timer)
   port1.close()
   reloadTrip(readTrip)
  }
  timeout()
  try{
   const reg=await sw.getRegistration()
   if(!reg?.active){
    done('正在准备离线功能，请稍后再试。')
    return
   }
   reg.active.postMessage('update-trip',[port2])
  }catch{fail()}
 }
}
