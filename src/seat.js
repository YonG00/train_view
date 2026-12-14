import {travelSound} from './soundscape.js?v=range8'
import {times,skies,nextLight} from './climate.js?v=range8'
import {lookAround} from './lens.js?v=range8'
import {createRide} from './ride.js?v=range8'
import {modes,nextPass} from './itinerary.js?v=range8'
import {endTime,journeyMenu,journeys} from './stations.js?v=range8'
import {announcer,reminderBetween} from './announcer.js?v=coast1'

const $=s=>document.querySelector(s)
const el=document.createElement('canvas')
document.body.append(el)
const route=$('#route'),caption=$('#start span'),soundButton=$('#sound')
const reminder=$('#reminders input'),speech=announcer()
const mark=reminder?journeyMenu($('#journeys')):null
const params=new URLSearchParams(location.search)
const settings={light:times,weather:skies}
const environment={light:'day',weather:'clear'}
for(const key of Object.keys(settings)){
 const query=params.get(key)
 if($('#conditions')&&Object.hasOwn(settings[key],query))environment[key]=query
}
let time=Math.min(endTime,Math.max(0,Number(params.get('t'))||0))
let running=false,sound,blocked=false,last=performance.now(),dirty=true
let timer,checkAudio,elapsed=0
let selected=mark&&Object.hasOwn(journeys,params.get('scene'))?params.get('scene'):'east'
let switching=false
const historySky=new Map([[selected,environment.weather]])
const travelMode=$('#travelMode')
let travel=travelMode&&params.get('mode')==='infinite'?'infinite':'fixed'
function indicateMode(){
 if(!travelMode)return
 for(const b of travelMode.children)b.setAttribute('aria-pressed',String(b.dataset.travel===travel))
 $('#modeNote').textContent=travel==='fixed'?'沿原线路循环，只变换时刻':'每程换景换时刻，重游时天气也会变'
}
if(travelMode){
 for(const [key,name] of Object.entries(modes)){
  const b=document.createElement('button')
  b.dataset.travel=key;b.textContent=name
  b.onclick=()=>{
   if(switching||travel===key)return
   travel=key;historySky.clear();historySky.set(selected,environment.weather)
   const url=new URL(location.href)
   url.searchParams.set('mode',key)
   history.replaceState(null,'',url)
   indicateMode()
  }
  travelMode.append(b)
 }
 indicateMode()
}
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
  if(!running)controls()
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
 if(running&&!route?.open&&(!menu||menu.hidden))timer=setTimeout(()=>document.body.classList.add('idle'),3600)
}
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const menu=$('#soundMenu')
const soundNames={train:'列车声',nature:'自然声',mute:'静音'}
const soundIcons={
 train:'M3 9h4l5-4v14l-5-4H3Z M16 8q4 4 0 8M19 5q7 7 0 14',
 nature:'M3 18c1-4 6-8 11-10M6 14C2 4 13 6 20 3c0 12-5 18-13 13',
 mute:'M3 9h4l5-4v14l-5-4H3Z M16 10l5 5m0-5-5 5'
}
let mode=menu?'train':'mute'
if(menu){
 let saved
 try{saved=localStorage.getItem('train-audio-mode')}catch{}
 const requested=params.get('sound')
 for(const choice of [saved,requested])if(Object.keys(soundNames).includes(choice))mode=choice
}
function soundLabel(){
 const label=blocked?'重试声音':soundNames[mode]
 soundButton.innerHTML=icon(soundIcons[blocked?'mute':mode])+(menu?'<span>'+label+'</span>':'')
 soundButton.title=blocked?'轻触重试声音':menu?label+'，选择声音':mode==='mute'?'开启声音':'关闭声音'
 soundButton.setAttribute('aria-label',soundButton.title)
 soundButton.dataset.mode=blocked?'mute':mode
 if(!menu)return
 for(const b of menu.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
 const wet=['rain','storm'].includes(environment.weather)
 $('#natureDetail').textContent=journeys[selected].sound?journeys[selected].sound+(wet?' · 雨声':''):selected==='coast'?(wet?'海风 · 潮声 · 雨声':'海风 · 潮声')
   :(wet?'流水 · 林风 · 雨声':'流水 · 林风 · 虫鸣')
 reminder.disabled=mode!=='train'
 $('#reminderNote').hidden=!reminder.disabled
}
function audio(chime=null){
 clearTimeout(checkAudio)
 const audible=running&&mode!=='mute'&&!document.hidden
 const fail=()=>{
  if(running&&mode!=='mute'&&!document.hidden&&sound?.state!=='running'){
   blocked=true;soundLabel()
  }
 }
 if(!audible||mode!=='train')quiet()
 try{
  if(audible&&!sound){
   sound=travelSound()
   sound.onstate(()=>{
    if(sound.state==='running')blocked=false
    else if(running&&mode!=='mute'&&!document.hidden)blocked=true
    soundLabel()
   })
  }
  sound?.select(audible?mode:'mute',selected,time,environment.weather)?.catch(fail)
  if(audible)checkAudio=setTimeout(fail,1400)
  else blocked=false
  if(audible&&mode==='train'&&chime)sound.chime(chime).catch(fail)
 }catch{fail()}
 soundLabel()
}
function showSounds(open){
 if(!menu)return
 menu.hidden=!open
 soundButton.setAttribute('aria-expanded',String(open))
 if(open){
  if(route)route.open=false
  menu.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 }
 wake()
}
function chooseMode(next){
 mode=next;blocked=false
 if(menu){
  try{localStorage.setItem('train-audio-mode',mode)}catch{}
  if(params.has('sound')){
   const url=new URL(location.href)
   params.delete('sound')
   url.searchParams.delete('sound')
   history.replaceState(null,'',url)
  }
  showSounds(false)
  soundButton.focus({preventScroll:true})
 }
 audio()
}
soundLabel()
soundButton.onclick=()=>{
 if(blocked){blocked=false;audio();if(!menu)return}
 if(menu)showSounds(menu.hidden)
 else chooseMode(mode==='mute'?'train':'mute')
}
if(menu){
 menu.onclick=e=>{
  const choice=e.target.closest('[data-mode]')
  if(choice)chooseMode(choice.dataset.mode)
 }
 document.addEventListener('keydown',e=>{
  if(!menu.hidden&&e.key==='Escape'){
   showSounds(false)
   soundButton.focus({preventScroll:true})
  }
 })
 document.addEventListener('focusin',e=>{
  if(!menu.hidden&&!menu.contains(e.target)&&!soundButton.contains(e.target))showSounds(false)
 })
}
// Resume interrupted output on a real gesture or when the page returns.
document.addEventListener('visibilitychange',()=>{last=performance.now();audio()})
window.addEventListener('pageshow',()=>{last=performance.now();audio()})
document.addEventListener('pointerdown',e=>{
 if(soundButton.contains(e.target)||menu?.contains(e.target))return
 if(menu&&!menu.hidden)showSounds(false)
 if(running&&mode!=='mute'&&sound?.state!=='running')audio()
})
$('#full').innerHTML=icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
if(!document.fullscreenEnabled)$('#full').hidden=true

function controls(){
 const toggle=$('#pause')
 toggle.innerHTML=icon(running?'M8 5v14M16 5v14':'M7 4v16l13-8Z')
 toggle.title=running?'暂停':time>=endTime?'下一时刻':'继续'
 toggle.setAttribute('aria-label',toggle.title)
 if(!running&&time>=endTime&&caption)caption.textContent='下一时刻'
 else if(caption)caption.textContent='开始旅程'
 dirty=true;last=performance.now()
 audio();wake()
}
// Keep only one scene switch in flight. Never advance the clock or commit
// a route until all of its resources have arrived.
async function transfer(next){
 switching=true
 route?.setAttribute('aria-busy','true')
 if(seek)seek.disabled=true
 try{
  await ride.select(next)
  selected=next
  lens.changeRoute(next)
  mark?.(next)
 }finally{
  switching=false
  route?.removeAttribute('aria-busy')
  if(seek)seek.disabled=false
  last=performance.now()
 }
}
async function continueJourney(){
 if(switching)return
 const plan=nextPass(travel,selected,environment.light,environment.weather,historySky)
 if(plan.scene!==selected){
  try{await transfer(plan.scene)}
  catch{
   // A missing download must not stop the trip. Retry at the next boundary.
   plan.weather=environment.weather
   if(travelMode)$('#modeNote').textContent='下一段暂时无法加载，本程沿原线路继续'
  }
 }
 time=Math.max(0,time-endTime)
 environment.light=plan.light
 environment.weather=plan.weather
 historySky.set(selected,plan.weather)
 applyEnvironment()
 const url=new URL(location.href)
 if(mark)url.searchParams.set('scene',selected)
 url.searchParams.set('light',plan.light)
 url.searchParams.set('weather',plan.weather)
 url.searchParams.delete('t')
 history.replaceState(null,'',url)
 updatePosition();audio()
 el.style.opacity=''
 el.animate([{opacity:.08},{opacity:1}],{duration:920,easing:'ease-out'})
}
function play(){
 document.body.classList.add('inside')
 if(!switching&&!running&&time>=endTime)continueJourney()
 running=!running
 if(!running)quiet()
 controls()
}
const ride=await createRide(el,selected).catch(error=>{
 if(caption)caption.textContent='加载失败，请检查 WebGL 和资源路径'
 throw error
})
function applyEnvironment(){
 ride.environment(environment.light,environment.weather)
 for(const key of Object.keys(settings)){
  const group=$('#'+key)
  if(!group)continue
  for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.value===environment[key]))
 }
 dirty=true
}
for(const [key,options] of Object.entries(settings)){
 const group=$('#'+key)
 if(!group)continue
 for(const [value,title] of Object.entries(options)){
  const b=document.createElement('button')
  b.textContent=title
  b.dataset.value=value
  b.onclick=()=>{
   if(switching||environment[key]===value)return
   environment[key]=value
   applyEnvironment()
   const url=new URL(location.href)
   url.searchParams.set(key,value)
   history.replaceState(null,'',url)
   if(key==='weather'){historySky.set(selected,value);audio()}
   el.animate([{opacity:.76},{opacity:1}],{duration:360,easing:'ease-out'})
  }
  group.append(b)
 }
}
applyEnvironment()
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
    try{
     await transfer(next)
     historySky.set(selected,environment.weather)
     indicateMode()
     if(time>=endTime)elapsed=0
     const url=new URL(location.href)
     url.searchParams.set('scene',selected)
     url.searchParams.delete('t')
     history.replaceState(null,'',url)
     time=0
    }catch{
     stop.querySelector('small').textContent='载入失败，点击重试'
     return
    }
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
 if(switching||(!running||seeking)&&!dirty&&!changing)return
 dirty=false
 const {yaw,pitch,zoom}=lens.eye
 if(running&&!switching&&!seeking&&!document.hidden){
  const prompt=reminderBetween(elapsed,elapsed+dt)
  elapsed+=dt
  time+=dt
  if(time>=endTime){continueJourney();return}
  else if(mode==='train'&&reminder?.checked&&prompt)audio(()=>speech.say(prompt))
 }
 const fading=running&&!seeking&&time>endTime-.7
 if(fading||el.style.opacity)el.style.opacity=fading?String(.08+.92*(endTime-time)/.7):''
 if(route?.open)updatePosition()
 if(mode!=='mute'&&running)sound?.move(selected,time,yaw)
 ride.render(time,yaw,pitch,running&&!seeking,zoom,lens.exterior())
 if(caption&&$('#start').disabled){
  caption.textContent=time>=endTime?'下一时刻':'开始旅程'
  $('#start').disabled=false
  if(seek)seek.disabled=false
 }
}
requestAnimationFrame(frame)
