import {trainSound} from './soundscape.js?v=coast1'
import {lookAround} from './lens.js?v=bay2'
import {createRide} from './ride.js?v=bay2'
import {endTime,journeyMenu} from './stations.js?v=coast1'
import {announcer,reminderBetween} from './announcer.js?v=coast1'

const $=s=>document.querySelector(s)
const el=document.createElement('canvas')
document.body.append(el)
const route=$('#route'),caption=$('#start span'),soundButton=$('#sound')
const reminder=$('#reminders input'),speech=announcer()
const mark=reminder?journeyMenu($('#journeys')):null
const params=new URLSearchParams(location.search)
let time=Math.min(endTime,Math.max(0,Number(params.get('t'))||0))
let running=false,enabled=!!reminder,sound,blocked=false,last=performance.now(),dirty=true
let timer,checkAudio,elapsed=0
let selected=mark&&params.get('scene')==='coast'?'coast':'east'
mark?.(selected)
const seek=$('#seek'),position=$('#position')
const timestamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
let seeking=false
function updatePosition(){
 if(!seek)return
 const label=timestamp(time)+' / '+timestamp(endTime)
 if(!seeking)seek.value=time
 if(position.textContent===label)return
 position.textContent=label
 seek.setAttribute('aria-valuetext',label)
}
if(seek){
 seek.disabled=true
 seek.max=endTime
 updatePosition()
 // Seeking only moves the landscape clock. Audio cues use elapsed play time,
 // so going back to a view does not repeat a chime or a welcome.
 seek.onpointerdown=e=>{
  seeking=true;seek.setPointerCapture(e.pointerId)
 }
 seek.onpointerup=seek.onlostpointercapture=seek.onpointercancel=()=>{seeking=false;last=performance.now()}
 seek.oninput=()=>{
  time=Number(seek.value);dirty=true
  updatePosition()
  if(time>=endTime&&running){running=false;quiet();controls()}
  else if(!running)controls()
 }
}
function quiet(){speech.cancel();sound?.silence()}
if(reminder){
 try{reminder.checked=localStorage.getItem('train-reminders')!=='off'}catch{}
 reminder.onchange=()=>{
  if(!reminder.checked)quiet()
  try{localStorage.setItem('train-reminders',reminder.checked?'on':'off')}catch{}
 }
}
function wake(){
 document.body.classList.remove('idle');clearTimeout(timer)
 if(running&&!route?.open)timer=setTimeout(()=>document.body.classList.add('idle'),3600)
}
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
function soundLabel(){
 const on=enabled&&!blocked
 soundButton.innerHTML=icon('M3 9h4l5-4v14l-5-4H3Z '+(on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'))+
   (reminder?'<span>'+(blocked?'重试声音':on?'声音开':'声音关')+'</span>':'')
 soundButton.title=blocked?'轻触重试声音':on?'关闭声音':'开启声音'
 soundButton.setAttribute('aria-pressed',String(on))
 soundButton.setAttribute('aria-label',soundButton.title)
}
function audio(chime=null){
 const audible=enabled&&!document.hidden
 const fail=()=>{blocked=enabled;soundLabel()}
 try{
  if(audible&&(running||chime)&&!sound){
   sound=trainSound()
   sound.onstate(()=>{
    if(sound.state==='running')blocked=false
    else if(running&&enabled&&!document.hidden)blocked=true
    soundLabel()
   })
  }
  clearTimeout(checkAudio)
  sound?.enable(audible&&running)?.catch(fail)
  if(audible&&(running||chime)&&sound){
   checkAudio=setTimeout(()=>{if(sound.state!=='running')fail()},1400)
  }
  if(!audible)quiet()
  else if(chime)sound?.chime(chime)?.catch(fail)
 }catch{fail()}
 soundLabel()
}
soundLabel()
soundButton.onclick=()=>{
 enabled=blocked||!enabled;blocked=false
 audio()
}
// Resume a suspended/interrupted output on the next real touch as well as on return.
document.addEventListener('visibilitychange',()=>{last=performance.now();audio()})
window.addEventListener('pageshow',()=>{last=performance.now();audio()})
document.addEventListener('pointerdown',e=>{
 if(!soundButton.contains(e.target)&&running&&enabled&&sound?.state!=='running')audio()
})
$('#full').innerHTML=icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
if(!document.fullscreenEnabled)$('#full').hidden=true

function controls(){
 const toggle=$('#pause')
 toggle.innerHTML=icon(running?'M8 5v14M16 5v14':'M7 4v16l13-8Z')
 toggle.title=running?'暂停':time>=endTime?'从头播放':'继续'
 toggle.setAttribute('aria-label',toggle.title)
 if(!running&&time>=endTime&&caption)caption.textContent='从头播放'
 else if(caption)caption.textContent='开始旅程'
 dirty=true;last=performance.now()
 audio();wake()
}
function play(){
 document.body.classList.add('inside')
 if(!running&&time>=endTime){time=0;elapsed=0}
 running=!running
 if(!running)quiet()
 controls()
}
const ride=await createRide(el,selected).catch(error=>{
 if(caption)caption.textContent='加载失败，请检查 WebGL 和资源路径'
 throw error
})
ride.resize(innerWidth,innerHeight)
window.addEventListener('resize',()=>{ride.resize(innerWidth,innerHeight);dirty=true})
const lens=lookAround(el,params,wake,play)
$('#start').onclick=$('#pause').onclick=play
window.onpointermove=window.onpointerdown=wake
if(route){
 route.ontoggle=()=>{updatePosition();wake()}
 document.addEventListener('pointerdown',e=>{if(!route.contains(e.target))route.open=false})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')route.open=false})
 route.addEventListener('click',async e=>{
   const stop=e.target.closest('[data-time],[data-journey]')
   if(!stop||route.hasAttribute('aria-busy'))return
   const next=stop.dataset.journey
   if(next&&next!==selected){
    route.setAttribute('aria-busy','true')
    try{
     await ride.select(next)
     selected=next
     mark(selected)
     if(time>=endTime)elapsed=0
     const url=new URL(location.href)
     url.searchParams.set('scene',selected)
     url.searchParams.delete('t')
     history.replaceState(null,'',url)
     time=0
    }catch{
     stop.querySelector('small').textContent='载入失败，点击重试'
     return
    }finally{route.removeAttribute('aria-busy')}
   }else if(!next)time=Number(stop.dataset.time)
   route.open=false
   if(!next)lens.showWindow(true)
   controls()
   el.animate([{opacity:.15},{opacity:1}],{duration:460,easing:'ease-out'})
 })
}
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.max(0,Math.min(.12,(now-last)/1000));last=now
 const changing=lens.step(dt)
 if((!running||seeking)&&!dirty&&!changing)return
 dirty=false
 const {yaw,pitch,zoom}=lens.eye
 if(running&&!seeking&&!document.hidden){
  const prompt=reminderBetween(elapsed,elapsed+dt)
  elapsed+=dt
  time=Math.min(endTime,time+dt)
  if(time>=endTime){running=false;quiet();controls()}
  else if(enabled&&reminder?.checked&&prompt)audio(()=>speech.say(prompt))
 }
 if(route?.open)updatePosition()
 if(enabled&&running)sound?.move(time,yaw)
 ride.render(time,yaw,pitch,running&&!seeking,zoom,lens.exterior())
 if(caption&&$('#start').disabled){
  caption.textContent=time>=endTime?'从头播放':'开始旅程'
  $('#start').disabled=false
  if(seek)seek.disabled=false
 }
}
requestAnimationFrame(frame)
