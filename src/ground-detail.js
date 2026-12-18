// Metre-space detail for low viewpoints. Each band uses the ground footprint
// of a pixel to fade before the geometry becomes subpixel at grazing angles.
export const groundDetail=`
 uniform float raisedTrack;
 float terrainGrain(vec2 p){return texture2D(grain,p/256.,-.21).r-.5;}
 vec3 verge(vec3 col,vec2 p,float d,float sand){
  if(d>115.)return col;
  vec2 uv=mat2(.887,.462,-.462,.887)*p;
  float curl=terrainGrain(uv*.83);
  float clump=terrainGrain(uv*vec2(2.1,4.7)+curl*.6);
  float fiber=terrainGrain((uv+.055*clump)*vec2(9.2,21.7));
  float flank=terrainGrain((p+.085*curl)*vec2(23.,12.));
  float lawn=clump*.23+fiber*.38+flank*.29;
  float flecks=smoothstep(.18,.52,flank+fiber*.62);
  float sandRipples=terrainGrain(uv*vec2(1.26,7.7)+curl*1.56);
  float beach=.08*sandRipples+.184*flank+.131*fiber;
  vec3 coat=col*(1.+mix(lawn,beach,sand));
  coat+=vec3(.103,.09,.038)*flecks*(1.-sand);
  return mix(col,coat,1.-smoothstep(16.,115.,d));
 }
 vec3 snowDrifts(vec3 col,vec2 p,float d){
  if(d>143.)return col;
  vec2 wind=mat2(.866,-.5,.5,.866)*p;
  float bank=terrainGrain(.34*wind);
  float sweep=terrainGrain(wind*vec2(.74,3.28)+bank*1.62);
  float ripples=terrainGrain(wind*vec2(2.8,9.4)+vec2(sweep,bank*3.));
  float crystal=terrainGrain(p*16.2);
  float relief=.078*bank+.088*sweep+.091*ripples+.133*crystal;
  vec3 frost=vec3(1.,.87,.65)*relief;
  // Blue on the sheltered lip of each drift, neutral on the lit surface.
  frost-=vec3(.054,.037,.019)*smoothstep(.19,.58,sweep-.41*ripples);
  return col+frost*(1.-smoothstep(14.,143.,d));
 }
`
