import {randomStream} from './random.js'
import {thunderBetween} from './storm.js?v=li11'

// Short turbulent crack followed by low, scattered reflections. This is
// a one-shot buffer. No background oscillator runs in clear weather.
export function thunder(ctx,seed){
 const rate=ctx.sampleRate,rand=randomStream(seed*437)
 const buffer=ctx.createBuffer(2,Math.ceil(6.5*rate),rate)
 const a=1-Math.exp(-1080/rate),b=1-Math.exp(-190/rate)
 for(let channel=0;channel<2;channel++){
  const samples=buffer.getChannelData(channel)
  let mid=0,slow=0,smoothed=0,tail=0,pressure=0,velocity=0
  const freq=6.283185*(48+rand()*19)/rate
  for(let i=0;i<samples.length;i++){
   const t=i/rate,n=2*rand()-1
   mid+=a*(n-mid);slow+=b*(mid-slow)
   smoothed+=a*(mid-slow-smoothed)
   tail+=b*(smoothed-tail)
   velocity+=freq*(tail-pressure-.56*velocity);pressure+=freq*velocity
   const rumble=.84+.28*Math.sin(9*t+seed)+.18*Math.cos(14.4*t)
   const echo=.86*Math.exp(-t*.78)+.49*Math.exp(-Math.abs(t-1.23)*4)+.35*Math.exp(-Math.abs(t-2.78)*2.4)
   const crack=.59*Math.exp(-19*t)+.28*Math.exp(-Math.abs(t-.158)*31)
   const tone=2.05*smoothed+5.72*pressure
   const m=Math.min(1,220*t,3*(6.5-t))
   samples[i]=.85*m*Math.tanh(1.62*(mid*crack+tone*rumble*echo))
  }
 }
 return buffer
}
export function thunderTrack(ctx,train,nature){
 let last=-1,mode='mute',weather='clear',route,shot
 function clear(){
  if(!shot)return
  const {source,level}=shot
  level.gain.setTargetAtTime(0,ctx.currentTime,.018)
  source.stop(ctx.currentTime+.12)
  shot=null
 }
 function select(next,id,t,sky){
  if(next!==mode||weather!==sky||route!==id||Math.abs(t-last)>.35)clear()
  mode=next;route=id;weather=sky;last=t
 }
 function move(t){
  if(weather!=='storm'||mode==='mute')return
  if(t<last||t-last>.35)clear()
  const event=thunderBetween(last,t)
  last=t
  if(!event)return
  clear()
  const [,lag,,seed]=event
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=thunder(ctx,seed)
  level.gain.value=(mode==='train'?.38:.79)/(1+.17*lag)
  source.connect(level)
  level.connect(mode==='train'?train:nature)
  shot={source,level}
  source.onended=()=>{
   source.disconnect();level.disconnect()
   if(shot?.source===source)shot=null
  }
  source.start()
 }
 return {select,move}
}
