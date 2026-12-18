import {groundDetail} from './ground-detail.js'
import {waterLight} from './climate.js?v=pass16'
// The outdoor pass works in display-referred RGB, including the reflection target.
// P is the fragment position in the valley. Y=0 is the water plane.
export const groundVertex=`
attribute vec2 exposure;
varying vec3 P,N;
varying vec2 light;
void main(){
  P=position;
  N=normal;
  light=exposure;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`

export const basicVertex=`
varying vec3 P;
void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`

const atmosphere=`
varying vec3 P;
uniform sampler2D grain;
uniform float clock;
const vec3 sun=vec3(.767,.276,-.579);
float f(vec2 q){return texture2D(grain,q/256.,-.52).r;}
float speck(vec2 p){return texture2D(grain,p/256.,-1.57).r;}
float hash(vec2 q){
  vec3 a=fract(q.xyx*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float facing(vec3 ray){return max(dot(ray,sun),0.);}
vec3 air(vec3 base,vec3 ray,float range){
  // Cooler air on shaded faces; low layers stay in the hollows.
  float a=facing(ray);
  float height=max(0.,P.y);
  float haze=1.-exp(-range*(.000302+.00009*a)*exp(-height*.00067));
  #if EAST
   float moisture=exp(-max(0.,height-12.)*.008);
   haze=1.-exp(-range*(.000197+.000031*a+.00019*moisture));
   vec3 aerosol=mix(vec3(.545,.67,.756),vec3(.824,.858,.868),smoothstep(600.,7000.,range));
   aerosol=mix(aerosol,vec3(1.,.893,.71),pow(a,5.)*.61);
   vec3 transmitted=mix(base,aerosol,haze);
   float w=.56*f(P.xz*.002+clock*.002)+.35*f(P.xz*.005+P.y*.008-clock*.003);
   float veil=smoothstep(420.,1750.,range)*exp(-abs(height-12.-w*53.)*.021);
   transmitted=mix(transmitted,vec3(.875,.879,.85),veil*(.032+.19*smoothstep(.25,.73,w)));
   return transmitted+vec3(1.,.807,.49)*(.072*pow(a,7.)+.205*pow(a,152.))*smoothstep(24.,1280.,range);
  #endif
  vec3 cool=mix(vec3(.257,.449,.573),vec3(.696,.795,.835),smoothstep(380.,6200.,range));
  vec3 lit=mix(cool,vec3(1.,.861,.653),pow(a,5.)*.54);
  vec3 c=mix(base,lit,haze);
  vec2 drift=vec2(.005,-.003)*clock;
  float vapour=f(P.xz*.0028+drift)*.63+f(P.xz*.008+P.y*.017+drift)*.25+f(P.xz*.034+drift)*.12;
  float bank=exp(-abs(height-32.-vapour*105.)*.019)*smoothstep(280.,1380.,range);
  c=mix(c,vec3(.91,.91,.844),bank*(.052+.60*smoothstep(.34,.87,vapour)));
  return c+vec3(1.,.788,.49)*(.115*pow(a,11.)+.34*pow(a,235.))*smoothstep(40.,1080.,range);
}
`

export const landCode=atmosphere+`
uniform sampler2D shadows;
${groundDetail}
varying vec3 N;
varying vec2 light;
float stone(vec2 p){
  vec2 q=p*vec2(.72,.15);
  float k=abs(f(q*.12)-.5)+.54*abs(f(q*.34)-.5)+.25*f(q*1.1);
  return k;
}
vec3 woodland(vec3 n,float sunlit,float ao,float dist){
  vec3 p=P;
  #if EAST
   // Oblique, independent sampling planes avoid the stretched stripes
   // produced by adding the same depth coordinate into both UV axes.
   vec2 u=vec2(dot(p,vec3(.82,.42,-.36)),dot(p,vec3(-.35,.76,.54)));
   vec2 v=vec2(dot(p,vec3(.34,-.59,.74)),dot(p,vec3(-.9,-.37,.11)));
   float ridge=dot(n,sun);
   float fold=f(u*.029)*.44+f(v*.031)*.56;
   float groveNoise=f(v*.071+u*.022)*.47+f(u*.14)*.36+f(v*.35)*.17;
   float detail=.44*speck(u*.48)+.32*speck(v*.59)+.24*speck(u*1.43);
   float roughness=smoothstep(.28,.81,groveNoise*.56+detail*.44);
   float sunmask=smoothstep(-.23,.68,ridge)*sunlit;
   vec3 canopy=mix(vec3(.022,.069,.065),vec3(.116,.182,.105),fold);
   canopy*=ao*(.64+.64*roughness+.33*detail);
   canopy+=mix(vec3(.122,.19,.056),vec3(.272,.312,.112),fold)
          *sunmask*(.2+.74*roughness+.24*detail)*(.43+.76*groveNoise);
   return canopy*(.47+detail*.94);
  #else
  vec2 plane=p.xz+.32*vec2(p.y,-p.y);
  float patchwork=f(p.xz*.014)*.58+f(plane*.043)*.42;
  float tree=f(plane*.18)+.62*f(p.xy*.39)+.49*f(p.yz*.68);
  float treetop=smoothstep(.72,1.64,tree);
  float bark=f(p.xz*1.46)*.6+f(p.xy*2.3)*.4;
  float diffuse=clamp(dot(n,sun)*.87+.21,0.,1.);
  float direct=sunlit*(.16+diffuse)*(.58+treetop*.89);
  vec3 dark=mix(vec3(.023,.085,.071),vec3(.094,.197,.133),patchwork);
  vec3 bright=mix(vec3(.183,.235,.064),vec3(.513,.544,.144),patchwork);
  vec3 forest=dark*(.68+tree*.39)*ao+bright*direct;
  forest+=sunlit*vec3(.18,.151,.045)*max(0.,treetop-.65);
  forest*=.74+.33*bark+.081*tree;
  // Stratified limestone, weathered vertically and interrupted by ledges.
  vec2 uv=(abs(n.x)>abs(n.z)?p.zy:p.xy);
  uv+=vec2(8.*patchwork+2.*tree,4.*f(p.xy*.045));
  float crack=stone(uv+3.*patchwork);
  float pockets=f(uv*.42)*.39+f(p.xy*.126)*.61;
  float outcrop=smoothstep(.23,.68,pockets+.22*(tree-1.));
  float beds=f(uv*vec2(.014,.43)+patchwork)*.46+f(uv*vec2(.12,.026))*.54;
  float steep=smoothstep(.37,.61,1.-n.y+.25*(crack-.45)+.39*(outcrop-.5)+.29*(patchwork-.5));
  vec3 cliff=(vec3(.176,.197,.19)*ao+vec3(.72,.624,.456)*sunlit*diffuse)*(.19+.5*crack+.71*beds+.37*pockets);
  cliff*=.82+.32*smoothstep(.16,.83,pockets);
  return mix(forest,cliff,steep);
  #endif
}
vec3 paddies(vec2 p,float dist,float illumination){
  // Terraces follow broad bends in the valley. Narrow roads divide field groups.
  vec2 q=mat2(.935,.353,-.353,.935)*p;
  q+=vec2(4.*sin(.026*q.y),2.*sin(.042*q.x)+3.*sin(q.y*.014));
  float strip=floor(q.y/18.);
  q.x+=hash(vec2(strip,4.))*180.;
  vec2 cells=vec2(45.,18.);
  vec2 id=floor(q/cells);
  float seed=hash(id);
  vec2 boundary=(.5-abs(fract(q/cells)-.5))*cells;
  float furrow=min(boundary.x,boundary.y);
  float a=f(q*.135),b=f(p*.37),c=f(p*3.72);
  c=mix(.5,c,.39+.61*smoothstep(16.,96.,dist));
  float line=sin((q.y+seed*q.x*.12)*12.+b)*exp(-dist*.019);
  float wheel=1.-smoothstep(.025,.105,abs(fract(q.y*.217)-.5));
  vec3 paddy=mix(vec3(.209,.375,.084),vec3(.842,.696,.226),pow(seed,1.7));
  paddy=mix(paddy,vec3(.431,.606,.163),smoothstep(.28,.57,seed)*(1.-smoothstep(.67,.75,seed)));
  paddy*=.52+.21*a+.188*b+.56*c+.109*line-.084*wheel;
  if(seed>.938)paddy=mix(vec3(.64,.737,.739),paddy,.22+b*.29);
  vec3 levee=mix(vec3(.205,.256,.091),vec3(.571,.456,.284),step(.62,hash(id+33.)));
  paddy=mix(levee*(.55+.79*b),paddy,smoothstep(.12,.53,furrow+.18*c));
  #if EAST
   float leaf=.47*speck(p*1.37)+.37*speck(p*4.3)+.16*speck(p*11.7);
   float crop=sin(17.*q.y+2.1*a)*(1.-smoothstep(.12,.31,fwidth(q.y)));
   float leveePath=1.-smoothstep(.42,.99,furrow);
   float tire=1.-smoothstep(.038,.118,abs(abs(fract(q.y*.14)-.5)-.17));
   paddy*=.79+.4*leaf+.045*crop-.113*tire;
   float tufts=smoothstep(.48,.73,leaf);
   paddy+=vec3(.062,.065,.029)*tufts;
   paddy=mix(paddy,vec3(.747,.681,.517)*(.63+.51*leaf),.4*leveePath);
   paddy=mix(paddy,paddy.ggg*vec3(.95,.95,.91),.25);
  #endif
  return paddy*mix(vec3(.34,.49,.578),vec3(1.04,.967,.82),illumination);
}
void main(){
  #ifdef COAST
   if(P.y< -2.9||(P.y<0.&&cameraPosition.y<0.))discard;
  #else
   if(P.y<0.)discard;
  #endif
  vec3 n=normalize(N),ray=normalize(P-cameraPosition);
  float dist=distance(cameraPosition,P);
  float direct=light.x*(.69+.31*smoothstep(.28,.63,f(P.xz*.0021+clock*.003)));
  vec3 c=woodland(n,direct,light.y,dist);
  if(P.y<19.){
    float plots=smoothstep(.906,.996,n.y)*(1.-smoothstep(6.,17.,P.y))*smoothstep(1.6,3.2,P.y);
    #ifdef INLAND
     plots*=1.-smoothstep(.0,18.,P.z)*(1.-smoothstep(13.,31.,P.z));
     #ifdef COAST
      plots*=smoothstep(72.,153.,P.z);
     #endif
    #endif
    c=mix(c,paddies(P.xz,dist,direct),plots);
    float k=f(P.xz*.47)*.65+f(P.xz*2.4)*.35;
    vec3 sand=vec3(.73,.674,.482)*(.48+.68*k)*(.4+.63*direct);
    c=mix(sand,c,smoothstep(.12,1.47,P.y+.52*(k-.5)));
    c*=.76+.24*smoothstep(.0,.43,P.y);
    #if EAST
     float lane=abs(abs(P.z)-82.-25.*sin(P.x*.008)-14.*sin(P.x*.014-.6));
     float width=mix(1.27,2.22,.5+.5*cos(P.x*.006));
     vec3 concrete=vec3(.538,.492,.397)*(.79+.27*k);
     concrete*=.83+.20*smoothstep(.69,.79,abs(lane-.81));
     concrete*=mix(vec3(.59,.66,.78),vec3(1.09,1.04,.965),direct);
     float verges=1.-smoothstep(width-.12,width+.18,lane+.19*k);
     c=mix(c,concrete,verges*smoothstep(2.32,3.16,P.y)*(1.-smoothstep(5.2,7.5,P.y)));
    #endif
  }
  #ifdef COAST
   if(P.z<76.||P.y<5.){
    vec2 q=P.xz;
    float wet=(f(q*1.4)-.5)*(.47+.53*smoothstep(14.,74.,dist));
    float moss=f(q*.086)-.5+.47*(f(q*.32)-.5);
    float clump=smoothstep(.16,.81,f(q*.026)+.48*moss+.26*wet);
    vec3 grass=mix(vec3(.12,.203,.109),vec3(.39,.434,.212),clump);
    grass*=(.93+.39*wet+.24*moss)*(.77+.36*direct);
    c=mix(grass,c,smoothstep(8.,76.,P.z));
    vec3 shore=mix(vec3(.55,.476,.36),vec3(.886,.778,.612),smoothstep(-.05,.79,P.y+wet*.09));
    // The last swash leaves a reflective ochre band and drying tide marks.
    float tide=.46+.13*sin(.085*q.x+clock*.56)+.049*sin(.375*q.x-.39*clock);
    float moisture=1.-smoothstep(.03,1.14,P.y-tide+.097*moss);
    float streak=sin(P.y*13.+1.89*moss+.41*sin(.16*q.x));
    shore*=.969+.13*moss+.032*streak;
    vec3 damp=shore*vec3(.64,.67,.69)+vec3(.038,.052,.065);
    float reflection=pow(max(.0,dot(reflect(ray,n),sunDir)),51.)*(1.-overcast);
    damp+=vec3(.37,.298,.191)*reflection+.057*(1.-abs(ray.y));
    shore=mix(shore,damp,moisture);
    shore+=.033*wet*smoothstep(.31,1.8,P.y);
    c=mix(shore+wet*.078,c,smoothstep(2.85,4.36,P.y+moss*.77+wet*.46));
   }
  #endif
  float shadow=texture2D(shadows,vec2((P.x+1070.)/10240.,abs(P.z)/768.)).r;
  #ifdef INLAND
   shadow*=smoothstep(-.1,4.,P.z);
  #endif
  #if EAST
   if(raisedTrack>.5&&P.z> -8.){
    float dx=mod(P.x+16.,32.)-16.;
    float contact=length(vec2(dx*.47,P.z*.43));
    float base=1.-smoothstep(.81,1.95,contact);
    float shed=1.-smoothstep(2.4,6.,abs(P.z-(32.-P.y)*.83));
    float pillar=(1.-smoothstep(1.9,4.,abs(mod(P.x+16.+P.z*1.32,32.)-16.)))
      *smoothstep(-3.,1.,P.z)*(1.-smoothstep(16.,24.,P.z));
    c*=1.-.42*max(pillar,shed)-.43*base;
   }
  #endif
  c*=1.-vec3(.53,.44,.28)*shadow*(1.-smoothstep(510.,650.,abs(P.z)));
  #ifdef COAST
   c=verge(c,P.xz,dist,1.-smoothstep(2.85,4.32,P.y));
  #else
   c=verge(c,P.xz,dist,1.-smoothstep(.38,1.7,P.y));
  #endif
  gl_FragColor=vec4(air(c,ray,dist),1.);
}`

export const riverCode=atmosphere+waterLight+`
uniform vec2 screen,launch;
uniform sampler2D mirror;
void main(){
 vec3 ray=normalize(P-cameraPosition);
 vec2 p=P.xz;
 float range=distance(P,cameraPosition);
 vec2 uv=gl_FragCoord.xy/screen;
 // Wave bands travel at different speeds; all samples stay in world space.
 float t=clock;
 float wind=f(p*.019+t*.012);
 float swell=.61*f(p*vec2(.16,.64)+vec2(t*.29,t*.08))+.39*f(p*vec2(.73,1.66)+vec2(t*.37,-t*.36));
 vec2 riffles=vec2(p.x+.32*p.y,p.y*1.62-.21*p.x)+t*vec2(-.19,.47);
 float lod=clamp(log2(.64+.29*length(fwidth(riffles))),0.,2.);
 float fine=textureLod(grain,riffles/256.,lod).r-.5;
 vec2 slope=vec2((wind-.5)*.023+fine*.025,(swell-.5)*.128+fine*.043);
 vec4 impacts=waterRain(p,t,fine);
 slope+=.123*impacts.xy;
 vec2 v=clamp(vec2(uv.x,1.-uv.y)+slope*vec2(.32,.61),.002,.998);
 vec3 ref=texture2D(mirror,v).rgb;
 vec3 water=mix(vec3(.103,.235,.209),vec3(.236,.406,.321),.51*wind+.49*swell);
 float fresnel=pow(clamp(1.+ray.y,0.,1.),3.);
 vec3 c=mix(water,ref,.21+.70*fresnel);
 #if EAST
   c=mix(c,vec3(.341,.467,.416),.078+.17*wind);
   float facets=speck(vec2(p.x*2.6,p.y*8.)+t*.42);
   c*=.957+.085*facets;
   c+=vec3(.047,.056,.062)*(swell-.5);
 #endif
 vec3 normal=normalize(vec3(slope.x*3.,1.,slope.y));
 c+=.037*(fine+swell-.5);
 // Cast the crossing's shadow onto the water, using the same arc as the deck.
 float dx=p.x+32.*sun.x/sun.y-3670.;
 float deck=abs(-p.y-32.*sun.z/sun.y-213.-.001*dx*dx);
 float shade=(1.-smoothstep(5.,10.,deck))*(1.-smoothstep(550.,620.,abs(dx)));
 c*=1.-shade*.29;
 // In bridge coordinates the sun advances 3.22 m along and 1.32 m
 // across the deck for each metre of rise. Project the deck and piers.
 vec2 delta=p-vec2(666.,-52.);
 float along=dot(delta,vec2(.51053,-.85986));
 float across=dot(delta,vec2(.85986,.51053));
 float slab=(1.-smoothstep(2.8,5.3,abs(across+13.3)))*
             (1.-smoothstep(110.,114.,abs(along+32.5-112.5)));
 float axis=along-clamp(across,-5.8,0.)*2.43;
 float pier=(1.-smoothstep(1.18,2.5,abs(mod(axis+12.5,25.)-12.5)))*
            (1.-smoothstep(4.7,7.4,abs(across+2.7)))*
            (1.-smoothstep(112.5,115.,abs(axis-112.5)));
 c*=1.-.33*max(slab,pier);
 if(clock<34.){
   vec2 w=p-launch;
   float tail=w.x+7.7;
   float width=abs(w.y+.29*fine);
   float ripple=abs(width-(.75+.175*tail));
   float foam=(1.-smoothstep(.1,1.1+.035*max(0.,tail),ripple))*.74;
   foam+=.34*(1.-smoothstep(.45,1.91,width))*smoothstep(10.,17.,tail);
   c=mix(c,vec3(.90,.94,.87),clamp(foam*(.68+fine)*smoothstep(0.,3.,tail)*(1.-smoothstep(4.,68.,tail)),0.,1.));
 }
 gl_FragColor=vec4(wetSurface(waterFinish(air(c,ray,range),ray,reflect(ray,normal),range,fine,p),impacts,range),1.);
}`
