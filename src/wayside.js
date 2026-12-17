import * as T from './three.module.min.js'
import {lane} from './countryside.js?v=sea3'
import {villageLane} from './boreal-valley.js?v=ridge14'

const {sin,cos,abs,PI,max,hypot}=Math
const coats=[0xb62f23,0xe7d4ac,0x2c5361,0xd58324,0x485778,0x662f45,0xeae4d7]
const chestnut=[0x713820,0x442d24,0xac6436,0xcab496,0x37251d,0x995338]
const deer=[0x946648,0x78513a,0xab7750,0x684530]
// Keep a few irregular clearings at the woodland edge. The same ranges
// are used to place the herds and keep the spruce growth out of their way.
const pasture={
 forest:[[1505,55,4],[2870,85,6],[5010,71,5]],
 tianshan:[[1668,95,7],[3425,69,9],[4553,96,6],[7404,84,8]]
}
export const animalClearing=(id,x,d)=>pasture[id].some(([cx,cd])=>
 d>0&&abs(x-cx)<114&&(x-cx)**2/10500+((d-cd+12)/48)**2<1+.14*sin(x*.29+d*.18))

// Position is a function of journey time. Scrubbing, reflection and the two
// train windows see the same stride and hoof placement. Distances in metres.
export function itinerants(id,shore){
 const paths=[]
 function people(center,curve,indices,speed,deck){
  indices.forEach((index,i)=>{
   const shift=i*1.22,lateral=(i%2-.5)*1.24
   const x=center+shift
   paths.push({x,kind:'person',coat:coats[index],scale:i===2?.741:.99+.056*sin(center+i),
    speed,phase:x*1.54,curve:u=>curve(u)+lateral,deck})
  })
 }
 if(id==='east'){
  for(const [x,colors,speed] of [[45,[3,4],1.18],[325,[1],-1.2],[1808,[5],.92],
   [2051,[2,1],-1.32],[2203,[0,2,3],1.14],[2320,[1],-.85],[4145,[2,0],1.21],
   [4990,[6],1.27],[5992,[4,3],-1.11],[6254,[1],1.24],[6522,[6,0],-.92],
   [7032,[2,3],1.4],[7200,[6],.93],[7422,[3,5,1],1.09],[7793,[0],-1.26]])
    people(x,lane,colors,speed)
  // The old stone bridge runs at 1.035 radians to the railway.
  const arch=u=>52+(u-666)*Math.tan(1.035)
  people(687,arch,[0,6],.63,10.39)
  people(731,arch,[2],-.52,10.39)
  people(768,arch,[1,3],.54,10.39)
 }else if(id==='coast'){
  for(const [x,offset,index,v] of [[44,14,[0,1],-.96],[194,10,[2,3,6],.81],[863,16,[1],1.19],
   [1814,12,[5,1],.86],[5091,11,[3],-1.09],[6467,11,[1,4],1.06],[7028,15,[6,0,3],-.87],
   [7151,10,[2,1],.97],[7690,15,[3,5],-1.27],[7920,10,[6],1.22]])
    people(x,u=>shore(u)-offset,index,v)
 }else if(id==='tianshan'){
  people(1655,()=>122,[0,4],.76)
  people(3406,()=>100,[3],.82)
  people(7412,()=>110,[0],-.74)
 }else if(id==='forest'){
  for(const [x,colors,speed] of [[6166,[2,3],1.17],[6234,[0],-.93],[6517,[5,6],1.02],
   [6669,[0,2,3],1.19],[6752,[3],-.97],[6960,[2,0],.99],[7082,[1],1.27]])
    people(x,villageLane,colors,speed)
 }
 for(const [x,d,count] of pasture[id]||[]){
  const horse=id==='tianshan',colors=horse?chestnut:deer
  for(let i=0;i<count;i++){
   const phase=sin(i*72.3+x)*3.14
   const offset=i%3===0?0:phase*1.74
   const center=x+(i-(count-1)*.5)*6.9+offset
   const speed=(i%4===0?-.19:i%4===1?.55:.13)*(cos(x)>0?1:-1)
   paths.push({kind:horse?'horse':'deer',x:center,phase,speed,
    coat:colors[(Math.floor(x)+i)%colors.length],antlers:!horse&&i%3===0,
    scale:(horse?1.09:.92)*(i%5===2?.73:1+.064*cos(phase)),
    curve:u=>d+11*sin(phase+i*.53)+(i%2)*9+.12*(u-center)*sin(phase)})
  }
 }
 return paths
}

// Match PlaneGeometry's two triangles even at a saddle. On the beach
// the inland grid runs towards positive z, reversing the diagonal.
function groundAt(height,coast){
 const step=coast?-4:5
 return (x,d)=>{
  const x0=Math.floor(x/5)*5,d0=Math.floor(d/step)*step
  const u=(x-x0)/5,v=(d-d0)/step
  const left=height(x0,d0+step),right=height(x0+5,d0)
  return u+v<1?height(x0,d0)*(1-u-v)+u*right+v*left:
   height(x0+5,d0+step)*(u+v-1)+(1-u)*left+(1-v)*right
 }
}
export function trackPose(path,t,height){
 const x=path.x+(t-path.x/47)*path.speed,d=path.curve(x)
 const y=path.deck??height(x,d)
 const heading=Math.atan2(path.curve(x+.2)-path.curve(x-.2),.4)+(path.speed<0?PI:0)
 return {x,y,d,heading}
}

// A single instanced draw for the articulated silhouettes. Move limbs in
// local space first, then transform into the tangent frame of the path.
export function wayside(scene,id,height,uniforms,shore){
 const crowd=itinerants(id,shore),ground=groundAt(height,id==='coast')
 const capacity=1360
 const shapes=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshLambertMaterial(),capacity)
 const contact=new T.InstancedMesh(new T.CircleGeometry(1,13),new T.MeshBasicMaterial({
  color:0x15202a,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }),crowd.length*2)
 for(const mesh of [shapes,contact]){
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0
  scene.add(mesh)
 }
 const mat=new T.Matrix4(),basis=new T.Matrix4(),origin=new T.Vector3(),axis=new T.Vector3()
 const turn=new T.Quaternion(),up=new T.Vector3(0,1,0),scale=new T.Vector3(),rgb=new T.Color()
 function piece(c,x,y,z,w,h,l,tilt=0){
  turn.setFromAxisAngle(axis.set(0,0,1),tilt)
  mat.compose(origin.set(x,y,z),turn,scale.set(w,h,l)).premultiply(basis)
  shapes.setMatrixAt(shapes.count,mat)
  shapes.setColorAt(shapes.count++,rgb.setHex(c))
 }
 function limb(c,x,y,a,b,z,w){
  const u=a-x,v=b-y
  piece(c,(x+a)*.5,(y+b)*.5,z,w,.565*hypot(u,v)+.017,w*.93,Math.atan2(-u,v))
 }
 function walker(path,t){
  const winter=id==='forest'||id==='tianshan',skin=0xd8a176,hat=path.coat,pants=0x243340
  const phase=t*(5.23+.83*abs(path.speed))+path.phase
  const rise=.023*cos(phase*2)
  const jacket=path.coat
  piece(jacket,.018,1.18+rise,0,winter?.207:.161,.394,.227,-.075)
  piece(pants,0,.895+rise,0,.152,.145,.19)
  piece(skin,.044,1.61+rise,0,.115,.146,.104,-.07)
  piece(0x261f1d,.014,1.69+rise,0,.126,.109,.119)
  if(winter||path.phase%2>1){
   piece(hat,.025,1.739+rise,0,.139,.102,.128)
   piece(winter?0xe4ad5b:0xf5e6c8,.05,1.71+rise,0,.169,.026,.131)
  }
  if(winter)piece(0xebe0bc,.035,1.492+rise,0,.154,.068,.148)
  if(path.phase%3<1.45)piece(0x4a3428,-.167,1.23+rise,0,.115,.23,.178,-.095)
  for(const side of [-1,1]){
   const swing=side*sin(phase),toe=max(0,side*cos(phase))
   const knee=.184*swing+.091*toe
   const foot=.338*swing-.06*toe,h=.067+.128*toe
   limb(pants,0,.867+rise,knee,.49,.097*side,.098)
   limb(pants,knee,.49,foot,h,.097*side,.061)
   piece(0x352e2a,foot+.053,h,.097*side,.133,.066,.067)
   const arm=-.137*swing,hand=-.243*swing+.084
   limb(jacket,.009,1.398+rise,arm,1.133+rise,.204*side,.083)
   limb(jacket,arm,1.133+rise,hand,.92+rise,.216*side,.071)
   piece(winter?pants:skin,hand,.876+rise,.217*side,.049,.088,.049)
  }
 }
 function grazer(path,t){
  const horse=path.kind==='horse',hide=path.coat,hoof=0x342722
  const phase=path.phase+t*(1.12+abs(path.speed)*3.34)
  const step=Math.min(1.,abs(path.speed)*1.97)
  const neck=.7+.75*sin(.73*path.phase+t*.43)-.49*step
  const shoulder=horse?1.27:1.09
  const lift=.027*step*cos(phase*2),h=shoulder+lift
  piece(hide,0,h,0,horse?.828:.678,horse?.362:.301,horse?.338:.243)
  piece(hide,-.493,h+.047,0,.351,.37,.312)
  piece(hide,.493,h+.012,0,.312,.355,.289)
  if(!horse)piece(0xe1c59e,-.76,h+.086,0,.105,.138,.161)
  for(const side of [-1,1])for(const end of [-1,1]){
   const a=phase+(side===1?PI:0)+(end===1?1.91:0)
   const swing=step*sin(a),up=max(0,cos(a))*step
   const hip=end*.471,mid=hip+.146*swing+end*.13*up-.05
   const foot=hip+.287*swing+.075*end,lift=.091+.137*up
   const z=side*.173
   limb(hide,hip,h,mid,.59,z,horse?.138:.109)
   limb(hoof,mid,.607,foot,lift,z,horse?.057:.043)
   piece(hoof,foot+.018,lift,z,.097,.091,.067)
  }
  const angle=1.04-neck*1.27,earX=.489+.786*cos(angle),earY=h+.129+.806*sin(angle)
  limb(hide,.491,h,earX,earY,0,horse?.191:.116)
  if(horse){
   limb(hoof,.44,h+.197,earX-.041,earY+.062,-.036,.074)
   piece(hoof,-.873,h-.286,.082*sin(phase*.58),.09,.506,.103,-.19+.06*sin(phase))
  }
  const noseX=earX+.322*cos(.38+.46*neck),noseY=earY-.184-.092*neck
  limb(hide,earX,earY,noseX,noseY,0,.136)
  piece(hoof,noseX,noseY,0,.103,.105,.113)
  for(const side of [-1,1]){
   piece(hide,earX-.046,earY+.133,side*.104,.046,.134,.045,.32)
   if(!path.antlers)continue
   limb(0x493225,earX,earY+.093,earX-.206,earY+.455,side*.16,.025)
   for(let i=0;i<3;i++)
    limb(0x493225,earX-.054*i,earY+.124+i*.091,earX+.071-.06*i,earY+.288+i*.114,side*.16,.016)
  }
 }
 return t=>{
  shapes.count=contact.count=0
  const u=uniforms,sun=u.sunDir.value
  contact.material.opacity=.31-.173*u.overcast.value
  for(const path of crowd){
   if(abs(t*47-path.x)>365)continue
   if(u.snowfall?.value>1||u.rain.value>.8||u.night.value&&path.kind!=='person')continue
   if(u.night.value&&path.phase%3>1)continue
   const {x,d,y,heading}=trackPose(path,t,ground)
   if(y<.14||d<8)continue
   const s=path.scale,human=path.kind==='person'
   basis.makeRotationY(heading).scale(scale.setScalar(s)).setPosition(x,y-.026,-d)
   if(human)walker(path,t)
   else grazer(path,t)
   const slope=path.deck?0:ground(x+.5,d)-ground(x-.5,d)
   const across=path.deck?0:ground(x,d+.5)-ground(x,d-.5)
   turn.setFromUnitVectors(axis.set(0,0,1),up.set(-slope,1,across).normalize())
   const dx=human?.358:.951
   mat.compose(origin.set(x-.073,y+.041,-d+.051),turn,scale.set(dx*s,(human?.172:.38)*s,1))
   contact.setMatrixAt(contact.count++,mat)
   const reach=s*(human?.58:.85)*Math.min(2.35,.54/max(.12,sun.y))
   const sx=x-reach*sun.x,sd=d+reach*sun.z
   const sy=path.deck??ground(sx,sd)
   mat.compose(origin.set(sx,sy+.038,-sd),turn,scale.set(dx*s+.44*reach,(human?.211:.321)*s,1))
   contact.setMatrixAt(contact.count++,mat)
  }
  shapes.visible=contact.visible=shapes.count>0
  if(!shapes.visible)return
  shapes.instanceMatrix.needsUpdate=contact.instanceMatrix.needsUpdate=true
  shapes.instanceColor.needsUpdate=true
 }
}
