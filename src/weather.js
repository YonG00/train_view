import * as T from './three.module.min.js'

// Sample the view outside BEFORE rendering the seats, window frame and signs.
// The raindrop pattern lives on the train's glass, not on the viewport.
const weatherCode=`
uniform sampler2D viewColor;
uniform float rain,night,clock,throughGlass;
uniform mat3 world;
uniform vec2 field;
varying vec2 coord;

vec3 random3(vec2 cell){
 vec3 p=fract(cell.xyx*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.xxy+p.yzz)*p.zyx);
}
// Attached beads. Small drops cling to the surface for longer than the
// larger, gravity-flattened ones. Re-seed each site after a drop drains.
vec4 bead(vec2 pos,float scale,float speed,float density){
 vec2 uv=pos*scale;
 vec2 cell=floor(uv);
 vec3 seed=random3(cell);
 float clockAt=clock*speed*(.31+.65*seed.x)+seed.z;
 float age=fract(clockAt);
 vec3 r=random3(cell+floor(clockAt)*19.32);
 vec2 p=fract(uv)-(.18+.64*r.xy);
 float size=.029+.135*r.z*r.z;
 float start=smoothstep(.0,.047,age)*(1.-smoothstep(.69,1.,age));
 float scatter=step(seed.y,density)*start;
 p.x+=p.y*(r.x-.55)*.53;
 p.y+=.067*age*age;
 p.y*=.97-.21*r.z;
 p.x*=1.+.11*sin(p.y*25.+r.x*51.);
 vec2 n=p/size;
 float d=length(n);
 float blur=clamp(.61*fwidth(d)+.14,.15,1.1);
 float mask=1.-smoothstep(.89-blur,1.+blur,d);
 float rim=smoothstep(.34,.99,d);
 float shine=exp(-15.*dot(n+vec2(.25,.53),n+vec2(.25,.53)));
 return vec4(n*.67,shine*.31-rim*.155-.096*n.y,1.)*(scatter*mask);
}
// Wind drives water down and back along wandering paths. A rivulet has
// a leading drop, thinning meniscus and small separated satellite beads.
vec4 runnel(vec2 pos,vec2 scale,float speed){
 vec2 p=vec2(pos.x-.82*pos.y,pos.y)*scale;
 float lane=floor(p.x);
 vec3 seed=random3(vec2(lane,7.));
 float y=p.y+clock*speed*(.5+.67*seed.z)+seed.x*23.;
 y+=.098*sin(clock*3.22+seed.z*34.)+.014*sin(clock*7.71+seed.y*23.);
 float head=floor(y);
 vec3 r=random3(vec2(lane,head));
 float trail=fract(y)-.17;
 float path=.50+.139*sin(5.9*p.y+lane)+.041*sin(13.1*p.y+51.*seed.x)+.041*sin(25.1*p.y+lane)+.013*sin(56.4*p.y+lane);
 float x=fract(p.x)-path;
 float wet=step(r.x,rain*.61)*smoothstep(.0,.11,fract(y))*(1.-smoothstep(.21,.67,trail));
 float width=.034+.034*r.y;
 float radius=width*(.13+.87*exp(-max(0.,trail)*27.));
 float q=x/radius;
 float d=length(vec2(q,min(0.,trail)*4./width));
 float blur=clamp(.59*fwidth(d)+.081,.16,1.5);
 float film=(1.-smoothstep(.81-blur,1.+blur,d))*(.37+.63*exp(-max(0.,trail)*17.));
 float ridge=exp(-abs(trail+.003)*180.)*.23-.098*clamp(q,-1.,1.);
 float small=length(vec2(x*1.09,(fract(trail*24.)-.5)*.067));
 float mist=(1.-smoothstep(.004,.021,small))*smoothstep(.058,.133,trail);
 return vec4(clamp(q,-1.,1.),clamp(trail*29.,-1.,.4),ridge,1.)*wet*(film+.38*mist);
}
float spray(vec2 p,float speed){
 vec2 uv=vec2(p.x-(1.8+.44*speed)*p.y,p.y+clock*speed)*vec2(47.,14.);
 vec3 r=random3(floor(uv));
 vec2 f=fract(uv)-.5;
 float k=abs(f.x+(r.x-.5)*.65+f.y*(r.z-.5)*.64);
 float width=clamp(.52*fwidth(uv.x),.066,.53);
 return (1.-smoothstep(.0,width,k))*.1/width*(1.-smoothstep(.02,.39,abs(f.y)))*step(.76-.25*rain,r.z);
}
void main(){
 vec3 ray=world*vec3((2.*coord-1.)*field,-1.);
 vec2 pos=ray.xy/max(.12,abs(ray.z));
 vec4 drops=vec4(0.);
 float film=0.;
 if(throughGlass>0.){
  // The opposite side of the saloon is further from the eye.
  pos*=throughGlass;
  pos.x+=.019*sin(pos.y*9.+.6*sin(pos.x*11.));
  vec4 run=runnel(pos,vec2(9.,2.28),.51+.25*rain);
  run+=runnel(pos+5.711,vec2(14.,3.67),.63+.21*rain)*.66;
  film=clamp(run.w,0.,1.);
  drops=bead(pos,23.,.28,.16+.37*rain);
  drops+=bead(pos+7.32,49.,.43,.38+.42*rain)*.72;
  drops+=bead(pos-2.41,91.,.39,.23+.49*rain)*.46;
  drops=drops*(1.-film)+run;
 }
 vec3 color=texture2D(viewColor,coord).rgb;
 float amount=min(1.,drops.w);
 vec2 n=clamp(drops.xy,vec2(-1.),vec2(1.));
 vec2 lookup=clamp(coord-(.013+.011*rain)*n/field,.001,.999);
 vec3 bent=texture2D(viewColor,lookup).rgb;
 vec3 reflected=mix(vec3(.10,.169,.18),vec3(.80,.856,.87),smoothstep(-.28,.29,-n.y));
 reflected*=1.-night*.77;
 color=mix(color,mix(bent,reflected,.37),amount);
 color+=drops.z*(1.-night*.58);
 color+=.051*(1.-night*.53)*rain*spray(ray.xy/max(.2,abs(ray.z)),2.36);
 if(rain>.96){
  vec2 pane=ray.xy/max(.22,abs(ray.z));
  color+=vec3(.121,.138,.156)*spray(pane*1.37,3.18);
  color+=vec3(.09,.105,.122)*spray(pane*2.32+1.92,1.89);
 }
 gl_FragColor=vec4(color,1.);
}
`

export function rainPass({rain,night}){
 const uniforms={rain,night,viewColor:{value:null},world:{value:new T.Matrix3()},
  field:{value:new T.Vector2()},clock:{value:0},throughGlass:{value:1}}
 const screen=new T.Scene(),camera=new T.Camera(),size=new T.Vector2()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:weatherCode
 }))
 quad.frustumCulled=false
 screen.add(quad)
 const views=[]
 return (renderer,eye,time,external,target,draw)=>{
  if(!rain.value)return draw(target)
  // Allocate only in wet weather. Keep separate targets for the two sides
  // to avoid resizing a full-screen texture twice on every frame.
  const id=Number(Boolean(target))
  const view=views[id]??=new T.WebGLRenderTarget(1,1)
  if(target)size.set(target.width,target.height)
  else renderer.getDrawingBufferSize(size)
  view.setSize(size.x,size.y)
  draw(view)
  uniforms.viewColor.value=view.texture
  uniforms.world.value.setFromMatrix4(eye.matrixWorld)
  const p=eye.projectionMatrix.elements
  uniforms.field.value.set(1/p[0],1/p[5])
  uniforms.clock.value=time
  uniforms.throughGlass.value=external?0:target?4.1:1
  renderer.setRenderTarget(target)
  renderer.render(screen,camera)
  if(target)renderer.setRenderTarget(null)
 }
}
