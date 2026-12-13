// These are chapters on one continuous track, in seconds from the first frame.
// The end of the ride isn't a selectable (stationary) view.
export const endTime=8100/47
export const stops=[
 {time:0,  name:'山前水乡',description:'河湾与渡船'},
 {time:15, name:'河畔石桥',description:'拱桥与山林'},
 {time:75, name:'跨江交会',description:'迎面而来的列车'},
 {time:125,name:'稻田村落',description:'田埂、鱼塘与小镇'}
]
export function stationAt(t){
 let i=0
 while(i+1<stops.length&&t>=stops[i+1].time)i++
 return i
}
export function notice(i,ended=false){
 if(ended)return {title:'旅程结束',detail:'感谢一路相伴',speech:'本次窗边旅程到这里就结束了。感谢大家一路相伴。'}
 const current=stops[i].name,next=stops[i+1]?.name
 const title='窗外 · '+current
 const detail=next?'下一景是「'+next+'」':'本次旅程的最后一景'
 const prompt='未到站的朋友，请不要下车。'
 const speech=(i===0?'':'窗外是，'+current+'。')+
   (next?'下一景是，'+next+'。':'这里是本次旅程的最后一景。')+
   (i===0?prompt:i===1?'请留意车窗外的风景。':'')
 return {title,detail,speech}
}

export function stationMenu(menu){
 const buttons=stops.map(({time,name,description},i)=>{
  const b=document.createElement('button')
  b.dataset.time=time
  b.dataset.stop=i
  const label=document.createElement('span'),descriptionText=document.createElement('small')
  label.textContent=name
  descriptionText.textContent=description
  const timer=document.createElement('time')
  timer.textContent=[Math.floor(time/60),Math.floor(time%60)].map(n=>String(n).padStart(2,'0')).join(':')
  b.append(label,descriptionText,timer)
  return b
 })
 menu.replaceChildren(...buttons)
 return i=>buttons.forEach((b,j)=>{
  if(i===j)b.setAttribute('aria-current','step')
  else b.removeAttribute('aria-current')
 })
}
