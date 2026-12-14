import {randomStream} from './random.js'
import {journeys} from './stations.js?v=li11'

// Loop periods exclude the 250 ms of continuation either side of the edit.
// Slightly different speeds keep independent textures from repeating together.
const tracks={tide:[37,.94],stream:[8,.78],grove:[29,.94],summer:[11,.84],lap:[31,.88]}
const mixes={
 // The rows follow the waypoint order in stations.js. Values are amplitudes.
 //          wind    tide    stream  grove   summer  lap
 east:[
  [.59,     0,      .54,    .46,    .05], // water village
  [.56,     0,      .69,    .24,    .02], // stone bridge
  [.75,     0,      .07,    .69,    .11], // forest
  [.81,     0,      .48,    .12,    .03], // river crossing
  [.79,     0,      .06,    .31,    .22], // paddy fields
  [.58,     0,      .47,    .36,    .13]  // ponds
 ],
 guilin:[
  [.26,0,0,.38,.06,.49],[.44,0,0,.55,.11,.39],[.19,0,0,.23,.07,.52],
  [.17,0,0,.42,.05,.32],[.29,0,0,.31,.17,.44]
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
  [.57,0,0,.06,.02,.42],[.51,0,0,.12,0,.71],[.65,0,0,.04,0,.56],[.82,0,0,.06,.02,.27]
 ],
 badain:[
  [.93,0,0,0,0],[.65,0,0,0,0,.19],[.84,0,0,0,0],[.59,0,0,0,0,.24],[.9,0,0,0,0]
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
const hours={
 // wind, wave, river, daylight forest, cicadas, crickets
 sunrise:[.61,.77,.9,1.26,.07,.12],
 day:    [1,1,1,1,1,0],
 sunset: [.71,.86,.91,.55,.29,.64],
 night:  [.44,.68,.75,0,0,1]
}
const outside={
 clear:[1,1,1,1,1,0],cloud:[.87,1.08,.98,.69,.65,0],
 fog:[.38,.64,.8,.48,.24,0],rain:[1.18,1.08,1.05,.16,.025,.49],
 storm:[1.44,1.22,1.13,0,0,.91]
}
const cricket={east:.38,guilin:.31,prairie:.28,forest:.135}
export function natureMix(route,time,weather='clear',light='day'){
 const id=Object.hasOwn(mixes,route)?route:'east'
 const {points}=journeys[id],rows=mixes[id]
 let i=0
 while(i+1<points.length&&time>=points[i+1][0]+5)i++
 const next=Math.min(i+1,points.length-1)
 const f=Math.max(0,Math.min(1,(time-points[next][0]+5)/10))
 const w=f*f*(3-2*f)
 const mix={}
 names.forEach((key,n)=>{
  const first=rows[i][n]||0
  mix[key]=first+w*((rows[next][n]||0)-first)
 })
 const hour=hours[light]||hours.day,sky=outside[weather]||outside.clear
 names.forEach((key,n)=>{
  const k=key==='lap'?1:n
  mix[key]=Math.min(1,mix[key]*hour[k]*sky[k])
 })
 mix.summer*=.29
 if(id==='coast')mix.tide*=.83
 if(id==='tianshan')mix.grove*=.35
 mix.crickets=(cricket[id]||0)*hour[5]*sky[4]
 mix.rain=sky[5]
 // Broad open air is the main subject in the dunes. In a sheltered
 // valley, leave space for the stream and bamboo instead.
 const exposed=id==='badain'||id==='tianshan'||id==='prairie'
 mix.wind*=exposed?.96:id==='coast'?.43:.36
 return mix
}

// Two slow, band-limited gusts with moving resonances. No direct white
// signal reaches the output. Avoid a constant hiss behind the recordings.
function breeze(ctx){
 const random=randomStream(2419),rate=ctx.sampleRate
 const b=ctx.createBuffer(2,rate*16,rate)
 const alpha=f=>1-Math.exp(-6.283185*f/rate)
 const a=alpha(330),c=alpha(67),cut=alpha(430)
 for(let ch=0;ch<2;ch++){
  const data=b.getChannelData(ch)
  let low=0,mid=0,roof=0,wind=0,speed=0
  for(let i=0;i<data.length;i++){
   const t=i/rate,noise=random()*2-1
   const gust=.54+.19*Math.sin(1.11*t+.12*ch)+.14*Math.sin(2.39*t+.42)+.09*Math.cos(t*3.72+.16*ch)
   mid+=a*(noise-mid)
   low+=c*(mid-low)
   roof+=cut*(mid-low-roof)
   const freq=6.283185*(166+91*gust+13*ch)/rate
   speed+=freq*(roof-wind-.38*speed)
   wind+=speed*freq
   data[i]=(.59*roof+.39*wind)*gust*Math.min(1,i/(rate*.13),(data.length-i)/(rate*.13))
  }
 }
 return b
}

// Small groups answer each other in the reed bed. They are absent on
// the open sea, in the alpine zone and in the desert.
function crickets(ctx){
 const random=randomStream(1207),rate=ctx.sampleRate
 const b=ctx.createBuffer(2,rate*17,rate)
 for(let c=0;c<2;c++){
  const data=b.getChannelData(c)
  for(let t=.13+c*.32;t<16.2;t+=.54+1.1*random()){
   const pitch=3060+820*random(),count=3+(random()*3|0),dt=.038+.018*random()
   for(let q=0;q<count;q++){
    const start=Math.floor((t+dt*q)*rate),amp=.053+.036*random()
    for(let j=0;j<rate*.027;j++){
     const age=j/rate
     const phase=6.283185*age*(pitch+age*1350+q*11)
     data[start+j]+=amp*Math.sin(Math.PI*age/.027)**2*(Math.sin(phase)+.28*Math.sin(phase*.92))
    }
   }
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
  let air=0,low=0,tap=0,ring=0,v=0,f=.1
  const decay=Math.exp(-130/rate)
  for(let i=0;i<data.length;i++){
   const white=random()*2-1
   air+=(1-Math.exp(-10400/rate))*(white-air)
   low+=.043*(air-low)
   tap*=decay
   if(random()<33/rate){
    tap+=.195*random()**2
    f=Math.min(1,6.283185*(390+1290*random())/rate)
    v+=tap*.54
   }
   v-=f*ring+v*.021;ring+=f*v
   data[i]=((air-low)*(.099+tap)+.216*low+.79*ring)*Math.min(1,i/620,(data.length-i)/620)
  }
 }
 return b
}

export function natureBed(ctx,output,decode){
 const channels={},pending=new Set()
 let mix,activeRoute,last=-Infinity,weather='clear',light='day'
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
  mix=natureMix(route,t,weather,light)
  mix.wind*=1+.069*Math.sin(t*.56)+.097*Math.sin(t*.213-.9)
  for(const [key,level] of Object.entries(channels)){
   level.gain.setTargetAtTime(mix[key],ctx.currentTime,jumped?.22:.42)
  }
 }
 function select(route,t,condition='clear',moment='day'){
  weather=condition
  light=moment
  if(!channels.crickets&&cricket[route]&&light!=='day')start('crickets',crickets(ctx))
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
