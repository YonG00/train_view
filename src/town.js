import * as T from './three.module.min.js'
import {randomStream} from './random.js'

// The village geometry shares draw calls with the bridges. Rotate whole lots,
// including windows and roofs. Inset dark bands behind sunlit balcony edges.
export function towns(height,box,stamp,windows,districts){
 const rand=randomStream(53681),lit=randomStream(9738),wear=randomStream(285)
 const choose=list=>list[Math.floor(rand()*list.length)]
 const porcelain=[0xe5dfd2,0xc9bdac,0xd8d5d0,0xecebe4,0xc2bbaf,0x959387,0xe6e4d0]
 const tin=[0x58666a,0x567599,0xb24d38,0x7b7972,0x536678,0x914934]
 const glass=[0x243037,0x464c4e,0x526068,0x778589,0x252b31,0x192225]
 function lot(x,d,angle){
  const cos=Math.cos(angle),sin=Math.sin(angle)
  return (u,y,v,w,h,l,c,t=0)=>box(x+cos*u-sin*v,y,d+sin*u+cos*v,w,h,l,c,t,angle)
 }
 function house(x,d,y,az,old){
  const part=lot(x,d,az)
  const w=7+rand()*4.8,len=7+rand()*4.6
  const floors=old?1+(rand()>.6):2+(rand()*3|0)
  const h=3.12*floors,top=y+h,wall=choose(porcelain),rim=choose(porcelain)
  const edge=-len*.5
  part(0,y+h*.5-1,0,w,h+2,len,wall)
  part(0,y-.31,0,w+.18,1.5,len+.12,0x756e62)
  const frame=rand()>.58
  for(let f=0;f<floors;f++){
   const at=y+f*3.12
   const balcony=!old&&f>0&&frame
   const trim=rand()>.6?0x8b857b:0xc6c6b4
   for(const sign of [-1,1]){
    // Two vertical ribbons of glazing down the side walls.
    for(const k of [-1,1])part(sign*w*.5,at+1.55,k*len*.264,.09,1.7,1.22,choose(glass))
   }
   for(let i=-1;i<=1;i++){
    const u=i*w*.316,door=(!f&&i===0)||balcony
    const size=door?2.55:1.65
    const base=at+(door?.04:.82)
    const breadth=!f&&i===0?2.7:w*.18
    part(u,base+size*.5,edge-.028,breadth,size,.11,choose(glass))
    if(windows&&lit()<.36){
     const front=edge-.21
     windows.push([x+Math.cos(az)*u-Math.sin(az)*front,base+size*.5,
       -d-Math.sin(az)*u-Math.cos(az)*front,1.1+lit()*.65])
    }
    if(d<450&&!old){
     part(u,base+size-.26,edge-.116,breadth,.068,.073,trim)
     if(!door&&wear()<.47){
      const off=u+.49
      part(off,base-.397,edge-.32,.832,.52,.433,0xb1ae9d)
      part(off+.09,base-.392,edge-.549,.439,.423,.034,0x545b5b)
      part(off,base-.71,edge-.22,.97,.06,.607,0x5d5448)
     }
     if(f>0&&wear()<.33){
      part(u,base+size+.06,edge-.36,breadth+.315,.091,.721,wear()<.61?0x4e6570:0x84554b)
     }
    }
    if(d<565&&f<4){
     part(u,base+size*.5,edge-.11,.071,size,.09,trim)
     part(u,base-.05,edge-.145,breadth+.24,.11,.38,rim)
    }
   }
   if(balcony){
    part(0,at-.11,edge-.59,w+.22,.23,1.48,rim)
    part(0,at+.48,edge-1.24,w,.61,.13,choose([0x5a6262,0x85847a,0x435051]))
    part(0,at+.91,edge-1.24,w,.1,.15,wall)
    if(d<436){
     for(let i=-5;i<=5;i++)part(i*w*.09,at+.72,edge-1.24,.042,.367,.044,0x514e4b)
     if(wear()<.42){
      part(.63,at+2.1,edge-1.1,3.14,.046,.045,0x393937)
      for(let n=0;n<3;n++)part(n*.76,at+1.75,edge-1.1,.62,.63+wear()*.24,.057,[0xd8d0bf,0x5e6470,0x8f5244][n])
     }
    }
    for(const s of [-1,1])part(s*(.5*w-.16),at+1.5,edge-1.13,.24,3.14,.34,rim)
   }else if(!f&&rand()>.4){
    part(.27,at+2.72,edge-.46,w*(.49+.49*rand()),.19,1.3,choose(tin))
   }
   part(0,at+2.93,0,w+.22,.15,len+.32,rim)
  }
  if(old){
   const tile=choose([0x473f3a,0x5b5954,0x5a4740,0xa54833,0x443e39])
   for(const sign of [-1,1])part(sign*w*.252,top+.62,0,w*.6,.24,len+1.36,tile,-sign*.28)
   part(0,top+.41,0,.46*w,.96,len,wall)
   part(0,top+.142*w,0,.29,.33,len+1.5,0x5f574e)
  }else{
   part(0,top,0,w+.57,.32,len+.62,rim)
   part(0,top+.18,0,w-.56,.11,len-.43,0x848684)
   for(const s of [-1,1]){
    part(0,top+.42,s*len*.49,w,.59,.146,wall)
    part(w*.49*s,top+.42,0,.15,.59,len,wall)
   }
   part(-w*.223,top+1.13,len*.205,w*.39,2.27,len*.44,wall)
   part(-w*.223,top+2.27,len*.205,w*.44,.16,len*.50,rim)
   if(rand()>.52){
    const cover=choose(tin)
    for(const s of [-1,1])part(s*w*.28,top+2.19,0,.605*w,.15,len*1.12,cover,-s*.145)
    for(const s of [-1,1])part(s*w*.46,top+1.13,edge+.34,.14,2.04,.15,0x464b49)
   }else if(rand()>.38)part(.22*w,top+.86,-.17*len,1.23,1.43,1.25,0x909796)
  }
  if(d<415){
   part(w*.474,y+.5*h,edge-.12,.094,h,.119,0x707571)
   if(!old&&wear()<.44){
    part(.24*w,top+2.14,0,.063,4.26,.06,0x636365)
    for(let n=0;n<4;n++)part(.24*w,top+4.14-.17*n,0,1.42-.15*n,.038,.056,0x50565b)
   }
  }
  if(rand()>.5)part(w*.217,y+.52,edge-2.85,w*.57,1.2,.19,wall)
  stamp(x,d,w+2,h)
 }
 const clusters=districts??[
  [-290,406,9,2],[99,386,10,4],[324,345,9,2],[782,277,10,3],[998,318,7,2],
  [1240,202,7,3],[1660,345,13,3],[2010,383,8,2],[2210,136,6,2],[2540,376,9,3],
  [2890,547,11,3],[3180,399,8,3],[3540,492,10,4],[4090,391,12,3],
  [4290,220,8,2],[4700,357,10,3],[5150,410,10,2],[5430,305,10,3],
  [5660,423,8,2],[5975,248,12,3],[6240,405,13,3],[6520,247,6,2],
  [6830,389,14,4],[7190,294,10,3],[7420,187,8,2],[7640,405,9,2],[8090,352,12,3]]
 for(const [cx,cd,cols,rows] of clusters){
  const angle=(rand()-.5)*.69
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const u=(i-cols*.5)*13.1
   const x=cx+u-j*angle*16+rand()*2.4
   const d=cd+17*j+u*angle+rand()*3
   const y=height(x,d)
   if(y<2.45||y>18||Math.abs(y-height(x-5,d-6))>1.52||rand()<.13)continue
   house(x,d,y,angle+.07*rand(),rand()<(cx<4200?.42:.23))
  }
 }
 if(districts)return
 // Distant town blocks, workshops and apartment clusters on the floodplain.
 for(const [cx,d0,cols,tall] of [[-592,633,8,0],[65,778,17,0],[560,780,16,0],
  [1810,705,15,1],[2420,550,19,0],[3580,788,17,0],[4190,935,22,1],[4770,648,9,0],
  [5360,687,16,0],[5760,830,17,1],[6390,838,20,0],[6810,970,24,1],[7250,682,18,0],
  [7680,726,21,1],[8120,951,16,0]]){
  for(let i=0;i<cols;i++){
   const x=cx+(i-cols*.5)*24+rand()*8,d=d0+rand()*105
   const at=height(x,d)
   if(at>28||at<2||Math.abs(at-height(x+9,d+7))>4)continue
   const suburb=tall&&Math.sin(i*.72+cx)>-.21
   if(rand()<.11)continue
   const w=12+rand()*14,levels=suburb?8+Math.floor(rand()*7):2+Math.floor(rand()*4)
   const part=lot(x,d,.18+.37*Math.sin(cx)),h=levels*3.1
   const wall=choose([0x9e9084,0xa69e95,0xb1a493,0xe3d7be,0xb4bab9])
   part(0,at+h*.5-3,0,w,h+6,15,wall)
   for(let j=0;j<levels;j++){
    part(0,at+1.68+j*3.1,-7.5,w*.91,1.76,.08,choose([0x394249,0x50585e,0x5f6160]))
    if(suburb)part(0,at+j*3.1,-7.5,w*.99,.32,1.7,0xaaa696)
   }
   if(suburb){
    part(w*.16,at+h*.5,-7.68,w*.13,h,1.46,0x706956)
    part(-w*.35,at+h*.5,-7.68,w*.07,h,1.8,wall)
    part(0,at+h*.55,-.48,w+.95,.94,16.2,0x756a5a)
   }
   for(let j=-2;j<=2;j++)part(j*w*.193,at+h*.5,-7.54,1.12,h,.38,wall)
   part(0,at+h+.12,0,w+.3,.47,15.5,levels<5?choose(tin):wall)
   part(-.08*w,at+h+1,2,w*.51,2.35,8,wall)
  }
 }
}
