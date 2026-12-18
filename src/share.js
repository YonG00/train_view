import {times} from './climate.js?v=pass16'
import {weatherMenu} from './local-weather.js?v=pass16'
import {signage} from './stations.js?v=window17'

// Build from the live player, since seeking and looking around don't rewrite
// the address bar. Never put temporary access tokens in a message.
export function sharedTrip(href,trip){
 const {scene,time,light,weather}=trip
 const original=new URL(href)
 const preview=original.searchParams.has('eo_token')
 const url=preview?new URL('https://railview.yonglab.site/'):original
 url.username=url.password=url.search=url.hash=''
 url.search=tripQuery(trip).toString()
 const {title,current}=signage(scene,time)
 const description=trip.ride==='free'?'贴近地面，自由穿行在 3D 风景里。拖动视角，戴上耳机听沿途的自然声。':
  '坐上和谐号，开启一段 3D 高铁之旅。拖动画面看窗外，戴上耳机听沿途的自然声。'
 const text='旅行 · '+title+'｜'+current+'（'+times[light]+' · '+weatherMenu(scene)[weather]+'）\n'+description+'\n'+url.href
 return {text,preview}
}

export function tripQuery({scene,time,light,weather,sound,travel,aurora,camera,ride,speed}){
 const params=new URLSearchParams()
 params.set('scene',scene)
 params.set('t',String(Math.round(time*100)/100))
 params.set('light',light)
 params.set('weather',weather)
 if(sound)params.set('sound',sound)
 if(ride&&ride!=='high')params.set('ride',ride)
 if(speed&&speed!==1)params.set('speed',String(speed))
 if(travel==='auto')params.set('mode','auto')
 if(scene==='forest'&&aurora===false)params.set('aurora','off')
 return writeCamera(params,camera)
}

export function writeCamera(params,camera){
 for(const name of ['view','angle','pose','zoom'])params.delete(name)
 if(camera.view)params.set('view',camera.view)
 if(camera.zoom>1)params.set('zoom',String(+camera.zoom.toFixed(2)))
 if(camera.pose)params.set('pose',camera.pose.map(n=>Math.round(n*1000)).join('_'))
 return params
}

export async function copyMessage(text){
 try{
  if(navigator.clipboard?.writeText){
   await navigator.clipboard.writeText(text)
   return true
  }
 }catch{ /* Some embedded browsers only support copying a selection. */ }
 const box=document.createElement('textarea')
 box.value=text
 box.readOnly=true
 box.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px;user-select:text'
 const previous=document.activeElement
 document.body.append(box)
 try{
  box.focus({preventScroll:true})
  box.select()
  box.setSelectionRange(0,box.value.length)
  return Boolean(document.execCommand?.('copy'))
 }catch{return false}
 finally{box.remove();previous?.focus({preventScroll:true})}
}

export function enableSharing(button,read){
 if(!button)return
 const toast=document.getElementById('copied')
 let timer
 button.disabled=false
 button.onclick=async()=>{
  const {text,preview}=sharedTrip(location.href,read())
  clearTimeout(timer)
  toast.hidden=true
  if(await copyMessage(text)){
   toast.textContent=preview?'已复制简介和公开观景链接':'已复制简介和观景链接'
   toast.hidden=false
   timer=setTimeout(()=>toast.hidden=true,2300)
  }else{
   const sheet=document.getElementById('manualShare')
   const field=sheet.querySelector('textarea')
   field.value=text
   sheet.showModal()
   field.focus({preventScroll:true})
   field.select()
   field.setSelectionRange(0,text.length)
  }
 }
}
