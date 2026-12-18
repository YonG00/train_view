import {tapSequence} from './taps.js?v=sea3'
import {exteriorFrame} from './framing.js?v=li11'
// Lens and head angles share a vertical field of view with both Three.js cameras.
export function halfView(aspect){
 return Math.min(74*Math.PI/360,Math.max(49*Math.PI/360,Math.atan(1.07/aspect)))
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const clampZoom=z=>clamp(z,1,4)
const side=()=>innerWidth<innerHeight?.994:.77
const neutral=()=>innerWidth<innerHeight?.994:.754
const bearing=n=>Math.atan2(Math.sin(n),Math.cos(n))

// Compact milliradians. Rebase a seat view for a different screen orientation.
export function readPose(raw,view){
 if(!raw||!/^(-?\d{1,4}_){1,3}-?\d{1,4}$/.test(raw))return null
 const p=raw.split('_').map(n=>Number(n)/1000)
 if(p.length!==(view==='train'?4:2)||Math.abs(p[0])>3.142)return null
 if(view==='train')return p[1]>=-.11&&p[1]<=1.5&&Math.abs(p[2])<=1.28&&Math.abs(p[3])<=.37?p:null
 return p[1]>=-1.35&&p[1]<=(view==='nose'?1.35:1.63)?p:null
}

export function lookAround(el,params,wake,play,toggleControls){
 const badge=document.querySelector('#zoom')
 const chooser=document.querySelector('#viewChoice')
 let free=params.get('ride')==='free'
 let ground=params.get('ride')==='ground'
 const freeYaw=()=>neutral()-(scene==='coast'?1.32:scene==='tianshan'?.54:scene==='forest'?.72:.68)
 let lookingSide=false
 let scene=params.get('scene')||'east'
 // Adjust the initial glance only. Free look still starts in this seat.
 function seatAngle(){
  const portrait=innerWidth<innerHeight
  if(ground)return neutral()-(portrait?.23:.48)
  if(scene==='tianshan')return portrait?.561:.24
  if(scene==='forest')return portrait?.458:.157
  return scene==='coast'&&portrait?.405:0
 }
 const seatPitch=()=>ground?(scene==='tianshan'?.22:.158):scene==='tianshan'?.069:0
 const windowPitch=()=>ground?seatPitch():scene==='tianshan'?.143:.097
 let seat=seatAngle()
 let yaw=seat,pitch=seatPitch(),zoom=clampZoom(Number(params.get('zoom'))||1)
 if(params.get('view')==='side'){yaw=side();pitch=windowPitch()}
 // A closer sightline for shared views of the bridge, beach and pastures.
 if(params.get('view')==='trail'){
  yaw=neutral()
  pitch=({east:-.164,forest:-.035,coast:-.274,tianshan:-.091})[scene]??-.083
  if(!params.has('zoom'))zoom=innerWidth<innerHeight?1.86:2.67
 }
 if(params.get('view')==='village'){yaw=neutral()-.257;pitch=.085}
 if(params.get('view')==='floor'){yaw=-.64;pitch=-1.055}
 if(params.get('view')==='forest'){yaw=neutral();pitch=.317}
 if(params.get('view')==='front'){yaw=neutral()-1.818;pitch=.243}
 const perspective=document.querySelector('#perspective')
 // Show the aisle, the reader and the window beyond, even in a narrow crop.
 const across=()=>neutral()-(innerWidth<innerHeight?2.983:2.466)
 const aislePitch=()=>innerWidth<innerHeight?.037:.095
 if(params.get('view')==='aisle'){yaw=across();pitch=aislePitch()}
 if(free){yaw=freeYaw();pitch=.173}
 const pose=readPose(params.get('pose'),params.get('view'))
 if(pose&&!['train','nose'].includes(params.get('view'))){
  yaw=neutral()+pose[0];pitch=pose[1]
 }
 const eye={yaw,pitch,zoom}
 const circle=Math.PI*2
 const nearest=a=>a+circle*Math.round((eye.yaw-a)/circle)
 const home=()=>{yaw=nearest(seat);pitch=seatPitch();zoom=1;forget();indicate();wake()}
 const train=document.querySelector('#train')
 const cameras=document.querySelector('#cameras')
 const panorama=document.querySelector('#panorama')
 let savedNose=null
 let outside=Boolean(!free&&train&&['train','nose'].includes(params.get('view')))
 const defaultOrbit=()=>({nose:false,angle:.24,lift:1.16,zoom:1,offset:{x:0,y:0}})
 const orbit=defaultOrbit(),chase=defaultOrbit()
 if(outside){
  if(params.get('view')==='nose')chase.nose=orbit.nose=true
  if(params.has('angle')&&params.get('angle')!=='above')orbit.lift=chase.lift=.148
  if(params.get('angle')==='front')orbit.angle=chase.angle=1.519
  if(params.get('angle')==='above'){chase.angle=orbit.angle=.24;chase.lift=orbit.lift=1.16}
  if(pose){
   for(const camera of [orbit,chase]){
    if(camera.nose)camera.offset={x:pose[0],y:pose[1]}
    else{
     camera.angle=pose[0];camera.lift=pose[1]
     camera.offset={x:pose[2],y:pose[3]}
    }
   }
  }
  chase.zoom=orbit.zoom=zoom;zoom=eye.zoom=1
  if(params.get('angle')==='inland')chase.angle=orbit.angle=Math.PI
  if(params.get('angle')==='side')chase.angle=orbit.angle=0
  if(params.get('angle')==='rear')chase.angle=orbit.angle=-1.519
 }
 const activeZoom=()=>outside?orbit.zoom:zoom
 let changed=false
 let previous=null,lastTouch=-Infinity
 // Preserve the physical sightline across portrait / landscape rotation.
 // Reset the baseline only for the untouched seat framing.
 const atSeat=()=>Math.abs(Math.sin((yaw-seat)*.5))<.001&&pitch===seatPitch()&&zoom===1
 function changeRoute(id){
  const reset=!free&&atSeat()
  const gliding=free&&Math.abs(Math.sin((yaw-freeYaw())*.5))<.001
  scene=id
  if(gliding)yaw=eye.yaw=nearest(freeYaw())
  seat=seatAngle()
  if(reset){yaw=eye.yaw=nearest(seat);pitch=eye.pitch=seatPitch()}
 }
 let baseline=neutral(),savedAisle=across()
 window.addEventListener('resize',()=>{
  const delta=neutral()-baseline
  if(!delta)return
  const preset=Math.abs(Math.sin((yaw-savedAisle)*.5))<.001&&zoom===1
  const shift=preset?across()-savedAisle:atSeat()?seatAngle()-seat:delta
  seat=seatAngle()
  yaw+=shift;eye.yaw+=shift
  if(preset)pitch=eye.pitch=aislePitch()
  if(previous)previous.yaw+=delta
  baseline=neutral();savedAisle=across()
  points.clear();taps.cancel();indicate()
 })
 function snapshot(){
  return {yaw,pitch,zoom:activeZoom(),offset:{...orbit.offset},previous}
 }
 function restore(view){
  if(outside){orbit.zoom=view.zoom;orbit.offset={...view.offset}}
  else {yaw=view.yaw;pitch=view.pitch;zoom=view.zoom}
 }
 const taps=tapSequence(snapshot,(start,level,x,y)=>{
  restore(start)
  if(start.previous){restore(start.previous);previous=null}
  else if(start.zoom>=level){magnify(1);previous=null}
  else {magnify(level,x,y);previous=start}
  indicate();wake()
 },toggleControls)
 function forget(){previous=null;taps.cancel()}
 function switchView(next){
  savedNose=null
  outside=next;changed=true;forget()
  indicate()
  el.animate([{opacity:.1},{opacity:1}],{duration:360,easing:'ease-out'})
  wake()
 }
 function togglePanorama(){
  if(free)return
  if(!outside||orbit.nose)preset('above')
  else if(savedNose)preset('nose',savedNose)
  else switchView(false)
 }
 function preset(name,restoreNose){
  // Seat angles already live separately. Save the nose camera before
  // reusing its orbit controls for a full-train view.
  if(name==='nose')savedNose=null
  else if(outside&&orbit.nose)savedNose={...orbit,offset:{...orbit.offset}}
  outside=true
  forget()
  const next=defaultOrbit()
  next.angle=({front:1.519,left:0,right:Math.PI,above:.24,rear:-1.519})[name]??next.angle
  if(name!=='above')next.lift=.148
  next.nose=name==='nose'
  if(restoreNose)Object.assign(next,restoreNose)
  Object.assign(orbit,next)
  Object.assign(chase,next,{offset:{...next.offset}})
  changed=true;indicate();wake()
  el.animate([{opacity:.12},{opacity:1}],{duration:420,easing:'ease-out'})
 }
 if(cameras)cameras.onclick=e=>{
  const button=e.target.closest('[data-camera]')
  if(button)preset(button.dataset.camera)
 }
 if(train){
  if(!chooser)train.onclick=togglePanorama
  switchView(outside)
 }

 function indicate(){
  const whole=outside&&!orbit.nose
  if(panorama){
   panorama.hidden=free
   panorama.setAttribute('aria-pressed',String(whole))
   panorama.title=whole?(savedNose?'返回车头':'返回窗景'):'俯瞰整列和谐号'
  }
  if(train&&!chooser){
   train.textContent=whole?'车内':'全车'
   train.title=whole?'回到车内靠窗座位':'俯瞰整列和谐号'
   train.setAttribute('aria-pressed',String(whole))
   train.setAttribute('aria-label',train.title)
  }
  if(perspective){
   const nose=outside&&orbit.nose
   const label=free?(lookingSide?'前方':'侧看'):nose?'窗景':'车头'
   perspective.querySelector('span').textContent=label
   perspective.title=free?'自由穿行，切换朝向':nose?'回到靠窗座位':'车头前望，拖动可环视 360°'
   perspective.setAttribute('aria-label',label+'，'+perspective.title)
   perspective.querySelector('svg').innerHTML=(nose||free)
    ?'<rect x="3" y="4" width="18" height="16" rx="4"/><path d="m3 16 6-6 4 4 3-3 5 5"/><circle cx="15" cy="8" r="1"/>'
    :'<path d="M4 15V8q0-5 8-5t8 5v7q0 3-3 3H7q-3 0-3-3ZM4 11h16M7 15h1m8 0h1M8 18l-3 3m11-3 3 3"/>'
  }
  if(cameras){
   cameras.hidden=!whole
   const name=orbit.nose?'nose':orbit.lift>.86?'above':Math.cos(orbit.angle)<-.94?'right':
    Math.cos(orbit.angle)>.94?'left':Math.sin(orbit.angle)<-.94?'rear':Math.sin(orbit.angle)>.94?'front':''
   for(const b of cameras.children)b.setAttribute('aria-pressed',String(b.dataset.camera===name))
  }
  if(!badge)return
  const text=Number(activeZoom().toFixed(1))+'×'
  badge.textContent=text
  badge.classList.toggle('close-up',activeZoom()>1)
  badge.setAttribute('aria-label','当前 '+text+'，点击切换放大倍数')
 }
 function showWindow(immediate=false,forest=false){
  if(outside)switchView(false)
  if(free)lookingSide=true
  forget();yaw=nearest(forest?neutral():side());pitch=forest?.317:windowPitch();zoom=forest?3:1
  if(immediate)Object.assign(eye,{yaw,pitch,zoom})
  indicate()
 }
 function turn(x,y){
  yaw=x
  pitch=clamp(y,-1.35,1.63)
 }
 // Intersect a screen ray with the viewing sphere before and after a focal
 // length change. Solve the new pitch and yaw that keep that ray in place.
 function magnify(z,x,y,nx=x,ny=y){
  const next=clampZoom(z),aspect=innerWidth/innerHeight
  if(x===undefined){
   if(outside){orbit.zoom=next;if(!orbit.nose)orbit.offset={x:0,y:0}}
   else zoom=next
   indicate();wake();return
  }
  const frame=outside?exteriorFrame(orbit,aspect):null
  const unit=2*Math.tan(outside?frame.fov:halfView(aspect))/innerHeight
  const current=activeZoom()
  const a=(x-innerWidth/2)*unit/current,b=(innerHeight/2-y)*unit/current
  const c=(nx-innerWidth/2)*unit/next,d=(innerHeight/2-ny)*unit/next
  const tilt=outside?frame.pitch:pitch-.153
  const vertical=(Math.sin(tilt)+b*Math.cos(tilt))/Math.hypot(a,b,1)
  const newTilt=Math.asin(clamp(vertical*Math.hypot(c,d,1)/Math.hypot(d,1),-1,1))-Math.atan(d)
  const axis=(x,y,t)=>Math.atan2(x,Math.cos(t)-y*Math.sin(t))
  const change=axis(c,d,newTilt)-axis(a,b,tilt)
  if(outside){
   orbit.zoom=next
   const updated=exteriorFrame(orbit,aspect)
   const limit=orbit.nose?1:1-1/next
   const offset=orbit.offset.x+frame.yaw+change-updated.yaw
   orbit.offset.x=orbit.nose?offset:clamp(offset,-1.28*limit,1.28*limit)
   const verticalLimit=orbit.nose?1.35:.37*limit
   orbit.offset.y=clamp(orbit.offset.y+newTilt-updated.pitch,-verticalLimit,verticalLimit)
   indicate();wake();return
  }
  turn(yaw+change,newTilt+.153)
  zoom=next;indicate();wake()
 }
 indicate()
 if(badge)badge.onclick=()=>{forget();magnify(activeZoom()>=3.95?1:Math.floor(activeZoom()+.05)+1)}
 function setRide(type){
  const reset=atSeat()
  ground=type==='ground'
  seat=seatAngle()
  if(!free&&type!=='free'){
   if(reset){yaw=eye.yaw=seat;pitch=eye.pitch=seatPitch()}
   changed=true;indicate();wake()
   return
  }
  free=type==='free';lookingSide=false
  yaw=free?freeYaw():seat;pitch=free?.173:seatPitch();zoom=1
  Object.assign(eye,{yaw,pitch,zoom})
  switchView(false)
 }
 function setCamera(position){
  if(free)return
  if(position==='seat'){if(outside)switchView(false);else home()}
  else preset(position==='train'?'above':'nose')
 }
 if(perspective)perspective.onclick=()=>{
  if(!free)return outside&&orbit.nose?switchView(false):preset('nose')
  lookingSide=!lookingSide
  yaw=nearest(lookingSide?neutral():neutral()-Math.PI/2)
  pitch=.173;zoom=1;forget();indicate();wake()
 }
 const view=document.querySelector('#view')
 if(view)view.onclick=()=>{
  if(outside){showWindow();return}
  if(Math.cos(yaw-neutral())>.91)home();else showWindow()
  wake()
 }
 el.ondblclick=e=>{
  if(e.pointerType==='touch'||performance.now()-lastTouch<720){e.preventDefault();return}
  forget()
  if(activeZoom()>1)magnify(1)
  else if(outside)preset(orbit.nose?'nose':'front')
  else if(free){yaw=nearest(freeYaw());pitch=.173;lookingSide=false;indicate();wake()}
  else home()
 }
 el.addEventListener('wheel',e=>{
  e.preventDefault();forget()
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
  magnify(activeZoom()*Math.exp(-clamp(dy*(e.ctrlKey?.011:.0024),-.42,.42)),e.clientX,e.clientY)
 },{passive:false})

 const points=new Map()
 const pair=()=>{
  const [a,b]=points.values()
  return [(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,
          Math.max(8,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))]
 }
 el.onpointerdown=e=>{
  if(e.button!==0||points.size===2)return
  if(e.pointerType==='touch'){
   lastTouch=performance.now()
   if(points.size===0)taps.down(e)
   else forget()
  }else taps.cancel()
  el.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
 }
 el.onpointermove=e=>{
  const prev=points.get(e.pointerId)
  if(!prev)return
  if(e.pointerType==='touch'&&points.size===1){
   if(!taps.moved(e))return
   taps.cancel()
  }
  if(points.size===2){
   const [x,y,r]=pair()
   points.set(e.pointerId,e)
   const [nx,ny,nr]=pair()
   magnify(activeZoom()*nr/r,x,y,nx,ny)
  }else{
   if(outside){
    const dx=(e.clientX-prev.clientX)/innerWidth,dy=(e.clientY-prev.clientY)/innerHeight
    if(orbit.nose){
     orbit.offset.x+=2.65*dx/orbit.zoom
     orbit.offset.y=clamp(orbit.offset.y+1.41*dy/orbit.zoom,-1.35,1.35)
    }else if(orbit.zoom<=1.01){
     orbit.angle-=3.7*dx
     orbit.lift=clamp(orbit.lift+.68*dy,-.11,1.5)
     if(cameras)indicate()
    }else{
     const limit=1-1/orbit.zoom
     orbit.offset.x=clamp(orbit.offset.x+1.23*dx/orbit.zoom,-1.28*limit,1.28*limit)
     orbit.offset.y=clamp(orbit.offset.y+1.04*dy/orbit.zoom,-.37*limit,.37*limit)
    }
   }else turn(yaw+(e.clientX-prev.clientX)*1.55/(innerWidth*zoom),
        pitch+(e.clientY-prev.clientY)*1.1/(innerHeight*zoom))
   points.set(e.pointerId,e)
  }
 }
 el.onpointerup=e=>{
  if(!points.delete(e.pointerId))return
  if(e.pointerType==='touch'){lastTouch=performance.now();taps.up(e)}
 }
 el.onpointercancel=el.onlostpointercapture=e=>{
  if(points.delete(e.pointerId))taps.cancel()
 }
 document.addEventListener('pointerdown',e=>{if(e.target!==el)taps.cancel()})
 window.addEventListener('blur',()=>{points.clear();taps.cancel()})
 // Safari on a Mac emits gesture events for trackpads, phones use pointers.
 let initial=1
 el.addEventListener('gesturestart',e=>{e.preventDefault();initial=activeZoom()})
 el.addEventListener('gesturechange',e=>{
  e.preventDefault()
  if(points.size<2&&performance.now()-lastTouch>720){forget();magnify(initial*e.scale,e.clientX,e.clientY)}
 })
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,dialog'))return
  if(['+','=','-','0'].includes(e.key))forget()
  if(e.code==='KeyN'&&train&&!free&&!e.repeat){
   if(perspective)perspective.click()
   else if(outside&&orbit.nose)switchView(false)
   else preset('nose')
  }
  else if(e.code==='KeyT'&&train&&!free&&!e.repeat){
   if(panorama)panorama.click()
   else togglePanorama()
  }
  else if(e.key==='+'||e.key==='=')magnify(activeZoom()*1.25)
  else if(e.key==='-')magnify(activeZoom()/1.25)
  else if(e.key==='0')magnify(1)
  else if(e.key===' '&&!e.repeat&&!e.target.closest('button,summary'))play()
  else return
  e.preventDefault()
 })
 function step(dt){
  if(changed){changed=false;return true}
  if(outside){
   let adjusting=false
   function approach(current,target,id){
    const diff=target[id]-current[id]
    if(diff===0)return
    adjusting=true
    current[id]+=Math.abs(diff)<.00001?diff:diff*(1-Math.exp(-dt*13))
   }
   for(const key of ['angle','lift','zoom'])approach(chase,orbit,key)
   for(const key of ['x','y'])approach(chase.offset,orbit.offset,key)
   return adjusting
  }
  const settled=Math.abs(eye.yaw-yaw)+Math.abs(eye.pitch-pitch)+Math.abs(eye.zoom-zoom)<.00002
  if(!settled){
   const k=1-Math.exp(-dt*15)
   eye.yaw+=(yaw-eye.yaw)*k
   eye.pitch+=(pitch-eye.pitch)*k
   // Ease the field width, so the selected detail stays near the pointer.
   eye.zoom=1/((1-k)/eye.zoom+k/zoom)
   return true
  }
  if(yaw===eye.yaw&&pitch===eye.pitch&&zoom===eye.zoom)return false
  Object.assign(eye,{yaw,pitch,zoom})
  return true
 }
 function shareView(){
  if(!outside)return {zoom,pose:!free&&atSeat()&&pitch===seatPitch()?null:[bearing(yaw-neutral()),pitch]}
  const {nose,offset,angle,lift}=orbit
  const pose=nose?[bearing(offset.x),offset.y]:[bearing(angle),lift,offset.x,offset.y]
  return {view:nose?'nose':'train',zoom:orbit.zoom,pose}
 }
 return {step,eye,showWindow,changeRoute,shareView,setRide,setCamera,togglePanorama,exterior:()=>outside?chase:null}
}
