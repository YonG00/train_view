// Measured in active listening time. No callbacks are tied to waypoints.
// A quiet interval before the welcome, then a single courtesy reminder.
const messages=[
 {at:18,zh:'女士们，先生们，欢迎搭乘本趟列车。',en:'Ladies and gentlemen, welcome aboard.'},
 {at:108,zh:'请将手机调至静音，感谢您的配合。',en:'Please silence your phone. Thank you.'}
]
export function reminderBetween(before,after){
 return messages.find(({at})=>before<at&&at<=after)
}
export function announcer(){
 const engine=window.speechSynthesis
 let active=null
 function cancel(){
  if(!active)return
  active=null
  engine.cancel()
 }
 function say(message){
  cancel()
  if(!engine||!window.SpeechSynthesisUtterance)return
  const queue=[['zh-CN',message.zh],['en-US',message.en]]
  function next(){
   if(!queue.length)return
   const [lang,text]=queue.shift()
   try{
    const voices=engine.getVoices()
    const primary=lang==='zh-CN'?/^(zh|cmn)([-_]|$)/i:/^en([-_]|$)/i
    const candidates=voices.filter(v=>primary.test(v.lang))
    if(voices.length&&!candidates.length){next();return}
    const exact=v=>v.lang.replace('_','-').toLowerCase()===lang.toLowerCase()
    const voice=candidates.find(v=>v.localService&&exact(v))||candidates.find(exact)||
      candidates.find(v=>v.localService)||candidates[0]
    const u=new window.SpeechSynthesisUtterance(text)
    if(voice)u.voice=voice
    u.lang=voice?.lang||lang
    u.volume=.76;u.rate=.98
    u.onend=u.onerror=()=>{
     if(active!==u)return
     active=null
     next()
    }
    active=u;engine.speak(u)
   }catch{active=null}
  }
  next()
 }
 return {say,cancel}
}
