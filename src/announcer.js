// Use a Chinese voice on this device when available. The visual cue and
// Web Audio bell work without speech synthesis or a network voice service.
export function announcer(){
 const engine=window.speechSynthesis
 let active=null
 function cancel(){
  if(active){
   active=null
   engine?.cancel()
  }
 }
 function say(text){
  cancel()
  if(!engine||!window.SpeechSynthesisUtterance)return
  try{
   const voices=engine.getVoices()
   const chinese=voices.filter(v=>/^(zh|cmn)([-_]|$)/i.test(v.lang))
   if(voices.length&&!chinese.length)return
   const utterance=new window.SpeechSynthesisUtterance(text)
   const preferred=chinese.find(v=>v.localService&&/^zh[-_]CN$/i.test(v.lang))
     ||chinese.find(v=>/^zh[-_]CN$/i.test(v.lang))||chinese.find(v=>v.localService)||chinese[0]
   if(preferred)utterance.voice=preferred
   utterance.lang=preferred?.lang||'zh-CN'
   utterance.rate=.96;utterance.volume=.86
   utterance.onend=utterance.onerror=()=>{if(active===utterance)active=null}
   active=utterance;engine.speak(utterance)
  }catch{active=null}
 }
 return {say,cancel}
}
