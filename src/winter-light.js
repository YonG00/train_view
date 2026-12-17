import {skyUniforms} from './climate.js?v=li11'
import {stormCloud} from './storm.js?v=li11'
import {waterLight} from './climate.js?v=li11'

// Keep glancing sunlight on upper branches while the hollows stay blue.
// Distances and height are in world space, including the reflection pass.
export const mistCode=`
 uniform float ridgeLight;
 vec3 winterAir(vec3 col,vec3 p,float rough){
  vec3 eye=p-cameraPosition;
  float distance=length(eye);
  float facing=pow(max(dot(normalize(eye),sunDir),.0),9.);
  float dawn=twilight*(1.-dusk);
  float warmth=twilight*(.22+.78*facing)*(1.-.78*overcast);
  float slope=smoothstep(98.,438.,p.y);
  float basin=1.-smoothstep(745.,981.,p.x);
  float altitude=p.y+basin*69.;
  float scatter=smoothstep(362.,1480.,distance)*(1.-slope);
  col=mix(col,vec3(.288,.412,.526),scatter*(.22+.27*twilight));
  vec3 air=mix(vec3(.47,.653,.831),vec3(.882,.909,.924),.88*facing);
  air=mix(air,vec3(1.21,.733,.511),warmth*.88);
  air=mix(air,vec3(.448,.672,.915),night);
  float depth=1.-exp(-distance*.000384*(1.-.44*slope));
  col=mix(col,air,depth);
  // Lower, warmer ground fog and silver streamers at a temperature inversion.
  // Both break up above the saddles. Keep the nearer banks dark by contrast.
  float plume=rough-.5;
  float spread=smoothstep(115.,897.,distance);
  float closeFog=1.-smoothstep(-2.,42.+16.*dawn,altitude+plume*46.);
  float strata=exp(-abs(altitude-84.+plume*56.)*.021);
  float bands=(.18+.67*spread)*(.61*closeFog+.38*strata);
  bands+=smoothstep(623.,1906.,distance)*exp(-abs(altitude-152.+53.*plume)*.015)*.54;
  // Sample two slices along the viewing ray, so fog drifts in front of
  // trunks instead of following their contours when the train advances.
  if(distance>181.){
   vec3 layer=cameraPosition+eye*min(.79,556./distance);
   vec2 uv=(layer.xz+clock*vec2(.85,-.43))*.000021;
   float w=.64*texture2D(grain,uv).r+.36*texture2D(grain,uv*3.2).r;
   float height=layer.y+basin*63.+(w-.5)*49.;
   float wisps=exp(-abs(height-43.)*.047)*smoothstep(.33,.78,w);
   vec3 high=cameraPosition+eye*min(.91,956./distance);
   float h=texture2D(grain,(high.xz-clock*vec2(.58,.19))*.000016).r;
   float shelf=exp(-abs(high.y-73.+(h-.5)*56.)*.054)*smoothstep(.21,.78,h);
   bands+=.63*wisps*smoothstep(181.,460.,distance)+.42*shelf*smoothstep(637.,980.,distance);
  }
  bands*=.67+.51*rough+.5*twilight;
  vec3 vapor=mix(vec3(.819,.895,.997),vec3(1.082,.802,.64),warmth);
  col=mix(col,vapor,min(.87,bands)*(1.-.54*night));
  // Ridges backlit through cold air pick up a rim of forward scattering.
  float sunShaft=pow(facing,2.)*(1.-overcast)*spread*(1.-night);
  col+=vec3(.115,.081,.055)*sunShaft*(.63+twilight);
  col+=vec3(.163,.095,.04)*pow(facing,3.)*warmth*spread;
  // Soft shoulder for sunlit snow. Early light reaches the high ridges
  // before it penetrates the cold air in the valley floor.
  float first=dawn*(1.-morning)*(1.-overcast)*(.52+.48*ridgeLight);
  float above=smoothstep(43.,164.,p.y);
  float shaft=dot(normalize(eye.xz),normalize(sunDir.xz));
  float bearing=dot(normalize(eye.xz),vec2(-sunDir.z,sunDir.x));
  float fan=atan(bearing,max(.034,sunDir.y-eye.y/distance));
  float beam=.71+.105*sin(11.*fan+.38)+.061*sin(32.*fan+.83)+.031*sin(65.*fan);
  beam=mix(.82,beam,smoothstep(.0,.115,sunDir.y-eye.y/distance));
  float reach=smoothstep(100.,820.,distance);
  float light=(.144+.82*above)*(.37+.63*facing)+pow(max(0.,shaft),9.)*beam*(.36+bands)*reach*ridgeLight;
  col+=first*light*vec3(1.22,.596,.136);
  vec3 excess=max(col-vec3(.74),vec3(0.));
  vec3 compressed=col-excess+excess/(1.+excess*2.51);
  return mix(compressed,col,.76*first+.17*night);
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
  float waterline=-83.*(1.-smoothstep(923.,1150.,P.x));
  if(P.y<waterline)discard;
  vec2 q=P.xz;
  vec3 n=normalize(N);
  float d=distance(P,cameraPosition);
  float broad=.58*noise(q*.0048+clock*.022)+.27*noise(q*.0157-clock*.013)+.15*noise(q*.043);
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
  snow=mix(vec3(.427,.561,.694),snow,smoothstep(.02,1.42,P.y-waterline+.22*drift.g));
  // Distant tree cover closes gradually as individuals shrink below a pixel.
  float cover=smoothstep(761.,1335.,d)*smoothstep(2.,32.,P.y-waterline);
  float stipple=.36*noise(q*vec2(.32,.185))+.49*noise(q*.124)+.15*banks;
  vec3 distant=mix(vec3(.093,.171,.262),vec3(.626,.696,.76),clamp(stipple+.23*drift.g+.16*broad,0.,1.));
  distant*=.6+.44*direct+.35*(stipple-.5);
  // Snow clings to cuts between wooded ridges and exposed ridgelines.
  float rim=smoothstep(.42,.8,n.y)*smoothstep(.49,.91,stipple-.55*hollow+.37*drift.g);
  float hill=smoothstep(100.,530.,P.y);
  float glades=smoothstep(.44,.63,.34+.46*drift.r+.36*drift.g-.28*hollow+.25*hill+.28*(broad-.48));
  float boughs=(noise(q*.181)-.5)*.29+drift.g*.22;
  distant=(distant*vec3(.64,.705,.81)+boughs)*(.54+.61*direct);
  vec3 shelf=mix(vec3(.324,.476,.657),vec3(1.,.981,.911),direct);
  shelf*=.63+.42*stipple+.36*drift.r;
  shelf+=twilight*direct*vec3(.346,.095,-.051);
  snow=mix(snow,mix(distant,shelf,clamp(rim*.53+glades*.87+.51*hill+.27*boughs,0.,1.)),cover);
  vec2 uv=(q+vec2(1070.,768.))/vec2(10240.,1536.);
  float ao=texture2D(shadeMap,uv).r*(1.-smoothstep(652.,765.,abs(q.y)));
  float pier=1.-smoothstep(1.48,4.,length(vec2(mod(q.x+16.,32.)-16.,q.y*.74)));
  float road=1.-smoothstep(2.9,6.4,abs(q.y-(32.-P.y)*1.2));
  float shadow=max(ao,max(.63*road,.9*pier));
  snow*=1.-vec3(.543,.441,.32)*shadow*(1.-overcast*.48);
  snow+=vec3(.15,.068,.019)*direct*twilight*(1.-shadow);
  if(q.x>6000.&&q.x<7140.){
   float lane=abs(-q.y-52.-9.*sin(.015*q.x)-3.6*cos(.029*q.x));
   float border=1.-smoothstep(2.47,3.8,lane+.36*powder);
   float tracks=1.-smoothstep(.076,.293,abs(lane-.856));
   float bank=exp(-pow(abs(lane-3.12)*2.,2.));
   float stretch=smoothstep(6000.,6190.,q.x)*(1.-smoothstep(6830.,7140.,q.x));
   snow*=1.-stretch*(.139*border+tracks*.175+.039*powder*border-.091*bank);
  }
  vec3 base=winterAir(snow,P,broad);
  if(q.x>5800.&&abs(q.y)<384.){
   float glow=texture2D(warmSnow,(q-vec2(5800.,-384.))/vec2(2560.,768.)).r;
   base+=glow*(vec3(.42,.169,.042)*twilight+vec3(4.7,1.04,-.52)*night);
  }
  gl_FragColor=vec4(base,1.);
 }`

// Independent noises bend the lower hem of each auroral curtain on the
// celestial sphere. The striations and the star field stay fixed on yaw.
export const winterSky=skyUniforms+`
 uniform float clock,mirrored,aurora,dawnGlow,ridgeLight;
 uniform sampler2D grain,sky;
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
  // Fold a luminous ribbon over the northern sky. Fine rays ascend from
  // the same green edge, widening and shifting to violet at altitude.
  vec2 dir=normalize(ray.xz+vec2(.0001));
  float p=dir.x+.27*dir.y;
  vec3 light=vec3(0.);
  for(int i=0;i<3;i++){
   float k=float(i);
   float u=p*(1.51+k*.18)+.145*ray.y+.157*t+.69*k;
   float fold=.076*sin(u*3.+.31*t)+.026*sin(u*8.2-.67*t);
   float bend=u+fold*1.72+.018*sin(u*24.+t);
   float hem=.176+.058*k+.067*sin(bend*2.+k)+.028*cos(bend*5.1-.53*t)+.014*sin(u*10.+.8*t);
   float field=noise(vec2(u*5.+.13*t,3.1+k));
   float curtain=ray.y-hem-.023*(field-.5);
   float silk=noise(vec2(bend*27.,.26*t+k*7.));
   float rays=noise(vec2(bend*137.,t*.63+k*11.));
   float veil=.28+.64*field+.46*silk+.18*rays;
   float alpha=smoothstep(-.022,.016,curtain)*exp(-max(curtain,0.)*(10.-3.*field));
   float fringe=exp(-abs(curtain+.008)*83.);
   vec3 tint=mix(vec3(.041,.818,.524),vec3(.338,.216,.652),smoothstep(.012,.126,curtain));
   float activity=.48+.52*sin(1.5*u+k+.17*t);
   light+=(tint*alpha+vec3(.103,.225,.204)*fringe)*veil*veil*(.32+.68*activity)*(.67-.136*k);
  }
  return light;
 }
 void main(){
  vec3 ray=normalize(P-cameraPosition);
  float h=max(ray.y,0.);
  float a=max(dot(ray,sunDir),0.),r=length(ray-sunDir);
  vec2 plane=ray.xz/(h+.145)+cloudForm.yz+.003*clock;
  vec2 stretch=plane*vec2(2.2,4.2);
  float wisps=.49*noise(stretch)+.31*noise(stretch*2.1)+.2*noise(stretch*5.);
  float feather=smoothstep(.31,.83,wisps)*smoothstep(.029,.224,h);
  // The existing high sky supplies cloud detail. Projection, lighting,
  // low cloud, cirrus, the sun and the aurora all respond to the gaze.
  float spin=cloudForm.x;
  vec2 bearing=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*ray.xz;
  vec2 uvSky=vec2(.5+.159155*atan(bearing.x,-bearing.y),.63662*asin(min(1.,h)));
  vec3 cumulus=texture2D(sky,uvSky+vec2(clock*.000047,0.)).rgb;
  float cover=smoothstep(.54,.97,dot(cumulus,vec3(.51,.42,.07)));
  cover*=smoothstep(.018,.156,h)*(1.-smoothstep(.38,.5,abs(uvSky.x-.5)));

  vec3 radiance=mix(vec3(.814,.895,.986),vec3(.041,.277,.543),sqrt(smoothstep(-.092,.635,h)));
  radiance=mix(radiance,cumulus*vec3(1.06,1.05,1.03),cover*.92);
  radiance=mix(radiance,vec3(.964,.972,1.),.136*feather);
  float warm=twilight;
  vec3 rose=mix(vec3(.812,.72,.748),vec3(1.,.68,.398),pow(a,3.8));
  vec3 high=mix(vec3(.387,.522,.732),vec3(.352,.393,.664),dusk);
  vec3 twilightSky=mix(rose,high,smoothstep(.018,.54,h));
  twilightSky+=vec3(.125,.073,.049)*feather;
  vec3 lightCloud=mix(vec3(.618,.512,.556),vec3(1.314,.825,.497),.31+.62*pow(a,4.));
  twilightSky=mix(twilightSky,lightCloud*mix(.78,1.16,feather),cover*.66);
  twilightSky+=vec3(.19,.025,.038)*dusk*exp(-abs(h-.119)*9.);
  radiance=mix(radiance,twilightSky,warm);
  float sun=exp(-r*6.2)+.72*exp(-r*31.);
  radiance+=vec3(.383,.267,.123)*sun*(.79+.36*warm)*(.59+.41*ridgeLight);
  radiance*=mix(1.,.82+.18*morning,warm*(1.-dusk));
  radiance+=dawnGlow*vec3(.149,.082,.032)*pow(a,11.)*(.48+.52*morning);
  if(night>.5){
   radiance=mix(vec3(.132,.228,.374),vec3(.014,.035,.118),smoothstep(-.085,.43,h));
   vec2 uv=vec2(atan(ray.x,-ray.z),asin(min(h,1.)));
   radiance+= (stars(uv*62.)+.57*stars(uv*113.)+.21*stars(uv*206.))*smoothstep(.031,.29,h)*vec3(.93,.962,1.);
   if(aurora>.5)radiance+=curtains(ray,clock*.036)*smoothstep(.052,.144,h);
  }
  float radius=mix(.012,.015,twilight);
  float disc=1.-smoothstep(radius-.001,radius+.001,r);
  if(mirrored<.5&&night<.5)radiance=mix(radiance,vec3(1.,.998,.872),disc);
  vec3 grey=skyTint*(.933-.21*h+.168*(feather-.4));
  radiance=mix(radiance,grey,overcast);
  radiance=mix(skyTint,radiance,smoothstep(-.064,.025+mist*50.,ray.y));
  gl_FragColor=vec4(thunderCloud(radiance,ray),1.);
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
 uniform float ridgeLight;
 varying vec3 P;
 varying vec2 reach;
 float n(vec2 q){return texture2D(grain,q/256.,-.55).r-.5;}
 void main(){
  if(reach.y<.5)discard;
  vec2 q=P.xz;
  vec3 eye=P-cameraPosition,ray=normalize(eye);
  float d=length(eye);
  float bend=n(q*.041)+.56*n(q*.193)+.27*n(q*.632);
  float bank=reach.y-abs(q.y+reach.x);
  float deepFreeze=smoothstep(4300.,4920.,P.x)*(1.-smoothstep(5670.,5900.,P.x));
  float lip=.239+.062*n(q*.013)+.691*deepFreeze;
  float run=bank+11.*bend-reach.y*lip;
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
  float seam=exp(-abs(run)/1.46);
  float rim=abs(q.y+reach.x)/max(reach.y,1.);
  float shoals=smoothstep(.016,.94,rim);
  float field=n(q*.036)+.29*n(q*.15)+.56*n(q*.006+clock*.002);
  water+=vec3(.024,.069,.087)*shoals*(.78+.52*field);
  float glancing=pow(max(0.,dot(normalize(ray.xz),normalize(sunDir.xz))),13.);
  water+=vec3(.195,.101,.035)*glancing*ridgeLight*twilight*(1.-overcast)*(.77+wave);
  float shimmer=sin(1.19*q.y+.73*q.x+8.*field+.4*clock);
  water+=vec3(.09,.115,.137)*glancing*max(.0,shimmer)*smoothstep(.05,.49,field);
  float lead=smoothstep(.19,.58,field+.35*rim+.14*n(q*.32))*smoothstep(.1,.4,rim);
  crystal=mix(crystal,vec3(.61,.726,.831),.65*lead);
  float floe=smoothstep(.461,.53,field+.54*rim-.29+.13*n(q*.29));
  water+=vec3(.19,.236,.289)*seam+.028*wave;
  vec3 c=mix(water,crystal,max(floe,ice));
  float vapor=.15*smoothstep(77.,338.,d)*(1.-deepFreeze);
  c=mix(c,vec3(.836,.918,.987),vapor*(.88+.61*n(q*.023+clock*.063)));
  c=mix(c,vec3(.801,.888,.955),smoothstep(103.,1380.,d)*.52);
  // Thin ribbons of vapour above the current break up a mirror-flat surface.
  float ribbon=n(q*vec2(.012,.041)-clock*.035)+.45*n(q*.065+clock*.023);
  float plume=smoothstep(.02,.68,ribbon)*smoothstep(41.,260.,d)*(1.-ice);
  c+=vec3(.172,.183,.202)*plume;
  c+=vec3(.31,.192,.072)*twilight*glancing*ridgeLight*plume*(1.-overcast);
  gl_FragColor=vec4(outdoor(c,d),1.);
 }`
