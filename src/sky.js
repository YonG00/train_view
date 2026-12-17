import {stormCloud} from './storm.js?v=li11'
import {sunriseRadius} from './horizon.js?v=range8'
import {skyUniforms} from './climate.js?v=pass16'

// Spherical cloud coordinates are shared by the sky and its mirror image.
export const skyCode=skyUniforms+`
 varying vec3 P;
 uniform sampler2D sky,grain;
 uniform float clock,mirrored;
 #ifdef PRAIRIE
  uniform float prairieCloud;
 #endif
 #ifdef BADAIN
  uniform float dust;
 #endif
 float noise(vec2 q){return texture2D(grain,q/256.,-.3).r;}
 ${stormCloud}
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
  // Rotate the dome rather than scrolling a flat background. The texture,
  // upper cloud deck and low broken layer share one seed and one clock.
  float spin=cloudForm.x,kind=cloudForm.w;
  vec2 bearing=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*ray.xz;
  vec2 uv=vec2(.48+atan(bearing.x,-bearing.y)*.159155,asin(clamp(h,0.,1.))*.63662);
  vec2 drift=clock*vec2(.000045,0.);
  vec3 clouds=texture2D(sky,uv+drift).rgb;
  vec3 patchSky=texture2D(sky,vec2(.21-.159155*bearing.x,uv.y)+drift).rgb;
  clouds=mix(clouds,patchSky,smoothstep(.89,.97,bearing.y/max(.001,length(bearing))));
  vec2 plane=bearing/(h+.137);
  vec2 q0=cloudForm.yz+clock*vec2(.012,-.005);
  vec2 warp=vec2(noise(q0+plane*1.14),noise(q0.yx+plane*.84))-.5;
  plane+=.46*warp;
  vec2 q1=q0+plane*(kind==1.?vec2(1.54,2.82):kind==2.?vec2(3.8):vec2(1.76));
  #ifdef PRAIRIE
   q1+=vec2(clock*.031,0.)*prairieCloud;
  #endif
  float body=noise(q1)*.48+noise(q1*2.07)*.27+noise(q1*4.23)*.16+noise(q1*8.46)*.09;
  float high=noise(q0+plane*vec2(1.13,4.85))*.67+noise(q0*.44+plane*vec2(2.9,9.6))*.33;
  float cloud=smoothstep(kind==0.?.62:kind==3.?.38:.51,.77,body+.11*(high-.5));
  float edge=dot(clouds,vec3(.4,.46,.14));
  float cover=smoothstep(.53,.956,edge+.09*h);
  cover*=kind==0.?.24:kind==1.?.45:.84;
  float wisps=smoothstep(.47,.79,high)*smoothstep(.01,.24,h)*(kind==1.?.31:.13);
  float puff=max(wisps,(kind==1.?.57:1.)*cloud*smoothstep(.018,.12,h));
  float height=smoothstep(-.054,.54,h);
  vec3 day=mix(vec3(.757,.85,.921),vec3(.061,.344,.652),sqrt(height));
  day=mix(day,clouds*vec3(1.037,1.04,1.03),.24+.67*cover);
  vec3 rim=mix(vec3(.643,.733,.816),vec3(1.,.993,.968),smoothstep(.34,.73,body+.09*a));
  day=mix(day,rim,puff*.79);
  #ifdef TIANSHAN
   vec3 alpine=mix(vec3(.689,.825,.946),vec3(.037,.228,.491),smoothstep(.014,.535,h));
   day=mix(day,alpine,(1.-.79*max(cover,puff))*.52);
  #endif
  #ifdef PRAIRIE
   day=mix(day,rim,prairieCloud*.92*smoothstep(.38,.68,body)*smoothstep(.031,.137,h));
  #endif
  cover=max(cover,puff);
  day+=vec3(1.,.879,.667)*(.146*pow(a,5.)+.17*pow(a,52.));
  vec3 col=day;
  if(dusk>.0){
   // Long grazing paths warm the low atmosphere. Keep the illuminated
   // sector around the sun and carry the same light up the cloud bases.
   float path=exp(-3.08*h);
   float facing=pow(max(0.,a),3.);
   float scatter=pow(a,12.)*exp(-1.5*h);
   vec3 zenith=vec3(.292,.411,.565);
   vec3 horizon=mix(vec3(.788,.695,.665),vec3(.98,.694,.487),facing);
   vec3 air=mix(zenith,horizon,path);
   air+=vec3(.102,.052,.045)*exp(-2.5*h)*(.23+.77*facing);
   air+=vec3(.169,.122,.047)*scatter;
   float light=smoothstep(.37,.91,.57*edge+.43*body+.12*high);
   vec3 shade=mix(vec3(.396,.437,.534),vec3(.684,.556,.523),path);
   vec3 lit=mix(vec3(.808,.715,.673),vec3(1.,.751,.515),facing);
   vec3 cloudTone=mix(shade,lit,light*(.36+.59*path+.23*facing));
   cloudTone+=vec3(.175,.096,.037)*scatter;
   col=mix(air,cloudTone,cover*.83*smoothstep(.013,.14,h));
  }
  if(night>.0){
   vec3 midnight=mix(vec3(.127,.224,.374),vec3(.012,.023,.079),sqrt(smoothstep(0.,.56,h)));
   midnight+=clouds*vec3(.083,.095,.121)*cover;
   vec2 s=uv*vec2(4.,1.);
   float sparkle=stars(s,75.)+.54*stars(s,142.);
   col=midnight+sparkle*(1.-cover*.92)*smoothstep(.023,.175,h)*vec3(.84,.915,1.);
  }
  float d=length(ray-sunDir);
  if(twilight<.5){
   float r=.016+.006*night;
   float disc=1.-smoothstep(r-.0017,r+.0017,d);
   vec3 tint=mix(vec3(1.,.769,.398),vec3(.55,.748,1.),night);
   col+=tint*(1.-.51*cover)*(.59*exp(-d*18.)+.25*exp(-d*5.))*(1.-.42*night);
   col=mix(min(col,vec3(1.)),mix(vec3(1.,.976,.817),vec3(.913,.953,1.),night),disc*(1.-.24*cover));
  }
  float dawn=twilight*(1.-dusk);
  if(dawn>.0){
   // Low-angle extinction reddens the disk and softens the sky around it.
   vec3 rose=mix(vec3(.793,.426,.368),vec3(.914,.628,.54),smoothstep(.0,.17,h));
   rose=mix(rose,vec3(.291,.438,.637),smoothstep(.056,.52,h));
   vec3 lit=mix(vec3(.438,.38,.474),vec3(1.,.746,.562),smoothstep(.55,.99,edge));
   col=mix(rose,lit,cover*.76*smoothstep(.029,.26,h));
   col+=vec3(.136,.115,.049)*exp(-5.4*d);
   col+=vec3(.062,.041,.005)*exp(-26.*d);
   col*=mix(vec3(.49,.56,.72),vec3(1.04,1.03,1.02),morning);
   col+=vec3(.31,.105,.049)*pow(a,13.)*exp(-h*4.)*(.62+.38*morning);
   col=mix(col,day,.33*morning*smoothstep(.04,.37,h));
  }
  if(overcast>.0){
   vec2 q=bearing/(.12+h)*1.63+q0;
   float cloud=noise(q)*.53+noise(q*2.46)*.26+noise(q*5.9)*.14+noise(q*14.2)*.07;
   vec3 grey=skyTint*(.82-.29*sqrt(height)+(.41*cloud+.36*edge-.364)*smoothstep(0.,.16,h));
   grey+=vec3(.119,.111,.098)*(1.-rain)*pow(a,4.)*(1.-night);
   col=mix(col,grey,overcast);
  }
  // In thick fog, merge the far ridge and the low sky into one air layer.
  float fogBank=smoothstep(.00015,.0039,mist);
  col=mix(skyTint,col,smoothstep(-.013+.094*fogBank,.061+.267*fogBank,h));
  #ifdef TIANSHAN
   // In falling snow the extinction distance can be shorter than the
   // distance to the summit. Match the sky to the obscured skyline.
   col=mix(col,skyTint,smoothstep(.00035,.00149,mist)*(1.-smoothstep(.318,.57,h)));
  #endif
  if(dusk>.0&&overcast<.75){
   col+=vec3(.115,.106,.069)*exp(-18.*d);
   if(mirrored<.5){
    float aa=clamp(.6*fwidth(d),.00034,.002);
    float disc=1.-smoothstep(${sunriseRadius}-aa,${sunriseRadius}+aa,d);
    col=mix(col,vec3(1.,.953,.786),disc*(1.-.34*cover));
   }
  }
  if(dawn>.0&&overcast<.75&&mirrored<.5){
   // Cut the disc at the physical horizon after the haze pass. Avoid bloom.
   // A shallow layer of humidity filters the bottom more strongly.
   vec3 offset=ray-sunDir;
   offset.y*=1.+.069*exp(-max(sunDir.y,0.)*37.);
   float dist=length(offset),radius=${sunriseRadius};
   float aa=clamp(.6*fwidth(dist),.00034,.002);
   float visible=1.-smoothstep(radius-aa,radius+aa,dist);
   float top=smoothstep(-radius,radius,offset.y);
   float high=smoothstep(.004,.077,h);
   vec3 discColor=mix(vec3(.979,.119,.054),vec3(1.,.397,.118),top);
   discColor=mix(discColor,vec3(1.,.671,.315),high*.87);
   float limb=smoothstep(.73,1.,dist/radius);
   discColor*=1.-limb*.054;
   vec2 bandUV=vec2(uv.x*139.,h*229.)+vec2(.012*clock,0.);
   float veil=.57*noise(bandUV)+.29*noise(bandUV*2.57)+.14*noise(bandUV*5.3);
   float haze=smoothstep(.46,.78,veil)*exp(-h*18.);
   col=mix(col,vec3(.722,.359,.342),.17*haze);
   col+=vec3(.095,.049,.011)*exp(-abs(dist-radius)*93.);
   visible*=smoothstep(0.,aa,ray.y);
   col=mix(col,discColor,visible);
   col=mix(col,vec3(.972,.603,.416),(.09+.52*haze)*visible);
   col=mix(col,vec3(.766,.432,.378),.21*haze);
   col=mix(col,vec3(.796,.376,.288),.13*exp(-h*188.));
   col=mix(col,skyTint,smoothstep(.0,.003,-ray.y-.0017));
  }
  #ifdef BADAIN
   vec3 sand=mix(vec3(.842,.649,.435),vec3(.18,.152,.14),night);
   col=mix(col,sand,dust*(.94-.43*h+.11*(body-.5)));
  #endif
  gl_FragColor=vec4(thunderCloud(col,ray),1.);
 }`
