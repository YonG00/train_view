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
const skins=[0xe3ae90,0xcf997e,0xeebda1,0xe3b69b,0xbb8365,0xe3a98b]
const compact=0x242533,navy=0x242948,gold=0xd9b575,scarf=0xb6223c

export function travellers(scene,portrait,seats,pitch,aisle){
 const rng=randomStream(902)
 const choose=items=>items[Math.floor(rng()*items.length)]
 const sphere=new T.SphereGeometry(1,14,10)
 const small=new T.SphereGeometry(1,9,7)
 const distant=new T.SphereGeometry(1,8,5)
 const cube=new T.BoxGeometry()
 const cap=new T.CylinderGeometry(1,.94,1,24)
 const glasses=new T.TorusGeometry(1,.048,5,24)
 const coat=profile([[-.5,.07,.111,.04],[-.466,.115,.15,.024],[-.38,.122,.154,.008],
  [-.27,.123,.17,0],[-.2,.108,.194,-.016],[-.167,.086,.174,-.016],
  [-.13,.068,.083,-.009],[-.126,.058,.055,-.004]])
 const groups=new Map(),m=new T.Object3D(),orient=new T.Object3D()
 let parent=new T.Matrix4(),section=0,far=false
 function item(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  if(far&&(g===sphere||g===small))g=distant
  m.position.set(x,y,z);m.scale.set(sx,sy,sz)
  m.rotation.set(rx,ry,rz,'YXZ');m.updateMatrix()
  const key=g.uuid+'/'+section
  if(!groups.has(key))groups.set(key,{g,items:[],crew:section===3})
  groups.get(key).items.push([parent.clone().multiply(m.matrix),new T.Color(c)])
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
 function head(style,skin,hair,staff,specs){
  const scale=.96+rng()*.072
  if(portrait)item(far?portrait.far:portrait.near,skin,0,0,0,1,scale,scale)
  else oval(skin,.024,0,0,.1,.12,.075)
  for(const s of [-1,1]){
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
  if(style===1||staff===1){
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
  if(staff){
   item(cap,navy,.007,.123,0,.109,.073,.09,staff===1?.14:0,0,.055)
   item(cap,gold,.007,.103,0,.11,.006,.091,staff===1?.14:0,0,.055)
   oval(gold,.116,.122,0,.004,.009,.017)
   if(staff===2)oval(compact,.084,.081,0,.07,.008,.084,-.1)
  }
 }
 const newBand=new T.TubeGeometry(new T.CatmullRomCurve3([[0,0,-.102],[0,.095,-.077],[0,.128,0],[0,.095,.077],[0,0,.102]].map(p=>new T.Vector3(...p))),17,.008,6,false)
 function rider(j,k,staff=0){
  const standing=!!staff
  far=Math.abs(j)>2.4
  section=standing?3:Math.floor((j+1)/4)
  const near=j===0&&k===3
  const skin=choose(skins),hair=staff?0x242027:choose(hairs)
  const shirt=staff?navy:near?0x719394:choose(jackets)
  const pants=staff?navy:choose([0x2c2e37,0x424860,0x49484a,0x272631,0x2e4059])
  const pose=standing?0:near?2:Math.floor(rng()*5)
  const reading=pose===1||pose===2
  const lift=staff?(staff===1?.415:.455):near?-.036:j===1?.035:rng()*.118-.042
  const x=standing?j:j*pitch+.045
  const z=standing?aisle:seats[k]+.042*(rng()-.5)
  const facing=staff===1?4.01:staff===2?.36:0
  parent=locate(x,lift,z,facing)
  item(coat,shirt,0,0,0,1,standing?1.23:1,standing?.924:1)
  oval(skin,.008,-.128,0,.045,.076,.047,-.14)
  oval(shirt,0,standing?-.16:-.144,0,.079,.038,.089)
  if(standing){
   oval(0xf3f0ed,.084,-.228,0,.027,.098,.065,.2)
   oval(scarf,.073,-.172,0,.038,.026,.067,-.04)
   oval(scarf,.106,-.236,.028,.017,.077,.024,.22,.35)
   item(cube,gold,.093,-.283,.098,.009,.019,.064)
   for(let i=0;i<3;i++)oval(gold,.122,-.355-i*.072,0,.005,.007,.007)
   oval(navy,.035,-.625,0,.121,.137,.168)
  }else{
   oval(0xd8d0bc,.056,-.151,0,.043,.032,.068,-.44)
   for(const s of [-1,1])oval(shirt,.057,-.159,s*.055,.041,.043,.028,-.28,.48*s)
   oval(pants,0,-.576-lift,0,.138,.087,.177)
  }
  for(const s of [-1,1]){
   const reach=standing?.134:reading?.31:.228
   const handY=standing?-.493:reading?-.351:-.51
   const elbow=[.039,standing?-.476:-.434,s*.187]
   const wrist=[reach,handY,s*(reading?.081:.039)]
   link(shirt,[-.017,standing?-.237:-.199,s*.157],elbow,.061,.86)
   link(shirt,elbow,wrist,.049,.84)
   oval(skin,reach+.021,handY+.009,wrist[2],.054,.022,.032,reading?.4:.1)
   // Foreground seats permanently occlude the distant footwells.
   if(far&&!standing)continue
   const knee=[standing?.035:.408,standing?-.91:-.578-lift,s*.094]
   const foot=[standing?.029:.478,-1.12-lift,s*.094]
   link(pants,[.017,standing?-.59:-.57-lift,s*.085],knee,.093,.87)
   link(pants,knee,foot,.07,.85)
   oval(compact,foot[0]+.052,-1.143-lift,foot[2],.118,.052,.053)
  }
  if(reading){
   if(pose===1){
    item(cube,compact,.336,-.315,0,.012,.161,.079,0,0,-.35)
    item(cube,0x9cb2be,.33,-.313,0,.004,.147,.074,0,0,-.35)
   }else for(const s of [-1,1]){
    item(cube,0x624337,.343,-.315,s*.055,.014,.161,.112,0,-s*.32,-.59)
    item(cube,0xf4e7d2,.334,-.311,s*.055,.012,.155,.108,0,-s*.32,-.59)
   }
  }
  const tilt=standing?-.165:reading?-.375:pose===3?.14:-.06
  const turn=standing?.29:pose===4?(k<3?.69:-.6):rng()*.36-.18
  parent.multiply(locate(reading?.086:.007,-.003,0,turn,tilt,pose===3?.151:0))
  head(near?4:staff?0:j===1?4:Math.floor(rng()*6),skin,hair,staff,!staff&&rng()<.22)
 }
 for(let j=-8;j<=9;j++)for(let k=0;k<seats.length;k++){
  if(j===0&&k!==3||j===1&&k!==1||j===-1&&k<2)continue
  if(j===0||j===1||rng()<.64)rider(j,k)
 }
 rider(2.16,0,1)
 rider(-4.95,0,2)
 const fabric=new T.MeshStandardMaterial({roughness:.87})
 const face=new T.MeshStandardMaterial({vertexColors:true,roughness:.76})
 // Subtle anisotropy and tonal variation on curved hair, wool and uniforms.
 fabric.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 P; varying vec3 tint;\n'+s.vertexShader.replace('#include <project_vertex>',`
   P=(instanceMatrix*vec4(transformed,1.)).xyz;
   tint=instanceColor;
   #include <project_vertex>`)
  s.fragmentShader='varying vec3 P; varying vec3 tint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float fibres=sin(740.*P.x+26.*sin(25.*P.y)+120.*P.z);
   float hair=1.-smoothstep(.03,.09,tint.r+tint.g);
   float sheen=pow(1.-abs(normal.z),2.);
   outgoingLight*=.96+.12*fibres*hair;
   outgoingLight+=vec3(.026,.024,.032)*sheen*hair*(.69+fibres*.31);
   outgoingLight*=.71+.29*smoothstep(-.65,.21,P.y);
   #include <opaque_fragment>`)
 }
 const staff=[]
 for(const {g,items,crew} of groups.values()){
  const batch=new T.InstancedMesh(g,g.attributes.color?face:fabric,items.length)
  items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)})
  scene.add(batch)
  if(crew)staff.push(batch)
 }
 return time=>{
  for(const batch of staff)batch.position.z=.005*Math.sin(time*1.38)+.002*Math.sin(time*3.06)
 }
}
