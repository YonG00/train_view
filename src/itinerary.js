import {nextLight} from './climate.js?v=pass16'
import {featured} from './stations.js?v=window17'
import {routeWeather,weatherMenu} from './local-weather.js?v=pass16'

export function nextPass(mode,id,light,weather,history){
 const fixed=mode!=='auto'&&mode!=='infinite'
 const scene=fixed?id:featured[(featured.indexOf(id)+1)%featured.length]
 const last=history.get(scene)
 const options=Object.keys(weatherMenu(scene))
 const sky=!fixed&&last?options[(options.indexOf(last)+1)%options.length]:routeWeather(scene,weather)
 return {scene,weather:sky,light:nextLight(light)}
}

export const speeds=[.25,.5,.75,1,1.5,2]
export const speedFor=value=>speeds.includes(Number(value))?Number(value):1
export const rideFor=value=>['ground','free'].includes(value)?value:'high'
export function surprise(scene,random=Math.random){
 const choices=featured.filter(id=>id!==scene)
 return choices[Math.floor(random()*choices.length)]
}
export function nextWeather(scene,current){
 const names=Object.keys(weatherMenu(scene))
 return names[(names.indexOf(current)+1)%names.length]
}
