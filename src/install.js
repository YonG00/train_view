// The guide stays available even when the browser has no install prompt.
;(()=>{
 const bar=document.getElementById('appActions'),save=document.getElementById('saveTrips')
 const install=document.getElementById('installApp'),hint=document.getElementById('installHint')
 const update=document.getElementById('updateApp')
 const guide=document.getElementById('guide')
 document.getElementById('help').onclick=()=>{
  document.getElementById('route').open=false
  guide.showModal()
  guide.scrollTop=0
 }
 for(const sheet of document.querySelectorAll('dialog.sheet')){
  sheet.addEventListener('click',event=>{
   if(event.target!==sheet)return
   const box=sheet.getBoundingClientRect()
   if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)sheet.close()
  })
 }
 const runningApp=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches
 let installed=false
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 let prompt
 function visibility(){
  install.hidden=installed||runningApp()||!(prompt||ios||/Android/.test(navigator.userAgent))
  bar.hidden=save.hidden&&install.hidden&&update.hidden
 }
 function instructions(open){
  hint.hidden=!open
  install.setAttribute('aria-expanded',String(open))
  if(open)hint.scrollIntoView({block:'nearest'})
 }
 visibility()
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;visibility()})
 addEventListener('appinstalled',()=>{
  installed=true;prompt=null;install.hidden=true;instructions(false);visibility()
 })
 install.onclick=async()=>{
  if(prompt){
   const event=prompt
   prompt=null
   try{await event.prompt();await event.userChoice;return}catch{}
  }
  hint.textContent=ios?'在 Safari 中轻点分享，选择「添加到主屏幕」。若出现「作为网页 App 打开」，请保持开启，再点「添加」。':'在 Chrome 中打开右上角菜单，选择「添加到主屏幕」，再选择「安装」。'
  instructions(hint.hidden)
 }
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return
 let worker
 const label=save.querySelector('span')
 function status(message){
  if(message.kind!=='journey-cache')return
  if(message.state==='idle'&&save.dataset.state==='saving')return
  save.hidden=false
  save.dataset.state=message.state
  save.disabled=message.state==='ready'||message.state==='saving'
  label.textContent=message.state==='ready'?'已离线保存':message.state==='saving'?'保存中 '+message.percent+'%':
   message.state==='error'?'保存失败，重试':message.state==='busy'?'请稍后重试':'离线保存 · '+message.mb+' MB'
  visibility()
 }
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  worker=navigator.serviceWorker.controller
  worker?.postMessage('trip-status')
 })
 navigator.serviceWorker.addEventListener('message',e=>status(e.data||{}))
 save.onclick=()=>{
  if(!worker||update.disabled)return
  save.disabled=true
  label.textContent='正在保存…'
  save.dataset.state='saving'
  worker.postMessage('save-trips')
 }
 async function register(){
  try{
   await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
   worker=(await navigator.serviceWorker.ready).active
   worker.postMessage('trip-status')
  }catch(error){console.warn('当前无法启用离线观景',error)}
 }
 // Give the initial route the network before warming the offline cache.
 if(document.getElementById('start').disabled)addEventListener('journey-ready',register,{once:true})
 else register()
})()
