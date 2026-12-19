import {randomStream} from './random.js'
import {thunderTrack} from './thunder.js?v=li11'
import {natureBed} from './nature.js?v=window17'
import {railBed} from './rail.js'

// Keep the mixes on separate output gains. The last sample of a switch
// reaches exactly zero, including when a clip finishes decoding much later.
export function travelSound(){
 const Audio=window.AudioContext||window.webkitAudioContext
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 const ctx=new Audio()
 const unlock=()=>{if(ctx.state!=='running')return ctx.resume()}
 async function decode(name){
  try{
   const response=await fetch(new URL('../assets/audio/'+name,import.meta.url))
   if(response.ok)return await ctx.decodeAudioData(await response.arrayBuffer())
  }catch{ /* The generated wind or rolling bed remains available offline. */ }
  return null
 }
 function output(){
  const node=ctx.createGain()
  node.gain.value=0;node.connect(ctx.destination)
  return node
 }
 const outputs={train:output(),nature:output(),rail:output()}
 const thunder=thunderTrack(ctx,outputs)
 let train,nature,rail,mode='mute',bellBuffer,source=null,generation=0
 function fade(node,target){
  const now=ctx.currentTime,gain=node.gain
  const value=gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(value,now)
  gain.linearRampToValueAtTime(target,now+(target===0?.055:.32))
 }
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
  setSpeed(speed){if(mode==='rail')rail.setSpeed(speed)},
  select(next,route,t,weather='clear',light='day',speed=1){
   thunder.select(next,route,t,weather)
   // Resume on the initiating tap, before allocating any source buffers.
   const ready=next!=='mute'?unlock():undefined
   if(next==='train'&&!train){
    train=trainBed(ctx,outputs.train,decode)
   }
   if(next==='rail'){
    rail??=railBed(ctx,outputs.rail)
    rail.setSpeed(speed)
   }
   if(next==='nature'){
    nature??=natureBed(ctx,outputs.nature,decode)
    nature.select(route,t,weather,light)
   }
   if(next!==mode){
    mode=next
    if(mode!=='train')silence()
    for(const [name,node] of Object.entries(outputs))
     fade(node,mode===name?(name==='train'?.97:1):0)
   }
   return ready
  },
  silence,
  async chime(finished){
   if(mode!=='train')return
   silence()
   const request=generation
   await unlock()
   bellBuffer??=decode('g80-bell.wav')
   const buffer=await Promise.race([bellBuffer,new Promise(resolve=>setTimeout(resolve,1100))])
   if(request!==generation||mode!=='train')return
   if(!buffer){finished();return}
   source=ctx.createBufferSource()
   source.buffer=buffer;source.connect(train.bell)
   source.onended=()=>{
    if(request!==generation||mode!=='train')return
    source.disconnect();source=null
    finished()
   }
   source.start()
  },
  move(route,t,yaw){
   thunder.move(t)
   if(mode==='nature')nature.move(route,t)
   if(mode==='train')train.move(t,yaw)
  }
 }
}

function trainBed(ctx,master,decode){
 const rate=ctx.sampleRate,rand=randomStream(9074)
 const set=(param,value,seconds=.16)=>param.setTargetAtTime(value,ctx.currentTime,seconds)
 const bell=ctx.createGain()
 bell.gain.value=1.45
 bell.connect(master)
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
 decode('g80-ride.mp3').then(buffer=>{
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
 let lastUpdate=-1
 return {
  bell,
  move(t,yaw){
   if(Math.abs(t-lastUpdate)<.075)return
   lastUpdate=t
   // Low pressure pulses from catenary masts coincide with the visual pass.
   const x=((t*47+32)%64)-32
   const gust=.23*Math.exp(-x*x/21)
   const passing=.31*Math.exp(-Math.pow((t-78)*.92,2))
   set(air.gain,.77+.084*Math.sin(t*.41)+gust+passing,.07)
   if(direction.pan)set(direction.pan,Math.sin(yaw-.75)*.44,.13)
  }
 }
}
