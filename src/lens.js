import {exteriorFrame} from './framing.js'
// Lens and head angles share a vertical field of view with both Three.js cameras.
export function halfView(aspect){
 return Math.min(74*Math.PI/360,Math.max(49*Math.PI/360,Math.atan(1.07/aspect)))
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const clampZoom=z=>clamp(z,1,4)
const side=()=>innerWidth<innerHeight?.994:.77
const neutral=()=>innerWidth<innerHeight?.994:.754

export function lookAround(el,params,wake,play){
 const badge=document.querySelector('#zoom')
 let yaw=0,pitch=0,zoom=clampZoom(Number(params.get('zoom'))||1)
 if(params.get('view')==='side'){yaw=side();pitch=.097}
 if(params.get('view')==='village'){yaw=neutral()-.257;pitch=.085}
 if(params.get('view')==='floor'){yaw=-.64;pitch=-1.055}
 if(params.get('view')==='forest'){yaw=neutral();pitch=.317}
 const eye={yaw,pitch,zoom}
 const train=document.querySelector('#train')
 let outside=Boolean(train&&params.get('view')==='train')
 const defaultOrbit=()=>({angle:1.45,lift:.073,zoom:1,offset:{x:0,y:0}})
 const orbit=defaultOrbit(),chase=defaultOrbit()
 if(outside){
  chase.zoom=orbit.zoom=zoom;zoom=eye.zoom=1
  if(params.get('angle')==='side')chase.angle=orbit.angle=0
  if(params.get('angle')==='rear')chase.angle=orbit.angle=-1.45
 }
 const activeZoom=()=>outside?orbit.zoom:zoom
 let changed=false
 function switchView(next){
  outside=next;changed=true
  train.textContent=outside?'车内':'整列'
  train.title=outside?'回到车内靠窗座位':'查看整列高铁，拖动环绕，滚轮放大'
  train.setAttribute('aria-pressed',String(outside))
  train.setAttribute('aria-label',train.title)
  indicate()
  el.animate([{opacity:.1},{opacity:1}],{duration:360,easing:'ease-out'})
  wake()
 }
 if(train){
  train.onclick=()=>switchView(!outside)
  switchView(outside)
 }

 function indicate(){
  if(!badge)return
  const text=Number(activeZoom().toFixed(1))+'×'
  badge.textContent=text
  badge.classList.toggle('close-up',activeZoom()>1)
  badge.setAttribute('aria-label','当前 '+text+'，点击切换放大倍数')
 }
 function showWindow(immediate=false,forest=false){
  if(outside)switchView(false)
  yaw=forest?neutral():side();pitch=forest?.317:.097;zoom=forest?3:1
  if(immediate)Object.assign(eye,{yaw,pitch,zoom})
  indicate()
 }
 function turn(x,y){
  yaw=clamp(x,-1.06,neutral()+.94)
  pitch=clamp(y,-1.06,.71)
 }
 // Intersect a screen ray with the viewing sphere before and after a focal
 // length change. Solve the new pitch and yaw that keep that ray in place.
 function magnify(z,x,y,nx=x,ny=y){
  const next=clampZoom(z),aspect=innerWidth/innerHeight
  if(x===undefined){
   if(outside){orbit.zoom=next;orbit.offset={x:0,y:0}}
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
   const limit=1-1/next
   orbit.offset.x=clamp(orbit.offset.x+frame.yaw+change-updated.yaw,-1.28*limit,1.28*limit)
   orbit.offset.y=clamp(orbit.offset.y+newTilt-updated.pitch,-.37*limit,.37*limit)
   indicate();wake();return
  }
  turn(yaw+change,newTilt+.153)
  zoom=next;indicate();wake()
 }
 indicate()
 if(badge)badge.onclick=()=>magnify(activeZoom()>=3.95?1:Math.floor(activeZoom()+.05)+1)
 document.querySelector('#view').onclick=()=>{
  if(outside){showWindow();return}
  if(yaw>.34){yaw=pitch=0;zoom=1;indicate()}else showWindow()
  wake()
 }
 el.ondblclick=()=>{
  if(activeZoom()>1)magnify(1)
  else if(outside)Object.assign(orbit,defaultOrbit())
  else {yaw=pitch=0;wake()}
 }
 el.addEventListener('wheel',e=>{
  e.preventDefault()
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
  el.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
 }
 el.onpointermove=e=>{
  const prev=points.get(e.pointerId)
  if(!prev)return
  if(points.size===2){
   const [x,y,r]=pair()
   points.set(e.pointerId,e)
   const [nx,ny,nr]=pair()
   magnify(activeZoom()*nr/r,x,y,nx,ny)
  }else{
   if(outside){
    const dx=(e.clientX-prev.clientX)/innerWidth,dy=(e.clientY-prev.clientY)/innerHeight
    if(orbit.zoom<=1.01){
     orbit.angle=clamp(orbit.angle-3.7*dx,-1.56,1.56)
     orbit.lift=clamp(orbit.lift+.68*dy,-.11,.27)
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
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>points.delete(e.pointerId)
 window.addEventListener('blur',()=>points.clear())
 // Safari on a Mac emits gesture events for trackpads, phones use pointers.
 let initial=1
 el.addEventListener('gesturestart',e=>{e.preventDefault();initial=activeZoom()})
 el.addEventListener('gesturechange',e=>{
  e.preventDefault()
  if(points.size<2)magnify(initial*e.scale,e.clientX,e.clientY)
 })
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='KeyT'&&train&&!e.repeat)switchView(!outside)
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
 return {step,eye,showWindow,exterior:()=>outside?chase:null}
}
