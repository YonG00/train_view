// Project expanding impact rings onto XZ, never onto screen coordinates.
// A thin leading lip, a dark trough and a weaker echo travel away from
// each strike. Fade waves below one pixel into a fine roughness term.
export const ripples=`
vec3 splashHash(vec2 index){
 vec3 p=fract(index.xyx*vec3(.1099,.1137,.1371));
 p+=dot(p,p.yzx+25.91);
 return fract((p.xxy+p.yzz)*p.zyx);
}
vec4 impact(vec2 q,float t,float wet,float footprint){
 vec3 seed=splashHash(floor(q));
 float cycle=t*(1.22+1.17*seed.x)+seed.z;
 float age=fract(cycle);
 vec3 r=splashHash(floor(q)+37.31*floor(cycle));
 vec2 p=fract(q)-(.201+.598*r.xy);
 float d=length(p);
 float front=d-(.121+.177*seed.y)*sqrt(age);
 float width=.018+.016*age+min(.062,.37*footprint);
 float a=front/width;
 float lip=exp(-a*a);
 float trough=exp(-pow(abs(a+1.52),2.));
 float echo=exp(-pow(abs(a+3.14),2.));
 float crown=exp(-d*d*420.-age*16.);
 float strength=(.54+.64*seed.x)*step(r.z,.17+.67*wet)*(1.-smoothstep(.24,1.,age))*(1.-smoothstep(.28,.38,d));
 strength*=.032/width;
 vec2 slope=p/max(.002,d)*(lip-trough+.49*echo);
 return vec4(slope,lip-.85*trough+.47*echo,crown)*strength;
}
vec4 waterRain(vec2 p,float t,float detail){
 vec4 v=vec4(0.);
 if(rain>0.){
  float stepSize=max(length(dFdx(p)),length(dFdy(p)));
  float seen=1.-smoothstep(.48,1.95,stepSize);
  if(seen>.0){
   v=impact(mat2(.96,-.28,.28,.96)*p*.61,t,rain,.61*stepSize);
   v+=impact(mat2(.84,.55,-.55,.84)*p*.93+13.3,t*.87,rain,.93*stepSize)*.93;
   v+=impact(mat2(.435,-.9,.9,.435)*p*1.25-11.36,t*.93,rain,1.25*stepSize)*rain*.64;
   v*=seen;
  }
  // Short bright flecks survive when the rings are foreshortened.
  vec2 at=p*.54;
  vec3 seed=splashHash(floor(at));
  float age=fract(t*2.21+seed.z);
  vec2 drop=fract(at)-.25-.5*splashHash(floor(at)+floor(t*2.21+seed.z)*17.).xy;
  float hit=exp(-age*17.-dot(drop,drop)*146.);
  v.w+=hit*rain*(1.-smoothstep(.9,3.2,stepSize));
  float spray=.17*detail;
  v.xy+=vec2(spray,-spray)*rain;
  v.z+=spray*rain;
 }
 return v;
}
vec3 wetSurface(vec3 c,vec4 wave,float distanceToEye){
 float fade=exp(-distanceToEye*mist);
 vec3 skyLight=mix(vec3(.9,.95,1.),vec3(.19,.29,.49),night);
 return c+fade*skyLight*(.188*wave.z+.83*wave.w);
}
`
