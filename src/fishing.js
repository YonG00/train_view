import {swellCode,seaLevel} from './swell.js?v=pass16'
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
 // Small fittings are folded into the same mesh as the hull.
 function cable(a,b,r,color){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const l=Math.hypot(dx,dy)||1
  const tip=(v,s)=>[v[0]+s*dy*r/l,v[1]-s*dx*r/l,v[2]]
  quad(color,tip(a,-1),tip(b,-1),tip(b,1),tip(a,1))
 }
 function ring(x,y,z,r,t,c){
  const pos=(i,j)=>{
   const u=i*Math.PI/8,v=j*Math.PI/3
   return [x+Math.cos(u)*(r+t*Math.sin(v)),y+Math.sin(u)*(r+t*Math.sin(v)),z+t*Math.cos(v)]
  }
  for(let i=0;i<16;i++)for(let j=0;j<6;j++)quad(c,pos(i,j),pos(i+1,j),pos(i+1,j+1),pos(i,j+1))
 }
 const ribs=[[-10,2.01,1.93],[-8,2.53,1.77],[-4,2.76,1.71],[2,2.7,1.82],
  [5,2.42,1.97],[7.9,1.71,2.31],[9.9,.79,2.77],[11,.025,3.19]]
 const stations=new T.CatmullRomCurve3(ribs.map(a=>new T.Vector3(...a))).getPoints(29).map(v=>v.toArray())
 const iron=0x414849,navy=0x162833,ivory=0xe6dcc6,wood=0xac8356
 for(let i=1;i<stations.length;i++){
  const p=stations[i-1],q=stations[i]
  const rim=([x,w,y],s,h=0)=>[x,y+h,s*w]
  const keel=([x,w],s)=>[x*.89,-.55,w*s*.76]
  for(const s of [-1,1]){
   const bend=([x,w,y],t)=>[x*(.89+.11*t),-.55+t*(y+.55),s*w*(.76+.24*t+.083*Math.sin(t*3.14))]
   for(const [bottom,top,c] of [[0,.34,0x552e27],[.34,.42,0x1b282e],[.42,.67,paint],[.67,1,paint]])
    quad(c,bend(p,bottom),bend(q,bottom),bend(q,top),bend(p,top))
   if(q[0]>3.6){
    cable(rim(p,s,.71),rim(q,s,.71),.034,ivory)
    if(i%2===0)cable(rim(p,s),rim(p,s,.71),.037,ivory)
   }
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
  for(let i=0;i<4;i++){
   const u=-7.91+i*3.95,z=(i===0?2.51:2.733)*side
   ring(u,1.16,z,.383,.148,0x21282b)
   cable([u-.15,1.43,z],[u-.28,1.87,z],.032,wood)
  }
  ring(x+.92,2.69,side*2.168,.356,.092,0xb94425)
  block(0x45483e,x-1.68,2.55,side*2.121,.85,1.35,.093)
  block(0x213137,x-1.68,2.85,side*2.19,.62,.59,.083)
  for(let k=0;k<5;k++)block(0x34403a,x+.21,2.29+.108*k,side*2.16,.66,.048,.1)
  for(let j=0;j<4;j++){
   const a=-6.61+1.47*j
   cable([a,1.83,side*2.63],[a,2.51,side*2.63],.031,iron)
  }
  cable([-6.61,2.51,side*2.63],[-1.99,2.51,side*2.63],.042,iron)
  cable([x,8.92,side*.1],[8.7,2.72,side*1.24],.021,0x222b29)
  cable([-6.6,9.61,side*1.54],[x+.12,6.59,side*.42],.025,iron)
  cable([-6.6,9.61,side*1.54],[-9.71,2.17,side*1.95],.026,iron)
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
 block(0x303536,x-2.47,5.12,-1.66,.32,2.04,.32)
 block(0x929487,x+.26,5.32,0,1.14,.19,.46)
 for(let k=0;k<8;k++){
  const flag=(j,h)=>[x+.03-j*.222,9.32+h-.032*j+.077*Math.sin(.87*j),.15*Math.sin(.93*j)]
  quad(0xcc4224,flag(k,0),flag(k+1,0),flag(k+1,-.99),flag(k,-.99))
 }
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)
  block([0x26717b,0x806f59,0x406366][(i+j)%3],(long?3.4:-8.9)+i*.85,2.08,(j-1)*1.11,.82,.67,1.09)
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
 surface.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 hull;\n'+s.vertexShader.replace('#include <project_vertex>',`
   hull=position;
   #include <project_vertex>`)
  s.fragmentShader='varying vec3 hull;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float grain=fract(sin(dot(floor(hull*21.),vec3(3.76,13.17,5.41)))*43578.);
   float streak=pow(abs(sin(hull.x*14.31+sin(hull.x*43.))),9.);
   float seam=1.-smoothstep(.0,.14,abs(fract(hull.y*5.)-.5));
   outgoingLight*=.81+.28*grain-.19*streak-.15*seam;
   outgoingLight*=.47+.53*smoothstep(.23,1.36,hull.y);
   outgoingLight+=vec3(.031,.012,.004)*streak;
   #include <opaque_fragment>`)
 }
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
   const wave=(u,v)=>seaLevel(a+u*Math.cos(heading)+v*Math.sin(heading),b-u*Math.sin(heading)+v*Math.cos(heading),t,uniforms.rain.value)
   const bow=wave(7,0),stern=wave(-7,0)
   vessel.position.y=(wave(0,0)*.6+.2*(bow+stern))/scale
   vessel.rotation.z=(bow-stern)/14
   vessel.rotation.x=(wave(0,-2)-wave(0,2))*.17
  }
 })
 return t=>{for(const boat of fleet)boat(t)}
}
