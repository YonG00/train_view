import * as T from './three.module.min.js'
import {ruralEdges} from './countryside.js'
import {towns} from './town.js'
import {crossing} from './crossing.js'
import {vegetation} from './grove.js'
import {randomStream} from './random.js'

// Village roofs, gables and window openings share one instanced draw per district.
function blocks(scene){
 const geometry=new T.BoxGeometry(),material=new T.MeshLambertMaterial()
 // Tinted plaster, runoff streaks and grime at the foot of a wall.
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 world;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    world=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`)
  shader.fragmentShader='varying vec3 world;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float strip=fract(sin(dot(floor(world.xz*3.4),vec2(27.32,38.127)))*4257.);
    float dirt=fract(sin(dot(floor(world*4.7),vec3(4.5,63.14,14.43)))*3781.);
    float trim=smoothstep(3.35,5.29,world.y);
    outgoingLight*=mix(.38,1.,trim)*(.71+.18*strip+.23*dirt);
    outgoingLight+=vec3(.012,.022,.031)*smoothstep(90.,570.,length(cameraPosition-world));
    #include <opaque_fragment>`)
 }
 const shape=new T.Object3D(),batches=new Map()
 function box(x,y,d,w,h,l,c,tilt=0,az=0){
   shape.position.set(x,y,-d);shape.scale.set(w,h,l)
   shape.rotation.set(0,az,tilt,'YXZ');shape.updateMatrix()
   const cell=Math.floor(x/360)
   if(!batches.has(cell))batches.set(cell,[])
   batches.get(cell).push([shape.matrix.clone(),new T.Color(c)])
 }
 function finish(){
   const objects=[]
   for(const [cell,items] of batches){
     const m=new T.InstancedMesh(geometry,material,items.length)
     items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
     m.computeBoundingSphere()
     scene.add(m);objects.push({cell,m})
   }
   return x=>{for(const {cell,m} of objects)m.visible=Math.abs(cell*360+180-x)<1900}
 }
 return {box,finish}
}
function hamlets(height,box,stamp){
 const rng=randomStream(2752)
 for(const [cx,cd,count] of [[-390,274,13],[103,377,21],[332,327,7],[758,242,17],[945,295,10],
   [1435,318,8],[1960,364,14],[2120,103,6],[2788,296,19],[3470,405,7],[3977,326,20],
   [4320,264,18],[4790,330,8],[5150,357,22],[5623,375,8],[5987,230,20],[6285,325,12],
   [7010,346,21],[7355,320,8],[7830,266,9],[8230,319,18]]){
   for(let house=0;house<count;house++){
    const col=house%7-3,row=Math.floor(house/7)
    const x=cx+col*15+row*5+rng()*3
    const d=cd+row*17+3*Math.sin(col)+4*rng()
    const y=height(x,d)
    if(y<2.6||y>24||Math.abs(height(x+5,d)-y)>2.5)continue
    const floors=1+(rng()>.28?1:0)+(rng()>.77?1:0)
    const w=8+4*rng(),h=3.1*floors
    const plaster=[0xe7dece,0xf0e9da,0xc5b9a9,0xe7dac1,0xbfae98][5*rng()|0]
    box(x,y+h/2-1.65,d,w,h+3.3,8,plaster)
    const tile=rng()>.72?0x9a4c39:0x3f4142
    if(rng()<.83){
     for(const side of [-1,1])box(x+side*w*.255,y+h+.69,d,w*.57,.29,9.4,tile,-side*.31)
     box(x,y+h+1.33,d,.36,.35,9.8,tile)
     box(x,y+h+.27,d,w*.57,1.04,7.97,plaster)
    }else{
     box(x,y+h+.06,d,w+.78,.33,8.8,0x888279)
     box(x-1.5,y+h+1.03,d,3,2,3.7,plaster)
    }
    for(let level=0;level<floors;level++){
     const by=y+3.1*level
     for(let col=-1;col<=1;col++){
      const door=!level&&!col
      box(x+col*w*.317,by+(door?.92:1.52),d-4.06,door?1.92:1.31,door?2.68:1.49,.11,0x222830)
      box(x-w/2,by+1.54,d+col*2.6,.15,1.48,1.1,0x3a3f41)
     }
     box(x,by+2.71,d-4.18,w+.31,.22,.75,0x82776a)
    }
    if(rng()>.6)box(x+2,y+1.3,d-6.25,4.8,3.7,4.6,0x9e9482)
    stamp(x,d,w+2,h)
   }
 }
}

function stoneBridge(scene,box){
 const length=25,span=9
 const shape=new T.Shape()
 shape.moveTo(-12.5,-2);shape.lineTo(-11.45,-2)
 shape.lineTo(-11.45,.7)
 shape.bezierCurveTo(-10,10.96,10,10.96,11.45,.7)
 shape.lineTo(11.45,-2);shape.lineTo(12.5,-2)
 shape.lineTo(12.5,10.1);shape.lineTo(-12.5,10.1);shape.closePath()
 const geo=new T.ExtrudeGeometry(shape,{depth:5.9,bevelEnabled:false,curveSegments:24})
 geo.translate(0,0,-2.95)
 const mat=new T.MeshLambertMaterial({color:0xb9ab91})
 const angle=1.035
 function part(t,y,w,h,l,col,side=0){
  box(666+Math.cos(angle)*t+Math.sin(angle)*side,y,52+Math.sin(angle)*t-Math.cos(angle)*side,w,h,l,col,0,angle)
 }
 for(let j=0;j<span;j++){
  const mesh=new T.Mesh(geo,mat)
  const t=(j+.5)*length
  mesh.rotation.y=angle;mesh.position.set(666+Math.cos(angle)*t,0,-52-Math.sin(angle)*t)
  scene.add(mesh)
  part(j*length,1.95,2.5,7.8,6.72,0x837d71)
  for(let a=0;a<5;a++)for(const side of [-3,3])part(j*length+5*a,10.8,.26,1.12,.34,0xc2b9a7,side)
 }
 part(length*span/2,10.13,length*span,.52,6.38,0x685f52)
 for(const side of [-3,3])part(length*span/2,11.35,length*span,.24,.31,0xb6ad97,side)
 for(const t of [-14,span*length+14])part(t,4.3,28,12,6.5,0x8d8574)
}

export function riverLife(scene,height,uniforms,east){
 const woods=vegetation(scene,height,uniforms,east)
 scene.fog=new T.FogExp2(0xa6b7bd,.00082)
 const sky=new T.HemisphereLight(0xf4f5ff,0xe0bd94,1.64)
 const sun=new T.DirectionalLight(0xffedbd,3.2)
 sun.position.set(.77,.28,-.58)
 scene.add(sky,sun)
 const {box,finish}=blocks(scene)
 if(east)towns(height,box,woods.stamp)
 else hamlets(height,box,woods.stamp)
 stoneBridge(scene,box)
 const ferry=launch(scene,uniforms)
 const pass=crossing(scene,box,woods.stamp)
 const flight=east?ruralEdges(scene,height,box,woods.stamp):null
 const update=finish()
 return (x,t)=>{woods.update(x);update(x);pass(x,t);ferry(t);flight?.(t)}
}

// Small river launch for scale. Its wake uses the same world coordinates in the
// water shader. Hide outside the opening bend, keeping it away from the banks.
function launch(scene,uniforms){
 const group=new T.Group()
 scene.add(group)
 const body=new T.MeshLambertMaterial({color:0xede4cf}),glass=new T.MeshLambertMaterial({color:0x1b3139})
 const cabin=(x,y,w,h,d,mat)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
   m.position.set(x,y,0);group.add(m)
 }
 const hull=new T.Mesh(new T.SphereGeometry(1,32,12),body)
 hull.scale.set(8,.98,1.71);hull.position.y=.23
 group.add(hull)
 cabin(.8,1.1,10,.64,3,body)
 cabin(.8,1.8,9.74,.85,2.82,glass)
 cabin(.8,2.29,10.5,.2,3.27,body)
 for(let i=-3;i<=5;i+=1.6)cabin(i,1.8,.105,.89,2.87,body)
 cabin(-2.1,2.79,.11,.96,.11,glass)
 const wake=new T.Vector2()
 uniforms.launch={value:wake}
 return t=>{
   group.visible=t<34
   group.position.set(125-3.4*t,.057*Math.sin(t*2.07),-213)
   group.rotation.z=-.018-.008*Math.sin(1.73*t)
   wake.set(group.position.x,group.position.z)
 }
}
