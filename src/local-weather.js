import {climate} from './climate.js?v=pass16'

export function journeyClimate(){
 const air=climate()
 for(const name of ['snowfall','aurora','golden','dust','prairieCloud','dawnGlow','raisedTrack'])
  air.uniforms[name]={value:0}
 return air
}

// Keys are stable for shared links. The UI, renderer, audio and automatic
// journey planner all consult the same menu for a given landscape.
const common={clear:'晴天',cloud:'阴天',fog:'雾天',rain:'雨天',storm:'雷阵雨'}
const menus={
 east:{...common,sunshower:'阵雨'},
 coast:{...common,seaFog:'海雾'},
 guilin:{...common,drizzle:'烟雨'},
 forest:{clear:'晴天',cloud:'阴天',fog:'雾',snow:'飘雪',blizzard:'风雪'},
 prairie:{...common,clouds:'流云'},
 tianshan:{clear:'晴天',cloud:'阴天',fog:'雾天',snow:'飘雪',blizzard:'风雪'},
 qinghai:{...common,lakeHaze:'湖烟'},
 badain:{clear:'晴天',cloud:'阴天',fog:'雾天',dust:'风沙',sandstorm:'沙尘暴'}
}
export const weatherMenu=id=>Object.hasOwn(menus,id)?menus[id]:common
export const weatherNames=Object.assign({},...Object.values(menus))
export const auroraAvailable=(id,light,sky)=>id==='forest'&&light==='night'&&sky==='clear'
export function routeWeather(id,sky){
 if(Object.hasOwn(weatherMenu(id),sky))return sky
 if(sky==='storm'||sky==='rain'){
  if(id==='badain')return sky==='storm'?'sandstorm':'dust'
  return sky==='storm'?'blizzard':'snow'
 }
 return 'clear'
}
// Explicit rain/snow separation is important. Sending a blizzard through
// the storm shader would also trigger glass streaks, lightning and thunder.
export function applyWeather(air,id,weather,light,aurora=true){
 const key=routeWeather(id,weather)
 const base={snow:'cloud',blizzard:'cloud',sunshower:'rain',drizzle:'rain',
  seaFog:'fog',lakeHaze:'fog',clouds:'clear',sandstorm:'cloud'}
 air.update(light,base[key]||key,id==='coast',id==='tianshan')
 const u=air.uniforms
 u.snowfall.value=key==='blizzard'?2:key==='snow'?1:0
 u.aurora.value=aurora&&auroraAvailable(id,light,key)?1:0
 u.golden.value=id==='tianshan'&&key==='clear'&&(light==='sunrise'||light==='sunset')?1:0
 u.dust.value=key==='sandstorm'?1:key==='dust'?.54:0
 u.prairieCloud.value=key==='clouds'?1:0
 u.dawnGlow.value=id==='forest'&&light==='sunrise'&&key==='clear'?1:0
 if(id==='forest'&&light==='day'){
  u.sunDir.value.set(.535,.171,-Math.sqrt(1-.535**2-.171**2))
 }
 const presets={
  snow:[.81,.00158],blizzard:[1,.0073],sunshower:[.37,.00042,.251],
  drizzle:[.87,.00213,.23],seaFog:[.72,.00169],lakeHaze:[.31,.00102],
  dust:[.34,.00095],sandstorm:[.91,.00425],clouds:[.16,.000067]
 }
 if(presets[key]){
  const [cloud,mist,rain=0]=presets[key]
  u.overcast.value=cloud;u.mist.value=mist;u.rain.value=rain
 }
 if(u.dust.value&&light!=='night')u.skyTint.value.set(.855,.666,.454)
}
