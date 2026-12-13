import {randomStream} from './random.js'

// Continuous inside-carriage sound. No microphone, audio files or network access.
// The low-frequency vibration is shared between ears; air and rail sounds
// have slightly different perspectives. Fade in/out without restarting loops.
export function trainSound(){
 const Audio=window.AudioContext||window.webkitAudioContext
 const ctx=new Audio(),rate=ctx.sampleRate
 // Unlock the output on the same gesture, before generating the noise loops.
 const unlock=()=>{if(ctx.state!=='running')return ctx.resume()}
 const initial=unlock()
 initial?.catch(()=>{})
 const bell=ctx.createGain()
 bell.connect(ctx.destination)
 const master=ctx.createGain(),rand=randomStream(9074)
 master.gain.value=0;master.connect(ctx.destination)
 const resonance=ctx.createBiquadFilter()
 resonance.type='highpass'
 resonance.frequency.value=29
 resonance.connect(master)
 function loop(seconds,channels,wave,output){
  const b=ctx.createBuffer(channels,rate*seconds,rate)
  for(let c=0;c<channels;c++){
   const samples=b.getChannelData(c)
   let last=0,slow=0
   for(let i=0;i<samples.length;i++){
    const t=i/rate,noise=rand()*2-1
    last+=.11*(noise-last)
    slow+=.023*(noise-slow)
    samples[i]=wave(t,c,last,slow)*Math.min(1,i/400,(samples.length-i)/400)
   }
  }
  const src=ctx.createBufferSource()
  src.buffer=b;src.loop=true;src.connect(output);src.start()
 }
 const tau=Math.PI*2
 loop(11,1,(t,c,n,bass)=>{
  const rails=t*1.46+.023*Math.sin(t*3)
  const thump=Math.exp(-18*(rails%1))+.48*Math.exp(-22*((rails+.77)%1))
  return bass*(.47+.071*Math.sin(2.52*t)+.15*thump)
      +.014*Math.sin(tau*51.27*t+.047*Math.sin(t*12.3))
      +.006*Math.sin(tau*103.1*t)+thump*.016*Math.sin(tau*76*t)
 },resonance)
 const air=ctx.createGain()
 const direction=ctx.createStereoPanner?.()||ctx.createGain()
 air.connect(direction).connect(resonance)
 loop(7,2,(t,c,n,bass)=>n*.134+bass*.125,air)
 const set=(param,value,seconds=.16)=>param.setTargetAtTime(value,ctx.currentTime,seconds)
 let lastUpdate=-1
 return {
  get state(){return ctx.state},
  onstate(callback){ctx.onstatechange=callback},
  enable(on){
   set(master.gain,on?.83:0,on?.14:.035)
   return on?unlock():undefined
  },
  silence(){
   bell.gain.cancelScheduledValues(ctx.currentTime)
   set(bell.gain,0,.012)
  },
  chime(){
   const now=ctx.currentTime
   bell.gain.cancelScheduledValues(now)
   bell.gain.setValueAtTime(1,now)
   // Two soft notes, with an upper partial audible on a phone speaker.
   for(const [delay,hz] of [[0,659.25],[.205,493.88]]){
    for(const k of [1,2]){
     const oscillator=ctx.createOscillator(),amp=ctx.createGain()
     const start=now+.012+delay
     oscillator.frequency.value=hz*k
     amp.gain.setValueAtTime(0,start)
     amp.gain.linearRampToValueAtTime(k===1?.094:.014,start+.016)
     amp.gain.exponentialRampToValueAtTime(.0001,start+.63)
     oscillator.connect(amp).connect(bell)
     oscillator.start(start);oscillator.stop(start+.65)
    }
   }
   return unlock()
  },
  move(t,yaw){
   if(Math.abs(t-lastUpdate)<.075)return
   lastUpdate=t
   // Low pressure pulses from catenary masts coincide with the visual pass.
   const x=((t*47+5)%68)-34
   const gust=.23*Math.exp(-x*x/21)
   const passing=.31*Math.exp(-Math.pow((t-78)*.92,2))
   set(air.gain,.77+.084*Math.sin(t*.41)+gust+passing,.07)
   if(direction.pan)set(direction.pan,Math.sin(yaw-.75)*.44,.13)
  }
 }
}
