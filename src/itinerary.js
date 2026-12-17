import {nextLight} from './climate.js?v=li11'
import {journeys} from './stations.js?v=taiga13'
import {routeWeather,weatherMenu} from './local-weather.js'

const routes=Object.keys(journeys)
export function nextPass(mode,id,light,weather,history){
 const fixed=mode!=='auto'&&mode!=='infinite'
 const scene=fixed?id:routes[(routes.indexOf(id)+1)%routes.length]
 const last=history.get(scene)
 const options=Object.keys(weatherMenu(scene))
 const sky=!fixed&&last?options[(options.indexOf(last)+1)%options.length]:routeWeather(scene,weather)
 return {scene,weather:sky,light:nextLight(light)}
}
