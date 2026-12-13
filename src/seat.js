import {trainSound} from './soundscape.js'
import {lookAround} from './lens.js'
import {createRide} from './ride.js'
const el=document.createElement('canvas')
document.body.append(el)
const route=document.querySelector('#route')
const caption=document.querySelector('#start span')
const ride=await createRide(el).catch(error=>{
 if(caption)caption.textContent='加载失败，请检查 WebGL 和资源路径'
 throw error
})
ride.resize(innerWidth,innerHeight)
window.addEventListener('resize',()=>ride.resize(innerWidth,innerHeight))
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const $=s=>document.querySelector(s)
let running=false,enabled=false,sound,time=0,last=performance.now()
function audio(){
 if(enabled&&!sound)sound=trainSound()
 sound?.enable(enabled&&running&&!document.hidden)
 $('#sound').innerHTML=icon('M3 9h4l5-4v14l-5-4H3Z '+(enabled?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'))
 $('#sound').title=enabled?'关闭声音':'开启声音'
}
audio()
document.addEventListener('visibilitychange',()=>{last=performance.now();audio()})
$('#sound').onclick=()=>{enabled=!enabled;audio()}
$('#full').innerHTML=icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
if(!document.fullscreenEnabled)$('#full').hidden=true
let dirty=true
function play(){
 document.body.classList.add('inside');if(!running&&time*47>=8099.99)time=0
 running=!running;dirty=true
 $('#pause').innerHTML=icon(running?'M8 5v14M16 5v14':'M7 4v16l13-8Z')
 $('#pause').title=running?'暂停':'继续';audio();wake()
}
$('#start').onclick=$('#pause').onclick=play
let timer
function wake(){
 document.body.classList.remove('idle');clearTimeout(timer)
 if(running&&!route?.open)timer=setTimeout(()=>document.body.classList.add('idle'),3600)
}
window.onpointermove=window.onpointerdown=wake
if(route){
 route.ontoggle=wake
 document.addEventListener('pointerdown',e=>{if(!route.contains(e.target))route.open=false})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')route.open=false})
 route.addEventListener('click',e=>{
   const stop=e.target.closest('[data-time]')
   if(!stop)return
   route.open=false
   time=Number(stop.dataset.time)
   // Keep pause/play state. Each waypoint starts with a clear view of the landmark.
   lens.showWindow(true,stop.dataset.view==='forest')
   dirty=true;last=performance.now()
   el.animate([{opacity:.15},{opacity:1}],{duration:460,easing:'ease-out'})
   wake()
 })
}
const params=new URLSearchParams(location.search)
time=clamp(Number(params.get('t'))||0,0,8100/47)
const lens=lookAround(el,params,wake,play)
window.addEventListener('resize',()=>dirty=true)
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.12,(now-last)/1000);last=now
 const changing=lens.step(dt)
 if(!running&&!dirty&&!changing)return
 dirty=false
 const {yaw,pitch,zoom}=lens.eye
 if(running)time+=dt
 if(time*47>=8100&&running){time=8100/47;play()}
 if(enabled&&running)sound.move(time,yaw)
 ride.render(time,yaw,pitch,running,zoom,lens.exterior())
 if(caption&&$('#start').disabled){caption.textContent='开始旅程';$('#start').disabled=false}
 if(caption&&time*47>=8099.99)$('#pause').title='从头播放'
}
requestAnimationFrame(frame)
