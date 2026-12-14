import {swellCode,seaLevel} from './swell.js'
import * as T from './three.module.min.js'

// One mesh per trawler, including the rigging. The hull sections are
// [longitudinal station, half beam, sheer], stern to bow, in metres.
function trawler(paint,roof,long){
 const points=[],colors=[]
 function quad(color,a,b,c,d){
  const tint=new T.Color(color)
  for(const p of [a,b,d,b,c,d]){
   points.push(...p);colors.push(tint.r,tint.g,tint.b)
  }
 }
 function block(c,x,y,z,l,h,w,slope=0){
  const corner=(i,j,k)=>[x+i*l*.5,y+j*h*.5+i*slope,z+k*w*.5]
  for(const s of [-1,1]){
   quad(c,corner(-1,-1,s),corner(1,-1,s),corner(1,1,s),corner(-1,1,s))
   quad(c,corner(s,-1,-1),corner(s,1,-1),corner(s,1,1),corner(s,-1,1))
   quad(c,corner(-1,s,-1),corner(-1,s,1),corner(1,s,1),corner(1,s,-1))
  }
 }
 const stations=[[-10,2.01,1.93],[-8,2.53,1.77],[-4,2.76,1.71],[2,2.7,1.82],
  [5,2.42,1.97],[7.9,1.71,2.31],[9.9,.79,2.77],[11,.025,3.19]]
 const iron=0x414849,navy=0x162833,ivory=0xe6dcc6,wood=0xac8356
 for(let i=1;i<stations.length;i++){
  const p=stations[i-1],q=stations[i]
  const rim=([x,w,y],s,h=0)=>[x,y+h,s*w]
  const keel=([x,w],s)=>[x*.89,-.55,w*s*.76]
  for(const s of [-1,1]){
   quad(paint,keel(p,s),keel(q,s),rim(q,s),rim(p,s))
   for(const [c,y,h] of [[navy,-.49,.25],[ivory,-.22,.14],[wood,-.042,.13]]){
    quad(c,rim(p,s*1.01,y),rim(q,s*1.01,y),rim(q,s*1.01,y+h),rim(p,s*1.01,y+h))
   }
  }
  quad(wood,rim(p,-1),rim(p,1),rim(q,1),rim(q,-1))
 }
 block(paint,-9.78,.8,0,.32,2.2,4.04)
 const x=long?-3.5:1
 block(ivory,x,2.45,0,5.7,1.54,4.22)
 block(navy,x,3.58,0,5.43,.92,4.13)
 for(const side of [-1,1]){
  for(let i=0;i<=4;i++)block(ivory,x-2.69+1.34*i,3.55,side*2.07,.16,1.05,.14)
  for(let i=0;i<4;i++)block(iron,-8+3.8*i,1.23,side*2.63,.55,1.09,.32)
  block(iron,-6.6,5.88,side*1.53,.14,8.3,.13)
  block(iron,-4.8,6.96,side*1.53,3.6,.065,.07,-2.63)
  block(iron,-8.23,7.61,side*1.53,3.26,.13,.13,1.96)
  for(let i=0;i<4;i++)block(ivory,5+i*1.51,2.68+i*.29,side*(2.42-.52*i),.089,1.16,.1)
  block(ivory,6.96,3.58,side*1.91,4.2,.096,.12,.4)
 }
 block(wood,-6.6,9.67,0,.19,.19,5.8)
 block(roof,x,4.18,0,6.14,.29,4.72)
 block(ivory,x+.2,4.51,0,1.42,.38,1.56)
 block(iron,x+.12,6.88,0,.152,5.24,.15)
 block(iron,x+.12,8.15,0,2.71,.136,.13)
 block(0xd33219,x-.93,9,0,2.1,1.27,.082,.09)
 block(roof,long?2:-3,2.39,0,2.42,.99,2.95)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

function wash(uniforms){
 // Disturbance is attached to the boat but its crest pattern moves aft.
 const mat=new T.ShaderMaterial({
  uniforms:{clock:uniforms.clock,rain:uniforms.rain,grain:uniforms.grain},transparent:true,depthWrite:false,
  vertexShader:swellCode+`
   varying vec2 boat;
   void main(){
    boat=vec2(position.x-24.,position.y);
    vec4 p=modelMatrix*vec4(boat.x,0.,-boat.y,1.);
    p.y=swellAt(p.xz).z+.082;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   uniform sampler2D grain;uniform float clock;
   varying vec2 boat;
   void main(){
    float tail=9.-boat.x;
    float n=texture2D(grain,(boat*vec2(.88,1.27)+vec2(clock*4.2,0.))/256.).r;
    float width=abs(boat.y+.95*(n-.5));
    float rim=abs(width-.237*tail-.52);
    float white=(1.-smoothstep(.06,1.2+.033*max(0.,tail),rim))*smoothstep(0.,3.,tail);
    white+=smoothstep(14.,22.,tail)*(1.-smoothstep(.82,3.95,width))*.69;
    white*=1.-smoothstep(14.,66.,tail);
    float contact=(1.-smoothstep(.67,1.5,length(boat/vec2(10.2,3.2))));
    gl_FragColor=vec4(mix(vec3(.029,.145,.166),vec3(.934,.985,.96),clamp(white*1.42,0.,1.)),
      max(contact*.66,white*(.31+.62*n)));
   }`
 })
 const g=new T.PlaneGeometry(76,40,38,20)
 g.boundingSphere=new T.Sphere(new T.Vector3(-24,0,0),44)
 return {g,mat}
}

export function fishing(scene,uniforms){
 const shapes=[trawler(0x136187,0x298caa,false),trawler(0xa23b26,0x1572a0,true),trawler(0x126766,0xc05a36,true)]
 const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const wake=wash(uniforms)
 // Position at closest approach, heading, speed and scale. Moving boats
 // follow short channels in open water. The ones at the rafts are moored.
 const moorings=[
  [43,235,.14,3.8,1.22],[361,466,2.99,2.7,.88],[915,215,3.21,2.9,.91],
  [1200,360,.13,0,1],[2310,277,3.31,3.2,1.16],[2810,205,-.33,3.3,.92],
  [3550,570,3.19,0,1.15],[3921,214,.23,4.8,1.12],[4150,290,3.25,0,.82],
  [5210,153,3.19,2.3,1.17],[5418,169,.39,0,.82],[5660,152,2.78,0,.95],
  [6200,271,.31,0,.93],[6400,450,3.03,2.6,1.17],[7150,235,2.86,1.8,1.21],
  [7350,187,-.43,0,.95],[7650,298,.04,2.35,.91],[8070,223,2.79,0,1.3]
 ]
 const fleet=moorings.map(([x,d,heading,speed,scale],i)=>{
  const group=new T.Group(),vessel=new T.Mesh(shapes[i%3],surface)
  group.add(vessel)
  if(speed)group.add(new T.Mesh(wake.g,wake.mat))
  group.scale.setScalar(scale)
  group.rotation.y=heading
  scene.add(group)
  return t=>{
   const dt=t-x/47
   group.visible=Math.abs(dt)<34
   if(!group.visible)return
   const travel=speed*18*Math.tanh(dt/18)
   group.position.set(x+travel*Math.cos(heading),0,-d-travel*Math.sin(heading))
   const {x:a,z:b}=group.position
   vessel.position.y=seaLevel(a,b,t,uniforms.rain.value)/scale
   vessel.rotation.z=.025*Math.sin(t*1.42+i)
   vessel.rotation.x=.049*Math.sin(t*1.72+i)
  }
 })
 return t=>{for(const boat of fleet)boat(t)}
}
