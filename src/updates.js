import {tripQuery} from './share.js'

// Activation is atomic in sw.js. Each open player chooses when to load the
// new UI, so updating an idle tab cannot interrupt playback in another.
export function autoUpdate(readTrip,idle){
 const sw=navigator.serviceWorker
 if(!sw)return
 const note=document.getElementById('updateStatus')
 let active=sw.controller,registration,pending=false,timer,checking=false,lastCheck=0
 function apply(){
  clearTimeout(timer)
  if(!pending||document.hidden||!navigator.onLine)return
  if(!idle()||document.getElementById('saveTrips')?.dataset.state==='saving'){
   timer=setTimeout(apply,1200)
   return
  }
  // Keep preview credentials in the original URL. Only the current history
  // entry gets the one-shot snapshot; another tab or shared URL won't see it.
  const query=tripQuery(readTrip()).toString()
  const inside=document.body.classList.contains('inside')
  history.replaceState({...history.state,journeyUpdate:{query,inside}},'')
  pending=false
  location.reload()
 }
 sw.addEventListener('controllerchange',()=>{
  const previous=active
  active=sw.controller
  if(!previous||!active||previous===active)return
  pending=true
  note.textContent='新版已准备好。关闭面板并暂停后，自动从当前位置继续。'
  timer=setTimeout(apply,750)
 })
 function check(){
  if(document.hidden||!navigator.onLine)return
  if(pending){apply();return}
  if(!registration||checking||Date.now()-lastCheck<60000)return
  checking=true
  lastCheck=Date.now()
  registration.update().catch(()=>{lastCheck=0}).finally(()=>{checking=false})
 }
 // register() already checks on launch. Catch long-lived and suspended PWAs too.
 sw.ready.then(reg=>{registration=reg})
 addEventListener('online',check)
 addEventListener('pageshow',e=>{if(e.persisted)check()})
 document.addEventListener('visibilitychange',check)
 setInterval(check,30*60*1000)
}
