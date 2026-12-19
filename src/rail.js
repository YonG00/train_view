import {randomStream} from './random.js'

// Render once at a fixed rate. Web Audio clocks the wheels even when a
// detailed landscape slows down the render thread.
const hz=24000
const cycle=1.08

// Resonant bands turn pressure changes into a dull body vibration or
// the longer metallic tail of the rail, depending on the damping.
function resonance(frequency,damping){
 const f=2*Math.sin(Math.PI*frequency/hz)
 let velocity=0,position=0
 return input=>{
  velocity+=f*(input-position-damping*velocity)
  position+=f*velocity
  return position
 }
}

function contact(random){
 const samples=new Float32Array(hz*.46)
 const pitch=.95+.1*random()
 const floor=resonance(82*pitch,.31),frame=resonance(173*pitch,.23)
 const wheel=resonance(483*pitch,.078),steel=resonance(920*pitch,.032)
 const rattle=resonance(1570*pitch,.027)
 const slack=.028+.024*random()
 let body=0,bright=0
 for(let i=0;i<samples.length;i++){
  const t=i/hz
  bright+=.51*(2*random()-1-bright)
  body+=.14*(bright-body)
  const strike=Math.min(1,t*850)*Math.exp(-96*t)
  const knock=(.43*body+.29*bright)*strike
  const ring=.077*wheel(knock)+.037*steel(knock)
  const shake=.016*rattle((bright-body)*Math.exp(-40*Math.abs(t-slack)))
  const shock=body*Math.min(1,t*210)*Math.exp(-14*t)
  samples[i]=.85*knock+ring+shake+.56*floor(shock)+.36*frame(shock)+.36*shock
 }
 return samples
}

function joints(ctx){
 const buffer=ctx.createBuffer(2,Math.round(hz*cycle*12),hz)
 const random=randomStream(3605)
 // Each bogie has two axles. The next coach answers more quietly across
 // the coupling. Keep both channels on the same timeline.
 const hits=[]
 for(let k=0;k<12;k++){
  const start=(k+.12)*cycle+.014*random()
  const strength=.78+.37*random()
  for(const [offset,level] of [[0,.85],[.117,1],[.339,.71],[.456,.85],[.684,.33],[.801,.28]]){
   hits.push({
    at:Math.round(hz*(start+offset+.005*random())),
    level:level*strength*(.89+.22*random()),variant:Math.floor(8*random())
   })
  }
 }
 for(let c=0;c<2;c++){
  const wave=buffer.getChannelData(c)
  const contacts=Array.from({length:8},()=>contact(random))
  for(const {at,level,variant} of hits){
   const offset=at+c*12
   const samples=contacts[variant]
   for(let i=0;i<samples.length;i++){
    const value=level*samples[i]
    const j=(offset+i)%wave.length
    wave[j]+=value
    wave[(j+293+c*36)%wave.length]+=.29*value
    wave[(j+709-c*51)%wave.length]+=.17*value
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
  const shell=resonance(57,.18),axle=resonance(122,.13),rail=resonance(327,.07)
  const flange=resonance(705,.025)
  let air=0,body=0,bass=0,sub=0
  for(let i=0;i<wave.length;i++){
   const t=i/hz
   air+=.36*(2*random()-1-air)
   body+=.085*(air-body)
   bass+=.023*(body-bass)
   sub+=.008*(bass-sub)
   const rumble=.46*(bass-sub)+.088*(body-bass)+.019*(air-body)
   const drone=.30*shell(bass)+.11*axle(body)+.038*rail(body)
   const friction=flange(air)*(.002+.0016*Math.sin(t*2.6)+.0011*Math.sin(t*8.4))
   const hum=.019*Math.sin(2*Math.PI*t*66+.33*Math.sin(t*6.2))
   const sway=1+.09*Math.sin(t*4.1+c)+.055*Math.cos(t*6.7)
   wave[i]=((rumble+drone+friction)*sway+hum)*Math.min(1,i/360,(wave.length-i-1)/360)
  }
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
