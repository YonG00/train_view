import {canopyHeight} from './sightlines.js'
import * as T from './three.module.min.js'
import {lane} from './countryside.js'
import {randomStream} from './random.js'

// Draw a branching tree from the stem outward. Each twig supports its own
// clumps of leaves, with gaps between boughs and lighter tips against the sun.
function leaves(){
 const atlas=document.createElement('canvas')
 atlas.width=3072;atlas.height=512
 const g=atlas.getContext('2d'),r=randomStream(222)
 g.scale(2,2);g.lineCap='round'
 const colors=Array.from({length:64},(_,i)=>{
  const v=i/63
  return 'rgb('+[10+187*v**1.48,25+157*v,16+52*v].map(Math.round).join(',')+')'
 })
 for(let k=0;k<6;k++){
  g.save();g.translate(256*k,0);g.beginPath();g.rect(2,1,252,255);g.clip()
  const tall=k===1||k===4,twig=[]
  function branch(x,y,X,Y,width){
    g.strokeStyle=width>2?'#413929':'#352f21'
    g.lineWidth=width;g.beginPath();g.moveTo(x,y)
    g.quadraticCurveTo((x+X)*.5+(r()-.5)*13,(y+Y)*.5+6,X,Y);g.stroke()
  }
  const lean=(r()-.5)*38
  const bottom=175+r()*43
  branch(128,256,128+lean*.24,bottom,3.6)
  for(let j=0;j<(tall?12:18);j++){
   const angle=j*2.399,amount=r()*.42+.56
   const depth=Math.cos(angle)*amount
   const radius=(tall?41:70)*(1-.52*(j/18)**4)
   const x=128+Math.sin(angle)*radius*amount+lean*(.21+j*.035)
   const y=bottom-32-j*(bottom-72)/(tall?12:18)+depth*19+(r()-.5)*27
   const knot=128+lean*.24+r()*12-6
   branch(knot,bottom+3,x,y,1.2+r()*2.3)
   for(let n=0;n<23;n++){
    const a=r()*6.283,sz=r()*29+2
    const X=x+Math.sin(a)*sz,Y=y+Math.cos(a)*sz*.62-r()*12
    branch(x,y,X,Y,.75)
    twig.push({x:X,y:Y,d:depth+r()*.53,v:r()*.32})
   }
  }
  for(const q of twig.sort((a,b)=>a.d-b.d)){
    const scale=3.2+r()*10
    for(let i=0;i<74;i++){
      const a=r()*6.283,sz=Math.sqrt(r())
      const u=Math.cos(a)*sz,v=Math.sin(a)*sz
      const light=.24+.115*u-.196*v+q.v+(q.x-q.y)*.00131-.075*q.d+r()*.4-.22
      g.fillStyle=colors[Math.max(0,Math.min(63,Math.floor(light*64)))]
      g.fillRect(q.x+u*scale,q.y+v*scale*.86,.52+r()*2.16,.43+r()*1.45)
    }
  }
  g.restore()
 }
 const tex=new T.CanvasTexture(atlas)
 tex.premultiplyAlpha=true
 return tex
}

export function vegetation(scene,height,uniforms,east){
 const tex=leaves()
 const shade=new Uint8Array(4096*384)
 const shadows=new T.DataTexture(shade,4096,384,T.RedFormat)
 shadows.magFilter=shadows.minFilter=T.LinearFilter
 uniforms.shadows={value:shadows}
 const mat=new T.ShaderMaterial({
  uniforms:{atlas:{value:tex},shutter:uniforms.shutter,grain:uniforms.grain},
  side:T.DoubleSide,alphaToCoverage:true,
  vertexShader:`
  attribute vec3 tint; attribute float offset;
  varying vec2 coord;
  varying vec3 tone;
  varying float dist;
  void main(){
   coord=uv; tone=tint;dist=distance(position,cameraPosition);
   vec2 facing=normalize(cameraPosition.xz-position.xz);
   vec3 shifted=position+vec3(facing.y,0.,-facing.x)*offset;
   gl_Position=projectionMatrix*viewMatrix*vec4(shifted,1.);
  }`,
  fragmentShader:`
  uniform sampler2D atlas,grain;
  uniform float shutter;
  varying vec2 coord;
  varying vec3 tone;
  varying float dist;
  void main(){
   vec2 q=coord*vec2(6.,1.);
   vec2 sampleAt=coord;
   float detail=1.;
   if(dist<326.){
    vec2 rough=vec2(texture2D(grain,q*1.79).r,texture2D(grain,q*1.44+.56).r)-.5;
    vec2 fleck=vec2(texture2D(grain,q*3.43).r,texture2D(grain,q*3.29+.12).r)-.5;
    sampleAt+=(rough*.012+fleck*.006)*vec2(.1667,1.)*(1.-smoothstep(230.,326.,dist));
    detail+=.29*rough.y+.27*fleck.x;
   }
   vec4 leaf=texture2D(atlas,sampleAt,-.19);
   if(dist<76. && shutter>0.){
    vec2 stepUV=vec2(.0016*shutter*(1.-smoothstep(22.,76.,dist)),0.);
    leaf=(2.*leaf+texture2D(atlas,sampleAt-stepUV)+texture2D(atlas,sampleAt+stepUV))*.25;
   }
   if(leaf.a<.24) discard;
   vec3 c=leaf.rgb*detail*tone/max(.45,leaf.a)+vec3(.009,.018,.019);
   float rustle=texture2D(grain,q*.79+.32).r;
   float bough=texture2D(grain,q*.143).r;
   c*=.68+.39*rustle+.294*bough;
   c+=vec3(.062,.073,.035)*smoothstep(.57,.91,rustle)*bough;
   float haze=1.-exp(-.00048*dist);
   c*=.49+.61*smoothstep(.05,.76,coord.y);
   c+=vec3(.065,.060,.022)*smoothstep(.69,.98,coord.y);
   c=mix(c,vec3(.185,.242,.19),.13*(1.-smoothstep(.16,.68,coord.y)));
   gl_FragColor=vec4(mix(c,vec3(.45,.579,.641),haze),smoothstep(.24,.71,leaf.a));
  }`
 })
 // Project a small soft shadow onto the terrain; no per-frame shadow map updates.
 function stamp(x,d,w,h){
  const u=(x+1070-h*1.08)/2.5,v=(d-h*.79)/2
  const rx=Math.ceil((w+h)*.41),ry=Math.ceil((w+h)*.47)
  for(let i=Math.max(0,Math.floor(u)-rx);i<=Math.min(4095,u+rx);i++)
   for(let j=Math.max(0,Math.floor(v)-ry);j<=Math.min(383,v+ry);j++){
    const a=(i-u)*2.5,b=(j-v)*2
    const along=(.8*a+.6*b)/(.65*w+h*1.35),cross=(.8*b-.6*a)/(.55*w)
    const amount=1-along*along-cross*cross
    if(amount>0)shade[i+4096*j]=Math.max(shade[i+4096*j],Math.min(250,amount*348))
   }
 }
 const wood=[]
 for(let tile=-5;tile<=36;tile++){
   const rng=randomStream((tile+11)*7381+739)
   const points=[],uv=[],tint=[],offset=[]
   function tree(x,d,h,tall=false){
    const ground=height(x,d)
    if(east&&Math.abs(d-lane(x))<3.8)return
    if(d>43&&d<260&&Math.abs(x-666-.594*(d-52))<8.2)return
    if(ground<.21||d<6||(!east&&(d>935||ground>163)))return
    if(Math.abs(ground-height(x+3,d+3))>3.9)return
    if(east&&d>255&&ground>7+rng()*5)return
    if(east)h=canopyHeight('east',x,d,h)
    if(h<.66)return
    const base=ground-h*.115-Math.min(.39,.12*h),top=ground+h
    const w=h*(tall?.47+rng()*.38:.77+rng()*.55)
    const light=(.59+rng()*.47)*(1-.37*Math.min(1,d/890))
    const red=light*(.81+rng()*.32)
    const k=tall?(rng()<.6?1:4):[0,2,3,5][rng()*4|0]
    const a=k/6,b=a+1/6
    const width=w*.5
    points.push(x,base,-d,x,base,-d,x,top,-d,x,base,-d,x,top,-d,x,top,-d)
    offset.push(-width,width,width,-width,width,-width)
    uv.push(a,0,b,0,b,1,a,0,b,1,a,1)
    for(let n=0;n<6;n++)tint.push(red,light,light*1.11)
    // Set smaller lateral branches at a different depth for near trees.
    // Their parallax reveals gaps through to the trunk as the train passes.
    if(d<227&&h>4){
     for(const side of [-1,1]){
      const u=x+w*.247*side,v=-d+side*.23*w
      const toe=base+.13*h,tip=base+(.64+.14*Math.cos(x+side))*h
      const size=width*(.39+.13*Math.cos(x*.37+d))
      const s=((k+(side>0?1:3))%6)/6
      points.push(u,toe,v,u,toe,v,u,tip,v,u,toe,v,u,tip,v,u,tip,v)
      offset.push(-size,size,size,-size,size,-size)
      uv.push(s,0,s+1/6,0,s+1/6,1,s,0,s+1/6,1,s,1)
      for(let n=0;n<6;n++)tint.push(red*.89,light*.87,light)
     }
    }
    stamp(x,d,w,h)
    if(d<600&&h>3)stamp(x,d,w*.71,.4)
   }
   // Let the river decide where planting is possible instead of looping a tree line.
   for(let i=0;i<2150;i++){
    const x=(tile+rng())*256,d=13+rng()*610
    const g=height(x,d)
    if(g<.4)continue
    if(g>10||g<2.45||d<26||rng()<.018)tree(x,d,2.6+rng()*9)
   }
   // Gaps between canopies are filled with lower shrubs near the waterline.
   for(let j=0;j<2560;j++){
    const x=(tile+rng())*256,d=rng()*390+18
    const g=height(x,d)
    if(g>.36&&g<2.94)tree(x,d,.94+rng()*3.9)
   }
   // Forest edges and irregular windbreaks. Scatter young understory at the
   // bases so the trees read as stands rather than isolated cutouts.
   for(let i=0;i<1380;i++){
    const x=(tile+rng())*256,d=403+rng()*485
    const grade=height(x,d)
    if((grade>7&&rng()>.11)||Math.sin(x*.049+Math.sin(d*.105))+Math.cos(d*.066)>1.03)
      tree(x,d,5+rng()*12)
   }
   for(let i=0;i<54;i++){
    const x=(tile+rng())*256,d=20+rng()*458
    if(height(x,d)<.9||rng()<.48&&d>60)continue
    const tall=rng()>.52
    const extent=16+rng()*40,density=rng()*.68+.32
    for(let n=0;n<38;n++){
     const v=rng()-.5,dx=v*extent
     const near=d+12*rng()+v*5
     const h=(tall?5:2)+rng()*9
     tree(x+dx,near,h*(.42+density*.65),tall)
     if(rng()<.51)tree(x+dx-2,near-rng()*6,1+rng()*3.6)
    }
   }
   // Stands along the embankment briefly sweep across the open view.
   for(let i=0;i<94;i++){
    const x=(tile+rng())*256,d=12+19*rng()
    const grove=Math.max(0,Math.cos((x-163)*.024))**4
    tree(x,d,4+9*rng()+grove*(12+9*rng()),true)
   }
   const g=new T.BufferGeometry()
   for(const [key,data,n] of [['position',points,3],['offset',offset,1],['uv',uv,2],['tint',tint,3]])
     g.setAttribute(key,new T.Float32BufferAttribute(data,n))
   const m=new T.Mesh(g,mat)
   g.computeBoundingSphere();g.boundingSphere.radius+=26
   scene.add(m);wood.push({x:tile*256+128,m})
 }
 shadows.needsUpdate=true
 return {stamp,update(x){
   for(const o of wood)o.m.visible=Math.abs(o.x-x)<1570
 }}
}
