// Keep public invitations independent of the current URL and private playback state.
export const invitation='给你留了个靠窗座位，一起坐高铁看风景吧。\nhttps://railview.yonglab.site/'

// Playback parameters stay on this device across refresh and manual updates.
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

export function enableSharing(button,onShare){
 if(!button)return
 const toast=document.getElementById('copied')
 let timer
 button.disabled=false
 button.onclick=async()=>{
  onShare()
  clearTimeout(timer)
  toast.hidden=true
  if(await copyMessage(invitation)){
   toast.textContent='已复制邀请语和首页链接'
   toast.hidden=false
   timer=setTimeout(()=>toast.hidden=true,2300)
  }else{
   const sheet=document.getElementById('manualShare')
   const field=sheet.querySelector('textarea')
   field.value=invitation
   sheet.showModal()
   field.focus({preventScroll:true})
   field.select()
   field.setSelectionRange(0,invitation.length)
  }
 }
}
