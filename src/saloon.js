import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'
import {signage} from './stations.js?v=window17'
import {travellers} from './travellers.js?v=rain4'

const pitch=1.02,centre=.24,wall=2.38,aisle=1.434
const length=18*pitch
const seats=[-.009,.479,.967,1.901,2.389]
const flat=color=>new T.MeshBasicMaterial({color})

function canvasPanel(w,h,paint){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const draw=fn=>{fn(ctx);map.needsUpdate=true}
 if(paint)draw(paint)
 return {surface:new T.MeshBasicMaterial({map}),draw}
}

// 10A faces +X. The window is on the left, and the aisle runs between C and D.
export function saloon(scene,materials,windowParts,otherSide,portrait){
 const {blue,cloth,ivory,grey,dark,shell,trim,steel,base,carpet,finish}=materials
 const shapeCache=new Map(),groups=new Map(),place=new T.Object3D()
 const lamp=flat(0xfff4ce),edge=flat(0xffd595)
 const wood=finish(0x603934),glass=finish(0x263138),chrome=finish(0x9ea2ab)
 function add(geometry,material,x,y,z,rx=0,ry=0,rz=0){
  place.position.set(x,y,z);place.rotation.set(rx,ry,rz);place.updateMatrix()
  const key=geometry.uuid+material.uuid
  if(!groups.has(key))groups.set(key,{geometry,material,items:[]})
  groups.get(key).items.push(place.matrix.clone())
 }
 function box(x,y,z,w,h,d,r,mat,rx=0,ry=0,rz=0){
  const key=[w,h,d,r].join()
  if(!shapeCache.has(key))shapeCache.set(key,r?new RoundedBoxGeometry(w,h,d,r>.045?2:1,r):new T.BoxGeometry(w,h,d))
  add(shapeCache.get(key),mat,x,y,z,rx,ry,rz)
 }
 function plane(x,y,z,w,h,mat,rotation=-Math.PI/2,lean=0){
  const key='panel'+[w,h]
  if(!shapeCache.has(key))shapeCache.set(key,new T.PlaneGeometry(w,h))
  add(shapeCache.get(key),mat,x,y,z,lean,rotation,0)
 }
 const bothSides=[0,1],signs=[-1,1]
 box(centre,-1.245,wall/2,length,.1,3.25,0,carpet)
 box(centre,.998,wall/2,length,.1,3.25,0,ivory)
 const cases=[finish(0x432f31),finish(0x262536),finish(0x63626c),finish(0x324151)]
 for(const side of bothSides){
  const z=d=>side?wall-d:d,sign=side?-1:1
  for(let i=-4;i<=4;i++){
   const x=i*2*pitch+centre
   for(const [geo,material] of windowParts)add(geo,material,x,0,z(0),0,side*Math.PI)
   box(x+pitch-.003,0,z(-.361),.006,2.27,.009,0,trim)
   box(x,-.46,z(-.343),pitch*2,.056,.109,.013,shell)
   // Rolled blinds with different drop heights.
   const h=side&&i!==0&&i%3!==0?(i%2===0?.31:.116):.024
   box(x,.323-h*.5,z(-.432),1.524,h,.014,0,cloth)
   box(x,.325-h,z(-.419),1.516,.018,.022,.008,trim)
   box(x-.907,.251,z(-.338),.027,.12,.041,.013,grey)
   box(x-.907,.206,z(-.302),.026,.046,.05,.011,chrome,-.36*sign)
   box(x+pitch,.577,z(.006),.026,.041,.699,.008,base)
   box(x+pitch,.551,z(.308),.028,.057,.056,.011,chrome)
  }
  box(centre,-1.12,z(-.35),length,.15,.084,.012,base)
  box(centre,-.995,z(-.343),length,.158,.076,.016,shell)
  for(let j=0;j<6;j++)box(centre,-.946-j*.017,z(-.304),length,.006,.008,0,dark)
  // Sloped ceiling above the open luggage racks. Separate indirect light
  // strips at the top and at the window heads, with metal lips below bags.
  box(centre,.813,z(-.068),length,.093,.81,.022,ivory,-.52*sign)
  box(centre,.501,z(-.282),length,.123,.209,.038,ivory)
  box(centre,.442,z(-.305),length,.033,.104,.012,lamp)
  box(centre,.438,z(-.241),length,.012,.03,.004,edge)
  box(centre,.589,z(.007),length,.042,.683,.012,steel)
  box(centre,.578,z(.344),length,.07,.051,.017,dark)
  box(centre,.594,z(.359),length,.022,.042,.01,chrome)
  box(centre,.64,z(.34),length,.021,.023,.01,chrome)
  box(centre,.923,z(.416),length,.054,.235,.02,ivory)
  box(centre,.897,z(.412),length,.027,.132,.012,lamp)
  box(centre,.906,z(.49),length,.017,.033,.008,edge)
  for(let q=0;q<4;q++)box(centre,.939,z(.553+q*.012),length,.008,.006,0,steel)
  for(let i=-8;i<=9;i++){
   const x=i*pitch
   if(!side)box(x,.948,1.19,.008,.008,1.38,0,trim)
   if((i+side+12)%3===0||i===0&&!side)continue
   const color=cases[(i+side+9)%cases.length],w=i%2?.56:.418
   const height=i%2?.227:.198
   box(x,.61+height*.5,z(.091),w,height,.408,.049,color)
   box(x,.635+height*.5,z(.298),.137,.026,.023,.008,dark)
   for(const a of signs){
    box(x+a*w*.32,.61+height*.5,z(.091),.016,height+.004,.412,.006,base)
    box(x+a*w*.39,.625,z(.297),.036,.033,.028,.013,dark)
   }
  }
 }
 // The woven fabric collar laps over the rounded back. A blue rail motif,
 // car number and the red safety card are drawn here without external photos.
 const cover=canvasPanel(512,320,c=>{
  for(let x=0;x<512;x++){
   const value=Math.round(229+3*Math.sin(x*.041)+2*Math.cos(x*.097))
   c.fillStyle='rgb('+value+','+(value+1)+','+(value+9)+')'
   c.fillRect(x,0,1,320)
  }
  c.fillStyle='#566685';c.font='600 25px sans-serif';c.fillText('山 河 入 窗',53,79)
  c.font='22px sans-serif';c.fillText('02  车',385,79)
  c.fillStyle='#8995b2';c.fillRect(54,104,404,2)
  c.font='18px sans-serif';c.fillText('愿 你 一 路 都 有 好 风 景',134,175)
  c.fillStyle='#bbc3d4'
  for(let i=0;i<404;i++)c.fillRect(i+54,240-16*Math.cos(i*.024)-12*Math.sin(i*.041)-4*Math.cos(i*.104),1,2)
 }).surface
 const card=canvasPanel(288,224,c=>{
  c.fillStyle='#ac2c32';c.fillRect(0,0,288,224)
  c.fillStyle='#ffebdf';c.font='bold 26px sans-serif';c.fillText('安全须知',20,43)
  c.font='15px sans-serif';c.fillText('SAFETY GUIDE',21,67)
  c.fillRect(20,81,240,2)
  for(let i=0;i<5;i++)c.fillRect(22,100+i*14,i%2?183:231,3)
 }).surface
 const label=canvasPanel(256,80,c=>{
  c.fillStyle='#e2e2e3';c.fillRect(0,0,256,80)
  c.fillStyle='#626a78';c.font='21px sans-serif';c.fillText('请轻开轻放小桌板',18,34)
  c.font='15px sans-serif';c.fillText('Please lower tray gently',20,60)
 }).surface
 const loop=new T.TubeGeometry(new T.CatmullRomCurve3([[-.042,.016,0],[-.045,.089,0],[.018,.107,0],[.065,.085,0],[.063,.018,0]].map(v=>new T.Vector3(...v))),15,.013,7,false)
 for(let j=-8;j<=9;j++){
  const x=j*pitch
  for(const [start,count] of [[0,3],[3,2]]){
   box(x-.018,-.862,seats[start]+.244*(count-1),.195,.088,count*.481,.021,base)
   for(let k=0;k<=count;k++){
    const z=seats[start]+(k-.5)*.488
    box(x+.074,-.56,z,.343,.204,.044,.019,grey)
    box(x+.123,-.434,z,.428,.056,.056,.026,base)
    box(x+.125,-.422,z,.413,.037,.057,.017,dark)
   }
  }
  seats.forEach((z,k)=>{
   box(x-.034,-1.025,z,.132,.304,.118,.012,trim)
   box(x-.034,-1.173,z,.404,.04,.152,.012,base)
   box(x+.028,-.746,z,.514,.184,.456,.069,blue)
   const b=x-.19-(j===0&&k===0?.1:0)
   box(b,-.356,z,.169,.898,.462,.072,blue,0,0,.116)
   box(b+.078,-.34,z,.101,.584,.417,.047,blue,0,0,.116)
   box(b-.044,-.039,z,.196,.269,.471,.054,blue,0,0,.056)
   const fold=.015*Math.sin(k*22+j*37),slant=.047*Math.sin(k*35-j*17)
   box(b-.054,.036,z+fold,.194,.13,.278,.023,cloth,slant*.45)
   box(b-.155,-.023,z+fold,.01,.201,.28,.005,cloth,slant,0,.032)
   plane(b-.162,-.028,z+fold,.276,.174,cover,-Math.PI/2,slant)
   if(k===2||k===3)add(loop,dark,b-.048,0,z+(k===2?.201:-.201))
   // Only the table at the viewer's seat is unfolded.
   const open=j===1&&k===0
   box(b-.091,-.392,z,.065,.532,.405,.03,shell)
   box(b-.129,-.283,z,.024,.304,.368,.011,grey)
   if(!open){
    box(b-.148,-.28,z,.026,.286,.354,.013,shell)
    plane(b-.162,-.177,z+.118,.086,.027,label)
    box(b-.157,-.146,z,.039,.039,.076,.011,dark)
    box(b-.179,-.15,z,.017,.029,.069,.008,trim)
   }else{
    plane(b-.143,-.194,z,.122,.038,label)
    box(b-.155,-.148,z,.047,.025,.074,.008,trim)
    for(const s of signs){
     box(b-.232,-.414,z+s*.177,.215,.018,.013,.006,steel,0,0,.43)
     box(b-.149,-.376,z+s*.177,.039,.045,.023,.01,dark)
    }
    box(.471,-.36,z,.346,.024,.397,.012,grey)
    box(.471,-.347,z,.345,.015,.396,.007,ivory)
    add(new T.CylinderGeometry(.041,.041,.002,48),shell,.511,-.339,z-.119)
    add(new T.TorusGeometry(.042,.0017,8,40),trim,.511,-.338,z-.119,Math.PI/2)
   }
   // Literature sleeve and elastic upper rim.
   box(b-.139,-.546,z,.049,.15,.353,.022,blue)
   box(b-.144,-.486,z,.05,.017,.351,.007,dark)
   if(!open&&(j+k)%3!==0)plane(b-.163,-.343,z+.101,.129,.1,card)
   if(j===1||j===2)box(b-.13,-.469,z-.065,.014,.106,.16,.003,cloth,0,0,-.085)
  })
 }
 const updateBoard=displays(scene,box,plane,{wood,chrome,glass,dark,grey,ivory,base})
 for(const {geometry,material,items} of groups.values()){
  const batch=new T.InstancedMesh(geometry,material,items.length)
  items.forEach((m,i)=>batch.setMatrixAt(i,m))
  scene.add(batch)
 }
 const people=travellers(scene,portrait,seats,pitch)
 const pane=new T.Mesh(new T.PlaneGeometry(length,.75),new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{view:{value:otherSide}},
  vertexShader:`varying vec4 clip;
   void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
  fragmentShader:`varying vec4 clip;uniform sampler2D view;
   void main(){
    vec3 c=texture2D(view,.5+.5*clip.xy/clip.w).rgb;
    gl_FragColor=vec4(mix(c,vec3(.83,.899,.92),.117),1.);
   }`
 }))
 pane.position.set(centre,0,wall+.48)
 scene.add(pane)
 return (time,id)=>{updateBoard(time,id);people(time)}
}

function displays(scene,box,plane,{wood,chrome,glass,dark,grey,ivory,base}){
 const led=canvasPanel(1280,144),tv=canvasPanel(960,540)
 const warm=flat(0xffebbb),seal=flat(0x262730),metal=flat(0xb3aca0)
 const band=canvasPanel(1100,144,c=>{
  c.fillStyle='#dededa';c.fillRect(0,0,1100,144)
  c.fillStyle='#393e49';c.font='bold 62px sans-serif'
  c.fillText('自动门',162,91);c.fillText('请勿倚靠',670,91)
  c.fillStyle='#ad443c'
  for(let k=0;k<3;k++){c.fillRect(56+k*20,42,9,58);c.fillRect(1010+k*20,42,9,58)}
 }).surface
 const plaque=canvasPanel(600,156,c=>{
  c.fillStyle='#203855';c.fillRect(0,0,600,156)
  c.fillStyle='#fff';c.font='bold 86px sans-serif';c.fillText('02',22,112)
  c.font='57px sans-serif';c.fillText('二等座',181,78)
  c.font='30px sans-serif';c.fillText('SECOND CLASS',185,124)
 }).surface
 for(const s of [-1,1]){
  const at=d=>centre+s*(length/2-d),face=-s*Math.PI/2
  // Leave a real opening in the end partition. The vestibule continues
  // behind tinted sliding doors to a recessed, illuminated gangway.
  for(const sign of [-1,1]){
   const edge=sign<0?-.42:2.8,z=aisle+sign*.49
   box(at(0),-.12,(z+edge)/2,.09,2.34,Math.abs(z-edge),0,wood)
   box(at(.057),-.188,z,.048,2.04,.077,.009,chrome)
   box(at(.085),-.188,z-sign*.042,.026,2.02,.022,.004,dark)
   box(at(.095),-.188,aisle+sign*.008,.032,1.986,.016,.003,seal)
   box(at(.082),-1.118,aisle+sign*.227,.032,.142,.446,.004,chrome)
   box(at(-.86),-.14,aisle+sign*.84,1.75,2.16,.1,.01,ivory)
   box(at(-.83),-.94,aisle+sign*.782,1.78,.48,.032,.004,grey)
   box(at(-.83),-.345,aisle+sign*.732,1.78,.048,.046,.01,chrome)
   box(at(-.97),.835,aisle+sign*.51,1.81,.047,.085,.01,warm)
   box(at(-1.8),-.13,aisle+sign*.638,.13,2.13,.44,.02,base)
   for(let k=0;k<6;k++){
    box(at(-1.88-k*.081),-.13,aisle+sign*.417,.061,2.04,.074,.01,dark)
    if(sign>0)box(at(-1.88-k*.081),.735,aisle,.061,.08,.79,.008,dark)
   }
   // Side panes on the far partition, with a warm cabin beyond.
   box(at(-2.48),-.182,aisle+sign*.207,.043,1.98,.373,.01,chrome)
   box(at(-2.44),.002,aisle+sign*.207,.025,1.232,.31,.012,glass)
   box(at(-2.421),.476,aisle+sign*.207,.012,.036,.29,.003,warm)
  }
  box(at(0),.907,wall/2,.09,.24,1.03,0,wood)
  box(at(-1.32),.94,aisle,2.72,.13,1.79,0,ivory)
  box(at(-1.32),-1.247,aisle,2.72,.11,1.79,0,base)
  box(at(-2.57),-.15,aisle,.055,2.29,1.75,0,dark)
  box(at(.082),-1.19,aisle,.21,.025,.932,0,chrome)
  const door=new T.Mesh(new T.PlaneGeometry(.91,1.91),new T.MeshBasicMaterial({
   color:0x182d35,transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide}))
  door.rotation.y=face;door.position.set(at(.081),-.163,aisle);scene.add(door)
  plane(at(.103),.254,aisle,.81,.106,band,face)
  for(const h of [.18,.331])box(at(.106),h,aisle,.006,.008,.878,0,metal)
  box(at(.072),.798,aisle,.081,.154,1.136,.012,chrome)
  box(at(.112),.798,aisle,.031,.143,1.115,.009,seal)
  plane(at(.132),.798,aisle,1.074,.121,led.surface,face)
  box(at(.07),.252,.38,.042,.339,.524,.017,grey)
  plane(at(.097),.252,.38,.467,.121,plaque,face)
  box(at(.069),.314,2.296,.045,.319,.529,.014,base)
  plane(at(.098),.314,2.296,.49,.276,tv.surface,face)
  // All layers of the inclined display share one local coordinate system.
  const mount=new T.Group()
  mount.position.set(centre+s*3.8,.717,aisle)
  mount.rotation.set(0,face,s*.115,'ZXY')
  scene.add(mount)
  box(mount.position.x,.912,aisle,.139,.073,.39,.014,chrome)
  box(mount.position.x,.868,aisle,.073,.071,.221,.009,dark)
  function layer(g,mat,z){
   const m=new T.Mesh(g,mat)
   m.position.z=z;mount.add(m)
  }
  layer(new RoundedBoxGeometry(.552,.337,.081,3,.022),ivory,0)
  layer(new RoundedBoxGeometry(.51,.294,.013,2,.006),seal,.041)
  layer(new T.PlaneGeometry(.486,.273375),tv.surface,.049)
 }
 let last=-1
 return (time,id)=>{
  const {current,next:text,title,progress}=signage(id,time),key=title+current
  if(last===key)return
  last=key
  led.draw(c=>{
   c.fillStyle='#1e1517';c.fillRect(0,0,1280,144)
   c.fillStyle='#ff5a32';c.font='bold 84px sans-serif'
   c.fillText('02 车    '+text,135,101)
   c.fillStyle='#412318'
   for(let k=0;k<144;k+=5)c.fillRect(0,k,1280,1)
  })
  tv.draw(c=>{
   c.fillStyle='#102b50';c.fillRect(0,0,960,540)
   c.fillStyle='#bfe0f4';c.fillRect(0,0,960,96)
   c.fillStyle='#163252';c.font='bold 47px sans-serif';c.fillText(title,50,65)
   c.font='bold 44px sans-serif';c.fillText('02 车',783,64)
   c.fillStyle='#fff';c.font='bold 106px sans-serif';c.fillText(current,54,259)
   c.fillStyle='#c2dcfe';c.font='55px sans-serif';c.fillText(text,56,372)
   c.fillStyle='#516b88';c.fillRect(60,455,840,9)
   c.fillStyle='#ffba62';c.fillRect(60,455,840*progress,9)
  })
 }
}
