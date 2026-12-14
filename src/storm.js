// All cameras and the sound engine sample the same journey time. A strike
// illuminates the cloud first. Its thunder arrives after the propagation lag.
export const strikes=[
 // start, delay, bearing in radians from the window, lateral seed
 [4.2,1.24,.48,14],[17.7,2.84,1.42,36],[33.4,1.74,-.12,85],
 [46.8,.93,.83,6],[59.3,3.1,2.6,21],[82.2,1.47,.35,67],
 [96,2.44,1.67,32],[113.3,1.68,-.49,47],[129.4,1.05,.75,26],
 [139.9,2.93,2.16,34],[159.1,1.35,.26,77]
]
export function lightning(t,cloud,reduce=false){
 const event=strikes.find(([s])=>s<=t&&t-s<1.54)
 if(!event){cloud.set(0,0,0,0);return}
 const [s,lag,a,seed]=event,age=t-s
 const energy=1.14-.142*lag
 // A slower, dimmer, single pulse for reduced motion. No strobe.
 const intensity=reduce?.39*energy*Math.sin(Math.PI*age/1.54)**2
  :energy*Math.min(1,age*16)*Math.exp(-age*3.8)
 cloud.set(intensity,Math.sin(a),-Math.cos(a),reduce?-seed:seed)
}
export function thunderBetween(last,t){
 if(t<=last||t-last>.35)return
 return strikes.find(([at,lag])=>at+lag>last&&at+lag<=t)
}

// A crooked channel in sky directions, occluded by the existing terrain.
// Highlights are additive to the cloud rather than a white full-screen cut.
export const stormCloud=`
 float wander(float y,float seed){
  float r=seed;
  return (noise(vec2(11.*y,r))-.5)*.14+
   (noise(vec2(34.*y,r+.29))-.5)*.045+
   (noise(vec2(116.*y,r+.69))-.5)*.016+
   (noise(vec2(237.*y,r+.17))-.5)*.006;
 }
 vec3 thunderCloud(vec3 col,vec3 ray){
  if(rain<.99)return col;
  float h=max(0.,ray.y);
  vec2 uv=ray.xz/(h+.17)+cloudForm.yz+vec2(.026,-.017)*clock;
  float depth=.55*noise(uv*1.55)+.32*noise(uv*3.8)+.13*noise(uv*10.);
  col*=mix(vec3(1.),vec3(.58,.664,.735)*(.68+.59*depth),smoothstep(.006,.235,h));
  float power=discharge.x;
  if(power<=0.)return col;
  float facing=dot(ray.xz,discharge.yz);
  float x=dot(ray.xz,vec2(-discharge.z,discharge.y));
  float glow=exp(-4.6*length(vec2(x,h-.36)))*max(0.,facing);
  col+=vec3(.67,.771,1.)*power*(.09+glow*(.66+depth));
  if(facing<.62||abs(x)>.38||ray.y<0.)return col;
  float ink=max(.00083,.68*fwidth(x));
  float seed=abs(discharge.w);
  float side=sign(sin(seed));
  float spine=x+wander(h,seed)+side*.103*h;
  float fork=spine+side*(.247-h)*.52+.38*wander(h+3.,seed);
  float light=(1.-smoothstep(0.,ink*1.8,abs(spine)))+.31*exp(-abs(spine)*72.);
  light+=.53*(1.-smoothstep(0.,ink*1.19,abs(fork)))*smoothstep(.067,.22,h)*(1.-smoothstep(.238,.268,h));
  float veil=smoothstep(.0,.048,h)*(1.-smoothstep(.18,.48,h+.142*(depth-.5)));
  float core=discharge.w<0.?.49*smoothstep(.06,.33,power):smoothstep(.16,.59,power);
  return col+vec3(1.23,1.32,1.57)*light*veil*core;
 }`
