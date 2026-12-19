import {weatherMenu,weatherNames,routeWeather,auroraAvailable} from './local-weather.js?v=pass16'
import {soundDetail} from './nature.js?v=window17'
import {travelSound} from './soundscape.js?v=window17'
import {times,nextLight} from './climate.js?v=pass16'
import {manualUpdate,reloadTrip} from './updates.js'
import {enableSharing,writeCamera} from './share.js'
import {fitControls} from './viewport.js'
import {playbackWakeLock} from './wake-lock.js'
import {lookAround} from './lens.js?v=window17'
import {createRide} from './ride.js?v=window17'
import {nextPass,nextWeather,speedRange,speedFor,rideFor,surprise} from './itinerary.js?v=window17'
import {endTime,journeyMenu,journeys,signage} from './stations.js?v=window17'

const $=s=>document.querySelector(s)
const el=document.createElement('canvas')
document.body.append(el)
fitControls($('#journey-ui'))
const keepScreenOn=playbackWakeLock()
const route=$('#route'),caption=$('#start span'),soundButton=$('#sound')
const mark=$('#journeys')?journeyMenu($('#journeys')):null
const resume=history.state?.journeyUpdate
const params=new URLSearchParams(resume?.query??location.search)
if(resume){
 const state={...history.state}
 delete state.journeyUpdate
 history.replaceState(state,'')
}
let experience=rideFor(params.get('ride')),rate=speedFor(params.get('speed'))
const settings={light:times,weather:weatherNames}
const environment={light:'day',weather:'clear'}
for(const key of Object.keys(settings)){
 const query=params.get(key)
 if($('#conditions')&&Object.hasOwn(settings[key],query))environment[key]=query
}
let time=Math.min(endTime,Math.max(0,Number(params.get('t'))||0))
let running=false,sound,blocked=false,last=performance.now(),dirty=true
let timer,checkAudio,touchHidden=false,touchControls=matchMedia('(pointer:coarse)').matches
let selected=mark&&Object.hasOwn(journeys,params.get('scene'))?params.get('scene'):'east'
environment.weather=routeWeather(selected,environment.weather)
const choices=new Map()
const remember=()=>choices.set(selected,environment.weather)
remember()
let switching=false
const historySky=new Map([[selected,environment.weather]])
const travelMode=$('#travelMode')
let travel=travelMode&&['auto','infinite'].includes(params.get('mode'))?'auto':'fixed'
function indicateMode(){
 if(!travelMode)return
 travelMode.checked=travel==='auto'
 $('#modeNote').textContent=travelMode.checked?'四大景观轮换，重游时更换天气':'固定景观，每程只切换时刻'
}
if(travelMode){
 indicateMode()
 travelMode.onchange=()=>{
  if(switching){indicateMode();return}
  travel=travelMode.checked?'auto':'fixed'
  historySky.clear();historySky.set(selected,environment.weather)
  const url=new URL(location.href)
  if(travelMode.checked)url.searchParams.set('mode','auto')
  else url.searchParams.delete('mode')
  history.replaceState(null,'',url)
  indicateMode()
 }
 const tabs=[...$('#tabs').children]
 function openTab(tab){
  for(const button of tabs){
   const active=tab===button
   button.setAttribute('aria-selected',String(active))
   button.tabIndex=active?0:-1
   document.getElementById(button.getAttribute('aria-controls')).hidden=!active
  }
  $('#route section').scrollTop=0
 }
 for(const tab of tabs){
  tab.onclick=()=>openTab(tab)
  tab.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
   e.preventDefault()
   const index=(tabs.indexOf(tab)+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length
   const button=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[index]
   openTab(button);button.focus()
  }
 }
}
mark?.(selected)
const seek=$('#seek'),position=$('#position'),speed=$('#speed')
const landmark=$('#landmark')
const timestamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
let seeking=false,adjusting=false,displayed=-1
function fill(slider){
 const {min,max,valueAsNumber}=slider
 slider.style.setProperty('--fill',100*(valueAsNumber-min)/(max-min)+'%')
}
function updatePosition(force=false){
 if(!seek||(!force&&Math.abs(displayed-time)<.08&&time<endTime))return
 displayed=time
 if(!seeking)seek.value=time
 fill(seek)
 const label=timestamp(time)+' / '+timestamp(endTime)
 const stop=signage(selected,time).current
 if(seeking)landmark.textContent=stop
 if(landmark.hidden===seeking)landmark.hidden=!seeking
 if(position.textContent!==label)position.textContent=label
 const spoken=stop+'，'+label
 if(seek.getAttribute('aria-valuetext')!==spoken)seek.setAttribute('aria-valuetext',spoken)
}
function updateSpeed(){
 const label=rate+'×'
 $('#rate').textContent=label
 speed.setAttribute('aria-valuetext',rate+' 倍')
 fill(speed)
}
// Keep history writes out of the drag loop. A swipe affects only its own
// range, and seeking temporarily holds the travel clock without pausing audio.
function saveValue(name,value){
 const url=new URL(location.href)
 url.searchParams.set(name,value)
 history.replaceState(history.state,'',url)
}
if(seek){
 seek.max=endTime
 updatePosition(true)
 seek.onpointerdown=e=>{
  seeking=true;seek.setPointerCapture(e.pointerId);updatePosition(true);wake()
 }
 seek.onpointerup=seek.onlostpointercapture=seek.onpointercancel=()=>{
  if(!seeking)return
  seeking=false;last=performance.now();wake();updatePosition(true)
 }
 seek.oninput=()=>{
  time=seek.valueAsNumber;dirty=true;wake()
  if(running&&mode!=='mute')sound?.select(mode,selected,time,environment.weather,environment.light,rate)?.catch(()=>{})
  updatePosition(true)
  if(!running)controls()
 }
 seek.onchange=()=>saveValue('t',Number(time.toFixed(2)))
}
if(speed){
 Object.assign(speed,speedRange,{value:rate})
 updateSpeed()
 speed.onpointerdown=e=>{adjusting=true;speed.setPointerCapture(e.pointerId);wake()}
 speed.onpointerup=speed.onlostpointercapture=speed.onpointercancel=()=>{adjusting=false;wake()}
 speed.oninput=()=>{rate=speedFor(speed.value);sound?.setSpeed(rate);updateSpeed();wake()}
 speed.onchange=()=>saveValue('speed',rate)
}
const panel=$('#transport'),adjusters=[...document.querySelectorAll('.adjust')]
function expand(button){
 if(!panel)return
 panel.hidden=!button
 panel.parentElement.classList.toggle('slider-open',!!button)
 for(const item of adjusters){
  const open=item===button
  item.setAttribute('aria-expanded',String(open))
  document.getElementById(item.getAttribute('aria-controls')).hidden=!open
 }
}
for(const button of adjusters){
 button.onclick=e=>{
  if(route)route.open=false
  if(menu&&!menu.hidden)showSounds(false)
  expand(button.getAttribute('aria-expanded')==='true'?null:button)
  if(!e.detail&&!panel.hidden)panel.querySelector('label:not([hidden]) input').focus()
  wake()
 }
}
function closePanel(e){
 if(panel&&!panel.hidden&&!panel.contains(e.target)&&!e.target.closest('.adjust')){
  expand(null);wake()
 }
}
document.addEventListener('pointerdown',closePanel)
document.addEventListener('focusin',closePanel)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&panel&&!panel.hidden){
  $('.adjust[aria-expanded=true]').focus()
  expand(null);wake()
 }
})
function toggleControls(){
 touchHidden=!document.body.classList.contains('idle')
 if(touchHidden){
  if(route)route.open=false
  if(menu&&!menu.hidden)showSounds(false)
  expand(null)
  document.activeElement?.blur()
 }
 wake()
}
function wake(){
 clearTimeout(timer)
 document.body.classList.toggle('idle',touchHidden)
 if(touchControls||touchHidden)return
 if(running&&!seeking&&!adjusting&&!route?.open&&(!menu||menu.hidden))timer=setTimeout(()=>{
  if(document.querySelector('dialog[open]')||panel?.querySelector('input:focus-visible'))return
  expand(null)
  document.body.classList.add('idle')
 },3600)
}
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const menu=$('#soundMenu')
const soundNames={train:'列车声',rail:'铁轨声',nature:'自然声',mute:'静音'}
const soundIcons={
 train:'M3 9h4l5-4v14l-5-4H3Z M16 8q4 4 0 8M19 5q7 7 0 14',
 rail:'M9 3 4 21M15 3l5 18M7 6h10M5 11h14M3 18h18',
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
let trainMode=mode
if(experience==='free'&&mode!=='mute')mode='nature'
function soundLabel(){
 const label=blocked?'重试声音':soundNames[mode]
 soundButton.innerHTML=icon(soundIcons[blocked?'mute':mode])+(menu?'<span>'+label+'</span>':'')
 soundButton.title=blocked?'轻触重试声音':menu?label+'，选择声音':mode==='mute'?'开启声音':'关闭声音'
 soundButton.setAttribute('aria-label',soundButton.title)
 soundButton.dataset.mode=blocked?'mute':mode
 if(!menu)return
 for(const b of menu.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
 const {weather,light}=environment
 $('#natureDetail').textContent=soundDetail(selected,time,weather,light)
}
function audio(){
 clearTimeout(checkAudio)
 const audible=running&&mode!=='mute'&&!document.hidden
 const fail=()=>{
  if(running&&mode!=='mute'&&!document.hidden&&sound?.state!=='running'){
   blocked=true;soundLabel()
  }
 }
 try{
  if(audible&&!sound){
   sound=travelSound()
   sound.onstate(()=>{
    if(sound.state==='running')blocked=false
    else if(running&&mode!=='mute'&&!document.hidden)blocked=true
    soundLabel()
   })
  }
  sound?.select(audible?mode:'mute',selected,time,environment.weather,environment.light,rate)?.catch(fail)
  if(audible)checkAudio=setTimeout(fail,1400)
  else blocked=false
 }catch{fail()}
 soundLabel()
}
function showSounds(open){
 if(!menu)return
 menu.hidden=!open
 soundButton.setAttribute('aria-expanded',String(open))
 if(open){
  soundLabel()
  if(route)route.open=false
  menu.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 }
 wake()
}
function chooseMode(next){
 mode=next;blocked=false
 if(experience!=='free')trainMode=next
 if(menu){
  if(experience!=='free')try{localStorage.setItem('train-audio-mode',mode)}catch{}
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
function restoreControls(){
 last=performance.now()
 if(!document.hidden){touchHidden=false;wake();dirty=true}
 audio()
}
document.addEventListener('visibilitychange',restoreControls)
window.addEventListener('pageshow',restoreControls)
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
 for(const b of document.querySelectorAll('#share,#train,.quick button'))b.disabled=true
 route?.setAttribute('aria-busy','true')
 if(seek)seek.disabled=true
 try{
  await ride.select(next)
  selected=next
  environment.weather=choices.get(next)||routeWeather(selected,environment.weather)
  applyEnvironment()
  lens.changeRoute(next)
  mark?.(next)
 }finally{
  switching=false
  for(const b of document.querySelectorAll('#share,#train,.quick button'))b.disabled=false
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
 remember()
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
 keepScreenOn(running)
 controls()
}
const ride=await createRide(el,selected).catch(error=>{
 if(caption)caption.textContent='加载失败，请检查 WebGL 和资源路径'
 throw error
})
const timeStep=$('#timeStep'),aurora=$('#aurora')
if(aurora){
 aurora.checked=params.get('aurora')!=='off'
 aurora.onchange=()=>{
  const url=new URL(location.href)
  url.searchParams.set('aurora',aurora.checked?'on':'off')
  history.replaceState(null,'',url)
  applyEnvironment()
 }
}
function applyEnvironment(){
 if(timeStep){
  timeStep.title='当前'+times[environment.light]+'，点击切换到'+times[nextLight(environment.light)]
  timeStep.setAttribute('aria-label','时刻，'+timeStep.title)
 }
 const {light,weather}=environment
 const weatherStep=$('#weatherStep')
 if(weatherStep){
  const sky=weatherMenu(selected)
  weatherStep.title='当前'+sky[weather]+'，点击切换到'+sky[nextWeather(selected,weather)]
  weatherStep.setAttribute('aria-label','天气，'+weatherStep.title)
 }
 ride.environment(light,weather,aurora?.checked)
 if(aurora){
  $('#auroraRow').hidden=!auroraAvailable(selected,light,weather)
  const note=$('#lightNote')
  const north=selected==='forest'
  const message=north&&light==='night'&&weather!=='clear'?'晴朗的夜晚可以看到极光':
   north&&light==='sunrise'&&weather==='clear'?'晨光会随太阳升起，逐渐照亮林梢':
   north&&light==='day'?'日出时看晨光，晴夜可开启极光':
   north&&light==='sunset'?'天色渐暗时，雪村的窗灯会亮起':
   selected==='tianshan'&&weather==='clear'&&['sunrise','sunset'].includes(light)?'低角度的阳光会照亮雪峰':''
  note.hidden=!message
  note.textContent=message
 }
 const picker=$('#weather')
 if(picker&&picker.dataset.route!==selected){
  picker.dataset.route=selected
  const menu=weatherMenu(selected)
  for(const b of Array.from(picker.children)){
   b.hidden=!Object.hasOwn(menu,b.dataset.value)
   if(!b.hidden)b.textContent=menu[b.dataset.value]
  }
  for(const value of Object.keys(menu))picker.append(picker.querySelector('[data-value="'+value+'"]'))
 }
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
   remember()
   applyEnvironment()
   const url=new URL(location.href)
   url.searchParams.set('light',environment.light)
   url.searchParams.set('weather',environment.weather)
   history.replaceState(null,'',url)
   historySky.set(selected,environment.weather)
   audio();wake()
   el.animate([{opacity:.76},{opacity:1}],{duration:360,easing:'ease-out'})
  }
  group.append(b)
 }
}
if(timeStep){
 timeStep.disabled=false
 timeStep.onclick=()=>$('#light [data-value="'+nextLight(environment.light)+'"]').click()
}
applyEnvironment()
ride.resize(innerWidth,innerHeight)
window.addEventListener('resize',()=>{ride.resize(innerWidth,innerHeight);dirty=true})
const lens=lookAround(el,params,wake,play,$('#journey-ui')?toggleControls:null)
for(const sheet of document.querySelectorAll('dialog.sheet'))sheet.addEventListener('close',wake)
const readTrip=()=>({scene:selected,time,...environment,travel,ride:experience,speed:rate,sound:mode,aurora:aurora?.checked,camera:lens.shareView()})
if($('#refreshApp'))$('#refreshApp').onclick=()=>reloadTrip(readTrip)
if($('#updateApp'))manualUpdate(readTrip)
if($('#viewChoice')){
 const views=$('#viewChoice')
 const rides=[...views.querySelectorAll('[data-ride]')]
 const nextRide=()=>rides[(rides.findIndex(b=>b.dataset.ride===experience)+1)%rides.length]
 const rideName=b=>b.querySelector('span').firstChild.textContent
 const trainSounds=menu.querySelectorAll('[data-mode=train],[data-mode=rail]')
 const announce=(text)=>{
  const toast=$('#travelNote')
  toast.textContent=text;toast.hidden=false
  clearTimeout(noteTimer)
  noteTimer=setTimeout(()=>toast.hidden=true,1500)
 }
 let noteTimer
 function sync(){
  for(const button of trainSounds)button.hidden=experience==='free'
  $('#trainViews').hidden=experience==='free'
  for(const b of rides)b.setAttribute('aria-pressed',String(b.dataset.ride===experience))
  const hint='当前'+rideName(rides.find(b=>b.dataset.ride===experience))+'，点击切换到'+rideName(nextRide())
  $('#train').title=hint
  $('#train').setAttribute('aria-label','模式，'+hint)
  const current=lens.shareView().view||'seat'
  for(const b of views.querySelectorAll('[data-position]'))b.setAttribute('aria-pressed',String(current===b.dataset.position))
 }
 function updateSettings(){
  const url=new URL(location.href)
  url.searchParams.set('ride',experience)
  url.searchParams.set('speed',rate)
  writeCamera(url.searchParams,lens.shareView())
  history.replaceState(null,'',url)
  dirty=true;last=performance.now();wake();sync()
 }
 function selectView(option){
  if(!option||switching)return
  const {ride:next,position}=option.dataset
  if(next&&next!==experience){
   if(next==='free'){
    trainMode=mode
    if(mode!=='mute')mode='nature'
   }else if(experience==='free')mode=mode==='mute'?'mute':trainMode
   experience=next
   lens.setRide(next)
   audio()
  }
  if(position)lens.setCamera(position)
  route.open=false
  updateSettings()
  if(next)announce(rideName(option))
 }
 $('#train').onclick=()=>selectView(nextRide())
 $('#panorama').onclick=()=>{
  route.open=false
  lens.togglePanorama()
  updateSettings()
 }
 $('#perspective').addEventListener('click',updateSettings)
 views.addEventListener('click',e=>selectView(e.target.closest('[data-ride],[data-position]')))
 route.addEventListener('toggle',sync)
 $('#weatherStep').onclick=()=>{
  const next=nextWeather(selected,environment.weather)
  $('#weather [data-value="'+next+'"]').click()
  announce(weatherMenu(selected)[next])
 }
 $('#shuffle').onclick=()=>{
  if(switching)return
  const next=surprise(selected)
  announce('前往'+journeys[next].title)
  $('#journeys [data-journey="'+next+'"]').click()
 }
 for(const b of document.querySelectorAll('#train,.quick button'))b.disabled=false
 sync()
}
enableSharing($('#share'),()=>{
 route.open=false
 wake()
})
if(resume?.inside){
 document.body.classList.add('inside')
 controls()
}
$('#start').onclick=$('#pause').onclick=play
function activity(e){
 touchControls=e.pointerType==='touch'
 if(!touchControls)touchHidden=false
 wake()
}
window.addEventListener('pointerdown',activity,true)
window.addEventListener('pointermove',activity)
window.addEventListener('keydown',()=>{touchHidden=false;wake()})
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
     const url=new URL(location.href)
     remember()
     url.searchParams.set('scene',selected)
     url.searchParams.set('light',environment.light)
     url.searchParams.set('weather',environment.weather)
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
  time+=dt*rate
  if(time>=endTime){continueJourney();return}
 }
 const fading=running&&!seeking&&time>endTime-.7
 if(fading||el.style.opacity)el.style.opacity=fading?String(.08+.92*(endTime-time)/.7):''
 updatePosition()
 if(menu&&!menu.hidden&&Math.floor(time)!==Math.floor(time-dt*rate))soundLabel()
 if(mode!=='mute'&&running)sound?.move(selected,time,yaw)
 ride.render(time,yaw,pitch,running&&!seeking,zoom,lens.exterior(),experience)
 if(caption&&$('#start').disabled){
  caption.textContent=time>=endTime?'下一时刻':'开始旅程'
  $('#start').disabled=false
  if(seek)seek.disabled=false
  if(speed)speed.disabled=false
  for(const button of adjusters)button.disabled=false
  window.dispatchEvent(new Event('journey-ready'))
 }
}
requestAnimationFrame(frame)
