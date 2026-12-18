import {tripQuery} from './share.js'

// Only this tab reloads, and only after an explicit request and a verified
// download. Capture the most recent position, not the one at download start.
export function manualUpdate(readTrip){
 const sw=navigator.serviceWorker
 if(!sw||!window.isSecureContext)return
 const button=document.getElementById('updateApp')
 const note=document.getElementById('updateStatus')
 const label=button.querySelector('span')
 const show=text=>{
  note.hidden=false
  note.textContent=text
  if(document.getElementById('route').open)note.scrollIntoView({block:'nearest'})
 }
 button.hidden=false
 document.getElementById('appActions').hidden=false
 button.onclick=async()=>{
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
   if(data.state==='current')return done('已是最新版本。')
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
   const query=tripQuery(readTrip()).toString()
   const inside=document.body.classList.contains('inside')
   history.replaceState({...history.state,journeyUpdate:{query,inside}},'')
   location.reload()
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
