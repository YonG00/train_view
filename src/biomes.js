// Ground in world metres. A low-frequency wind field breaks up the sun
// between broad cloud shadows and patches of light on individual folds.
export const landSurface=`
varying vec3 P,N;
uniform sampler2D grain,shadeMap;
uniform float clock;
float n(vec2 q){return texture2D(grain,q/256.,-.65).r;}
void main(){
 if(P.y<0.)discard;
 vec3 eye=P-cameraPosition;
 float dist=length(eye);
 vec3 ray=normalize(eye),normal=normalize(N);
 vec2 q=P.xz;
 vec2 u=mat2(.85,-.526,.526,.85)*q+P.y*vec2(.38,-.62);
 vec2 v=vec2(.63*q.x-.62*q.y+P.y*.51,.44*q.x+.83*q.y+P.y*.37);
 float patchwork=.5*n(u*.0047)+.31*n(v*.0153)+.19*n(u*.042);
 float flecks=.49*n(u*.37)+.33*n(v*.95)+.18*n(u*3.72);
 float graininess=.5*n(u*.092)+.24*n(v*.18)+.26*flecks;
 float wind=.66*n(q*.00142+clock*vec2(.004,.0015))+.34*n(q*.0037+clock*.009);
 float shadow=smoothstep(.32,.68,wind);
 float sunlit=clamp(dot(normal,sunDir)*.9+.26,.03,1.);
 float back=pow(max(0.,dot(ray,sunDir)),5.);
 float diffuse=mix(.72+.47*sunlit,.95,overcast);
 float luma=(.72+.29*shadow+.32*(graininess-.44)+.45*(flecks-.45))*diffuse;
 vec3 base;
 float extinction=.000242;
 #ifdef GUILIN
  // Water-stained, jointed limestone with pockets of vegetation on ledges.
  float ribs=n(q*.093+patchwork*2.+P.y*.003);
  float joint=.4*ribs+.35*n(q*.27+P.y*.006)+.25*n(q*.78);
  float beds=sin(P.y*1.39+q.x*.171+q.y*.158+graininess*3.6);
  float leaves=n(u*.445+sin(.048*P.y))*.42+n(v*.26)*.58;
  float canopy=smoothstep(.25,.84,leaves+.14*(ribs-.48));
  vec3 green=mix(vec3(.04,.105,.083),vec3(.272,.395,.188),.49*patchwork+.41*leaves+.14*canopy);
  green*=.59+.53*canopy+.41*sunlit;
  vec3 stone=mix(vec3(.134,.158,.156),vec3(.746,.714,.615),smoothstep(.27,.74,joint));
  stone*=.68+.42*sunlit+.16*graininess+.074*beds;
  float cliff=1.-smoothstep(.495,.91,normal.y+.18*(patchwork-.5)+.144*canopy+.21*(leaves-.5));
  base=mix(green,stone,cliff);
  vec3 meadow=mix(vec3(.18,.292,.086),vec3(.546,.609,.247),patchwork+.18*flecks);
  base=mix(meadow,base,smoothstep(4.,12.,P.y+3.*patchwork));
  base=mix(vec3(.611,.593,.459)*(.54+.79*graininess),base,smoothstep(.4,2.9,P.y+.52*ribs));
  luma=(.86+.29*shadow)*(.72+.4*sunlit+.27*(joint-.5));
  extinction=.00078;
 #endif
 #ifdef FOREST
  float grove=smoothstep(.31,.69,patchwork+.63*(graininess-.5));
  base=mix(vec3(.052,.14,.128),vec3(.444,.326,.118),grove);
  base=mix(base,vec3(.665,.486,.192),.37*smoothstep(.47,.7,graininess));
  base*=.64+.67*graininess+.32*sunlit;
  extinction=.00039;
 #endif
 #ifdef PRAIRIE
  float dry=smoothstep(.29,.72,patchwork+.18*(graininess-.5)+smoothstep(9.,112.,P.y)*.13);
  base=mix(vec3(.221,.388,.141),vec3(.688,.641,.299),dry);
  vec2 meadow=mat2(.965,.262,-.262,.965)*q;
  float swath=n(meadow*vec2(.011,.095)+graininess*.39);
  float turf=n(q*.89+swath)+.65*n(v*2.7)-.825;
  base*=.81+.28*swath+.12*n(q*2.2)+.49*turf;
  base+=vec3(.056,.041,.007)*smoothstep(.23,.55,turf);
  float trail=abs(abs(q.y)-(85.+28.*sin(q.x*.004)+17.*cos(q.x*.012)));
  float rut=abs(trail-1.09);
  base=mix(base,vec3(.746,.616,.406),.74*(1.-smoothstep(.14,.67,rut))*smoothstep(2.,4.,P.y));
  base=mix(vec3(.195,.347,.125),base,smoothstep(.75,3.67,P.y+.61*graininess));
  extinction=.00032;
 #endif
 #ifdef TIANSHAN
  float snowline=447.+213.*(patchwork-.5)+124.*(graininess-.5)+51.*sin(.0017*P.x);
  float steep=1.-normal.y;
  float frost=smoothstep(snowline-115.,snowline+73.,P.y-680.*steep+107.*normal.x);
  float snow=frost*smoothstep(.36,.81,normal.y+.66*(graininess-.5)+.029*frost);
  float seam=n(u*vec2(.044,.54)+3.*graininess);
  float folds=n(v*.014+graininess)*.47+n(q*.042)*.22+seam*.31;
  vec3 rock=mix(vec3(.099,.127,.155),vec3(.438,.392,.349),folds);
  vec3 stone=rock*(.62+sunlit*.76+.41*(flecks-.5));
  float facet=dot(normal,normalize(vec3(.87,.39,.29)))+.32*(graininess-.5)+.14*(folds-.5);
  vec3 blue=mix(vec3(.342,.449,.593),vec3(.934,.952,.978),smoothstep(.067,.719,facet));
  vec3 ice=blue*(.87+.19*folds)+vec3(.078,.063,.041)*sunlit;
  vec3 foothill=mix(vec3(.071,.181,.135),vec3(.527,.576,.248),smoothstep(.28,.76,patchwork+.24*graininess));
  base=mix(foothill,rock,smoothstep(74.,342.,P.y+steep*266.+(graininess-.5)*62.));
  base=mix(base,stone,smoothstep(190.,402.,P.y));
  base=mix(base,ice,snow);
  luma=mix(luma,.93+.077*shadow,smoothstep(318.,650.,P.y));
  extinction=.000114;
 #endif
 #ifdef QINGHAI
  float flowers=smoothstep(.35,.65,n(q*.007)+graininess*.18);
  float stripe=sin(.18*q.y+.03*q.x+4.*patchwork)*.5+.5;
  vec3 green=mix(vec3(.214,.377,.127),vec3(.655,.638,.28),patchwork);
  vec3 gold=mix(vec3(.793,.569,.076),vec3(1.,.906,.117),.65*flecks+.35*stripe);
  base=mix(green,gold,flowers*(1.-smoothstep(7.,13.,P.y))*(1.-smoothstep(.16,.33,1.-normal.y)));
  base=mix(base,vec3(.796,.743,.543),1.-smoothstep(1.,3.8,P.y+.53*flecks));
  vec3 hill=mix(vec3(.21,.273,.305),vec3(.511,.434,.335),patchwork+.24*sunlit);
  hill=mix(hill,vec3(.827,.889,.94),smoothstep(615.,778.,P.y+166.*(graininess-.5)));
  base=mix(base,hill,smoothstep(37.,226.,P.y));
  extinction=.000173;
 #endif
 #ifdef BADAIN
  float angle=dot(normal,normalize(vec3(.74,.26,-.61)));
  float ripple=sin(23.*(q.x*.57+q.y*.82)+12.*n(q*.15)+3.*n(q*.91));
  ripple*=1.-smoothstep(.1,.44,length(fwidth(q)));
  float light=smoothstep(-.32,.53,angle+.07*(graininess-.5));
  vec3 sunFace=mix(vec3(.727,.378,.145),vec3(1.,.81,.477),clamp(.21+.63*angle+.43*patchwork,0.,1.));
  base=mix(vec3(.593,.341,.205),sunFace,light);
  base*=.94+.082*shadow+.17*(graininess-.5)+.065*ripple+.085*(flecks-.5);
  luma=1.;
  extinction=.000223;
 #endif
 base*=luma;
 vec3 bank=vec3(.559,.476,.307)*(.55+.62*graininess);
 base=mix(bank,base,smoothstep(.12,1.28,P.y+flecks*.27));
 float shade=texture2D(shadeMap,vec2((q.x+1070.)/10240.,(q.y+768.)/1536.)).r;
 float span=1.-smoothstep(4.,9.,abs(q.y+2.5-(32.-P.y)*.97));
 vec2 delta=vec2(mod(q.x+16.,32.)-16.,(q.y+2.5)*.65);
 float pier=1.-smoothstep(1.7,5.,length(delta));
 float contact=max(.87*span+.51*pier,shade*(1.-smoothstep(590.,765.,abs(q.y))));
 base*=1.-contact*vec3(.51,.44,.32)*(1.-.67*overcast);
 vec3 haze=mix(vec3(.502,.648,.755),vec3(.821,.86,.882),smoothstep(600.,8700.,dist));
 haze=mix(haze,vec3(.993,.898,.764),.48*back);
 #ifdef GUILIN
  float vapor=.63*smoothstep(320.,1640.,dist)*(1.-smoothstep(17.,124.,P.y+52.*(wind-.5)));
  haze=mix(vec3(.443,.599,.641),vec3(.675,.772,.803),smoothstep(660.,5070.,dist));
  base=mix(base,vec3(.807,.873,.839),vapor);
 #endif
 float fog=1.-exp(-dist*extinction*(.66+.42*exp(-max(0.,P.y)*.003)));
 // Increasing aerial perspective along the tracks avoids a hard end
 // to a mountain spur seen against the next range.
 float valley=.46*smoothstep(2850.,5810.,abs(eye.x));
 #ifdef TIANSHAN
  float summit=smoothstep(480.,1860.,P.y);
  valley*=1.-summit;
  fog*=1.-.38*summit;
  haze=mix(haze,vec3(.644,.756,.844),.61*summit);
 #endif
 base=mix(base,haze,1.-(1.-fog)*(1.-valley));
 gl_FragColor=vec4(base+back*.053,1.);
}`
