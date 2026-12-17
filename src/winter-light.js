import {skyUniforms} from './climate.js?v=li11'
import {stormCloud} from './storm.js?v=li11'
import {waterLight} from './climate.js?v=li11'

// Keep glancing sunlight on upper branches while the hollows stay blue.
// Distances and height are in world space, including the reflection pass.
export const mistCode=`
 vec3 winterAir(vec3 col,vec3 p,float rough){
  vec3 eye=p-cameraPosition;
  float distance=length(eye);
  float facing=pow(max(dot(normalize(eye),sunDir),.0),9.);
  float dawn=twilight*(1.-dusk);
  float iceFog=(1.-smoothstep(9.,82.+36.*dawn,p.y+38.*(rough-.5)))
     *smoothstep(125.,795.,distance);
  float warmth=twilight*(.2+.8*facing);
  vec3 air=mix(vec3(.641,.749,.86),vec3(.972,.914,.853),.58*facing);
  air=mix(air,vec3(1.12,.793,.668),warmth);
  vec3 fog=mix(vec3(.799,.859,.929),vec3(1.04,.874,.746),warmth);
  float depth=1.-exp(-distance*.00057*(1.-.32*smoothstep(78.,280.,p.y)));
  col=mix(col,air,depth);
  float sea=1.-smoothstep(-89.,-9.,p.y+29.*(rough-.5));
  float dazzle=pow(facing,1.67)*twilight;
  vec3 cloud=mix(vec3(.812,.877,.952),vec3(1.36,.982,.753),dazzle);
  cloud+=dawn*vec3(.218,.156,.086)*(.67+facing);
  col=mix(col,cloud,sea*.93);
  col=mix(col,fog,iceFog*(.34+.19*dawn+.12*overcast)*(1.-sea*.7));
  col+=vec3(1.,.659,.329)*facing*(.041+.21*twilight)*(1.-overcast);
  col+=dawn*vec3(.194,.128,.083)*facing;
  return col;
 }
`

export const winterGround=`
 varying vec3 P,N;
 varying float hollow;
 uniform sampler2D grain,relief,shadeMap,warmSnow;
 uniform float clock;
 ${mistCode}
 float noise(vec2 p){return texture2D(grain,p/256.).r;}
 void main(){
  if(P.y<0.&&P.x>960.)discard;
  vec2 q=P.xz;
  vec3 n=normalize(N);
  float d=distance(P,cameraPosition);
  float broad=noise(q*.0031+clock*.005);
  float banks=noise(q*.028);
  vec3 drift=texture2D(relief,q*vec2(.004,.012)).rgb-.5;
  float powder=noise(q*1.7);
  float incidence=dot(n,sunDir)+.24*drift.b-.25*hollow;
  float direct=smoothstep(-.13,.525,incidence+.11*banks);
  float light=.77+.23*smoothstep(.21,.69,broad);
  vec3 shade=vec3(.522,.656,.821);
  vec3 snow=mix(shade,vec3(.996,.985,.97),direct);
  snow+=vec3(.06,.044,.024)*smoothstep(.48,.84,powder)*direct;
  snow*=light+.073*drift.g+.049*drift.b+.042*(banks-.5);
  if(P.x>960.)snow=mix(vec3(.427,.561,.694),snow,smoothstep(.02,1.42,P.y+.22*drift.g));
  // Distant tree cover closes gradually as individuals shrink below a pixel.
  float cover=smoothstep(837.,1560.,d)*smoothstep(6.,27.,P.y);
  float stipple=.36*noise(q*vec2(.32,.185))+.49*noise(q*.124)+.15*banks;
  vec3 distant=mix(vec3(.093,.171,.262),vec3(.626,.696,.76),clamp(stipple+.23*drift.g+.16*broad,0.,1.));
  distant*=.6+.44*direct+.35*(stipple-.5);
  snow=mix(snow,distant,cover);
  vec2 uv=(q+vec2(1070.,768.))/vec2(10240.,1536.);
  float ao=texture2D(shadeMap,uv).r*(1.-smoothstep(652.,765.,abs(q.y)));
  float pier=1.-smoothstep(1.48,4.,length(vec2(mod(q.x+16.,32.)-16.,q.y*.74)));
  float road=1.-smoothstep(2.9,6.4,abs(q.y-(32.-P.y)*1.2));
  float shadow=max(ao,max(.63*road,.9*pier));
  snow*=1.-vec3(.543,.441,.32)*shadow*(1.-overcast*.48);
  snow+=vec3(.15,.068,.019)*direct*twilight*(1.-shadow);
  vec3 base=winterAir(snow,P,broad);
  if(q.x>5800.&&abs(q.y)<384.){
   float glow=texture2D(warmSnow,(q-vec2(5800.,-384.))/vec2(2560.,768.)).r;
   base+=glow*(vec3(.42,.169,.042)*twilight+vec3(4.88,.87,-.91)*night);
  }
  gl_FragColor=vec4(base,1.);
 }`

// Independent noises bend the lower hem of each auroral curtain on the
// celestial sphere. The striations and the star field stay fixed on yaw.
export const winterSky=skyUniforms+`
 uniform float clock,mirrored,aurora,dawnGlow;
 uniform sampler2D grain;
 varying vec3 P;
 float noise(vec2 p){return texture2D(grain,p/256.,-.42).r;}
 ${stormCloud}
 float stars(vec2 uv){
  vec2 cell=floor(uv);
  vec3 r=texture2D(grain,(mod(cell,256.)+.5)/256.,-7.).rrr;
  vec2 offset=vec2(noise(cell*1.42),noise(cell*1.15+44.));
  float d=length(fract(uv)-.22-.53*offset);
  return smoothstep(.955,1.,r.r)*exp(-d*d*88.);
 }
 vec3 curtains(vec3 ray,float t){
  vec2 q=ray.xz/(.32+ray.y);
  float hem=.219+.078*sin(2.9*q.x+t*.41)+.054*sin(4.4*q.y+q.x*.54-t*.19)+.027*cos(6.3*q.x-t*.65);
  hem+=.043*noise(q*3.2+t*.25);
  float curtain=ray.y-hem+.04*(noise(q*5.2+t*.33)-.5);
  float veil=.29+.53*noise(q*vec2(6.,1.48)+t*.65)+.18*noise(q*vec2(52.,2.8)+t);
  float beam=smoothstep(-.046,.028,curtain)*exp(-max(curtain,0.)*8.6);
  float tail=smoothstep(-.086,.041,curtain+.078)*exp(-max(curtain+.078,0.)*11.);
  vec3 bands=mix(vec3(.036,.652,.592),vec3(.287,.146,.478),smoothstep(.01,.245,curtain));
  return bands*(beam+.43*tail)*veil*veil*1.23;
 }
 void main(){
  vec3 ray=normalize(P-cameraPosition);
  float h=max(ray.y,0.);
  float a=max(dot(ray,sunDir),0.),r=length(ray-sunDir);
  vec2 plane=ray.xz/(h+.145)+cloudForm.yz+.003*clock;
  vec2 stretch=plane*vec2(2.3,7.6);
  float wisps=.49*noise(stretch)+.31*noise(stretch*2.1)+.2*noise(stretch*5.);
  float feather=smoothstep(.24,.88,wisps);
  vec3 sky=mix(vec3(.858,.908,.958),vec3(.151,.381,.64),smoothstep(-.11,.56,h));
  sky=mix(sky,vec3(.964,.972,1.),.36*feather);
  float warm=twilight;
  vec3 rose=mix(vec3(.812,.72,.748),vec3(1.,.68,.398),pow(a,3.8));
  vec3 high=mix(vec3(.387,.522,.732),vec3(.352,.393,.664),dusk);
  vec3 twilightSky=mix(rose,high,smoothstep(.018,.54,h));
  twilightSky+=vec3(.194,.102,.079)*feather;
  twilightSky+=vec3(.19,.025,.038)*dusk*exp(-abs(h-.119)*9.);
  sky=mix(sky,twilightSky,warm);
  float sun=exp(-r*7.)+.83*exp(-r*28.);
  sky+=vec3(.45,.311,.13)*sun*(.8+warm);
  sky*=mix(1.,.82+.18*morning,warm*(1.-dusk));
  sky+=dawnGlow*vec3(.24,.128,.038)*pow(a,11.)*(.48+.52*morning);
  if(night>.5){
   sky=mix(vec3(.132,.228,.374),vec3(.014,.035,.118),smoothstep(-.085,.43,h));
   vec2 uv=vec2(atan(ray.x,-ray.z),asin(min(h,1.)));
   sky+= (stars(uv*62.)+.44*stars(uv*113.))*smoothstep(.031,.29,h)*vec3(.93,.962,1.);
   if(aurora>.5)sky+=curtains(ray,clock*.076)*smoothstep(.034,.12,h);
  }
  float radius=mix(.012,.015,twilight);
  float disc=1.-smoothstep(radius-.001,radius+.001,r);
  if(mirrored<.5&&night<.5)sky=mix(sky,vec3(1.,.998,.872),disc);
  vec3 grey=skyTint*(.933-.21*h+.168*(feather-.4));
  sky=mix(sky,grey,overcast);
  sky=mix(skyTint,sky,smoothstep(-.064,.025+mist*50.,ray.y));
  gl_FragColor=vec4(thunderCloud(sky,ray),1.);
 }`

export const iceVertex=`
 attribute vec2 section;
 varying vec2 reach;
 varying vec3 P;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  reach=section;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
export const iceWater=waterLight+`
 uniform float clock;
 uniform vec2 screen;
 uniform sampler2D grain,mirror,relief;
 varying vec3 P;
 varying vec2 reach;
 float n(vec2 q){return texture2D(grain,q/256.,-.55).r-.5;}
 void main(){
  if(P.x<=960.)discard;
  vec2 q=P.xz;
  vec3 eye=P-cameraPosition,ray=normalize(eye);
  float d=length(eye);
  float bend=n(q*.041)+.36*n(q*.193)+.13*n(q*.632);
  float bank=reach.y-abs(q.y+reach.x);
  float deepFreeze=smoothstep(4300.,4920.,P.x)*(1.-smoothstep(5670.,5900.,P.x));
  float run=bank+8.*bend-reach.y*(.245+.715*deepFreeze);
  run+=deepFreeze*(14.*n(vec2(.026*q.x,.04*q.y))-.86);
  float ice=1.-smoothstep(-.39,.43,run);
  float wave=n(vec2(q.x*.24+clock*.41,q.y*.94))+.37*n(q*1.53+clock*.49);
  vec2 uv=gl_FragCoord.xy/screen;
  uv.y=1.-uv.y;
  uv+=vec2(.002,.012)*wave*(1.-ice);
  vec3 reflection=texture2D(mirror,clamp(uv,.002,.998)).rgb;
  float f=pow(clamp(1.+ray.y,0.,1.),3.);
  vec3 water=mix(vec3(.032,.167,.23),reflection,.27+.55*f)+wave*.054;
  vec3 fractures=texture2D(relief,q*vec2(.008,.017)).rgb;
  float frost=smoothstep(.07,.64,fractures.g+.375*bend+.32*deepFreeze);
  vec3 crystal=mix(vec3(.42,.587,.734),vec3(.911,.957,.993),frost);
  crystal+=.133*(fractures.r-.5)+.128*(1.-smoothstep(.19,.69,abs(run)));
  crystal=mix(crystal,vec3(.893,.929,.979),1.-smoothstep(1.,13.,bank+4.*bend));
  vec3 c=mix(water,crystal,ice);
  float vapor=.25*smoothstep(74.,185.,d)*(1.-deepFreeze);
  c=mix(c,vec3(.836,.918,.987),vapor*(.88+.61*n(q*.023+clock*.063)));
  c=mix(c,vec3(.801,.888,.955),smoothstep(103.,560.,d)*.61);
  gl_FragColor=vec4(outdoor(c,d),1.);
 }`
