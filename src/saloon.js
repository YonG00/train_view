import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'
import {stationAt,stops} from './stations.js'

// One seated eye, on the three-seat side of a 3+2 saloon. Instance repeated
// parts by geometry and finish, keeping the nearest tray mechanisms separate.
export function saloon(scene,materials,windowParts,otherSide){
 const {blue,cloth,ivory,grey,dark,shell,trim,steel,base,carpet}=materials
 const shapeCache=new Map(),groups=new Map(),place=new T.Object3D()
 const lamp=new T.MeshBasicMaterial({color:0xfff6da})
 function add(geometry,finish,x,y,z,rx=0,ry=0,rz=0){
  place.position.set(x,y,z)
  place.rotation.set(rx,ry,rz)
  place.updateMatrix()
  const key=geometry.uuid+finish.uuid
  if(!groups.has(key))groups.set(key,{geometry,finish,items:[]})
  groups.get(key).items.push(place.matrix.clone())
 }
 function box(x,y,z,w,h,d,r,finish,rx=0,ry=0,rz=0){
  const key=[w,h,d,r].join()
  if(!shapeCache.has(key))shapeCache.set(key,r?new RoundedBoxGeometry(w,h,d,r>.042?2:1,r):new T.BoxGeometry(w,h,d))
  add(shapeCache.get(key),finish,x,y,z,rx,ry,rz)
 }
 const rowPitch=.94,half=10.34
 box(0,-1.195,1.15,20.92,.1,3.26,0,carpet)
 box(0,.996,1.15,20.92,.1,3.26,0,ivory)
 box(0,.938,1.38,20.8,.04,.64,.016,shell)
 for(const side of [0,1]){
  const z=d=>side?2.30-d:d
  const sign=side?-1:1
  // Window sections run the entire length of both walls.
  for(let i=-5;i<=5;i++){
   for(const [geo,material] of windowParts)add(geo,material,i*1.88,0,z(0),0,side*Math.PI)
   box(i*1.88+.935,0,z(-.357),.009,2.23,.012,0,trim)
   box(i*1.88,-.468,z(-.337),1.88,.046,.13,.015,shell)
   if(side&&i!==0&&i%3!==0){
    const h=i%2===0?.26:.11
    box(i*1.88-.035,.315-h*.5,z(-.43),1.317,h,.016,0,cloth)
    box(i*1.88-.035,.315-h,z(-.421),1.327,.021,.024,.008,trim)
   }
  }
  box(0,-1.094,z(-.347),20.8,.139,.085,.012,base)
  box(0,-1.025,z(-.328),20.8,.016,.045,.005,trim)
  box(0,-.951,z(-.341),20.8,.153,.07,.016,shell)
  for(let j=0;j<6;j++)box(0,-.914-j*.016,z(-.304),20.8,.006,.008,0,dark)
  // Curved shoulder, hand luggage racks and warm recessed light diffusers.
  box(0,.825,z(-.174),20.86,.084,.64,.02,shell,sign*-.59)
  box(0,.57,z(.01),20.8,.055,.73,.025,trim)
  box(0,.541,z(.005),20.8,.019,.656,.008,ivory)
  box(0,.596,z(.369),20.82,.115,.063,.02,shell)
  box(0,.564,z(.385),20.82,.019,.045,.006,steel)
  box(0,.539,z(.303),20.74,.018,.052,.007,lamp)
  box(0,.914,z(.621),20.8,.073,.348,.032,trim)
  box(0,.881,z(.621),20.79,.031,.236,.015,lamp)
  box(0,.883,z(.846),20.8,.041,.103,.013,shell)
  for(let q=-2;q<=2;q++)box(0,.861,z(.846+q*.017),20.8,.006,.008,0,grey)
  for(let i=-10;i<=10;i++){
   const x=i*rowPitch
   box(x,.91,z(.622),.023,.095,.316,.006,shell)
   box(x,.941,1.15,.008,.012,2.22,0,trim)
   if(i%2===1||i%2===-1){
    box(x,.721,z(.229),.035,.359,.052,.012,steel,sign*.79)
    box(x,.604,z(-.012),.039,.052,.689,.012,shell)
   }
   if((i+side*2+9)%4===0){
    const color=(i+9)%3?base:blue
    box(x,.718,z(.002),.612,.227,.399,.05,color)
    for(const a of [-1,1])box(x+a*.191,.718,z(.002),.027,.234,.404,.01,grey)
    box(x,.729,z(.206),.176,.025,.022,.01,dark)
   }
  }
 }
 for(let j=-10;j<=10;j++){
  const x=j*rowPitch
  for(const [start,count] of [[-.009,3],[1.889,2]]){
   box(x-.018,-.842,start+.244*(count-1),.195,.088,count*.481,.021,base)
   for(let k=0;k<=count;k++){
    const z=start+(k-.5)*.488
    box(x+.078,-.565,z,.31,.22,.042,.019,grey)
    box(x+.123,-.438,z,.429,.063,.057,.027,base)
    box(x+.125,-.424,z,.413,.042,.059,.019,dark)
   }
   for(let k=0;k<count;k++){
    const z=start+k*.488
    box(x-.04,-.994,z,.13,.286,.119,.013,trim)
    box(x-.04,-1.123,z,.425,.039,.147,.012,base)
    for(const dx of [-.15,.15])box(x-.04+dx,-1.1,z,.027,.01,.027,.004,steel)
    if(j===1&&count===3)continue
    box(x+.03,-.74,z,.516,.19,.465,.069,blue)
    const back=x-.213-(j===0&&k===0&&count===3 ? .122 : 0)
    box(back,-.237,z,.182,1.074,.464,.076,blue,0,0,.122)
    box(back+.078,-.263,z,.119,.684,.408,.053,blue,0,0,.121)
    box(back-.025,.15,z,.207,.308,.474,.075,blue)
    box(back+.026,.19,z,.161,.248,.346,.047,cloth,0,0,.087)
    box(back-.045,.228,z,.176,.171,.322,.029,cloth)
    box(back-.131,.132,z,.012,.014,.315,.005,cloth)
    box(back-.062,-.235,z,.077,.621,.426,.036,shell,0,0,.098)
    box(back-.114,-.182,z,.023,.329,.381,.011,ivory)
    box(back-.136,-.045,z,.028,.037,.085,.009,grey)
    box(back-.108,-.45,z,.023,.164,.351,.011,blue)
   }
  }
 }
 // Vestibule partitions and sliding glass doors at both ends of the coach.
 for(const x of [-half,half]){
  const at=d=>x-Math.sign(x)*d
  box(x,-.085,1.15,.115,2.29,3.22,0,ivory)
  box(at(.077),-.185,1.416,.052,1.923,.918,.026,steel)
  box(at(.118),-.176,1.416,.048,1.831,.804,.023,shell)
  box(at(.145),.019,1.416,.03,1.021,.619,.015,base)
  box(at(.16),-.177,1.416,.021,1.81,.013,0,dark)
  box(at(.138),.803,1.416,.036,.131,.752,.015,base)
  box(at(.158),.803,1.416,.012,.032,.412,0,lamp)
 }
 for(const {geometry,finish,items} of groups.values()){
  const batch=new T.InstancedMesh(geometry,finish,items.length)
  items.forEach((m,i)=>batch.setMatrixAt(i,m))
  scene.add(batch)
 }
 // Screen-space projection of the other side's live landscape, behind the seals.
 const pane=new T.Mesh(new T.PlaneGeometry(20.8,.75),new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{view:{value:otherSide}},
  vertexShader:`varying vec4 clip;
   void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
  fragmentShader:`varying vec4 clip;uniform sampler2D view;
   void main(){
    vec3 c=texture2D(view,.5+.5*clip.xy/clip.w).rgb;
    gl_FragColor=vec4(mix(c,vec3(.83,.899,.92),.117),1.);
   }`
 }))
 pane.position.set(0,0,2.777)
 scene.add(pane)
 return board(scene)
}

// Passenger information display above the window on the two-seat side.
function board(scene){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=108
 const ctx=canvas.getContext('2d')
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 const display=new T.Mesh(new T.PlaneGeometry(1.127,.119),new T.MeshBasicMaterial({map:texture}))
 display.position.set(.429,.575,1.883)
 display.rotation.y=Math.PI
 display.rotation.x=-.137
 scene.add(display)
 let last=-1
 return time=>{
  const i=stationAt(time)
  if(i===last)return
  last=i
  ctx.fillStyle='#141e22';ctx.fillRect(0,0,1024,108)
  ctx.textBaseline='middle'
  ctx.font='600 53px sans-serif';ctx.fillStyle='#fff0c4';ctx.fillText('05 车厢',33,57)
  ctx.fillStyle='#586664';ctx.fillRect(270,20,2,68)
  ctx.fillStyle='#ffd080'
  ctx.fillText(stops[i+1]?'下一站  '+stops[i+1].name+'站':'终点站  潮汕站',328,57)
  ctx.fillStyle='#cde6d5';ctx.font='42px sans-serif';ctx.fillText('D    F',849,58)
  texture.needsUpdate=true
 }
}
