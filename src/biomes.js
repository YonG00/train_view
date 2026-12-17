// Terrain colour and lighting in world metres. Use different projections on
// cliff faces and on scree slopes. The detail map contains no horizon or sky.
export const landSurface=`
varying vec3 P,N;
varying float hollow;
uniform sampler2D grain,shadeMap,relief;
uniform float clock,golden,dust,prairieCloud;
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
 vec3 detail=texture2D(relief,u*.00239,-.33).rgb-.5;
 vec3 grit=texture2D(relief,v*.0124,-.43).rgb-.5;
 float textureLight=.84*grit.r+.48*detail.r+.26*(flecks-.5)+.29*grit.b;
 float luma=(.77+.31*shadow+.22*(graininess-.44)+textureLight*.33)*diffuse;
 vec3 base;
 float extinction=.000242;
 #ifdef GUILIN
  vec2 wall=vec2(q.x+.37*q.y,.64*P.y-.35*q.y);
  vec3 karst=texture2D(relief,wall*vec2(.005,.0027)).rgb;
  float ribs=n(q*.061+karst.g*.5+P.y*.005);
  float beds=sin(P.y*1.02+q.x*.171+q.y*.158+grit.g*7.);
  float joint=.24*ribs+.46*karst.g+.30*karst.r;
  float leaves=.39*n(u*.445+sin(.048*P.y))+.36*n(v*.26)+.25*karst.b;
  float canopy=smoothstep(.22,.76,leaves+.19*detail.g);
  vec3 green=mix(vec3(.032,.093,.059),vec3(.321,.462,.177),.38*patchwork+.44*leaves+.17*canopy);
  green*=.61+.49*canopy+.48*sunlit+.51*textureLight;
  vec3 stone=mix(vec3(.092,.116,.127),vec3(.817,.775,.695),smoothstep(.23,.75,joint));
  stone*=.66+.48*sunlit+.12*graininess+.062*beds+.43*karst.b;
  float cliff=1.-smoothstep(.38,.78,normal.y+.29*detail.g+.33*grit.r+.18*(canopy-.5));
  base=mix(green,stone,cliff);
  vec3 meadow=mix(vec3(.16,.287,.073),vec3(.537,.623,.237),patchwork+.18*flecks);
  base=mix(meadow*(.92+.72*textureLight),base,smoothstep(5.,12.,P.y+3.*patchwork));
  base=mix(vec3(.611,.593,.459)*(.54+.79*graininess),base,smoothstep(.4,2.9,P.y+.52*ribs));
  luma=(.84+.24*shadow)*(.69+.51*sunlit+.27*(joint-.5));
  extinction=.000685;
 #endif
 #ifdef PRAIRIE
  float dry=smoothstep(.22,.85,.33+.48*(patchwork-.42)+.25*detail.g+.13*grit.g+.185*wind+smoothstep(9.,112.,P.y)*.15);
  base=mix(vec3(.181,.356,.099),vec3(.709,.742,.311),dry);
  vec2 meadow=mat2(.965,.262,-.262,.965)*q;
  float swath=n(meadow*vec2(.008,.075)+graininess*.28);
  float turf=n(q*.89+swath)+.65*n(v*2.7)-.825;
  base*=.79+.28*swath+.12*n(q*2.2)+.37*turf+.28*textureLight;
  base+=vec3(.096,.066,.012)*smoothstep(.23,.55,turf);
  float trail=abs(abs(q.y)-(91.+38.*sin(q.x*.004)+16.*cos(q.x*.012)));
  float rut=abs(trail-1.09);
  base=mix(base,vec3(.746,.616,.406),.74*(1.-smoothstep(.14,.67,rut))*smoothstep(2.,4.,P.y));
  base=mix(vec3(.126,.331,.143)*(1.+.66*textureLight),base,smoothstep(.34,4.36,P.y+.61*graininess));
  luma*=.78+.27*smoothstep(.13,.66,wind+.12*detail.g);
  float sunlight=smoothstep(.35,.62,n(q*.00117+vec2(clock*.024,clock*.005))+.132*detail.g);
  luma*=mix(1.,.71+.48*sunlight,prairieCloud);
  extinction=.00027;
 #endif
 #ifdef TIANSHAN
  // Even the valley floor is winter. Reduce accumulation only on wind-
  // swept faces, leaving dark seams of shale in otherwise continuous snow.
  vec2 cliffUV=vec2(P.x*.68+.49*P.z,P.y-.21*P.z+.14*P.x);
  vec3 folds=texture2D(relief,cliffUV*vec2(.00164,.00079)).rgb-.5;
  float steep=1.-normal.y;
  float strata=.76*folds.g+.38*detail.g+.28*detail.r+.22*grit.g;
  float crag=smoothstep(.13,.44,steep+.44*strata+.15*folds.r-.13*hollow);
  crag*=smoothstep(22.,186.,P.y);
  float sun=dot(normal,normalize(vec3(.88,.48,-.28)));
  float ridgeShade=.28*folds.b+.36*detail.b+.17*grit.b;
  float incidence=sun+(.16+1.35*steep)*ridgeShade-.29*hollow;
  float beam=smoothstep(-.15,.64,incidence);
  vec3 cool=mix(vec3(.396,.551,.756),vec3(.702,.813,.938),.45+.42*normal.y+.23*strata);
  vec3 snow=mix(cool,vec3(1.,.987,.951),beam);
  snow*=.955+.109*detail.r+.075*grit.r+.15*folds.r+.06*ridgeShade;
  vec3 shale=mix(vec3(.132,.177,.242),vec3(.598,.619,.646),clamp(.32+.53*beam+.68*strata,0.,1.));
  base=mix(snow,shale,crag);
  vec3 blueIce=vec3(.457,.689,.798)+.21*grit.g+.07*textureLight;
  base=mix(blueIce,base,smoothstep(.02,1.6,P.y+.35*grit.r));
  luma=.864+.164*shadow+.052*textureLight;
  float snowLight=golden*(.38+.62*morning)*smoothstep(217.,960.,P.y)*smoothstep(.07,.71,incidence);
  base=mix(base,vec3(1.29,.816,.406)*(.817+.33*beam+.174*strata),snowLight*.84);
  extinction=.000106;
 #endif
 #ifdef QINGHAI
  // Rape fields occupy terraces above the shingle beach. Rows follow
  // individual field boundaries, leaving strips of path and pasture.
  vec2 field=vec2(.97*q.x+.24*q.y,.97*q.y-.24*q.x)+.31*grit.r;
  vec2 parcels=field/vec2(109.,46.);
  vec2 edge=abs(fract(parcels)-.5)*vec2(109.,46.);
  float path=smoothstep(21.8,22.68,edge.y)+smoothstep(53.4,54.5,edge.x);
  float stand=n(floor(parcels)+vec2(.5));
  float stripe=sin(field.y*4.45+field.x*.23+grit.r*2.)*(1.-smoothstep(.35,1.9,fwidth(field.y)));
  float flowers=smoothstep(.21,.52,.61*stand+.28*patchwork+.16*grit.g+.22*detail.g);
  vec3 green=mix(vec3(.176,.346,.097),vec3(.662,.688,.254),patchwork+.17*grit.g);
  vec3 gold=mix(vec3(.881,.597,.019),vec3(.995,.877,.157),clamp(.41+.46*flecks+.45*textureLight+.079*stripe,0.,1.));
  base=mix(green,gold,flowers*(1.-smoothstep(9.,14.,P.y)));
  base=mix(base,vec3(.406,.439,.142),min(1.,path)*.69);
  base=mix(vec3(.902,.833,.681)*(.97+textureLight*.34),base,smoothstep(1.2,3.6,P.y+.33*flecks));
  vec3 hill=mix(vec3(.144,.206,.287),vec3(.531,.469,.346),patchwork+.24*sunlit+.36*detail.g);
  hill=mix(hill,vec3(.908,.945,1.),smoothstep(528.,675.,P.y+221.*detail.g+155.*(graininess-.5)-251.*(1.-normal.y)));
  base=mix(base,hill,smoothstep(37.,226.,P.y));
  luma*=.993;
  extinction=.000137;
 #endif
 #ifdef BADAIN
  float angle=dot(normal,normalize(vec3(.715,.23,-.7)));
  float ripple=sin(19.*(q.x*.57+q.y*.82)+12.*n(q*.15)+3.*n(q*.91));
  ripple*=1.-smoothstep(.1,.44,length(fwidth(q)));
  float light=smoothstep(-.027,.39,angle+.018*grit.g);
  vec3 sunFace=mix(vec3(.796,.427,.162),vec3(1.,.855,.579),clamp(.075+.91*angle+.27*patchwork,0.,1.));
  vec3 lee=mix(vec3(.482,.251,.141),vec3(.793,.468,.269),smoothstep(-.27,.29,angle));
  base=mix(lee,sunFace,light);
  float streak=n(vec2(.009*q.x+.018*q.y,.31*P.y+.048*q.x-.086*q.y)+grit.g*.15);
  float sand=.94+.065*shadow+.11*(graininess-.5)+.065*ripple+.073*textureLight+.049*streak;
  base*=sand;
  base=mix(vec3(.859,.751,.541)*sand,base,smoothstep(.75,3.3,P.y+.68*grit.g));
  float gust=.51*n(q*.006+clock*.065)+.49*n(q*vec2(.011,.072)+clock*vec2(.19,.074));
  base=mix(base,vec3(.93,.72,.487),dust*smoothstep(.19,.79,gust)*.58);
  luma=1.;
  extinction=.000211;
 #endif
 base*=luma*(1.-.152*clamp(hollow,-.41,1.));
 #ifndef TIANSHAN
  vec3 bank=vec3(.559,.476,.307)*(.55+.62*graininess);
  base=mix(bank,base,smoothstep(.12,1.28,P.y+flecks*.27));
 #endif
 float shade=texture2D(shadeMap,vec2((q.x+1070.)/10240.,(q.y+768.)/1536.)).r;
 float span=1.-smoothstep(2.3,5.7,abs(q.y-(32.-P.y)*.97));
 vec2 delta=vec2(mod(q.x+16.,32.)-16.,q.y*.77);
 float pier=1.-smoothstep(1.6,3.7,length(delta));
 float contact=max(.87*span+.51*pier,shade*(1.-smoothstep(590.,765.,abs(q.y))));
 base*=1.-contact*vec3(.51,.44,.32)*(1.-.67*overcast);
 vec3 haze=mix(vec3(.502,.648,.755),vec3(.821,.86,.882),smoothstep(600.,8700.,dist));
 haze=mix(haze,vec3(.993,.898,.764),.48*back);
 #ifdef GUILIN
  float vapor=.62*smoothstep(320.,1640.,dist)*(1.-smoothstep(17.,124.,P.y+52.*(wind-.5)));
  haze=mix(vec3(.443,.599,.641),vec3(.675,.772,.803),smoothstep(660.,5070.,dist));
  base=mix(base,vec3(.807,.873,.839),vapor);
 #endif
 #ifdef BADAIN
  haze=mix(vec3(.894,.723,.569),vec3(.912,.829,.713),smoothstep(1100.,4800.,dist));
 #endif
 float fog=1.-exp(-dist*extinction*(.66+.42*exp(-max(0.,P.y)*.003)));
 float valley=.46*smoothstep(2850.,5810.,abs(eye.x));
 #ifdef TIANSHAN
  float summit=smoothstep(480.,1860.,P.y);
  valley*=1.-summit;
  fog*=1.-.38*summit;
  haze=mix(haze,vec3(.644,.756,.844),.61*summit);
 #endif
 base=mix(base,haze,1.-(1.-fog)*(1.-valley));
 gl_FragColor=vec4(base+back*.043,1.);
}`
