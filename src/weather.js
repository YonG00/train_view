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
// A little gravity and strong lateral wind. Individual drops collect,
// stretch downwind and leave a narrow tail before slipping off.
vec4 beads(vec2 pos,float scale,float speed){
 vec2 tile=pos*scale;
 vec3 r=random3(floor(tile));
 float age=fract(clock*speed*(.54+.75*r.z)+r.y);
 float drift=age*age*age;
 vec2 center=.25+.52*r.xy+vec2(.21,.16)-vec2(.39,.33)*drift;
 vec2 v=fract(tile)-center;
 float radius=(.042+.097*r.z)*smoothstep(.0,.16,age)*(1.-smoothstep(.82,1.,age));
 float along=dot(v,vec2(.759,.651)),side=dot(v,vec2(-.651,.759));
 float tail=radius*(.35+1.6*drift);
 float d=length(vec2(side,along-clamp(along,0.,tail)))+max(0.,along)*.37;
 float aa=min(.12,max(.008,fwidth(d)*.61));
 float mask=(1.-smoothstep(radius-aa,radius+aa,d))*step(.58-.46*rain,r.x);
 vec2 n=v/max(radius,.02);
 float rim=smoothstep(.3,1.,d/max(radius,.02));
 float spec=exp(-13.*dot(n+vec2(.28,.47),n+vec2(.28,.47)));
 return vec4(n, .64*spec-.21*rim+.12*n.y,1.)*mask;
}
float slant(vec2 p,float speed){
 vec2 uv=vec2(p.x-(1.16+.18*speed)*p.y,p.y+clock*speed)*vec2(65.,6.1);
 vec3 r=random3(floor(uv));
 vec2 f=fract(uv)-.5;
 float k=abs(f.x+(r.x-.5)*.63+f.y*(r.z-.5)*.54);
 float width=clamp(.5*fwidth(uv.x),.086,.43);
 float line=1.-smoothstep(.0,width,k);
 return line*.1/width*(1.-smoothstep(.032,.19+.25*r.x,abs(f.y+.34*(r.y-.5))))*step(.66-.32*rain,r.z);
}
void main(){
 vec3 ray=world*vec3((2.*coord-1.)*field,-1.);
 vec2 pos=ray.xy/max(.12,abs(ray.z));
 vec4 drops=vec4(0.);
 if(throughGlass>0.){
  drops=beads(pos,14.,.14+.14*rain)+beads(pos*1.1+4.17,34.,.21+.18*rain)*.68;
  drops*=1.-smoothstep(2.0,6.,length(pos));
 }
 vec3 color=texture2D(viewColor,coord-.009*drops.xy/field).rgb;
 float streak=slant(pos,1.64)+.65*slant(pos*1.51+3.8,2.32);
 color+=(drops.z*.79+rain*streak*.174)*(1.-night*.67);
 gl_FragColor=vec4(color,1.);
}`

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
  uniforms.throughGlass.value=external?0:1
  renderer.setRenderTarget(target)
  renderer.render(screen,camera)
  if(target)renderer.setRenderTarget(null)
 }
}
