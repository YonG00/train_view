import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'

// Passenger looks down +X, left window faces -Z. Dimensions are metres.
export function coach(scene){
 const daylight={value:0}
 function finish(hex,type=0){
  const mat=new T.MeshStandardMaterial({color:hex,roughness:.67,side:T.DoubleSide})
  mat.customProgramCacheKey=()=>String(type)
  mat.onBeforeCompile=s=>{
   s.uniforms.shift=daylight
   s.vertexShader='varying vec3 P;\n'+s.vertexShader.replace('#include <project_vertex>',`
     P=(modelMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>`)
   s.fragmentShader='uniform float shift; varying vec3 P;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    // Project the solar beam through the rounded opening onto the furniture.
    vec2 projected=P.xy+vec2(1.32,.48)*(P.z+.48);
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
    float spill=exp(-4.*abs(P.z+.355))*smoothstep(-.72,.22,P.y);
    outgoingLight+=diffuseColor.rgb*vec3(.66,.45,.17)*spill*(1.-shift*.8);
    outgoingLight*=1.-.23*exp(-abs(P.x-.61)*26.)*exp(-abs(P.y+.31)*12.);
    #if ${type} == 1
      vec2 cloth=mix(vec2(P.z+.4*P.x,P.y),P.zx,smoothstep(.52,.94,abs(n.y)))*vec2(78.,102.);
      cloth.x+=.5*mod(floor(cloth.y),2.);
      vec2 tile=abs(fract(cloth)-.5);
      float dotMask=1.-smoothstep(.054,.126,max(tile.x,tile.y));
      outgoingLight+=dotMask*mix(vec3(.14,.24,.28),vec3(.48,.31,.1),step(1.8,mod(floor(cloth.x)+floor(cloth.y),3.)))*(.45+light);
      outgoingLight*=.69+.62*grain;
    #elif ${type} == 2
      outgoingLight*=.945+.04*sin(87.*P.z+12.*P.y)+.025*cos(184.*P.z+24.*P.y)+grain*.04;
    #elif ${type} == 3
      // Woven, fixed to the floor in object space. Occlusion under adjacent rows.
      vec2 uv=P.xz;
      float thread=sin(uv.x*740.)*sin(uv.y*755.);
      float fibers=fract(sin(dot(floor(uv*180.),vec2(33.23,91.725)))*14721.51);
      float seam=1.-smoothstep(.001,.004,abs(mod(uv.y+.362,.488)-.244));
      float under=1.-smoothstep(.22,.55,abs(P.x-.88));
      float feet=1.-smoothstep(.035,.246,length(vec2((P.x-.865)*.66,abs(mod(P.z+.253,.488)-.244))));
      float edgeShade=smoothstep(-.36,-.21,P.z);
      outgoingLight*=(.79+.22*fibers+.16*grain+.075*thread-.30*seam)
                      *(.45+.55*edgeShade)*(1.-.46*under)*(1.-.64*feet)
                      *(.51+.49*smoothstep(.08,.46,P.x));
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
 let prior
 for(const [a,b,z,c] of [
  [4,2,-.367,0xd8d5c9],[.759,.414,-.367,0xc8c4b7],[.748,.403,-.361,0x938d82],
  [.745,.400,-.359,0x504e49],[.741,.396,-.357,0xf4eee1],[.73,.385,-.356,0xfffcf2],
  [.715,.37,-.363,0xeae6dc],[.698,.353,-.387,0xcdc7b8],[.678,.333,-.438,0xc4c1b4],
  [.671,.326,-.443,0x83807b],[.665,.32,-.445,0x242427],[.661,.316,-.449,0x101316],[.655,.31,-.459,0x454346]
 ]){
   const ring=[],r=Math.min(.235,b-.169)
   for(let i=0;i<4;i++)for(let j=0;j<=24;j++){
    const t=(i+j/24)*Math.PI/2
    ring.push([.035+((i===0||i===3)?1:-1)*(a-r)+Math.cos(t)*r,(i<2?1:-1)*(b-r)+Math.sin(t)*r,z])
   }
   if(prior){
    const v=[]
    ring.forEach((p,i)=>{const k=(i+1)%ring.length;v.push(...p,...prior[i],...prior[k],...p,...prior[k],...ring[k])})
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals()
    put(g,finish(c),0,0,0)
   }
   prior=ring
 }
 box(0,-.459,-.334,4,.048,.146,.018,shell)
 box(0,-.499,-.346,4,.019,.092,.005,dark)
 // Overlapping closed hull: the exterior pass must never show below the sill.
 const carpet=finish(0x556574,3), base=finish(0x343a40), edging=finish(0x666763)
 box(0,-1.195,1.15,6.2,.1,3.26,.004,carpet)
 box(0,-1.094,-.347,6.2,.139,.085,.012,base)
 box(0,-1.025,-.328,6.2,.016,.045,.005,edging)
 box(0,-.951,-.341,6.2,.153,.07,.016,shell)
 for(let j=0;j<6;j++)box(0,-.914-j*.016,-.304,5.9,.006,.008,.002,dark)
 box(0,.63,1.15,6.2,.08,3.26,.024,ivory)
 box(0,-.31,2.68,6.2,1.9,.1,.02,ivory)
 for(const x of [-2.94,2.94])box(x,-.3,1.15,.12,1.9,3.26,.02,shell)
 // Metal seat sleds bolted through the carpet; include the occupant's own row.
 for(const x of [-.075,.865]){
  box(x,-.858,.477,.13,.071,1.42,.012,base)
  for(const z of [-.009,.479,.967]){
   box(x,-.994,z,.111,.29,.095,.013,edging)
   box(x,-1.126,z,.413,.038,.134,.012,base)
   for(const offset of [-.158,.158])
    put(new T.CylinderGeometry(.012,.012,.006,10),steel,x+offset,-1.105,z)
   if(x<0){
    box(x,-.75,z,.51,.196,.462,.071,blue)
    box(x-.301,-.236,z,.15,1.086,.455,.057,blue)
   }
  }
 }
 for(let j=0;j<4;j++){
  const z=j*.488-.253
  box(-.043,-.558,z,.292,.247,.044,.021,grey)
  box(-.025,-.438,z,.357,.058,.058,.025,base)
 }
 // Finish the gap beyond the aisle with a facing row and overhead luggage rack.
 for(const z of [1.94,2.43]){
  box(.78,-.235,z,.22,1.08,.47,.08,blue)
  box(.667,.17,z,.064,.231,.35,.027,cloth)
  box(.96,-.735,z,.531,.18,.463,.052,blue)
  box(.89,-.985,z,.19,.32,.13,.014,base)
 }
 box(0,.535,1.8,5.7,.094,1.12,.034,shell)
 box(0,.487,1.262,5.67,.017,.038,.005,ivory)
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
  const x=(t*47+5)%68-34
  daylight.value=.17*(1+Math.sin(t*.56))+.085*(1+Math.sin(t*1.59))+.38*Math.exp(-x*x/5)
 }
}
