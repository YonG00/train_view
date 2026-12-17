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
