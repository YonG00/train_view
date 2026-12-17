// Some hosting previews add a dismissible notice outside the app. Leave
// the notice alone, and reserve just the visible area at the bottom.
export function noticeInset(box,width,height){
 if(box.width<width*.4||box.height<10||box.left>=width||box.right<=0)return 0
 if(box.top<height*.5||box.top>=height||box.bottom<height-80)return 0
 return Math.ceil(height-box.top)+10
}

export function fitControls(ui){
 if(!ui)return
 let roots=[]
 function measure(){
  let inset=0
  function inspect(node){
   const style=getComputedStyle(node)
   if(style.display==='none'||style.visibility==='hidden'||style.opacity==='0')return
   const space=noticeInset(node.getBoundingClientRect(),innerWidth,innerHeight)
   if(space){
    inset=Math.max(inset,space)
    return
   }
   // A banner may live inside a zero-height wrapper or a custom element.
   for(const child of (node.shadowRoot||node).children)inspect(child)
  }
  for(const root of roots)inspect(root)
  if(inset)ui.style.setProperty('--notice-inset',inset+'px')
  else ui.style.removeProperty('--notice-inset')
 }
 const resize=new ResizeObserver(measure)
 const changes=new MutationObserver(measure)
 function watch(){
  resize.disconnect()
  changes.disconnect()
  roots=[...document.body.children,...document.documentElement.children].filter(node=>
   node!==ui&&!node.matches('head,body,canvas,script,style,link,noscript'))
  for(const root of roots){
   resize.observe(root)
   changes.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']})
  }
  measure()
 }
 // Observe only siblings of the player. Never poll the 3D animation loop.
 const siblings=new MutationObserver(watch)
 siblings.observe(document.body,{childList:true})
 siblings.observe(document.documentElement,{childList:true})
 addEventListener('resize',measure)
 addEventListener('pageshow',measure)
 document.addEventListener('transitionend',e=>{if(!ui.contains(e.target))measure()})
 watch()
}
