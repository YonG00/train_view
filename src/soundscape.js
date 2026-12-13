import {randomStream} from './random.js'

// Fetch static audio before the first gesture, but create the context inside it.
// Each decode gets its own copy because decodeAudioData detaches its input.
const load=name=>typeof window==='undefined'?Promise.resolve(null):
 fetch(new URL('../assets/audio/'+name,import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
const chimeData=load('g80-bell.wav'),rideData=load('g80-ride.mp3')
// The low-frequency vibration is shared between ears; air and rail sounds
// have slightly different perspectives. Fade in/out without restarting loops.
export function trainSound(){
 const Audio=window.AudioContext||window.webkitAudioContext
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 const ctx=new Audio(),rate=ctx.sampleRate
 // Unlock the output on the same gesture, before generating the noise loops.
 const unlock=()=>{if(ctx.state!=='running')return ctx.resume()}
 const initial=unlock()
 initial?.catch(()=>{})
 const decode=bytes=>bytes.then(b=>b?ctx.decodeAudioData(b.slice(0)):null).catch(()=>null)
 const bellBuffer=decode(chimeData)
 const bell=ctx.createGain()
 bell.gain.value=1.45
 bell.connect(ctx.destination)
 const master=ctx.createGain(),rand=randomStream(9074)
 master.gain.value=0;master.connect(ctx.destination)
 const resonance=ctx.createBiquadFilter()
 resonance.type='highpass'
 resonance.frequency.value=29
 resonance.connect(master)
 // The recorded bed, running gear and gusts share the transport gain.
 // Bell and speech can never stop or replace these independent loops.
 const rolling=ctx.createGain()
 rolling.connect(resonance)
 const cabin=ctx.createGain()
 cabin.gain.value=0
 cabin.connect(resonance)
 decode(rideData).then(buffer=>{
  if(!buffer)return // Keep the procedural bed on a slow connection or a failed decode.
  const track=ctx.createBufferSource()
  track.buffer=buffer;track.loop=true;track.connect(cabin);track.start()
  set(cabin.gain,.89,.55)
  set(rolling.gain,.57,.55)
 })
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
 },rolling)
 const air=ctx.createGain()
 const direction=ctx.createStereoPanner?.()||ctx.createGain()
 air.connect(direction).connect(resonance)
 loop(7,2,(t,c,n,bass)=>n*.163+bass*.17,air)
 const set=(param,value,seconds=.16)=>param.setTargetAtTime(value,ctx.currentTime,seconds)
 let lastUpdate=-1,source=null,generation=0
 function silence(){
  generation++
  if(source){
   source.onended=null
   source.stop();source.disconnect()
   source=null
  }
 }
 return {
  get state(){return ctx.state},
  onstate(callback){ctx.onstatechange=callback},
  enable(on){
   set(master.gain,on ? .97 : 0,on ? .14 : .025)
   return on?unlock():undefined
  },
  silence,
  async chime(finished){
   silence()
   const request=generation
   await unlock()
   // Announce even if the short chime file cannot be downloaded.
   const buffer=await Promise.race([bellBuffer,new Promise(resolve=>setTimeout(resolve,1100))])
   if(request!==generation)return
   if(!buffer){finished();return}
   source=ctx.createBufferSource()
   source.buffer=buffer;source.connect(bell)
   source.onended=()=>{
    if(request!==generation)return
    source.disconnect();source=null
    finished()
   }
   source.start()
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
