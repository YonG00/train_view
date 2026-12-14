import {randomStream} from './random.js'
import {journeys} from './stations.js?v=range8'

// Loop periods exclude the 250 ms of continuation either side of the edit.
// Slightly different speeds keep independent textures from repeating together.
const tracks={tide:[37,.94],stream:[8,.78],grove:[29,.94],summer:[11,.84]}
const mixes={
 // The rows follow the waypoint order in stations.js. Values are amplitudes.
 //          wind    tide    stream  grove   summer
 east:[
  [.59,     0,      .54,    .46,    .05], // water village
  [.56,     0,      .69,    .24,    .02], // stone bridge
  [.75,     0,      .07,    .69,    .11], // forest
  [.81,     0,      .48,    .12,    .03], // river crossing
  [.79,     0,      .06,    .31,    .22], // paddy fields
  [.58,     0,      .47,    .36,    .13]  // ponds
 ],
 forest:[
  [.51,0,.36,.71,.04],[.71,0,.09,.67,.08],
  [.43,0,.69,.42,.09],[.65,0,.14,.8,.03]
 ],
 prairie:[
  [.79,0,.34,.04,.19],[.88,0,.07,.01,.27],
  [.66,0,.52,.01,.14],[.91,0,.04,0,.22]
 ],
 tianshan:[
  [.77,0,.52,.04,0],[.71,0,.2,.34,0],[.91,0,.06,.05,0],[.8,0,.39,.01,0]
 ],
 qinghai:[
  [.57,.29,0,.06,.12],[.51,.53,0,.12,.08],[.65,.48,0,.04,0],[.82,.21,0,.06,.17]
 ],
 badain:[
  [.93,0,0,0,0],[.65,.15,0,0,0],[.84,0,0,0,0],[.59,.18,0,0,0],[.9,0,0,0,0]
 ],
 coast:[
  [.51,     .76,    0,      0,      0],   // rocky point
  [.82,     .48,    0,      0,      0],   // windy ridge
  [.69,     .64,    0,      0,      0],   // open sea
  [.57,     .52,    .23,    0,      0],   // sheltered harbour
  [.43,     .80,    0,      0,      0]    // beach
 ]
}
const names=['wind',...Object.keys(tracks)]
export function natureMix(route,time,weather='clear'){
 const id=Object.hasOwn(mixes,route)?route:'east'
 const {points}=journeys[id],rows=mixes[id]
 let i=0
 while(i+1<points.length&&time>=points[i+1][0]+5)i++
 const next=Math.min(i+1,points.length-1)
 const f=Math.max(0,Math.min(1,(time-points[next][0]+5)/10))
 const w=f*f*(3-2*f)
 const mix={}
 names.forEach((key,n)=>{mix[key]=rows[i][n]+w*(rows[next][n]-rows[i][n])})
 const power=weather==='storm'?1:weather==='rain'?.48:0
 mix.rain=.86*power
 mix.summer*=1-power
 mix.grove*=1-.7*power
 return mix
}

// Generate a stereo breeze locally. It also provides an immediate, motor-free
// background during MP3 downloads. There is no dependence on rail speed or yaw.
function breeze(ctx){
 const random=randomStream(2419),rate=ctx.sampleRate
 const b=ctx.createBuffer(2,rate*9,rate)
 for(let c=0;c<2;c++){
  const data=b.getChannelData(c)
  let low=0,mid=0,air=0
  for(let i=0;i<data.length;i++){
   const white=random()*2-1
   low+=.012*(white-low)
   mid+=.094*(white-mid)
   air+=.34*(white-air)
   const sample=.43*(mid-low)+.105*(air-mid)
   data[i]=sample*Math.min(1,i/270,(data.length-i)/270)
  }
 }
 return b
}

// A soft, broad patter with sparse nearby drops. Use a different period
// from the wind and tide. No sound file or decoding is needed.
function rainfall(ctx){
 const random=randomStream(4718),rate=ctx.sampleRate
 const b=ctx.createBuffer(2,rate*7,rate)
 for(let c=0;c<2;c++){
  const data=b.getChannelData(c)
  let air=0,low=0,tap=0
  const decay=Math.exp(-130/rate)
  for(let i=0;i<data.length;i++){
   const white=random()*2-1
   air+=.49*(white-air)
   low+=.043*(air-low)
   tap*=decay
   if(random()<46/rate)tap+=.24*random()**2
   data[i]=((air-low)*(.145+tap)+.19*low)*Math.min(1,i/280,(data.length-i)/280)
  }
 }
 return b
}

export function natureBed(ctx,output,decode){
 const channels={},pending=new Set()
 let mix,activeRoute,last=-Infinity,weather='clear'
 function start(key,buffer){
  const level=channels[key]=ctx.createGain()
  level.gain.value=0
  level.connect(output)
  const src=ctx.createBufferSource()
  src.buffer=buffer;src.loop=true
  if(key in tracks){
   const [period,speed]=tracks[key]
   src.playbackRate.value=speed
   src.loopStart=.25;src.loopEnd=.25+period
  }
  src.connect(level)
  src.start(0,src.loopStart||0)
  // Slow decodes must honour the latest route, including after a seek.
  if(mix)level.gain.setTargetAtTime(mix[key],ctx.currentTime,.34)
 }
 start('wind',breeze(ctx))
 function move(route,t,force=false){
  if(!force&&route===activeRoute&&Math.abs(t-last)<.1)return
  const jumped=route!==activeRoute||Math.abs(t-last)>1
  activeRoute=route;last=t
  mix=natureMix(route,t,weather)
  mix.wind*=1+.069*Math.sin(t*.56)+.097*Math.sin(t*.213-.9)
  for(const [key,level] of Object.entries(channels)){
   level.gain.setTargetAtTime(mix[key],ctx.currentTime,jumped?.22:.42)
  }
 }
 function select(route,t,condition='clear'){
  weather=condition
  if(!channels.rain&&(weather==='rain'||weather==='storm'))start('rain',rainfall(ctx))
  const id=Object.hasOwn(mixes,route)?route:'east'
  move(id,t,true)
  // Load only sounds used along this journey. Reuse buffers on return.
  for(const key of Object.keys(tracks)){
   if(!mixes[id].some(row=>row[names.indexOf(key)]>0))continue
   if(channels[key]||pending.has(key))continue
   pending.add(key)
   decode(key+'.mp3').then(buffer=>{
    pending.delete(key)
    if(buffer)start(key,buffer)
   })
  }
 }
 return {select,move}
}
