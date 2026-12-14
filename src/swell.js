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
 for(const [a,b,w,h,p] of swells)sum+=Math.sin(a*x+b*z-w*time+p)*h
 return sum*(1+storm*1.42)
}

const bands=swells.map(([a,b,w,h,p])=>
 ' band(vec2('+a+','+b+'),'+w+','+h+','+p.toFixed(1)+',q,wave);').join('\n')
export const swellCode=`
uniform float clock,rain;
void band(vec2 k,float w,float amp,float phase,vec2 q,inout vec3 v){
 float angle=dot(k,q)-clock*w+phase;
 v+=amp*vec3(k*cos(angle),sin(angle));
}
vec3 swellAt(vec2 q){
 vec3 wave=vec3(0.);
 ${bands}
 return wave*(1.+1.42*rain);
}`

// Fine spacing beside the viaduct, gradually coarser towards the horizon.
// Heights depend only on absolute world position, never on a moving UV.
export function seaMesh(uniforms,coastLine,fragmentShader){
 const geometry=new T.PlaneGeometry(2,2,400,208)
 const p=geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=(p.getY(i)+1)*.5
  const x=u*282+Math.sign(u)*21900*Math.pow(Math.abs(u),16)
  const d=-100+v*424+22000*Math.pow(v,13)
  p.setXYZ(i,x,0,-d)
 }
 const vertexShader=swellCode+coastLine+`
 varying vec3 P;
 varying vec3 swellData;
 void main(){
  vec2 q=position.xz+vec2(2.*floor(cameraPosition.x*.5),0.);
  float depth=-q.y-shore(q.x);
  vec3 wave=swellAt(q);
  float range=length(q-cameraPosition.xz);
  wave*=1.-smoothstep(340.,940.,range);
  float surf=1.-smoothstep(3.,58.,abs(depth));
  float phase=.354*depth+clock*1.83+.68*sin(q.x*.109+clock*.31)+.41*sin(q.x*.057);
  float peak=sin(phase);
  float lift=(.235+.22*rain)*surf;
  wave.z=wave.z*(1.-.69*surf)+lift*(peak+.36*peak*peak);
  wave.y-=lift*.354*cos(phase)*(1.+.72*peak);
  P=vec3(q.x,wave.z,q.y);
  swellData=wave;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader,fragmentShader}))
 mesh.frustumCulled=false
 return mesh
}
