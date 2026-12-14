import {skyUniforms} from './climate.js'

// Spherical cloud coordinates are shared by the sky and its mirror image.
export const skyCode=skyUniforms+`
 varying vec3 P;
 uniform sampler2D sky,grain;
 uniform float clock;
 float noise(vec2 q){return texture2D(grain,q/256.,-.3).r;}
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
 }
 float stars(vec2 uv,float size){
  vec2 q=uv*size,id=floor(q);
  vec2 center=.19+.62*vec2(hash(id),hash(id+63.26));
  float r=length(fract(q)-center);
  float k=hash(id-12.37);
  return smoothstep(.954,.999,k)*exp(-r*r*134.)*min(1.,.24/max(.01,fwidth(q.y)));
 }
 void main(){
  vec3 ray=normalize(P-cameraPosition);
  float h=max(0.,ray.y),a=max(0.,dot(ray,sunDir));
  vec2 uv=vec2(.48+atan(ray.x,-ray.z)*.159155,asin(clamp(h,0.,1.))*.63662);
  vec3 clouds=texture2D(sky,uv+vec2(.000063*clock,0.)).rgb;
  float edge=dot(clouds,vec3(.4,.46,.14));
  float cover=smoothstep(.53,.956,edge+.09*h);
  float height=smoothstep(-.054,.54,h);
  vec3 day=mix(vec3(.757,.85,.921),vec3(.061,.344,.652),sqrt(height));
  day=mix(day,clouds*vec3(1.037,1.04,1.03),.24+.67*cover);
  day+=vec3(1.,.879,.667)*(.146*pow(a,5.)+.17*pow(a,52.));
  vec3 top=mix(vec3(.204,.455,.72),vec3(.158,.161,.388),dusk);
  vec3 band=mix(vec3(1.,.681,.581),vec3(.86,.314,.28),dusk);
  vec3 afterglow=mix(band,top,smoothstep(.015,.55,h));
  afterglow=mix(afterglow,skyTint,exp(-h*13.));
  afterglow+=vec3(.41,.197,.041)*pow(a,6.)*exp(-h*3.);
  vec3 cloudLight=mix(vec3(.308,.271,.401),vec3(1.,.655,.447),smoothstep(.49,.97,edge));
  cloudLight+=vec3(.36,.185,.137)*pow(a,9.);
  afterglow=mix(afterglow,cloudLight,cover*.84);
  vec3 col=mix(day,afterglow,twilight);
  if(night>.0){
   vec3 midnight=mix(vec3(.127,.224,.374),vec3(.012,.023,.079),sqrt(smoothstep(0.,.56,h)));
   midnight+=clouds*vec3(.083,.095,.121)*cover;
   vec2 s=uv*vec2(4.,1.);
   float sparkle=stars(s,75.)+.54*stars(s,142.);
   col=midnight+sparkle*(1.-cover*.92)*smoothstep(.023,.175,h)*vec3(.84,.915,1.);
  }
  float d=length(ray-sunDir);
  float r=mix(.016,.028,twilight)+.006*night;
  float disc=1.-smoothstep(r-.0017,r+.0017,d);
  vec3 tint=mix(vec3(1.,.769,.398),vec3(.55,.748,1.),night);
  col+=tint*(1.-.51*cover)*(.59*exp(-d*18.)+.25*exp(-d*5.))*(1.-.42*night);
  col=mix(min(col,vec3(1.)),mix(vec3(1.,.976,.817),vec3(.913,.953,1.),night),disc*(1.-.24*cover));
  if(overcast>.0){
   vec2 q=ray.xz/(.12+h)*1.63+clock*vec2(.019,.002);
   float cloud=noise(q)*.53+noise(q*2.46)*.26+noise(q*5.9)*.14+noise(q*14.2)*.07;
   vec3 grey=skyTint*(.82-.29*sqrt(height)+(.41*cloud+.36*edge-.364)*smoothstep(0.,.16,h));
   grey+=vec3(.119,.111,.098)*(1.-rain)*pow(a,4.)*(1.-night);
   col=mix(col,grey,overcast);
  }
  // In thick fog, merge the far ridge and the low sky into one air layer.
  float fogBank=smoothstep(.0015,.0039,mist);
  col=mix(skyTint,col,smoothstep(-.013+.094*fogBank,.061+.267*fogBank,h));
  gl_FragColor=vec4(col,1.);
 }`
