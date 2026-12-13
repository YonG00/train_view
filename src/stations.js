// This is a compressed scenic timeline. All times refer to the same travel
// clock as the render passes. The last notification coincides with the stop.
export const endTime=8100/47
export const stops=[
 {time:0,name:'深圳北',scenery:'山前水乡'},
 {time:15,name:'惠阳',scenery:'河畔石桥'},
 {time:41,name:'惠东南',scenery:'山脊林海',view:'forest'},
 {time:75,name:'汕尾',scenery:'跨江交会'},
 {time:125,name:'普宁',scenery:'稻田村落'},
 {time:146,name:'潮阳',scenery:'鱼塘与镇街'},
 {time:endTime,name:'潮汕',scenery:'平原远山'}
]
export function stationAt(t){
 let i=0
 while(i+1<stops.length&&t>=stops[i+1].time)i++
 return i
}
export function notice(i){
 const {name,scenery}=stops[i],next=stops[i+1]?.name
 const title=(i===0?'始发站　':next?'到站　':'终点站　')+name+'站'
 const detail=scenery+(next?' · 下一站 '+next:' · 旅程结束')
 const speech=i===0?'列车从深圳北站出发，下一站，惠阳站。':
   next?name+'站，到了。下一站，'+next+'站。':'终点站，潮汕站，到了。感谢您的乘坐。'
 return {title,detail,speech}
}

export function stationMenu(menu){
 const buttons=stops.map(({time,name,scenery},i)=>{
  const b=document.createElement('button')
  b.dataset.time=time
  b.dataset.stop=i
  const label=document.createElement('span'),description=document.createElement('small')
  label.textContent=name+'站'
  description.textContent=scenery
  const timer=document.createElement('time')
  timer.textContent=[Math.floor(time/60),Math.floor(time%60)].map(n=>String(n).padStart(2,'0')).join(':')
  b.append(label,description,timer)
  return b
 })
 menu.replaceChildren(...buttons)
 return i=>buttons.forEach((b,j)=>{
  if(i===j)b.setAttribute('aria-current','step')
  else b.removeAttribute('aria-current')
 })
}
