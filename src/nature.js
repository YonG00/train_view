import {randomStream} from './random.js'
import {journeys} from './stations.js?v=window17'

// Loop periods exclude the 250 ms of continuation either side of the edit.
// Slightly different speeds keep independent textures from repeating together.
const tracks={tide:[37,.94],stream:[8,.78],grove:[29,.94],summer:[11,.84],lap:[31,.88],
 snow:[37,.94],pine:[39,.87],lark:[33,1],gull:[16,.97]}
const mixes={
 // The rows follow the waypoint order in stations.js. Values are amplitudes.
 //          wind, tide, stream, grove, summer, lap, snow, pine, lark, gull
 east:[
  [.59,     0,      .54,    .46,    .05], // water village
  [.56,     0,      .69,    .24,    .02], // stone bridge
  [.75,     0,      .07,    .69,    .11], // forest
  [.81,     0,      .48,    .12,    .03], // river crossing
  [.79,     0,      .06,    .31,    .22], // paddy fields
  [.58,     0,      .47,    .36,    .13]  // ponds
 ],
 guilin:[
  [.19,0,0,.29,0,.385],[.33,0,0,.44,0,.246],[.16,0,0,.18,0,.49],
  [.14,0,0,.35,0,.29],[.23,0,0,.24,0,.35]
 ],
 forest:[
  [.23,0,0,0,0,0,.19,.21],[.16,0,.21,0,0,0,.082,.15],
  [.19,0,0,0,0,0,.077,.197],[.23,0,0,0,0,0,.14,.36],
  [.21,0,0,0,0,0,.221,.116],[.127,0,0,0,0,0,.091,.123],
  [.225,0,0,0,0,0,.171,.246]
 ],
 prairie:[
  [.58,0,0,0,0,0,0,0,.24],[.67,0,0,0,0,0,0,0,.39],
  [.49,0,0,0,0,0,0,0,.28],[.76,0,0,0,0,0,0,0,.19]
 ],
 tianshan:[
  [.27,0,0,0,0,0,.51],[.23,0,0,0,0,0,.36],[.16,0,0,0,0,0,.31],
  [.19,0,0,0,0,0,.30],[.39,0,0,0,0,0,.67],[.53,0,0,0,0,0,.33],
  [.34,0,0,0,0,0,.57]
 ],
 qinghai:[
  [.32,0,0,0,0,.46,0,0,0,.14],[.35,0,0,0,0,.69],
  [.41,0,0,0,0,.53,0,0,0,.18],[.47,0,0,0,0,.35]
 ],
 badain:[
  [.68],[.43,0,0,0,0,.13],[.83],[.51,0,0,0,0,.14],[.61]
 ],
 coast:[
  [.51,.76,0,0,0,.13,0,0,0,.24], // rocky point
  [.82,.48,0,0,0,.09,0,0,0,.08], // windy ridge
  [.69,.64],                     // open sea
  [.57,.52,0,0,0,.33,0,0,0,.29], // sheltered harbour
  [.43,.80,0,0,0,.18,0,0,0,.14]  // beach
 ]
}
const names=['wind',...Object.keys(tracks)]
const hours={
 // wind, wave, river, daylight forest, cicadas, crickets
 sunrise:[.57,.76,.9,1.41,.04,.045],
 day:    [1,1,1,1,1,0],
 sunset: [.68,.86,.91,.41,.39,.87],
 night:  [.32,.58,.72,0,0,1]
}
const outside={
 clear:[1,1,1,1,1,0],cloud:[.87,1.08,.98,.69,.65,0],snow:[.78,.68,.74,0,0,0],
 fog:[.38,.64,.8,.48,.24,0],rain:[1.18,1.08,1.05,.16,.025,.49],
 storm:[1.44,1.22,1.13,0,0,.91],blizzard:[1.37,.55,.42,0,0,0],
 sunshower:[.81,1,.99,.46,.29,.267],drizzle:[.64,.84,.94,.34,.11,.225],
 seaFog:[.59,.83,.62,.09,.19,0],lakeHaze:[.69,.711,.91,.54,.32,0],
 clouds:[1.21,.93,.75,.79,.77,0],dust:[1.36,.6,.4,0,0,0],sandstorm:[1.82,.29,.24,0,0,0]
}
const cricket={east:.38,guilin:.24,prairie:.26}
// Distance in seconds to the closest bend, rookery or patch of reeds.
function proximity(t,centres,radius){
 const r=Math.min(...centres.map(x=>Math.abs(x-t)))/radius
 return r>=1?0:(1-r*r)**2
}
const factors={wind:0,tide:1,stream:2,grove:3,summer:4,lap:1,snow:0,pine:0,lark:3,gull:3}
const dunes=[1420/47,5160/47]
const gulls=[3.5,109]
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
 names.forEach(key=>{
  const k=factors[key]
  mix[key]=Math.min(1,mix[key]*hour[k]*sky[k])
 })
 mix.summer*=.6
 if(id==='coast'){
  // Close wash on stones survives the lull in offshore breakers at night.
  mix.tide*=.83
  mix.lap*=light==='night'?1.5:light==='sunset'?1.08:.7
 }
 // Gate distant calls at the two overflights, and fade the lark between
 // phrases. The ice stream stays frozen even when the time changes.
 mix.gull*=id==='coast'?proximity(time,[3,18,99,116,148],10):proximity(time,gulls,5.9)
 mix.lark*=.32+.68*(.5+.5*Math.sin(.49*time+.57*Math.sin(.23*time)))**2
 mix.sand=0
 if(id==='badain'){
  const pond=proximity(time,dunes,8.4)
  mix.lap*=pond
  mix.sand=mix.wind*(1-.84*pond)*(.16+.18*(.5+.5*Math.sin(.44*time))**2)
  if(weather==='rain'||weather==='storm')mix.sand=0
  if(weather==='dust'||weather==='sandstorm')mix.sand+=weather==='dust'?.21:.56
 }
 if(id==='forest'){
  mix.stream*=proximity(time,[33,42],10.5)
  mix.pine*=.69+.14*Math.sin(.47*time)
  if(weather==='snow')mix.pine*=.5
  mix.snow*=.84+.117*Math.cos(.255*time)
 }
 if(id==='guilin')mix.lap*=.79+.19*Math.cos(.34*time)
 if(id==='tianshan'){
  mix.snow*=.81+.12*Math.cos(.233*time)
  if(weather==='snow')mix.snow*=.68
 }
 // Snowfall is close and intermittent. Windblown snow has a deeper,
 // stronger gust from the ridge; in calm weather the flakes are silent.
 mix.flakes=weather==='snow'?.57:weather==='blizzard'?.84:0
 if(weather==='blizzard'){
  const gust=.5+.5*Math.sin(time*.76+.73*Math.sin(time*.46))
  mix.snow=Math.min(.99,mix.snow+.34+.29*gust)
  mix.wind=Math.min(1,mix.wind+.29*gust)
 }
 if(id==='forest')mix.pine*=light==='night'?.62:light==='sunrise'?1.38:1
 mix.crickets=(cricket[id]||0)*hour[5]*sky[4]
 mix.rain=sky[5]
 if(weather==='sunshower')mix.rain*=.66+.31*Math.sin(time*.51+.83*Math.sin(.12*time))
 if(weather==='drizzle')mix.rain*=.78
 if(mix.rain){
  mix.rain*=light==='night'?.89:light==='sunrise'?.95:1
  mix.wind*=.79
 }
 // Broad open air is the main subject in the dunes. In a sheltered
 // valley, leave space for the stream and bamboo instead.
 const exposed=id==='badain'||id==='tianshan'||id==='prairie'
 mix.wind*=exposed?.89:id==='coast'?.43:.36
 return mix
}

// Use the same gains as playback for the label visible on the sound menu.
export function soundDetail(route,t,weather,light){
 const m=natureMix(route,t,weather,light)
 const wind={coast:'海风',east:'田野风',tianshan:'雪岭风',qinghai:'湖风',badain:'沙丘风',
  forest:'松涛',prairie:'草原风',guilin:'竹林风'}
 const sounds=[wind[route]||'风声']
 if(m.flakes)sounds.push(weather==='snow'?'落雪':'风雪')
 else if(m.rain)sounds.push(({storm:'雷雨',sunshower:'阵雨',drizzle:'细雨'})[weather]||'雨声')
 else if(m.lark>.04)sounds.push('云雀')
 else if(m.gull>.026)sounds.push('水鸟')
 else if(m.grove>.074)sounds.push('林鸟')
 else if(m.crickets>.06||m.summer>.043)sounds.push('虫鸣')
 if(m.tide>.1)sounds.push(light==='night'?'夜潮':'潮声')
 else if(m.lap>.024)sounds.push(route==='guilin'?'江水':route==='badain'?'海子水声':'湖浪')
 else if(m.stream>.07)sounds.push('溪流')
 else if(m.sand>.05)sounds.push('流沙')
 return sounds.join(' · ')
}

// Sparse grains driven by short gusts. Filter each transient individually,
// leaving gaps, instead of adding a continuous white noise layer.
function driftingSand(ctx){
 const rand=randomStream(7365),rate=ctx.sampleRate
 const b=ctx.createBuffer(2,rate*19,rate)
 for(let ch=0;ch<2;ch++){
  const data=b.getChannelData(ch)
  let grain=0,muffled=0
  for(let j=0;j<data.length;j++){
   const t=j/rate
   const gust=(.48+.29*Math.sin(2.1*t)+.2*Math.cos(3.31*t+.2*ch))**2
   grain*=Math.exp(-1840/rate)
   if(rand()<(200+2500*gust)/rate)grain+=.18*(rand()-.5)
   muffled+=Math.min(1,8300/rate)*(grain-muffled)
   data[j]=(grain-muffled*.76)*(.42+1.5*gust)*Math.min(1,j/(rate*.2),(data.length-j)/(rate*.2))
  }
 }
 return b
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

// Short grains of dry snow brushing a surface, clustered by gust. Use
// independent, gently panned transients instead of a second wind loop.
function flurries(ctx){
 const rng=randomStream(1397),rate=ctx.sampleRate
 const b=ctx.createBuffer(2,rate*13,rate)
 for(let c=0;c<2;c++){
  const data=b.getChannelData(c)
  for(let t=.11;t<12.92;t+=.002+rng()*.024){
   const gust=.57+.26*Math.sin(2.11*t)+.17*Math.cos(.74*t+c*.32)
   const amp=(.014+.143*rng()**3)*gust
   const start=Math.floor(t*rate),life=.004+.018*rng()
   const a=1-Math.exp(-13500/rate)
   let dry=0,warm=0
   for(let j=0;j<life*rate;j++){
    dry+=a*(2*rng()-1-dry)
    warm+=.12*(dry-warm)
    data[start+j]+=amp*(dry-warm)*Math.sin(Math.PI*j/(life*rate))**2
   }
  }
 }
 return b
}

// Colour the moving air, water and precipitation independently. This also
// keeps the calls and insects intelligible over softer evening backgrounds.
export function ambienceTone(weather,light){
 const evening=light==='night'?.52:light==='sunset'?.75:light==='sunrise'?.86:1
 const cover=({fog:.46,seaFog:.42,lakeHaze:.6,cloud:.82,snow:.48,blizzard:.73,
  drizzle:.71,storm:.78,sandstorm:.62})[weather]||1
 const rain=({sunshower:7900,drizzle:4300,rain:6100,storm:5300})[weather]||6200
 return {water:8700*evening*cover,air:7200*evening*cover,rain:rain*(.7+.3*evening)}
}

// The mountain nights and snow fields can be much quieter than the surf.
// Set a gentle trim from layer gains, never from instantaneous samples:
// waves and individual calls retain their dynamics without a pumping gate.
export function balance(mix){
 let power=0
 for(const [key,value] of Object.entries(mix)){
  const weight=key==='flakes'?.21:key==='crickets'?.25:key==='wind'?.74:1
  power+=(weight*value)**2
 }
 const gain=1+3.7/(1+power/.039)
 for(const key of Object.keys(mix))mix[key]=Math.min(1,mix[key]*gain)
 return mix
}

export function natureBed(ctx,output,decode){
 const channels={},pending=new Set(),buses={}
 const groups={tide:'water',lap:'water',stream:'water',pine:'air',snow:'air',sand:'air',rain:'rain'}
 let lastTone
 function color(condition,moment){
  const preset=condition+'-'+moment
  if(lastTone===preset)return
  lastTone=preset
  for(const [name,hz] of Object.entries(ambienceTone(condition,moment))){
   if(!buses[name]){
    const filter=buses[name]=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.connect(output)
   }
   buses[name].frequency.setTargetAtTime(Math.min(.45*ctx.sampleRate,hz),ctx.currentTime,.29)
  }
 }
 let mix,activeRoute,last=-Infinity,weather='clear',light='day'
 function start(key,buffer){
  const level=channels[key]=ctx.createGain()
  level.gain.value=0
  level.connect(buses[groups[key]]||output)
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
  balance(mix)
  for(const [key,level] of Object.entries(channels)){
   level.gain.setTargetAtTime(mix[key],ctx.currentTime,jumped?.22:.42)
  }
 }
 function select(route,t,condition='clear',moment='day'){
  weather=condition
  light=moment
  const id=Object.hasOwn(mixes,route)?route:'east'
  color(weather,light)
  move(id,t,true)
  // A direct weather link must sound the same as arriving via a different
  // condition. Start exactly the layers requested by the current mix.
  if(!channels.sand&&id==='badain')start('sand',driftingSand(ctx))
  if(!channels.crickets&&cricket[id]&&light!=='day')start('crickets',crickets(ctx))
  if(!channels.rain&&mix.rain>0)start('rain',rainfall(ctx))
  if(!channels.flakes&&mix.flakes>0)start('flakes',flurries(ctx))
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
