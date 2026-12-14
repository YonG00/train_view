import {nextLight} from './climate.js?v=range8'
import {journeys} from './stations.js?v=range8'

const routes=Object.keys(journeys)
const skies=['clear','cloud','rain','fog','storm']
export const modes={fixed:'固定观景',infinite:'无限穿越'}

// A plan is pure. Commit the new weather only once its route actually loads.
export function nextPass(mode,id,light,weather,history){
 const fixed=mode!=='infinite'
 const scene=fixed?id:routes[(routes.indexOf(id)+1)%routes.length]
 const last=history.get(scene)
 const sky=!fixed&&last?skies[(skies.indexOf(last)+1)%skies.length]:weather
 return {scene,weather:sky,light:nextLight(light)}
}
