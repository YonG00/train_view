import {groundDetail} from './ground-detail.js'
import * as T from './three.module.min.js'
import {aerial} from './climate.js?v=pass16'

// A small, linearly filterable height field lets the sun cast shadows
// across neighbouring ridges. No shadow passes over the full valley.
const dx=25,width=736,rows=624
export function reliefMap(height){
 const bytes=new Uint8Array(width*rows*2)
 for(let j=0;j<rows;j++)for(let i=0;i<width;i++){
  const h=Math.round(Math.max(0,height((i+.5)*dx-5150,7800-(j+.5)*dx))*32)
  const a=2*(i+j*width)
  bytes[a]=h>>8;bytes[a+1]=h&255
 }
 const map=new T.DataTexture(bytes,width,rows,T.RGFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

export const alpineRock=`
 varying vec3 P,N;
 varying float hollow;
 uniform sampler2D grain,relief,shadeMap,topography;
 uniform float clock,golden;
 ${groundDetail}
 float f(vec2 p){return texture2D(grain,p/256.,.04).r-.5;}
 float exposure(vec3 p){
  vec2 uv=(p.xz+vec2(5150.,7800.))/vec2(18400.,15600.);
  vec2 stepUV=sunDir.xz/vec2(18400.,15600.);
  float openSky=1.,stepM=57.;
  for(int i=0;i<8;i++){
   float y=dot(texture2D(topography,uv+stepUV*stepM).rg,vec2(2040.,7.96875));
   float limit=(p.y+4.-y)/stepM+sunDir.y;
   openSky=min(openSky,smoothstep(-.079,.06,limit));
   stepM*=1.74;
  }
  return mix(1.,openSky,1.-smoothstep(.86,1.,max(abs(p.x-4050.)/8500.,abs(p.z)/7300.)));
 }
 void main(){
  vec3 n=normalize(N);
  vec3 eye=P-cameraPosition;
  float d=length(eye);
  vec2 q=P.xz;
  vec2 w=mat2(.929,.37,-.37,.929)*q;
  vec2 face=vec2(P.x+.41*P.z+.23*P.y,P.y+.18*P.z-.21*P.x);
  vec2 r=vec2(.35*q.x-.78*q.y+.27*P.y,.64*q.x+.35*q.y-.91*P.y);
  float field=f(q*.0037)+.57*f(w*.0123);
  vec2 warp=vec2(field,f(w*.0092));
  float loose=f(w*.11)+.47*f(q*.257)+.23*f(w*.85);
  vec3 ledge=texture2D(relief,face*vec2(.00154,.00092)+warp*.017).rgb-.5;
  vec3 shelf=texture2D(relief,r*vec2(.0051,.0029)+.012*warp).rgb-.5;
  vec3 scree=texture2D(relief,(w+vec2(.38,-.52)*P.y)*.0135).rgb-.5;
  float gully=f((face+15.*warp)*vec2(.034,.008))+.48*f(face*vec2(.102,.031));
  float ridge=clamp(.82-n.y+.32*ledge.g+.28*shelf.g+.126*scree.g+.16*gully-.11*hollow,-.9,1.);
  float wall=smoothstep(.005,.215,ridge)*smoothstep(34.,141.,P.y);
  float high=smoothstep(180.,970.,P.y);
  float shear=dot(n,sunDir)+smoothstep(12.,180.,P.y)*
     (.22*ledge.b+.165*shelf.b+.119*gully-.15*hollow);
  float light=exposure(P);
  float sun=smoothstep(-.065,.526-.2*golden,shear)*(.15+.85*light);
  float clouds=.53*f(q*.00153+clock*vec2(.009,.002))+.27*f(q*.0033+clock*.014);
  float shine=sun*(.87+.13*smoothstep(-.22,.12,clouds));
  float shade=clamp(.33+.39*n.y-.32*hollow+.21*field+.12*ledge.r,.06,1.);
  vec3 dark=mix(vec3(.265,.412,.599),vec3(.681,.794,.928),shade);
  dark*=1.-.19*high;
  vec3 bright=mix(vec3(.939,.961,.989),vec3(1.074,1.04,.973),sun);
  float glow=golden*(.47+.53*morning)*smoothstep(173.,715.,P.y);
  bright=mix(bright,vec3(1.46,.96,.513),glow);
  vec3 white=mix(dark,bright,shine);
  white+=.076*ledge.r+.059*shelf.r+.052*scree.r+.017*loose;
  vec3 rock=mix(vec3(.067,.107,.18),vec3(.485,.469,.444),.12+.79*shine+.1*shade);
  rock*=1.+.7*shelf.r+.53*ledge.r+.53*scree.r+.19*gully;
  float strata=.53*P.y+P.x*.221+9.*shelf.r+4.2*scree.r+4.6*field;
  float seamLine=sin(strata)*(1.-smoothstep(.75,2.9,fwidth(strata)));
  float ribs=smoothstep(.02,.51,.56*gully+.51*ledge.g+.237*loose);
  rock*=.94+.14*seamLine+.23*ribs;
  vec3 color=mix(white,rock,wall);

  // Wind-carved drifts, with openings between the crowns down in the valley.
  float valley=1.-smoothstep(28.,198.,P.y);
  float wind=f(w*vec2(.039,.12)+field)+.47*f(q*.16);
  vec3 snow=mix(vec3(.544,.672,.824),vec3(1.,.996,.976),
     clamp(.072+2.16*shear+.21*field+.49*clouds,.0,1.)*(.42+.58*light));
  float dune=f(w*vec2(.023,.073)+warp+.57*wind)+.37*f(q*.116);
  snow+=.065*dune+.047*field+.029*wind+.036*scree.r+.022*loose;
  // Exposed folded strata and fine ledges break up the short gorge.
  float gorge=(1.-smoothstep(248.,880.,abs(q.x-5470.)))*(1.-smoothstep(512.,1086.,-q.y));
  float broken=smoothstep(.104,.436,1.-n.y+.23*field+.21*scree.g+.082*loose);
  float cliff=gorge*smoothstep(17.,50.,P.y)*broken;
  color=mix(color,snow,valley*(1.-.87*cliff));
  vec3 shale=rock*vec3(.91,.93,1.01)+vec3(.091,.118,.148)+.064*loose+.084*seamLine;
  color=mix(color,shale,.93*cliff);
  color*=1.-.18*gorge*(1.-smoothstep(6.,97.,P.y));
  float apron=smoothstep(.05,.27,1.-n.y)*smoothstep(4.,103.,P.y)*(1.-smoothstep(140.,410.,P.y));
  color=mix(color,rock,apron*smoothstep(.18,.64,ribs-.27*ledge.g-.31*hollow)*.73);

  // Transverse, bowed crevasses follow the same moving centre as the bed.
  float z=-P.z;
  float axis=6910.-270.*sin(z*.0024)+.16*z+39.*cos(z*.008);
  float width=173.+213.*smoothstep(190.,1650.,z)+45.*sin(z*.005);
  float u=(P.x-axis)/width+.19*field;
  float tongue=(1.-smoothstep(.54,1.17,abs(u)+.21*field+.14*shelf.g))*smoothstep(300.,693.,z)*
               (1.-smoothstep(1830.,3030.,z));
  vec2 flow=vec2(P.x,z-41.*u*u+61.*field+19.*shelf.r);
  float seam=abs(f(flow*vec2(.021,.098))+.26*f(w*.084));
  float cut=1.-smoothstep(.007,.091+.21*fwidth(seam),seam);
  float flutes=f(vec2(.095*P.x,.014*z))+.42*f(flow*.093);
  vec3 glacier=mix(vec3(.126,.396,.552),vec3(.813,.945,.982),
     clamp(.66+.24*shine+.48*flutes+.46*shelf.r-.28*cut,.0,1.));
  float split=smoothstep(.08,.75,1.-n.y-.11*hollow+.24*field);
  glacier=mix(glacier,vec3(.177,.433,.57)*(.85+.43*shine)+.11*shelf.b,.78*split);
  glacier=mix(glacier,white,.64*smoothstep(.771,1.,n.y-.06*field));
  color=mix(color,glacier,tongue*(.96+.11*ledge.r-.05*wall));
  float stamp=texture2D(shadeMap,vec2((q.x+1070.)/10240.,(q.y+768.)/1536.)).r;
  // A windblown trail leads from each winter camp to the grazing ground.
  float camp=1.-smoothstep(38.,107.,min(abs(P.x-1661.),min(abs(P.x-3410.),abs(P.x-7411.))));
  float path=abs(z-94.-sin(P.x*.031)*9.-sin(P.x*.083)*2.-field*3.);
  float tracks=camp*(1.-smoothstep(1.,3.84,path+2.*loose))*(1.-smoothstep(8.,22.,P.y));
  color=mix(color,vec3(.539,.573,.617)+.129*loose,.27*tracks);
  float rail=1.-smoothstep(2.3,5.7,abs(q.y-(32.-P.y)*.97));
  color=snowDrifts(color,q,d);
  float contact=max(raisedTrack*.72*rail,stamp*(1.-smoothstep(590.,765.,abs(q.y))));
  color*=1.-contact*vec3(.54,.4,.26)*(1.-.67*overcast);

  // Veils of blown snow sit in hollows, keeping the upper ridges crisp.
  vec2 drift=vec2(P.x+.33*P.z-7.1*clock,P.y-.08*P.z);
  float vapor=f(drift*vec2(.00134,.0078))+.47*f(drift*vec2(.0041,.017))+.23*field;
  float veil=smoothstep(-.071,.487,vapor)*(1.-smoothstep(162.,470.,P.y))*
             smoothstep(540.,2150.,d);
  vec3 air=mix(vec3(.55,.707,.878),vec3(.859,.921,.963),smoothstep(2500.,6300.,d));
  float haze=1.-exp(-d*(.000179-.000119*high));
  haze+=.472*veil+.41*smoothstep(3130.,5570.,abs(eye.x))*(1.-high);
  color=mix(color,air,clamp(haze,.0,.9));
  gl_FragColor=vec4(color,1.);
 }`

export const alpineIce=aerial+`
 varying vec3 P;
 varying float depth;
 uniform sampler2D mirror,grain,relief;
 uniform vec2 screen;
 uniform float clock;
 float f(vec2 p){return texture2D(grain,p/256.,.03).r-.5;}
 void main(){
  vec2 p=P.xz;
  float dist=distance(cameraPosition,P);
  float fresnel=pow(clamp(1.+(P.y-cameraPosition.y)/dist,0.,1.),3.);
  vec3 plate=texture2D(relief,p*vec2(.013,.019)).rgb-.5;
  float snow=f(p*.036)+.43*f(p*.108)+.189*f(p*.31);
  float shelf=depth-1.62-1.51*snow-.92*plate.g-.31*f(p*.11);
  float aa=clamp(.7*fwidth(shelf),.04,.87);
  float border=1.-smoothstep(-.87-aa,.67+aa,shelf);
  float cracks=abs(f(p*vec2(.061,.105))+.25*f(p*.248));
  float fissure=1.-smoothstep(.0,.043+.12*fwidth(cracks),cracks);
  float powder=smoothstep(.064,.53,snow+.51*plate.r);
  float wave=f(p*vec2(.072,.43)+clock*vec2(.07,-.37));
  float ripple=f(p*vec2(.39,1.47)-clock*vec2(.22,.59));
  vec2 uv=vec2(gl_FragCoord.x/screen.x,1.-gl_FragCoord.y/screen.y);
  vec2 refractUV=clamp(uv+vec2(.008*wave,.035*wave+.023*ripple),.003,.997);
  vec3 reflection=texture2D(mirror,refractUV).rgb;
  float lake=1.-smoothstep(920.,1650.,P.x);
  float clearWater=smoothstep(1.,6.3-1.81*lake,shelf);
  vec3 color=mix(vec3(.213,.644,.722),vec3(.056,.297,.435),smoothstep(.0,17.,depth+1.89*snow));
  color+=.067*snow+.069*wave+.032*ripple;
  color=mix(color,color*vec3(.78,1.09,1.03),lake);
  color=mix(color,reflection,.13+.46*fresnel+lake*.15);
  vec3 ice=mix(vec3(.255,.574,.682),vec3(.823,.912,.973),.56+.69*plate.g+.16*fissure);
  ice=mix(ice,vec3(.849,.92,.977),powder);
  ice=mix(ice,reflection,.21*fresnel)+.084*plate.r;
  color=mix(ice,color,clearWater);
  color=mix(color,vec3(.853,.913,.975)+.11*snow+.09*plate.r,border);
  gl_FragColor=vec4(outdoor(color,dist),1.);
 }`
