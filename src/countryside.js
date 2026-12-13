import * as T from './three.module.min.js'

// The same meandering centreline is used to cut the farm lane in the ground
// shader and keep trees away from the road and overhead utility lines.
export const lane=x=>82+25*Math.sin(x*.008)+14*Math.sin(x*.014-.6)
export function ruralEdges(scene,height,box,stamp){
 const wires=[]
 let prior=null
 const ends=[-60,1100,1720,2380,3950,4340,4860,5390,6030,6530,6990,7540]
 for(let i=0;i<ends.length;i+=2){
  for(let x=ends[i];x<=ends[i+1];x+=44){
   const d=lane(x)+3.9,ground=height(x,d)
   if(ground<2.6||ground>5||Math.abs(x-666-.594*(d-52))<14){prior=null;continue}
   const y=ground+8.4
   box(x,ground+3.8,d,.18,9.07,.18,0x98998e)
   box(x,y-.35,d,.095,.099,1.52,0x484740)
   box(x,ground+1.03,d,.21,.18,.21,0xf1e3aa)
   box(x,ground+.8,d,.21,.24,.21,0x292a28)
   stamp(x,d,.81,7)
   for(const side of [-.62,.62]){
    box(x,y-.18,d+side,.105,.26,.105,0x373b36)
    if(!prior)continue
    for(let j=0;j<10;j++)for(const t of [j/10,(j+1)/10])
      wires.push(prior.x+44*t,prior.y*(1-t)+y*t-.08-3.12*t*(1-t),-(prior.d*(1-t)+d*t+side))
   }
   prior={x,y,d}
  }
  prior=null
 }
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.Float32BufferAttribute(wires,3))
 const wire=new T.LineBasicMaterial({color:0x323733,transparent:true,opacity:.36,depthWrite:false})
 scene.add(new T.LineSegments(lines,wire))
 return flock(scene)
}

export function flock(scene,coastal=false){
 // Low flocks, with changing wingbeat phase and short glides. Wings are
 // hinged in 3D and visible in the reflection camera as well.
 const group=new T.Group()
 scene.add(group)
 const white=new T.MeshLambertMaterial({color:0xf7f4e6,side:T.DoubleSide})
 const birds=[]
 for(let i=0;i<6;i++){
  const bird=new T.Group(),wings=[]
  const body=new T.Mesh(new T.SphereGeometry(1,9,6),white)
  body.scale.set(.38,.083,.084)
  bird.add(body)
  for(const side of [-1,1]){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([
    .2,0,0,-.19,0,0,-.14,.09,.37*side,
    .2,0,0,-.14,.09,.37*side,.12,.12,.35*side,
    -.14,.09,.37*side,.12,.12,.35*side,-.19,-.016,.76*side
   ],3))
   g.computeVertexNormals()
   const wing=new T.Mesh(g,white)
   bird.add(wing);wings.push({wing,side})
  }
  birds.push({bird,wings})
  group.add(bird)
 }
 return t=>{
  const port=coastal&&t>53
  group.visible=coastal?t<14||Math.abs(t-110)<11:t<18
  if(!group.visible)return
  const phase=port?t-107:t
  for(const [i,{bird,wings}] of birds.entries()){
   const a=i*7.41
   bird.position.set(88-t*9.8+i*5.8,3.4+Math.sin(t*.74+a)*1.3+i*.73,-188-Math.cos(a)*14-5.6*t)
   bird.rotation.y=-.57
   if(coastal){
    // Short banking glides, first above the channel, then by the fish rafts.
    bird.position.set((port?4990:136)+phase*7.2+5.4*i,(port?8:52)+2*Math.sin(.64*t+a)+i*.89,
                      -136-15*Math.cos(a)-4*phase)
    bird.rotation.set(.2*Math.cos(.72*t+a),.47,.044)
   }
   const flap=.73*Math.sin(t*19.7+.21*t*i+a)*Math.max(0,Math.sin(.99*t+a)+.17)
   for(const {wing,side} of wings)wing.rotation.x=(.09+flap)*side
  }
 }
}
