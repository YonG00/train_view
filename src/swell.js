import * as T from './three.module.min.js'

// [wave vector x/z, angular frequency, amplitude, phase]. Keep the CPU
// samples for hulls and the GPU wave train in the same coordinate system.
const swells=[
 [.031,.124,1.118,.34,0],[-.095,.178,1.408,.235,1.9],
 [.15,.257,1.71,.136,4.3],[-.304,.367,2.16,.082,1.1],
 [.026,.79,2.78,.041,2.7]
]
export function seaLevel(x,z,time,storm){
 let sum=0
 for(const [a,b,w,h,p] of swells){
  const signal=Math.sin(a*x+b*z-w*time+p)
  sum+=h*(signal+.16*(signal*signal-.5))
 }
 return sum*(1+storm*1.42)
}

const bands=swells.map(([a,b,w,h,p])=>
 ' band(vec2('+a+','+b+'),'+w+','+h+','+p.toFixed(1)+',q,wave);').join('\n')
export const swellCode=`
uniform float clock,rain;
void band(vec2 k,float w,float amp,float phase,vec2 q,inout vec3 v){
 float angle=dot(k,q)-clock*w+phase;
 float s=sin(angle);
 v+=amp*vec3(k*cos(angle)*(1.+.32*s),s+.16*(s*s-.5));
}
vec3 swellAt(vec2 q){
 vec3 wave=vec3(0.);
 ${bands}
 return wave*(1.+1.42*rain);
}`

// The incoming crest and the thinner backwash have different periods.
// Both the mesh and the foam shader use these phases in world metres.
export const surfCode=`
 vec2 breakers(float x,float d,float t){
  float bend=.74*sin(.081*x-.19*t)+.43*sin(.176*x+.36*t);
  return vec2(.344*d+1.77*t+bend,.191*d+1.32*t+.66*sin(.093*x+.73*t)-.38*bend);
 }`

// Fine spacing beside the viaduct, gradually coarser towards the horizon.
// Heights depend only on absolute world position, never on a moving UV.
export function seaMesh(uniforms,coastLine,fragmentShader){
 const geometry=new T.PlaneGeometry(2,2,400,208)
 const p=geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=(p.getY(i)+1)*.5
  const x=u*282+Math.sign(u)*21900*Math.pow(Math.abs(u),16)
  const d=-230+v*554+22000*Math.pow(v,13)
  p.setXYZ(i,x,0,-d)
 }
 const vertexShader=swellCode+coastLine+surfCode+`
 varying vec3 P;
 varying vec3 swellData;
 void main(){
  vec2 q=position.xz+vec2(cameraPosition.x,0.);
  float depth=-q.y-shore(q.x);
  vec3 wave=swellAt(q);
  float range=length(q-cameraPosition.xz);
  wave*=1.-smoothstep(340.,940.,range);
  float surf=1.-smoothstep(3.,65.,abs(depth));
  vec2 angle=breakers(q.x,depth,clock);
  vec2 s=sin(angle);
  float power=.31+.31*rain;
  float breaker=power*(s.x+.52*s.y+.38*(s.x*s.x-.5));
  float slope=power*dot(cos(angle),vec2(.344*(1.+.76*s.x),.09932));
  float beachSlope=.5*(shore(q.x+1.)-shore(q.x-1.));
  wave*=1.-.69*surf;
  wave+=surf*vec3(-slope*beachSlope,-slope,breaker);
  P=vec3(q.x,wave.z,q.y);
  swellData=wave;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader,fragmentShader}))
 mesh.frustumCulled=false
 return mesh
}
