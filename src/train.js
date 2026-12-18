import {aerial} from './climate.js?v=li11'
import {railMap} from './ground-route.js'
import {exteriorFrame} from './framing.js?v=li11'
import * as T from './three.module.min.js'
import {RoundedBoxGeometry} from './rounded.js'

// Longitudinal stations measured back from the nose. Columns give station,
// keel height, roof height, half width and the squareness of the section.
const sections=[
 [0,1.17,1.21,.04,1],[.09,.97,1.44,.49,.96],[.32,.72,1.62,.91,.94],
 [.82,.48,1.76,1.19,.89],[1.6,.39,1.89,1.35,.79],[2.8,.34,2.11,1.49,.73],
 [4.2,.32,2.53,1.56,.68],[6,.32,3.24,1.62,.61],[7.5,.32,3.68,1.66,.54],
 [9,.32,3.89,1.68,.48],[11,.32,3.96,1.69,.42],[13,.32,3.97,1.69,.40],
 [26.32,.32,3.97,1.69,.40]
]
function skin(cab){
 const vertices=[],indices=[]
 const steps=64, profiles=[]
 if(cab){
  for(let i=0;i<sections.length-1;i++){
   const a=sections[Math.max(0,i-1)],b=sections[i],c=sections[i+1],d=sections[Math.min(sections.length-1,i+2)]
   for(let j=0;j<6;j++){
    const u=j/6
    profiles.push(b.map((v,k)=>{
     if(!k)return v+(c[k]-v)*u
     const slope0=(c[k]-a[k])/(c[0]-a[0]),slope1=(d[k]-b[k])/(d[0]-b[0])
     return v+(c[k]-v)*u*u*(3-2*u)+(c[0]-b[0])*u*(1-u)*((1-u)*slope0-u*slope1)
    }))
   }
  }
  profiles.push(sections.at(-1))
 }else profiles.push([0,.32,3.97,1.69,.4],[24.64,.32,3.97,1.69,.4])
 const power=(a,p)=>Math.sign(a)*Math.pow(Math.abs(a),p)
 for(const [j,[s,y0,y1,r,k]] of profiles.entries()){
  for(let i=0;i<steps;i++){
   const t=i*Math.PI*2/steps
   const h=power(Math.cos(t),k)
   const width=r*(1-.06*Math.max(h,0)**2-.055*Math.max(-h,0)**3)
   vertices.push((cab?14:12.32)-s,(y0+y1)*.5+h*(y1-y0)*.5,width*power(Math.sin(t),k))
   if(j){
    const last=(j-1)*steps,a=last+i,b=last+(i+1)%steps
    indices.push(a,b,a+steps,b,b+steps,a+steps)
   }
  }
 }
 // Keep end caps from bending the reflections across a whole coach.
 const capStart=vertices.length/3,end=capStart+steps
 vertices.push(...vertices.slice(0,3*steps),...vertices.slice(-3*steps))
 for(let i=1;i<steps-1;i++)indices.push(capStart,capStart+i+1,capStart+i,end,end+i,end+i+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}

// A continuous paint mask follows the curved nose, door reveals and window
// recesses. Shade in display space to match the outdoor landscape pass.
let lettering
function nameplate(){
 if(lettering)return lettering
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=256
 const ctx=sheet.getContext('2d')
 ctx.fillStyle='#fff'
 ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.font='bold 202px "Kaiti SC","STKaiti","KaiTi","Noto Serif CJK SC",serif'
 ctx.transform(1,0,-.13,1,16,0)
 Array.from('和谐号').forEach((letter,i)=>ctx.fillText(letter,218+294*i,130))
 lettering=new T.CanvasTexture(sheet)
 lettering.anisotropy=4
 return lettering
}
function enamel(cab,tail,clouds,air){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{...air,label:{value:cab?nameplate():clouds},back:{value:tail?1:0},cab:{value:cab?1:0},clouds:{value:clouds}},
  vertexShader:`
   varying vec3 p,n,v;
   void main(){
    p=position;
    n=mat3(modelMatrix)*normal;
    vec4 pt=modelMatrix*vec4(position,1.);
    v=cameraPosition-pt.xyz;
    gl_Position=projectionMatrix*viewMatrix*pt;
   }`,
  fragmentShader:aerial+`
   uniform float back,cab;
   uniform sampler2D clouds,label;
   varying vec3 p,n,v;
   float edge(float x){float w=max(.003,fwidth(x)*.6);return 1.-smoothstep(-w,w,x);}
   float rect(vec2 q,vec2 size,float r){
    vec2 d=abs(q)-size+r;
    return edge(length(max(d,0.))+min(0.,max(d.x,d.y))-r);
   }
   float line(float x,float w){return edge(abs(x)-w);}
   void main(){
    vec3 V=normalize(v),N=normalize(n);
    if(dot(N,V)<0.)N=-N;
    vec3 R=reflect(-V,N);
    float f=pow(1.-clamp(dot(N,V),0.,1.),3.);
    float s=14.-p.x;
    float y=p.y,z=abs(p.z);
    float l=cab*(1.-smoothstep(2.,11.,s));
    float ty=y+l*.66;
    float sides=smoothstep(.94,1.25,z);
    float face=max(0.,dot(N,normalize(vec3(.77,.46,-.56))));
    float env=smoothstep(-.092,.13,R.y);
    float gloss=pow(max(dot(R,normalize(vec3(.77,.32,-.57))),0.),55.);
    // The coated glass picks up the same sky as the landscape dome.
    vec2 uv=vec2(fract(.48+(atan(R.x,-R.z)-cloudForm.x)*.159155),asin(clamp(R.y,0.,1.))*.63662);
    vec3 cloud=texture2D(clouds,uv,1.15).rgb;
    vec3 sky=mix(vec3(.135,.185,.143),mix(vec3(.62,.745,.81),cloud,.78),env)+gloss*.82;
    vec3 paint=mix(vec3(.58,.627,.663),vec3(.87,.902,.917),smoothstep(-.27,.37,N.y));
    paint+=vec3(.143,.129,.086)*face+vec3(.058)*f;
    paint+=vec3(.028,.026,.013)*line(N.y-.53,.097);
    paint-=vec3(.049,.035,.017)*smoothstep(3.44,3.98,y);
    paint*=.985+.015*sin(y*12.+.6);
    paint*=.74+.26*smoothstep(.29,1.6,y);
    float sill=.98-.32*l;
    paint=mix(paint,vec3(.212,.245,.268)+.19*paint,edge(y-sill));
    float band=edge(abs(ty-2.63)-.566)*sides*mix(1.,smoothstep(4.3,7.8,s),cab);
    vec3 carbon=vec3(.055,.068,.08)+.075*sky;
    vec3 pano=vec3(.018,.046,.056);
    float red=edge(abs(ty-1.92)-(.095-.064*l))*sides*mix(1.,smoothstep(.93,3.9,s),cab);
    paint=mix(paint,vec3(.024,.166,.42)+face*.15,red);
    paint=mix(paint,vec3(.174,.435,.708),line(ty-1.77,.015)*sides*(1.-l));
    paint=mix(paint,carbon,band);
    float wx=mod(p.x+1.076,2.152)-1.076;
    vec2 q=vec2(wx,y-2.623);
    float sideWindow=sides*edge(abs(p.x)-9.51)*mix(1.,edge(p.x-3.2),cab);
    paint=mix(paint,vec3(.017,.027,.036),rect(q,vec2(.874,.424),.11)*sideWindow);
    float tint=.39+.041*cos(floor((p.x+1.076)/2.152)*8.33);
    vec3 pane=vec3(.019,.051,.074)+sky*(tint+.27*f);
    float rim=smoothstep(.19,.39,q.y);
    pane+=vec3(.075,.091,.113)*rim;
    float shade=fract(15.493*sin(2.65*floor((p.x+1.076)/2.152)));
    float blind=edge(.29-.59*pow(shade,5.)-q.y);
    float seats=rect(vec2(mod(p.x-.28*V.x,.98)-.49,q.y+.317),vec2(.238,.219),.078);
    pane+=(vec3(.083,.092,.088)*blind-.054*seats*(1.-blind))*sideWindow;
    pane+=vec3(.049,.069,.055)*smoothstep(-.27,.17,R.y+.034*sin(16.*R.x));
    pane+=.012*sin(8.*p.x);
    // Warm blind tops, seats and grazing sky break up the continuous strip.
    pane+=vec3(.12,.126,.114)*line(q.y-.296,.018)*sideWindow;
    pane*=.78+.22*smoothstep(-.36,.21,q.y);
    pane+=vec3(.021,.031,.037)*sin(34.*q.y+R.y*6.)*env;
    float windowPane=rect(q,vec2(.818,.372),.089)*sideWindow;
    paint=mix(paint,pane,windowPane);
    vec3 emission=vec3(1.,.799,.548)*windowPane*(.59+.25*rim-.25*blind-.32*seats);
    // Flush doors, narrow panes and a horizontal foot step.
    vec2 door=vec2(abs(p.x)-10.81,y-2.051);
    float hasDoor=sides*(1.-cab*step(0.,p.x));
    float seam=rect(door,vec2(.63,1.275),.104)*hasDoor;
    paint=mix(paint,vec3(.115,.153,.167),seam);
    float inDoor=rect(door,vec2(.594,1.242),.091)*hasDoor;
    paint=mix(paint,vec3(.759,.793,.821)+.18*face,inDoor);
    paint=mix(paint,carbon,rect(door-vec2(0.,.49),vec2(.287,.418),.107)*hasDoor);
    paint=mix(paint,pane,rect(door-vec2(0.,.49),vec2(.246,.368),.074)*hasDoor);
    paint=mix(paint,vec3(.55,.589,.581),line(door.y+1.078,.032)*inDoor);
    paint=mix(paint,carbon,rect(door-vec2(.401,.017),vec2(.059,.143),.042)*inDoor);
    paint=mix(paint,vec3(.12,.82,.57),edge(length(door-vec2(.401,.062))-.031)*inDoor);
    paint=mix(paint,carbon,rect(door-vec2(-1.087,.587),vec2(.34,.125),.029)*hasDoor);
    paint=mix(paint,vec3(1.,.47,.21),rect(door-vec2(-1.087,.587),vec2(.271,.042),.015)*hasDoor);
    float grille=rect(vec2(mod(p.x+1.89,3.78)-1.89,y-.663),vec2(.54,.137),.032)*sides*edge(abs(p.x)-6.4);
    paint*=1.-grille*(.52+.19*sin(123.*y));
    if(cab>.5){

     float wing=rect(vec2(s-7.84,y-2.832+.226*max(0.,8.-s)),vec2(1.16,.356),.224);
     float windshield=edge(4.03+.94*z*z-s)*edge(s-7.54-.07*z)*edge(z-1.34)*edge(2.03-y);
     float cockpit=max(windshield,wing*sides);
     paint=mix(paint,carbon,cockpit);
     float glass=edge(4.32+z*z-s)*edge(s-7.31)*edge(z-1.22)*edge(2.17-y);
     float top=smoothstep(4.52,7.35,s);
     vec3 screen=pano+sky*(.273+.144*top+.39*f)+.083*top;
     screen*=1.-.26*smoothstep(6.99,7.35,s);
     screen+=vec3(.038,.046,.048)*line(s-6.975-.21*p.z,.018);
     paint=mix(paint,screen,glass);
     paint=mix(paint,pane,rect(vec2(s-7.83,y-2.832+.226*max(0.,8.-s)),vec2(.91,.275),.142)*sides);
     // Fine wiper arms, cab seam, low intake and running lights.
     float inset=s-4.32-z*z;
     float wiper=line(inset-.329-.115*z,.025)*edge(z-1.04)*edge(.09-z);
     wiper=max(wiper,line(inset-.39+.99*(z-.53),.022)*edge(z-.982)*edge(.53-z));
     paint=mix(paint,vec3(.061,.073,.081),wiper*windshield);
     paint=mix(paint,carbon,rect(vec2(s-8.48,y-1.49),vec2(.13,.026),.02)*sides);
     paint=mix(paint,carbon,rect(vec2(s-6.17,y-.67),vec2(.48,.14),.071)*sides);
     // Headlamp housings wrap around the nose shoulders.
     vec2 lens=vec2((s-1.89)*.76,(y-1.415-.126*(s-1.89))*3.5);
     float light=edge(length(lens)-.642)*step(.71,z);
     paint=mix(paint,carbon,light);
     vec2 lamp=vec2(lens.x,1.16*lens.y);
     float d=length(lamp);
     float bulb=length(vec2((abs(lamp.x)-.196),lamp.y*.71));
     float ring=edge(bulb-.119);
     vec3 lightColor=mix(vec3(1.,.977,.82),vec3(1.,.06,.018),back);
     vec3 optic=vec3(.069,.098,.126)+.224*sky+.39*line(d-.567,.021);
     optic+=vec3(.21,.22,.235)*line(bulb-.17,.025);
     optic+=lightColor*(ring+.42*exp(-18.*bulb*bulb)+.71*line(d-.475,.023)*edge(lamp.y+.09));
     paint=mix(paint,optic,edge(d-.593)*light);
     emission+=lightColor*step(.71,z)*(ring+.96*exp(-5.*d*d)+.28*exp(-1.14*d*d));
     paint=mix(paint,vec3(.295,.34,.34),line(s-.73,.014)*.81);
     paint=mix(paint,carbon,line(y-.891,.027)*edge(s-1.33));
     paint=mix(paint,vec3(.071,.097,.129),rect(vec2(z-.29,y-.694),vec2(.27,.063),.044)*edge(s-1.25));
     float hatch=rect(vec2(s-7.958,y-2.16),vec2(1.312,1.205),.174);
     hatch-=rect(vec2(s-7.958,y-2.16),vec2(1.293,1.188),.157);
     paint=mix(paint,vec3(.117,.13,.14),hatch*sides*(1.-cockpit)*smoothstep(6.78,7.05,s));
    }
    if(cab>.5&&abs(s-10.73)<1.9&&y>.87&&y<1.75){
     vec2 mark=vec2(.5+sign(p.z)*(10.73-s)/3.8,.5+(y-1.31)/.88);
     paint=mix(paint,vec3(.029,.071,.141),texture2D(label,mark).a*sides);
    }
    float floorSeam=line(fract((p.x+.1)/1.89)-.5,.009)*edge(y-.92);
    paint*=1.-.29*floorSeam;
    if(y>3.74)paint=mix(paint,vec3(.37,.412,.431),.28*line(mod(z+.033,.085)-.042,.009)*edge(1.34-z));
    float sillDirt=1.-smoothstep(.48,1.71,y);
    float grain=fract(sin(dot(floor(p*56.),vec3(11.,1.43,5.52)))*6782.);
    float panel=line(abs(p.x)-9.72,.013)*sides;
    paint*=1.-sillDirt*(.054+.092*grain)-.12*panel;
    paint+=sky*.094*f+gloss*.4;
    float dist=length(v);
    vec3 c=outdoor(mix(paint,vec3(.706,.765,.817),1.-exp(-dist*.00064)),dist);
    c+=emission*(night+.47*twilight+.22*rain)*exp(-dist*mist);
    gl_FragColor=vec4(c,1.);
   }`
 })
}

// Batch repeated hardware into a handful of draws. Coordinates use rail
// height as zero; X is forward and Z points across the track.
function kit(parent,infrastructure=false){
 const matrix=new T.Object3D()
 const batches=new Map()
 const block=new T.BoxGeometry(),wheel=new T.CylinderGeometry(.5,.5,1,24)
 function put(g,x,y,z,w,h,l,color,a=0,b=0,c=0){
  matrix.position.set(x,y,z);matrix.scale.set(w,h,l)
  matrix.rotation.set(a,b,c);matrix.updateMatrix()
  if(!batches.has(g))batches.set(g,[])
  batches.get(g).push([matrix.matrix.clone(),new T.Color(color)])
 }
 const box=(...args)=>put(block,...args)
 function finish(){
  const mat=new T.MeshStandardMaterial({roughness:.64,metalness:.055})
  if(infrastructure)mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 place;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    place=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`)
   shader.fragmentShader='varying vec3 place;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uv=vec2(place.x+.711*place.z,place.y);
    float footprint=max(.001,fwidth(place.x));
    float mottling=fract(sin(dot(floor(uv*6.),vec2(66.14,39.8)))*5235.);
    float rain=fract(sin(floor(uv.x*4.)*32.73)*673.26);
    float lift=fract(place.y*.42);
    float joint=1.-smoothstep(0.,.018,lift);
    float shelter=smoothstep(22.,30.,place.y)*(1.-smoothstep(29.4,31.,place.y));
    float contact=1.-smoothstep(3.,7.3,place.y);
    float raw=.76+.129*rain+.124*mottling-.179*joint;
    if(place.y>32.26&&place.y<32.655){
     // Slab joints and rail seats stay aligned with the 640 mm fasteners.
     // Filter short repeats out as the view approaches the vanishing point.
     float axis=abs(place.z);
     float across=abs(axis-.718);
     float lateral=max(.001,fwidth(place.z));
     float near=1.-smoothstep(.12,.65,footprint);
     float chips=fract(sin(dot(floor(place.xz*22.),vec2(.236,17.67)))*931.91);
     float grain=fract(sin(dot(floor(place.xz*6.),vec2(4.217,8.11)))*3137.23);
     float end=abs(mod(place.x+3.52,6.4)-3.2);
     float seam=(1.-smoothstep(.014,.026+footprint,end))*min(1.,.058/footprint);
     float gap=abs(mod(place.x+.32,.64)-.32);
     float pad=1.-smoothstep(.132,.174+footprint*.5,gap);
     float seat=1.-smoothstep(.21,.28+lateral,across);
     float stain=exp(-across*5.6);
     float edge=smoothstep(1.41-lateral,1.53+lateral,axis);
     raw=.868+near*(.17*(grain-.5)+.123*(chips-.5))-.18*stain;
     raw+=.093*near*pad*seat-.37*seam-.141*edge;
     raw-=.088*(1.-smoothstep(.43,.81,axis));
     raw+=.045*sin(7.3*axis+.24*sin(.34*place.x));
     outgoingLight*=mix(vec3(1.),vec3(.97,.86,.74),stain);
    }
    vec3 mixLight=mix(vec3(.79,.852,.925),vec3(.985,.983,.972),smoothstep(26.,33.,place.y));
    outgoingLight*=mixLight*raw*(1.-.69*shelter)*(1.-.52*contact);
    outgoingLight+=vec3(.01,.018,.025)*(1.-contact);
    #include <opaque_fragment>`)
  }
  for(const [g,items] of batches){
   const batch=new T.InstancedMesh(g,mat,items.length)
   items.forEach(([m,color],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,color)})
   parent.add(batch)
  }
 }
 return {box,put,wheel,finish}
}

// The train on the crossing uses the same nose, windows, lights and
// painted panels as the exterior camera. Only underframe detail is reduced.
export function fleetShells(clouds,air){
 const body=skin(false),nose=skin(true)
 const mid=enamel(false,false,clouds,air)
 return (end,tail)=>{
  const mesh=new T.Mesh(end?nose:body,end?enamel(true,tail,clouds,air):mid)
  mesh.userData.luminous=true
  return mesh
 }
}

function cars(clouds,air){
 const train=new T.Group()
 const shell=fleetShells(clouds,air)
 const {box,wheel,put,finish}=kit(train)
 const vent=new RoundedBoxGeometry(1,1,1,2,.18)
 for(let j=0;j<8;j++){
  const end=j===0||j===7,x=(j-3.5)*25,sign=j===0?-1:1
  const body=shell(end,j===0)
  body.position.x=x;body.rotation.y=sign<0?Math.PI:0
  train.add(body)
  if(j<7){
   box(x+12.5,2.14,0,.46,3.33,2.98,0x191c21)
   for(let n=-1;n<=1;n++)box(x+12.5+n*.094,2.17,0,.038,3.42,3.06,0x464646)
  }
  // Each car has two twin-axle bogies, recessed under the side skirts.
  for(const w of [-8.45,8.45]){
   box(x+w,.61,0,4.04,.49,2.05,0x191d21)
   for(const side of [-1,1]){
    put(vent,x+w,.46,side*1.10,3.33,.24,.157,0x313941)
    for(const ax of [-1.26,1.26]){
     put(wheel,x+w+ax,.44,side*.738,.88,.15,.88,0x353638,Math.PI/2)
     put(wheel,x+w+ax,.44,side*.85,.58,.18,.58,0x14181c,Math.PI/2)
     put(wheel,x+w+ax,.44,side*1.112,.346,.24,.346,0x2d343a,Math.PI/2)
     put(wheel,x+w+ax,.44,side*1.24,.22,.031,.22,0x626466,Math.PI/2)
     put(wheel,x+w+ax,.44,side*1.26,.124,.032,.124,0x373737,Math.PI/2)
    }
   }
  }
  box(x,.55,0,11.63,.39,2.79,0x25282d)
  for(const center of end?[-5.5]:[-6.7,6.7]){
   const u=x+sign*center
   put(vent,u,4,0,5.72,.211,1.92,0x969a99)
   for(const n of [-1,1]){
    box(u+n*1.33,4.112,0,1.45,.023,1.36,0x40464a)
    for(let i=-4;i<=4;i++)box(u+n*1.33+i*.153,4.13,0,.049,.039,1.4,0x898e8c)
   }
  }
  if(j===2||j===5){
   const apex=j===5?5.32:4.48
   box(x,4,0,5.9,.106,1.61,0x464e55)
   for(const z of [-.36,.36]){
    for(let i=0;i<2;i++){
     const start=i===0?4.12:(4.12+apex)*.5
     const span=(apex-4.12)*.5
     box(x,start+span*.5,z,Math.hypot(2.56,span),.054,.066,0x282e32,0,0,(i?-1:1)*Math.atan2(span,2.56))
    }
   }
   box(x-1.28,apex,0,.118,.075,1.94,0x202429)
  }
 }
 // Contact shadow in the ballastless track bed, including the inter-car gaps.
 const shadow=new T.Mesh(new T.PlaneGeometry(205,5.3,36,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 q;void main(){float a=1.-smoothstep(96.,102.,abs(q.x));
    float k=(1.-smoothstep(1.3,3.33,abs(q.y)))*a;gl_FragColor=vec4(.022,.032,.042,k*.68);}`
 }))
 shadow.position.set(-.48,-.145,0);shadow.rotation.x=-Math.PI/2;train.add(shadow)
 finish()
 return train
}

function viaduct(low=false){
 const deck=new T.Group()
 const {box,put,finish}=kit(deck,true)
 const tapered=new T.CylinderGeometry(.458,.531,1,32)
 const collar=new RoundedBoxGeometry(1,1,1,2,.08)
 const slab=0xa7a7a1,steel=0x56595a,cap=0xe2dfd4
 // Use short spans. Kilometre-long triangles through the eye can put the
 // near rail above the nose on mobile depth buffers during a head-on pass.
 function span(y,z,h,w,color){
  const step=low?8:128,count=low?342:33
  for(let i=-count;i<=count;i++)box(step*i,y,z,step,h,w,color)
 }
 // One centred slab and a cantilever from the inland (+Z) parapet.
 // The passenger window looks towards -Z, away from the supports.
 span(-.32,0,.3,3.04,0x92928e)
 span(5.365,0,.021,.024,0x474240)
 if(low){
  span(-.557,0,.31,4.18,0x79746b)
  span(-.695,0,.34,5.35,0x67645b)
 }else{
  span(-.71,0,.48,6.24,slab)
  span(-1.08,0,.39,5.59,0x696866)
  span(-2.31,0,2.38,4.32,0x97948c)
 }
 for(const side of [-1,1]){
  const edge=side*.718
  span(-.12,edge,.16,.145,0x635449)
  span(-.024,edge,.051,.079,0xddd8ce)
  for(let i=-480;i<480;i++)box(i*.64,-.146,edge,.21,.078,.372,0x534e48)
  if(low)continue
  const z=side*2.94
  span(-.426,z,.36,.36,cap)
  for(const h of [-.05,.25,.59])span(h,z,.051,.048,steel)
  span(-.84,z,.19,.08,0xd4d2cd)
  for(let i=-368;i<=368;i++)box(i*2,.12,z,.063,1.01,.07,steel)
 }
 if(!low)for(let x=1568;x<=4288;x+=32)for(const side of [-1,1])
  box(x*side,-21.97,0,3.2,37.1,4.45,0xacb1aa)
 for(let x=-1536;x<=1536;x+=32){
  if(!low){
  put(collar,x,-4.51,0,4.19,1.15,4.92,0x90938d)
  put(tapered,x,-21.97,0,3.2,34.74,4.45,0xacb1aa)
  put(collar,x,-29.9,0,4.3,2.76,5.3,0x797e78)
  box(x,-3.87,0,4.41,.14,5.13,0xb0aaa2)
  box(x,-2.24,2.19,.144,2.36,.07,steel)
  box(x+16,-2.98,2.21,31.85,.13,.17,0x73746b)
  box(x,-1.45,0,.21,1.97,5.08,0x747575)
  for(const dx of [-1,1])box(x+dx,-3.74,0,1.05,.64,4.3,0x545658)
  }
  if(x%64!==0)continue
  if(low)box(x,-.48,2.84,.6,.54,.6,0x9d9b93)
  box(x,3.61,2.84,.215,8.04,.221,0x7a7974)
  box(x,7.46,1.23,.125,.15,3.53,steel)
  box(x,6.65,1.62,.09,.10,2.94,steel,.58)
  box(x,6.37,0,.078,1.94,.069,0x363638)
  box(x,5.61,0,.062,.081,1.32,steel)
  for(let j=-4;j<4;j++){
   const a=6.28+.036*j*j,b=6.28+.036*(j+1)*(j+1)
   box(x+36+j*8,(a+b)*.5,0,8.02,.024,.024,steel,0,0,Math.atan2(b-a,8))
   box(x+32+j*8,a*.5+2.68,0,.017,a-5.36,.021,steel)
  }
 }
 finish()
 return deck
}

export function outsideTrain(scene,sky,air,path,shade){
 const train=cars(sky,air),profile=railMap(path)
 const tracks=new Map()
 scene.add(train)
 profile.follow(train)
 return (camera,x,exterior,low)=>{
  train.visible=Boolean(exterior)
  for(const track of tracks.values())track.visible=false
  if(!exterior)return
  if(!tracks.has(low)){
   const deck=viaduct(low)
   if(low)profile.follow(deck)
   tracks.set(low,deck);scene.add(deck);shade()
  }
  const track=tracks.get(low)
  profile.uniforms.grounded.value=Number(low)
  track.visible=true
  train.position.set(x,32.8,0)
  track.position.set(Math.round(x/64)*64,32.8,0)
  const {cx,cz,h,fov,yaw,pitch}=exteriorFrame(exterior,camera.aspect)
  const base=low?path.rail(x+cx)+2.17:34.97
  const above=low&&!exterior.nose?Math.max(0,path.height(x+cx,-cz)+2.3-base-h):0
  camera.position.set(x+cx,base+h+above,cz)
  const slope=low&&exterior.nose?Math.atan2(path.rail(x+cx+25)-path.rail(x+cx),25):0
  camera.rotation.set(pitch+slope-Math.atan2(above,Math.hypot(cx,cz)),yaw,0,'YXZ')
  camera.fov=fov*360/Math.PI
  // When crossing the track axis, the eye passes through the catenary.
  // Start the frustum beyond those wires but before the nearest cab.
  camera.near=exterior.nose?.09:.45+15.4*(1-T.MathUtils.smoothstep(Math.abs(cz),1,13))
  camera.zoom=exterior.zoom
  camera.updateProjectionMatrix()
 }
}
