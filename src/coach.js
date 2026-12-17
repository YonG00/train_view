import {saloon} from './saloon.js?v=window17'
import * as T from './three.module.min.js'


// Passenger looks down +X, left window faces -Z. Dimensions are metres.
export function coach(scene,otherSide,portrait){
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
    projected.x=mod(projected.x+.78,2.04)-1.02;
    vec2 d=abs(projected-vec2(0.))-vec2(.624,.174);
    float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.141;
    float sun=1.-smoothstep(-.012,.037,edge);
    float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,71.12)))*43758.5);
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    float face=max(0.,dot(normalize(vec3(1.32,.48,-1.)),n));
    float occ=1.-.25*exp(-abs(P.z+.365)*15.);
    float light=sun*(1.-.74*shift)*face;
    outgoingLight*=occ*(.77+.23*smoothstep(-.46,.19,P.y));
    outgoingLight+=vec3(.82,.86,.97)*diffuseColor.rgb*light;
    outgoingLight+=light*vec3(.009,.012,.018);
    // Soft, warm spill from the lit window surround.
    float spill=exp(-4.*min(abs(P.z+.355),abs(P.z-2.65)))*smoothstep(-.72,.22,P.y);
    outgoingLight+=diffuseColor.rgb*vec3(.43,.52,.72)*spill*(1.-shift*.8);
    float wash=exp(-abs(P.y-.59)*4.);
    outgoingLight+=diffuseColor.rgb*vec3(.5,.44,.39)*(.24+.52*wash);
    outgoingLight*=1.-.23*exp(-abs(P.x-.61)*26.)*exp(-abs(P.y+.31)*12.);
    float cove=exp(-8.*abs(P.y-.93)-3.*abs(min(P.z,2.38-P.z)-.44));
    outgoingLight+=diffuseColor.rgb*vec3(1.08,.61,.21)*cove;
    // Ambient contact shadows between neighbouring seat shells, overhead
    // baggage and sidewalls. Fade to neutral above the seat tops.
    float along=mod(P.x+.51,1.02)-.51;
    float across=min(abs(P.z-.479),abs(P.z-1.901));
    float join=abs(mod(across+.244,.488)-.244);
    float row=1.-smoothstep(-.09,.115,P.y);
    float occluder=exp(-11.*abs(along+.33))*row;
    float contact=exp(-23.*abs(join-.238))*occluder;
    float shade=1.-.25*contact-.14*occluder;
    shade*=1.-.39*exp(-abs(P.y-.565)*13.)*exp(-4.*min(abs(P.z+.36),abs(P.z-2.74)));
    shade*=1.-.27*exp(-abs(P.y+.13)*60.)*occluder;
    outgoingLight*=shade;
    #if ${type} == 1
      vec2 cloth=vec2(abs(n.z)>.67?P.x:P.z,P.y);
      if(abs(n.y)>.68)cloth=P.zx;
      // Dark blue jacquard with interrupted crossed threads, like the sample.
      vec2 weave=vec2(cloth.x+cloth.y,cloth.x-cloth.y)*15.;
      vec2 fade=1.-smoothstep(vec2(.12),vec2(.72),fwidth(weave));
      vec2 strokes=(1.-smoothstep(vec2(.008),vec2(.036),abs(fract(weave)-.5)))*fade;
      strokes*=smoothstep(vec2(.08),vec2(.21),abs(fract(weave.yx*.5)-.5));
      float nap=sin(720.*cloth.x)*cos(720.*cloth.y)*(1.-smoothstep(.001,.003,fwidth(cloth.y)));
      outgoingLight*=vec3(.8,.86,.98)*(.88+.24*grain+.08*nap);
      outgoingLight+=vec3(.018,.032,.09)*(strokes.x+strokes.y)*(.78+light);
      outgoingLight*=1.-.26*exp(-abs(P.y+.65)*17.);
    #elif ${type} == 2
      outgoingLight*=.945+.04*sin(87.*P.z+12.*P.y)+.025*cos(184.*P.z+24.*P.y)+grain*.04;
    #elif ${type} == 3
      // Woven, fixed to the floor in object space. Occlusion under adjacent rows.
      vec2 uv=P.xz;
      float thread=sin(uv.x*740.)*sin(uv.y*755.);
      float fibers=fract(sin(dot(floor(uv*180.),vec2(33.23,91.725)))*14721.51);
      float seam=1.-smoothstep(.001,.004,abs(mod(uv.y+.362,.488)-.244));
      float under=1.-smoothstep(.22,.55,abs(mod(P.x+.57,1.02)-.51));
      float feet=1.-smoothstep(.035,.246,length(vec2((mod(P.x+.57,1.02)-.51)*.66,abs(mod(P.z+.253,.488)-.244))));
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
 const blue=finish(0x1a2e65,1),cloth=finish(0xf6f6ff,2),ivory=finish(0xe6e4e3)
 const grey=finish(0x8c8b87),dark=finish(0x322f30),shell=finish(0x948f91)
 const trim=finish(0xaaa89f), steel=finish(0x898c90)
 const put=(geo,mat,x,y,z)=>{
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z);scene.add(m);return m
 }

 // Continuous curved wall, recessed window reveals and rubber gasket.
 const windowParts=[]
 let prior
 for(const [a,b,z,c] of [
  [1.02,1.165,-.367,0xd8d5c9],[.759,.414,-.367,0xc8c4b7],[.748,.403,-.361,0x938d82],
  [.745,.400,-.359,0x504e49],[.741,.396,-.357,0xf4eee1],[.73,.385,-.356,0xfffcf2],
  [.715,.37,-.363,0xeae6dc],[.698,.353,-.387,0xcdc7b8],[.678,.333,-.438,0xc4c1b4],
  [.671,.326,-.443,0x83807b],[.665,.32,-.445,0x242427],[.661,.316,-.449,0x101316],[.655,.31,-.459,0x454346]
 ]){
   const ring=[],r=prior?Math.min(.235,b-.169):0
   for(let i=0;i<4;i++)for(let j=0;j<=24;j++){
    const t=(i+j/24)*Math.PI/2
    ring.push([(prior?1.17:1)*(((i===0||i===3)?1:-1)*(a-r)+Math.cos(t)*r),(i<2?1:-1)*(b-r)+Math.sin(t)*r,z])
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
 const carpet=finish(0x555766,3),base=finish(0x343a40)
 const updateDisplay=saloon(scene,{blue,cloth,ivory,grey,dark,shell,trim,steel,base,carpet,finish},windowParts,otherSide,portrait)
 // Thin, angle-dependent internal reflection from the opposite side.
 const pane=put(new T.PlaneGeometry(1.66,.72),new T.ShaderMaterial({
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
   vec2 border=abs(vec2(mod(opposite.x+.78,2.04)-1.02,opposite.y))-vec2(.52,.163);
   float pane=1.-smoothstep(.09,.19,length(max(border,0.)));
   float coat=.018+.052*pow(1.+ray.z,2.);
   vec2 edge=abs(vec2((p.x-.24)/1.17,p.y))-vec2(.518,.173);
   float gasket=smoothstep(.06,.142,length(max(edge,0.)));
   float rim=smoothstep(.31,.69,p.x);
   float glare=(.022*pane+.084*lamp+.034*rim)*(1.-.57*shift);
   vec3 reflection=mix(vec3(.54,.75,.807),vec3(1.,.947,.789),clamp(glare*12.,0.,1.));
   gl_FragColor=vec4(mix(reflection,vec3(.055,.092,.123),gasket),coat+glare+.29*gasket);
  }`
 }),.24,0,-.47)
 pane.layers.enable(1)
 const cabinLight=new T.HemisphereLight(0xfffaff,0x838090,1.46)
 scene.add(cabinLight)
 const bounce=new T.PointLight(0xe2eeff,1.05,2.5)
 bounce.position.set(.03,.104,-.568);scene.add(bounce)
 const sunlight=new T.DirectionalLight(0xfff3e4,.8)
 sunlight.position.set(2,4,-3)
 scene.add(sunlight)
 return (t,id,glassOnly=false,env)=>{
  if(!glassOnly)updateDisplay(t,id)
  const night=env?.night.value||0,warm=env?.twilight.value||0,cloud=env?.overcast.value||0
  cabinLight.intensity=1.46-.54*night-.12*cloud
  bounce.intensity=1.05*(1-.91*night-.47*warm)*(1-.48*cloud)
  bounce.color.set(warm?0xffb777:0xe2eeff)
  sunlight.intensity=.8*(1-.95*night-.37*warm)*(1-.63*cloud)
  const gain=env?.morning?.value??1
  if(warm&&env?.sunDir&&env.dusk.value===0)sunlight.position.copy(env.sunDir.value)
  else sunlight.position.set(2,4,-3)
  sunlight.intensity*=.08+.92*gain
  bounce.intensity*=.51+.49*gain
  bounce.intensity+=.76*(env?.discharge?.value.x||0)
  sunlight.color.set(warm?0xffae79:0xfff3e4)
  const x=(t*47+5)%68-34
  daylight.value=Math.min(1.,night+.52*warm+.29*(1-gain)+.52*cloud+.17*(1+Math.sin(t*.56))+.085*(1+Math.sin(t*1.59))+.38*Math.exp(-x*x/5))
 }
}
