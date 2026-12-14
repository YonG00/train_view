import * as T from './three.module.min.js'
import {randomStream} from './random.js'

// Only the head mesh is a file. Seated poses, hairstyles, clothing, hand
// positions and accessories are generated in the same metre scale as the seats.
export async function loadPortrait(){
 const r=await fetch(new URL('../assets/coach/head.bin',import.meta.url))
 if(!r.ok)throw Error('乘客模型未能加载')
 const buffer=await r.arrayBuffer()
 const view=new DataView(buffer)
 let offset=0
 function level(){
  const n=view.getUint32(offset,true),indices=view.getUint32(offset+4,true)
  offset+=8
  const mesh=new T.BufferGeometry()
  const position=Float32Array.from(new Int16Array(buffer,offset,3*n),a=>a*.0001)
  const rgb=new Uint8Array(buffer,offset+6*n,4*n)
  mesh.setAttribute('position',new T.BufferAttribute(position,3))
  mesh.setAttribute('color',new T.BufferAttribute(rgb,4,true))
  mesh.setIndex(new T.BufferAttribute(new Uint16Array(buffer,offset+10*n,indices),1))
  offset+=10*n+2*indices
  mesh.computeVertexNormals()
  return mesh
 }
 return {near:level(),far:level()}
}

// A tapered profile with elliptical sections, smoothed across seams.
function profile(rings){
 const v=[],idx=[],n=20
 for(let j=0;j<rings.length;j++){
  const [y,x,z,dx]=rings[j]
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n
   v.push(dx+x*Math.cos(a),y,z*Math.sin(a))
   if(j){
    const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n
    idx.push(p,p+n,q,q,p+n,q+n)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx)
 g.computeVertexNormals()
 return g
}

const jackets=[0x78695e,0x414a5c,0x778a98,0x6e8277,0xac634b,0x27293b,0xebe3d6,0xab9cae,0xd1b797,0x4f585a,0x8d3a48,0x344c60]
const hairs=[0x211e24,0x302229,0x433537,0x1c1b20,0x2b2426,0x656063,0x25202a,0x322425]
const skins=[0xf2cab5,0xe7b79e,0xf6ceb8,0xefc2aa,0xe5b094,0xeec1aa]
const compact=0x242533,gold=0xd9b575

export function travellers(scene,portrait,seats,pitch){
 const rng=randomStream(902)
 const choose=items=>items[Math.floor(rng()*items.length)]
 const sphere=new T.SphereGeometry(1,24,16)
 const small=new T.SphereGeometry(1,16,12)
 const distant=new T.SphereGeometry(1,8,5)
 const cube=new T.BoxGeometry()
 const glasses=new T.TorusGeometry(1,.048,5,24)
 const cuff=profile([[-.5,.042,.038,0],[-.4,.043,.037,0],[.36,.038,.036,0],[.45,.037,.035,0],[.5,.032,.031,0]])
 const coat=profile([[-.5,.07,.111,.04],[-.466,.115,.15,.024],[-.38,.122,.154,.008],
  [-.27,.123,.17,0],[-.2,.108,.194,-.016],[-.167,.086,.174,-.016],
  [-.13,.068,.083,-.009],[-.126,.058,.055,-.004]])
 const groups=new Map(),m=new T.Object3D(),orient=new T.Object3D()
 let parent=new T.Matrix4(),section=0,far=false,motion=null
 // Local pivots keep hands and pages attached while retaining one instanced
 // draw per mesh. Pose is a pure function of the same clock as the landscape.
 const joints=[]
 function pivot(x,y,z,angles){
  const centre=new T.Vector3(x,y,z).applyMatrix4(parent)
  const inverse=new T.Matrix4().makeTranslation(-centre.x,-centre.y,-centre.z)
  const delta=new T.Matrix4(),euler=new T.Euler()
  joints.push(t=>{
   angles(t,euler)
   delta.makeRotationFromEuler(euler).setPosition(centre).multiply(inverse)
  })
  return delta
 }
 function item(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  if(far&&(g===sphere||g===small))g=distant
  m.position.set(x,y,z);m.scale.set(sx,sy,sz)
  m.rotation.set(rx,ry,rz,'YXZ');m.updateMatrix()
  const key=g.uuid+'/'+section
  if(!groups.has(key))groups.set(key,{g,items:[]})
  groups.get(key).items.push([parent.clone().multiply(m.matrix),new T.Color(c),motion])
 }
 function oval(c,x,y,z,w,h,d,rz=0,rx=0,ry=0){
  item(Math.max(w,h,d)<.075?small:sphere,c,x,y,z,w,h,d,rx,ry,rz)
 }
 function link(c,a,b,r,s=1){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  const centre=start.clone().lerp(end,.5)
  const axis=end.sub(start)
  const len=axis.length()
  orient.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  orient.rotation.reorder('YXZ')
  item(sphere,c,...centre,r,len*.5+.025,r*s,orient.rotation.x,orient.rotation.y,orient.rotation.z)
 }
 function locate(x,y,z,facing=0,tilt=0,roll=0,scale=1){
  orient.position.set(x,y,z);orient.scale.setScalar(scale)
  orient.rotation.set(roll,facing,tilt,'YXZ');orient.updateMatrix()
  return orient.matrix.clone()
 }
 function head(style,skin,hair,specs){
  const scale=.96+rng()*.072
  if(portrait)item(far?portrait.far:portrait.near,skin,0,0,0,1,scale,scale)
  else oval(skin,.024,0,0,.1,.12,.075)
  for(const s of [-1,1]){
   if(!far&&style!==4){
    oval(skin,.008,-.012,.074*s,.016,.026,.01,-.21)
    oval(0xbe806b,.01,-.01,.082*s,.008,.015,.002,-.18)
   }
   oval(0xbaa397,.083,-.001,s*.031,.0159,.013,.0156)
   oval(0x291f24,.098,-.002,s*.031,.0019,.006,.0058)
   oval(0x3b2e2c,.100,.018,s*.03,.0017,.0025,.018,0,-s*.099,-s*.19)
   if(specs){
    item(glasses,compact,.112,-.002,.035*s,.018,.024,.026,Math.PI/2,Math.PI/2,0)
    link(compact,[.096,.003,.059*s],[.028,.006,.078*s],.0017)
   }
   if(style===1)oval(gold,.003,-.036,.081*s,.004,.007,.004)
  }
  if(specs)oval(compact,.113,0,0,.002,.002,.013)
  // Crown, hairline, sideburns and nape. The bun, bob, headphones and cap
  // change the actual silhouette from other rows as well as the profile.
  oval(hair,.005,.061,0,.103,.079,.084,.24)
  oval(hair,-.034,.012,0,.064,.099,.076,-.09)
  oval(hair,-.037,-.037,0,.045,.056,.06)
  for(const s of [-1,1]){
   oval(hair,.037,.055,s*.057,.062,.032,.025,.39)
   oval(hair,.042,.031,s*.067,.022,.046,.012,-.18)
  }
  if(style===1){
   oval(hair,-.093,-.039,0,.048,.049,.049)
   oval(hair,-.048,.027,0,.064,.09,.081,.04)
  }else if(style===2){
   oval(hair,-.051,-.056,0,.051,.128,.089,-.16)
   for(const s of [-1,1])oval(hair,.008,-.036,s*.073,.068,.134,.025,.094)
  }else if(style===3){
   const color=choose([0x453342,0xa67952,0x4e5f71])
   oval(color,.011,.081,0,.105,.068,.09)
   oval(color,.119,.06,0,.067,.008,.084,-.124)
  }else if(style===4){
   for(const s of [-1,1]){
    oval(compact,.009,-.008,s*.09,.041,.047,.023)
    oval(0xa5a4a5,.009,-.008,s*.105,.031,.039,.013)
   }
   item(newBand,compact,.003,.018,0,1,1,1)
  }else if(style===5){
   for(let a=0;a<13;a++){
    const phi=a*2.4
    oval(hair,.003+.067*Math.sin(phi),.094+rng()*.025,.052*Math.cos(phi),.046,.038,.037)
   }
  }
 }
 const newBand=new T.TubeGeometry(new T.CatmullRomCurve3([[0,0,-.102],[0,.095,-.077],[0,.128,0],[0,.095,.077],[0,0,.102]].map(p=>new T.Vector3(...p))),17,.008,6,false)
 function rider(j,k,pose){
  far=Math.abs(j)>2
  section=Math.floor((j+1)/4)
  const near=j===0&&k===3
  const skin=choose(skins),hair=choose(hairs)
  const shirt=near?0x719394:choose(jackets)
  const pants=choose([0x2c2e37,0x424860,0x49484a,0x272631,0x2e4059])
  const reading=pose==='book'||pose==='phone',snack=pose==='snack',nap=pose==='sleep'
  const lift=near?-.024:j===1?.033:rng()*.099-.039
  const phase=rng()*6.28
  const bite=t=>smooth(0,.98,Math.cos(t*.57+phase))
  parent=locate(j*pitch+.045,lift,seats[k]+.036*(rng()-.5))
  item(coat,shirt,0,0,0)
  link(skin,[.004,-.161,0],[reading?.042:.01,-.051,0],.049,.94)
  oval(shirt,0,-.144,0,.079,.038,.089)
  oval(0xd8d0bc,.056,-.151,0,.043,.032,.068,-.44)
  for(const s of [-1,1])oval(shirt,.057,-.159,s*.055,.041,.043,.028,-.28,.48*s)
  oval(pants,0,-.576-lift,0,.138,.087,.177)
  for(const s of [-1,1]){
   const eating=snack&&s===-1
   const reach=eating?.321:reading?.299:.228
   const handY=eating?-.36:reading?-.337:-.51
   const elbow=eating?[.089,-.337,-.122]:[.039,-.434,s*.187]
   const wrist=[reach,handY,s*(pose==='book'?.085:.038)]
   link(shirt,[-.017,-.199,s*.157],elbow,.061,.86)
   if(eating&&!far)motion=pivot(...elbow,(t,r)=>r.set(0,-.08*bite(t),1.34*bite(t)))
   if(pose==='phone'&&s<0&&!far)motion=pivot(...elbow,(t,r)=>r.set(0,0,.055*Math.sin(t*2.4+phase)))
   link(shirt,elbow,wrist,.049,.84)
   if(reading&&!far){
    const [x,y,z]=wrist
    item(cuff,shirt,x-.022,y-.008,z,1,.042,1,0,0,-1.23)
    oval(skin,x+.017,y+.004,z,.042,.018,.026,.4)
    for(let i=0;i<4;i++){
     const dx=x+.046-.0017*(i-1)**2
     oval(skin,dx,y+.009+i*.009,z+s*.003,.012,.007,.021-i*.001,.17)
    }
    if(pose==='book'||s>0)oval(skin,x+.02,y+.027,z-s*.012,.011,.029,.009,.27)
   }else oval(skin,reach+.021,handY+.009,wrist[2],.043,.021,.029,reading?.4:.1)
   if(eating)oval(0xe6ab53,.344,-.336,-.037,.024,.019,.015)
   if(pose==='phone'&&s<0)oval(skin,.314,-.307,-.019,.009,.029,.009,-.25)
   motion=null
   if(far)continue
   const knee=[.408,-.578-lift,s*.094],foot=[.478,-1.12-lift,s*.094]
   link(pants,[.017,-.57-lift,s*.085],knee,.093,.87)
   link(pants,knee,foot,.07,.85)
   oval(compact,foot[0]+.052,-1.143-lift,foot[2],.118,.052,.053)
  }
  if(pose==='phone'){
   item(cube,compact,.336,-.302,0,.012,.149,.074,0,0,-.35)
   item(cube,0xafcfdf,.33,-.30,0,.004,.138,.069,0,0,-.35)
  }else if(pose==='book'){
   for(const s of [-1,1]){
    item(cube,0x624337,.343,-.312,s*.055,.014,.161,.112,0,-s*.32,-.59)
    item(cube,0xf4e7d2,.334,-.308,s*.055,.012,.155,.108,0,-s*.32,-.59)
    if(!far){
     const rest=parent
     parent=rest.clone().multiply(locate(.334,-.308,s*.055,-s*.32,-.59))
     for(let line=0;line<15;line++){
      const len=line%6===5?.058:.086
      item(cube,0x908576,-.00638,.058-line*.008,0,.0006,.00135,len)
     }
     parent=rest
    }
   }
   if(!far){
    const rest=parent
    parent=rest.clone().multiply(locate(.337,-.303,0,0,-.59))
    const spine=new T.Vector3(Math.sin(.59),Math.cos(.59),0)
    const origin=new T.Vector3().setFromMatrixPosition(parent)
    const undo=new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z)
    const page=new T.Matrix4()
    joints.push(t=>{
     const progress=smooth(0,1.38,(t+phase)%10)
     page.makeRotationAxis(spine,-.35-2.47*progress).setPosition(origin).multiply(undo)
    })
    motion=page
    item(cube,0xfff3db,0,0,.054,.002,.154,.108)
    parent=rest;motion=null
   }
  }else if(snack){
   item(cube,0xc55b37,.239,-.452,.022,.088,.124,.131,0,.06,.12)
   item(cube,0xffdc92,.241,-.389,.021,.085,.008,.123)
  }
  const tilt=reading?-.36:nap?-.25:-.063
  const turn=pose==='window'?(k<3?.69:-.6):rng()*.36-.18
  if(!far)motion=pivot(.015,-.112,0,(t,r)=>{
   const nod=nap?.24*Math.pow(Math.max(0,Math.sin(.72*t+phase)),3):.024*Math.sin(1.25*t+phase)
   r.set(.015*Math.cos(t*.81+phase),.061*Math.sin(.69*t+phase),-nod-(snack?.11*bite(t):0))
  })
  parent.multiply(locate(reading?.085:.007,-.003,0,turn,tilt,nap?.208:0))
  head(near?4:j===1?1:Math.floor(rng()*6),skin,hair,!nap&&rng()<.19)
  motion=null
 }
 function smooth(a,b,x){
  const f=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return f*f*(3-2*f)
 }
 // Deliberate sight lines from 10A. Leave 10B, 10C and the aisle unobstructed.
 const adjacent={'0/3':'book','0/4':'phone','1/1':'sleep','-1/2':'snack','1/3':'phone','-2/3':'book'}
 for(let j=-8;j<=9;j++)for(let k=0;k<seats.length;k++){
  if(j===0&&k<3||j===1&&k===0||j===-1&&k<2)continue
  const action=adjacent[j+'/'+k]
  if(action||rng()<.61)rider(j,k,action||choose(['book','sleep','window','phone','snack']))
 }
 const fabric=new T.MeshStandardMaterial({roughness:.87})
 const face=new T.MeshStandardMaterial({vertexColors:true,roughness:.71})
 // The head scan carries baked occlusion. Add wrap light from the two
 // window rows so shaded cheeks do not end up multiplying that twice.
 face.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float bounce=.32+.12*max(0.,normal.y);
   outgoingLight=outgoingLight*.9+diffuseColor.rgb*bounce*vec3(1.,.91,.87);
   #include <opaque_fragment>`)
 }
 // Subtle anisotropy and tonal variation on curved hair and clothing.
 fabric.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 P; varying vec3 tint;\n'+s.vertexShader.replace('#include <project_vertex>',`
   P=(instanceMatrix*vec4(transformed,1.)).xyz;
   tint=instanceColor;
   #include <project_vertex>`)
  s.fragmentShader='varying vec3 P; varying vec3 tint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float u=714.*P.x+21.*sin(27.*P.y)+157.*P.z;
   float fibres=sin(u)*cos(u*.37+sin(31.*P.z));
   float hair=1.-smoothstep(.03,.09,tint.r+tint.g);
   float sheen=pow(1.-abs(normal.z),2.);
   outgoingLight*=.95+.07*fibres*hair;
   outgoingLight+=vec3(.026,.024,.032)*sheen*hair*(.69+fibres*.31);
   outgoingLight*=.71+.29*smoothstep(-.65,.21,P.y);
   float skin=smoothstep(.60,.77,tint.r)*smoothstep(.15,.27,tint.r-tint.g);
   outgoingLight+=diffuseColor.rgb*vec3(.32,.285,.26)*skin;
   float folds=sin(P.x*124.+21.*sin(P.y*12.+P.z*3.))*sin(P.y*82.+P.z*23.);
   outgoingLight*=1.+.06*folds*(1.-skin)*(1.-hair);
   #include <opaque_fragment>`)
 }
 const animated=[],temp=new T.Matrix4()
 for(const {g,items} of groups.values()){
  const batch=new T.InstancedMesh(g,g.attributes.color?face:fabric,items.length)
  const moving=[]
  items.forEach(([matrix,color,joint],i)=>{
   batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)
   if(joint)moving.push([i,matrix,joint])
  })
  scene.add(batch)
  if(moving.length){
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   animated.push({batch,moving})
  }
 }
 let last=-1
 return time=>{
  if(time===last)return
  last=time
  for(const rotate of joints)rotate(time)
  for(const {batch,moving} of animated){
   for(const [i,rest,delta] of moving)batch.setMatrixAt(i,temp.multiplyMatrices(delta,rest))
   batch.instanceMatrix.needsUpdate=true
  }
 }
}
