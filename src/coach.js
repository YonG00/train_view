import {saloon} from './saloon.js'
import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'

// Passenger looks down +X, left window faces -Z. Dimensions are metres.
export function coach(scene,otherSide){
 const daylight={value:0}
 function finish(hex,type=0){
  const mat=new T.MeshStandardMaterial({color:hex,roughness:.67,side:T.DoubleSide})
  mat.customProgramCacheKey=()=>String(type)
  mat.onBeforeCompile=s=>{
   s.uniforms.shift=daylight
   s.vertexShader='varying vec3 P;\n'+s.vertexShader.replace('#include <project_vertex>',`
     vec4 item=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       item=instanceMatrix*item;
     #endif
     P=(modelMatrix*item).xyz;
     #include <project_vertex>`)
   s.fragmentShader='uniform float shift; varying vec3 P;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    // Project the solar beam through the rounded opening onto the furniture.
    vec2 projected=P.xy+vec2(1.32,.48)*(P.z+.48);
    projected.x=mod(projected.x+.94,1.88)-.94;
    vec2 d=abs(projected-vec2(.035,.0))-vec2(.523,.174);
    float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.141;
    float sun=1.-smoothstep(-.012,.037,edge);
    float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,71.12)))*43758.5);
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    float face=max(0.,dot(normalize(vec3(1.32,.48,-1.)),n));
    float occ=1.-.4*exp(-abs(P.z+.365)*15.);
    float light=sun*(1.-.74*shift)*face;
    outgoingLight*=occ*(.77+.23*smoothstep(-.46,.19,P.y));
    outgoingLight+=vec3(1.13,.92,.66)*diffuseColor.rgb*light;
    outgoingLight+=light*vec3(.039,.033,.023);
    // Soft, warm spill from the lit window surround.
    float spill=exp(-4.*min(abs(P.z+.355),abs(P.z-2.65)))*smoothstep(-.72,.22,P.y);
    outgoingLight+=diffuseColor.rgb*vec3(.66,.45,.17)*spill*(1.-shift*.8);
    float wash=exp(-abs(P.y-.59)*4.);
    outgoingLight+=diffuseColor.rgb*vec3(.55,.49,.375)*(.32+.53*wash);
    outgoingLight*=1.-.23*exp(-abs(P.x-.61)*26.)*exp(-abs(P.y+.31)*12.);
    #if ${type} == 1
      vec2 cloth=vec2(abs(n.z)>.67?P.x:P.z,P.y);
      if(abs(n.y)>.68)cloth=P.zx;
      cloth*=vec2(92.,118.);
      cloth.x+=.5*mod(floor(cloth.y),2.);
      vec2 tile=abs(fract(cloth)-.5);
      float dotMask=1.-smoothstep(.054,.126,max(tile.x,tile.y));
      outgoingLight+=dotMask*(1.-smoothstep(.5,1.05,fwidth(cloth.y)))*mix(vec3(.14,.24,.28),vec3(.48,.31,.1),step(1.8,mod(floor(cloth.x)+floor(cloth.y),3.)))*(.45+light);
      outgoingLight*=.69+.62*grain;
    #elif ${type} == 2
      outgoingLight*=.945+.04*sin(87.*P.z+12.*P.y)+.025*cos(184.*P.z+24.*P.y)+grain*.04;
    #elif ${type} == 3
      // Woven, fixed to the floor in object space. Occlusion under adjacent rows.
      vec2 uv=P.xz;
      float thread=sin(uv.x*740.)*sin(uv.y*755.);
      float fibers=fract(sin(dot(floor(uv*180.),vec2(33.23,91.725)))*14721.51);
      float seam=1.-smoothstep(.001,.004,abs(mod(uv.y+.362,.488)-.244));
      float under=1.-smoothstep(.22,.55,abs(mod(P.x+.53,.94)-.47));
      float feet=1.-smoothstep(.035,.246,length(vec2((mod(P.x+.53,.94)-.47)*.66,abs(mod(P.z+.253,.488)-.244))));
      float edgeShade=smoothstep(-.36,-.21,P.z);
      outgoingLight*=(.79+.22*fibers+.16*grain+.075*thread-.30*seam)
                      *(.45+.55*edgeShade)*(1.-.46*under)*(1.-.64*feet)
                      *(.61+.39*smoothstep(.08,.46,abs(P.x)));
    #else
      outgoingLight*=.98+grain*.04;
    #endif
    #include <opaque_fragment>`)
  }
  return mat
 }
 const blue=finish(0x1c4260,1),cloth=finish(0xf3ede1,2),ivory=finish(0xe7e3d9)
 const grey=finish(0x8c8b87),dark=finish(0x322f30),shell=finish(0xb3aea2)
 const trim=finish(0xaaa89f), steel=finish(0x898c90)
 const put=(geo,mat,x,y,z)=>{
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z);scene.add(m);return m
 }
 const box=(x,y,z,w,h,l,r,mat)=>put(new RoundedBoxGeometry(w,h,l,4,r),mat,x,y,z)
 // Continuous curved wall, recessed window reveals and rubber gasket.
 const windowParts=[]
 let prior
 for(const [a,b,z,c] of [
  [.94,1.165,-.367,0xd8d5c9],[.759,.414,-.367,0xc8c4b7],[.748,.403,-.361,0x938d82],
  [.745,.400,-.359,0x504e49],[.741,.396,-.357,0xf4eee1],[.73,.385,-.356,0xfffcf2],
  [.715,.37,-.363,0xeae6dc],[.698,.353,-.387,0xcdc7b8],[.678,.333,-.438,0xc4c1b4],
  [.671,.326,-.443,0x83807b],[.665,.32,-.445,0x242427],[.661,.316,-.449,0x101316],[.655,.31,-.459,0x454346]
 ]){
   const ring=[],r=prior?Math.min(.235,b-.169):0
   for(let i=0;i<4;i++)for(let j=0;j<=24;j++){
    const t=(i+j/24)*Math.PI/2
    ring.push([(prior ? .035 : 0)+((i===0||i===3)?1:-1)*(a-r)+Math.cos(t)*r,(i<2?1:-1)*(b-r)+Math.sin(t)*r,z])
   }
   if(prior){
    const v=[]
    ring.forEach((p,i)=>{const k=(i+1)%ring.length;v.push(...p,...prior[i],...prior[k],...p,...prior[k],...ring[k])})
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals()
    windowParts.push([g,finish(c)])
   }
   prior=ring
 }
 const carpet=finish(0x556574,3),base=finish(0x343a40)
 const updateDisplay=saloon(scene,{blue,cloth,ivory,grey,dark,shell,trim,steel,base,carpet},windowParts,otherSide)
 for(let i=0;i<3;i++){
  const z=-.009+i*.488
  // Upholstery, headrest piping, antimacassar and shell.
  box(.785,-.243,z,.204,1.07,.477,.087,blue).rotation.z=.118
  box(.697,.149,z,.137,.302,.47,.065,blue)
  box(.685,.162,z,.126,.289,.444,.048,blue)
  box(.675,.207,z,.13,.219,.315,.025,cloth)
  box(.608,.107,z,.008,.013,.311,.003,cloth)
  box(.668,-.247,z,.096,.613,.433,.046,shell).rotation.z=.066
  box(.613,-.173,z,.022,.365,.391,.011,grey)
  box(.601,-.171,z,.015,.347,.378,.007,ivory)
  // Folding table retaining catch
  box(.589,-.029,z,.017,.055,.112,.008,dark)
  box(.584,-.028,z,.014,.046,.104,.006,trim)
  box(.569,-.028,z,.031,.026,.078,.009,grey)
  box(.554,-.028,z,.009,.024,.068,.004,ivory)
  for(const side of [-1,1]){
   box(.561,-.366,z+side*.183,.192,.022,.019,.007,steel).rotation.z=.18
   box(.575,-.327,z+side*.181,.045,.046,.03,.009,grey)
  }
  box(.418,-.337,z,.337,.029,.414,.014,grey)
  box(.418,-.325,z,.337,.017,.412,.008,ivory)
  // Recessed cup support and bevel
  put(new T.CylinderGeometry(.041,.041,.002,64),shell,.467,-.316,z-.126)
  put(new T.TorusGeometry(.042,.0018,8,64),trim,.467,-.315,z-.126).rotation.x=Math.PI/2
  box(.589,-.493,z,.028,.2,.367,.014,blue)
  box(.573,-.406,z,.014,.018,.372,.006,dark)
  box(.928,-.735,z,.53,.205,.46,.07,blue)
 }
 // Thin, angle-dependent internal reflection from the opposite side.
 put(new T.PlaneGeometry(1.45,.72),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{shift:daylight},
  vertexShader:`varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 p;
  uniform float shift;
  float highlight(float d,float w,float blur){return 1.-smoothstep(w,w+blur,abs(d));}
  void main(){
   vec3 ray=normalize(p-cameraPosition);
   vec2 tangent=ray.xy/max(.08,-ray.z);
   // Trace the reflected sightline back into the cabin. Ceiling strips
   // and the opposite window remain in place as the eye turns and zooms.
   vec2 ceiling=p.xy+tangent*1.94;
   vec2 opposite=p.xy+tangent*3.15;
   float lamp=highlight(ceiling.y-.475,.018,.036)*smoothstep(.25,1.4,abs(ceiling.x));
   lamp+=.27*highlight(ceiling.y-.545,.012,.041);
   vec2 border=abs(vec2(mod(opposite.x+.96,1.92)-.96,opposite.y))-vec2(.52,.163);
   float pane=1.-smoothstep(.09,.19,length(max(border,0.)));
   float coat=.018+.052*pow(1.+ray.z,2.);
   float rim=smoothstep(.31,.69,p.x);
   float glare=(.013*pane+.057*lamp+.035*rim)*(1.-.57*shift);
   gl_FragColor=vec4(mix(vec3(.54,.75,.807),vec3(1.,.947,.789),clamp(glare*14.,0.,1.)),coat+glare);
  }`
 }),.035,0,-.47)
 scene.add(new T.HemisphereLight(0xfff5e2,0x8a8784,1.18))
 const bounce=new T.PointLight(0xfff2d3,1.48,2.5)
 bounce.position.set(.03,.104,-.568);scene.add(bounce)
 return t=>{
  updateDisplay(t)
  const x=(t*47+5)%68-34
  daylight.value=.17*(1+Math.sin(t*.56))+.085*(1+Math.sin(t*1.59))+.38*Math.exp(-x*x/5)
 }
}
