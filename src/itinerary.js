import {nextLight} from './climate.js?v=li11'
import {journeys} from './stations.js?v=snow12'

const routes=Object.keys(journeys)
const skies=['clear','cloud','rain','fog','storm']

// A plan is pure. Commit the new weather only once its route actually loads.
export function nextPass(mode,id,light,weather,history){
 const fixed=mode!=='auto'&&mode!=='infinite'
 const scene=fixed?id:routes[(routes.indexOf(id)+1)%routes.length]
 const last=history.get(scene)
 const sky=!fixed&&last?skies[(skies.indexOf(last)+1)%skies.length]:weather
 return {scene,weather:sky,light:nextLight(light)}
}
