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
 float fog=1.-exp(-dist*extinction*(.66+.42*exp(-max(0.,P.y)*.003)));
 base=mix(base,haze,fog);
 gl_FragColor=vec4(base+back*.053,1.);
}`
