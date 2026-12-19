import {randomStream} from './random.js'

const hz=12000
const cycle=1.233
// Seconds, relative pressure, axle. Two close pairs carry the beat,
// followed by the more distant bogie and quieter coupling noises.
const pattern=[
 [0,.94,0],[.118,1,1],[.22,.18,0],[.29,1,2],[.41,1.02,3],
 [.478,.125,1],[.55,.09,3],[.638,.265,1],[.729,.092,2],[.758,.246,0],
 [.875,.082,0],[.921,.074,0],[1.023,.22,1]
]

// Filter a short pressure pulse into a band of carriage resonances.
// Normalize each band so the axle order controls the accents.
function band(wave,random,freq,width,decay,level){
 const f=2*Math.sin(Math.PI*freq/hz)
 const damping=width/freq
 let speed=0,position=0,energy=0,env=1
 const tail=Math.exp(-1/(decay*hz))
 const samples=new Float32Array(wave.length)
 for(let i=0;i<wave.length;i++){
  speed+=f*(random()*2-1-position-damping*speed)
  position+=f*speed
  const value=position*env*Math.min(1,i/47)
  samples[i]=value
  energy+=value*value
  env*=tail
 }
 const gain=level*Math.sqrt(hz*.1/energy)
 for(let i=0;i<wave.length;i++)wave[i]+=gain*samples[i]
}

// Slightly different resonances for each axle. The second and fourth
// contacts carry more weight and a brief, muffled scrape.
function contact(random,axle){
 const wave=new Float32Array(hz*.32)
 const pitch=.973+.054*random()
 band(wave,random,103*pitch,12,.035,[.001,.013,.012,.021][axle])
 band(wave,random,170*pitch,16,.034,[.018,.010,.019,.012][axle])
 band(wave,random,219*pitch,46,.033,.009)
 band(wave,random,321*pitch,44,[.021,.022,.026,.03][axle],[.014,.015,.014,.019][axle])
 band(wave,random,414*pitch,70,[.018,.021,.021,.029][axle],[.017,.023,.018,.022][axle])
 band(wave,random,524*pitch,115,.016,[.010,.013,.011,.009][axle])
 band(wave,random,696*pitch,91,.014,[.001,.004,.005,.006][axle])
 band(wave,random,1150*pitch,580,.017,[.0003,.001,.002,.003][axle])
 throughFloor(wave)
 band(wave,random,1960,910,.038,[.00011,.00035,.00045,.00055][axle])
 return wave
}

// The floor cuts both sub-bass and the sharp edge of exposed steel.
function throughFloor(wave){
 const highPass=2*Math.sin(Math.PI*101/hz)
 const lowPass=2*Math.sin(Math.PI*1090/hz)
 let floor=0,dv=0,roof=0,speed=0
 for(let i=0;i<wave.length;i++){
  const pressure=wave[i]-floor-1.35*dv
  dv+=highPass*pressure
  floor+=highPass*dv
  speed+=lowPass*(pressure-roof-1.04*speed)
  roof+=lowPass*speed
  wave[i]=roof
 }
}

function joints(ctx){
 const buffer=ctx.createBuffer(2,Math.round(hz*cycle*12),hz)
 const random=randomStream(3605)
 const samples=Array.from({length:16},(_,i)=>contact(random,i%4))
 const brush=new Float32Array(hz*.23)
 band(brush,random,343,139,.14,.018)
 band(brush,random,1200,545,.08,.002)
 band(brush,random,2230,1140,.14,.00105)
 for(let i=0;i<brush.length;i++)brush[i]*=Math.min(1,i/600)*(1-i/brush.length)
 for(let k=0;k<12;k++){
  const start=(k+.13)*cycle+.01*random()+.024*Math.sin(k*2.06)
  const strength=.95+.10*random()
  const lead=Math.round(hz*(start-.064))
  const friction=k%4===1||k%4===2?1:.46
  for(let c=0;c<2;c++){
   const wave=buffer.getChannelData(c)
   for(let i=0;i<brush.length;i++)wave[lead+i]+=brush[i]*friction
  }
  for(const [offset,level,axle] of pattern){
   const at=Math.round(hz*(start+offset+.003*random()))
   const hit=samples[Math.floor(random()*4)*4+axle]
   const gain=level*strength*(.95+.10*random())*2.04
   for(let c=0;c<2;c++){
    const wave=buffer.getChannelData(c)
    for(let i=0;i<hit.length;i++){
     // Wrap late reflections into the next cycle at the loop seam.
     const j=at+i,value=hit[i]*gain
     wave[j%wave.length]+=value
     wave[(j+358+c*36)%wave.length]+=value*.235
     wave[(j+715-c*45)%wave.length]+=value*.135
     wave[(j+1170+c*31)%wave.length]+=value*.091
    }
   }
  }
 }
 return buffer
}

function carriage(ctx){
 const buffer=ctx.createBuffer(2,hz*7,hz)
 const random=randomStream(872)
 for(let c=0;c<2;c++){
  const wave=buffer.getChannelData(c)
  band(wave,random,103,17,60,.073)
  band(wave,random,172,18,60,.061)
  band(wave,random,326,104,60,.075)
  band(wave,random,413,79,60,.053)
  band(wave,random,564,142,60,.036)
  throughFloor(wave)
  band(wave,random,2380,1520,60,.0011)
  for(let i=0;i<wave.length;i++)wave[i]*=Math.min(1,i/180,(wave.length-i-1)/180)
 }
 return buffer
}

export function railBed(ctx,output){
 function loop(buffer){
  const source=ctx.createBufferSource()
  source.buffer=buffer;source.loop=true;source.connect(output);source.start()
  return source.playbackRate
 }
 const wheels=loop(joints(ctx)),rumble=loop(carriage(ctx))
 let previous
 return {
  setSpeed(speed){
   if(previous===speed)return
   // Compress the extremes so slow joints still carry on phone speakers
   // and the carriage resonance stays low at the fastest setting.
   const tempo=speed**.38
   wheels.setTargetAtTime(tempo,ctx.currentTime,.12)
   rumble.setTargetAtTime(.72+.28*tempo,ctx.currentTime,.3)
   previous=speed
  }
 }
}
