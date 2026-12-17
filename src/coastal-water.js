import {aerial} from './climate.js?v=pass16'
import {visibilityCode} from './horizon.js?v=range8'
import {ripples} from './ripples.js'
import {surfCode} from './swell.js?v=pass16'

// Weather and the sun use the same clock and horizon as the sky. Filter
// the short wind waves separately from the long swell on the real mesh.
export const seaLight=coastLine=>aerial+visibilityCode+ripples+coastLine+surfCode+`
 varying vec3 P,swellData;
 uniform float clock;
 uniform sampler2D grain,mirror;
 uniform vec2 screen;
 uniform vec3 shoal,deep;
 float bandNoise(vec2 p){
  vec2 pixel=fwidth(p);
  float lod=log2(max(1.,.65*length(pixel)));
  return textureLod(grain,p/256.,lod).r-.5;
 }
 float capillary(float phase){
  float spread=min(fwidth(phase),8.);
  return sin(phase)*exp(-.113*spread*spread);
 }
 vec3 reflectedLight(vec2 slope,vec3 ray,float rough){
  vec2 uv=vec2(gl_FragCoord.x/screen.x,1.-gl_FragCoord.y/screen.y);
  vec2 shift=vec2(.115,.29)*slope*smoothstep(.006,.135,-ray.y);
  vec2 texel=1./vec2(textureSize(mirror,0));
  uv=clamp(uv+shift,texel,1.-texel);
  vec2 delta=texel*vec2(.74,1.31)+rough*vec2(.0006,.0038);
  vec3 c=.324*texture2D(mirror,uv).rgb;
  c+=.207*(texture2D(mirror,uv+delta).rgb+texture2D(mirror,uv-delta).rgb);
  delta*=vec2(-1.38,2.27);
  c+=.131*(texture2D(mirror,uv+delta).rgb+texture2D(mirror,uv-delta).rgb);
  return c;
 }
 float breaker(float angle,float froth,float width){
  float front=1.-cos(angle-1.571);
  float AA=min(1.,fwidth(angle));
  float lip=1.-smoothstep(.0,width+AA*.13,front);
  float back=max(.0,sin(angle-1.57));
  float suds=smoothstep(.05,.49,froth+.29*back-.122*front);
  return clamp(lip*(.76+.83*froth)+back*suds*.86,0.,1.);
 }
 void main(){
  vec3 ray=normalize(P-cameraPosition);
  float dist=distance(P,cameraPosition),t=clock;
  vec2 q=P.xz;
  float depth=-q.y-shore(q.x);
  float dx=(shore(q.x+1.)-shore(q.x-1.))*.5;
  float beach=depth*inversesqrt(1.+dx*dx);
  vec2 breakerPhase=breakers(q.x,depth,t);
  float harbour=smoothstep(4430.,4980.,q.x)*(1.-smoothstep(5790.,6260.,q.x));
  float sand=smoothstep(6320.,6700.,q.x);
  float scale=length(fwidth(q));
  mat2 rot=mat2(.902,.432,-.432,.902);
  vec2 v=rot*q;
  float wind=bandNoise(v*.009+t*.018)+.56*bandNoise(q*.026);
  float cell=bandNoise(v*vec2(.052,.117)+t*vec2(.073,-.132));
  float chop=bandNoise((v+.47*cell)*vec2(.24,.82)-t*vec2(.14,.86));
  float drift=bandNoise(q*vec2(.42,1.19)-t*vec2(-.49,.749)+2.86*chop);
  float detail=bandNoise(v*vec2(1.22,2.69)-t*vec2(.31,1.51)+.57*drift);
  float r=capillary(dot(q,vec2(.63,3.64))+.36*t+3.76*chop+1.2*cell);
  float s=capillary(dot(q,vec2(-1.6,7.19))-1.78*t+4.97*drift);
  float gust=clamp(.88+.49*wind+.17*cell,.52,1.17);
  float exposure=(1.-.48*harbour)*(.95+.71*rain)*gust;
  float smoothWater=1.-smoothstep(58.,870.,dist);
  vec2 windSlope=vec2(.104*chop-.077*drift+.036*detail+.011*s,
                         .091*cell+.101*chop+.089*drift+.086*detail+.019*r+.012*s);
  vec4 impacts=waterRain(q,t,detail);
  // Filter geometric slopes independently from the sub-pixel wavelets.
  float resolved=1.-smoothstep(142.,686.,dist);
  vec2 slope=exposure*windSlope*(.44+.56*smoothWater)-swellData.xy*(.31+.69*resolved)+.136*impacts.xy;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 reflection=reflectedLight(slope,ray,exposure);
  float incidence=clamp(-dot(n,ray),.0,1.);
  float fresnel=.047+.79*pow(1.-incidence,4.6);

  // A shallow sandy shelf in Qing'ao, greenish sheltered water by the
  // fish pens and a deep blue navigation channel below the crossing.
  float shelf=bandNoise(q*.0039)+.51*bandNoise(v*.0098)+.26*wind;
  float shallows=1.-smoothstep(1.,139.+67.*sand,depth+24.*shelf);
  float shoals=1.-smoothstep(55.,397.,depth+75.*shelf);
  float clarity=(1.-overcast*.78)*(1.-rain*.59);
  float channel=smoothstep(2580.,3320.,q.x)*(1.-smoothstep(4090.,4780.,q.x));
  // Silty shallows carry a muted olive tint near the beach. Grazing
  // rays see the sky through the reflected wave facets further out.
  vec3 coastal=mix(shoal,vec3(.211,.424,.423),clarity);
  coastal=mix(coastal,vec3(.234,.481,.475),.68*sand*clarity);
  vec3 pelagic=mix(deep,vec3(.115,.253,.355),clarity);
  vec3 body=mix(pelagic,coastal,shoals*(.79-.36*channel));
  body=mix(body,vec3(.237,.364,.342),.61*harbour*clarity);
  body+=clarity*vec3(.074,.081,.048)*shallows;
  body+=vec3(.036,.044,.036)*shelf*mix(.37,1.,clarity);
  body=mix(body,vec3(.47,.54,.478),.81*clarity*(1.-smoothstep(.1,39.,depth+9.*cell+3.*wind)));
  float breakerZone=1.-smoothstep(4.,48.+12.*sand,abs(beach));
  float crest=swellData.z/(1.+1.42*rain)+.17*chop+.088*detail;
  float face=smoothstep(-.3,.67,crest)*(1.-.68*harbour)*(.42+.58*resolved);
  float turn=clamp(.38+.62*dot(normalize(ray.xz),normalize(sunDir.xz)),0.,1.);
  vec3 light=vec3(.011,.039,.037)*face*(.32+turn+breakerZone);
  body+=light*(.48+.52*clarity);
  body*=.976+.48*slope.y+.071*cell+.093*wind+.046*r+.19*drift+.082*slope.x;
  body*=1.-.092*clarity*smoothstep(-.32,.38,wind+.58*bandNoise(q*.0017+clock*.004));
  // Low-angle amber light attenuates the blue transmitted through the shelf.
  float lowSun=twilight*clarity;
  body*=mix(vec3(1.),vec3(.97,.731,.692),.76*lowSun);
  float weight=clamp(.091+.57*fresnel+.036*wind,.06,.63)*(1.-.41*rain);
  vec3 sea=mix(body,reflection,weight+.074*lowSun);
  float facets=bandNoise(q*vec2(.95,1.65)+t*vec2(.26,-.93)+.48*chop);
  sea+=(.043*facets+.022*s)*smoothWater;
  float horizon=smoothstep(290.,2820.,dist);
  vec3 offshore=mix(pelagic,skyTint,.291);
  sea=mix(sea,offshore,horizon*.82);
  // Only the final few metres of a crest turn opaque. The foamy wake
  // traps sky light, picking up blue-grey in the shadow under the lip.
  float shadowEdge=breakerZone*smoothstep(.4,.96,cos(breakerPhase.x+.26*cell));
  sea*=1.-.084*shadowEdge;
  // A thin foam lip moves with the displaced crest. Subsequent rolling
  // water leaves scattered lace behind it instead of a continuous line.
  float froth=.61*chop+.46*detail+.43*drift+.13*cell+.076*s;
  float white=breaker(breakerPhase.x+.59*cell+.51*chop,froth,.156);
  float trailing=breaker(breakerPhase.y+.73*cell+.4*drift,froth,.115);
  float beachFoam=breakerZone*(.91*white+.69*trailing)*(.94+.28*wind+.38*rain);
  float line=abs(beach+1.16*swellData.z+.86*chop);
  float swash=1.-smoothstep(.16,2.62+.5*cell,line);
  float lace=bandNoise((q+vec2(2.*cell,1.87*chop))*vec2(.28,.59)+vec2(.03,.18)*t);
  float runup=sin(.519*depth+1.89*t+.097*q.x+.83*cell);
  beachFoam+=swash*(.48+.26*froth+.21*runup+.44*lace);
  beachFoam+=breakerZone*smoothstep(.163,.73,froth+.16*crest)*.62;
  float threshold=.553-.192*rain;
  float spray=smoothstep(threshold,threshold+.235,crest+.14*wind+.16*chop)*smoothstep(-.31,.43,froth);
  spray*=(1.-.78*harbour)*(.83+.47*rain);
  vec2 reef=vec2(q.x,-q.y)-vec2(238.,215.);
  float shoalEdge=length(vec2(reef.x/85.,reef.y/105.+.13*sin(4.*reef.x/85.)));
  float wash=1.-smoothstep(.011,.142,abs(shoalEdge-1.+.058*cell));
  sea*=1.-.32*wash;
  float foam=clamp(beachFoam+spray+.82*wash*smoothstep(-.37,.52,froth+.26*crest),0.,1.);
  vec3 bubbles=mix(vec3(.603,.664,.672),vec3(.965,.963,.943),clamp(.35+.65*foam+.37*froth,0.,1.));
  float aeration=clamp(.16+.67*foam+.39*lace+.44*facets,.0,1.);
  bubbles*=.836+.214*aeration;
  sea=mix(sea,bubbles,smoothstep(.034,.96,foam)*.84+.16*foam);
  float y=21.+19.*exp(-pow(abs(q.x-3610.)*.00291,2.));
  float distBridge=abs(-q.y+.99*y-356.-.00024*(q.x+.76*y-3660.)*(q.x+.76*y-3660.));
  sea*=1.-.23*(1.-smoothstep(4.,14.,distBridge))*(1.-smoothstep(1015.,1130.,abs(q.x-3585.)));

  // Broaden the sun as short waves fall below the pixel footprint. Keep
  // specular energy bounded, especially against bright sand and surf.
  vec3 c=outdoor(sea,dist);
  vec3 pigment=sea-vec3(dot(sea,vec3(.24,.66,.1)));
  c+=pigment*.17*overcast*(1.-night)*exp(-dist*mist)*(1.-.61*rain);
  float dawn=twilight*(1.-dusk);
  float az=max(.0,dot(normalize(ray.xz),normalize(sunDir.xz)));
  float align=max(0.,dot(reflect(ray,n),sunDir));
  float sunHeight=smoothstep(-.014,.037,sunDir.y);
  float lit=twilight>0.?directLight(q):1.;
  float shine=lit*pow(1.-overcast,2.)*(1.-night)*(1.-.79*foam)*exp(-dist*.000486);
  float roughness=clamp(.43*exposure+.34*smoothstep(.53,8.,scale),0.,1.);
  float glint=pow(align,mix(1188.,164.,roughness))*(.71+.82*detail+.36*r+.63*facets);
  float halo=pow(az,68.)*(.064+.10*dawn)*(.76+.24*face);
  float path=shine*sunHeight*(.65*glint+.158*pow(align,49.)+halo);
  vec3 gold=mix(vec3(1.08,.984,.828),vec3(1.18,.668,.326),twilight);
  gold=mix(gold,vec3(1.25,.438,.157),dawn*(1.-morning));
  c+=gold*path;
  // The moon follows the night sky's actual direction. Taller waves
  // break up the path, haze and cloud progressively extinguish it.
  float moon=night*exp(-dist*(mist+.00061))*pow(1.-overcast,3.);
  c+=vec3(.488,.714,.98)*moon*(.259*glint+.057*pow(align,48.)+.023*pow(az,55.));
  c+=vec3(.133,.065,.058)*twilight*turn*pow(1.-overcast,2.)*(.4+.6*horizon)*(.49+.51*morning);
  vec3 excess=max(vec3(0.),c-.804);
  c=c-excess+excess/(1.+excess*3.94);
  c=mix(c,skyTint,smoothstep(1700.,12800.,dist)*.91);
  gl_FragColor=vec4(wetSurface(c,impacts,dist),1.);
 }`
