// A route is one continuous ride. The waypoints only drive the cabin displays.
export const endTime=8100/47
export const journeys={
 east:{title:'粤东水乡',detail:'山林 · 石桥 · 稻田',points:[
  [0,'山前水乡'],[15,'河畔石桥'],[41,'山脊林海'],[75,'跨江交会'],[125,'稻田村落'],[146,'鱼塘镇街']
 ]},
 guilin:{title:'桂林漓江',detail:'峰林 · 竹筏 · 碧水',sound:'江流 · 竹林 · 鸟鸣',points:[
  [0,'杨堤烟雨'],[36,'竹影浅滩'],[78,'九马画山'],[104,'黄布倒影'],[146,'兴坪河湾']
 ]},
 forest:{title:'大兴安岭',detail:'雪松 · 冰河 · 雪村',sound:'林间风雪 · 松涛',points:[
  [0,'云海松岭'],[26,'雾凇河湾'],[51,'白桦雪原'],[77,'落雪松林'],
  [101,'冰封大弯'],[128,'北山雪村'],[154,'北境林场']
 ]},
 prairie:{title:'呼伦贝尔',detail:'草原 · 曲水 · 牧场',sound:'草原风 · 云雀 · 虫鸣',points:[
  [0,'草甸曲水'],[41,'白毡牧营'],[87,'九曲河湾'],[132,'远丘羊群']
 ]},
 tianshan:{title:'新疆天山',detail:'云杉 · 雪峰 · 冰川',sound:'山风 · 融水',points:[
  [0,'雪原冰河'],[35,'云杉草甸'],[79,'博格达雪峰'],[126,'冰川山口']
 ]},
 qinghai:{title:'青海湖',detail:'花田 · 碧水 · 远山',sound:'湖浪 · 湖畔风',points:[
  [0,'金色湖岸'],[44,'浅滩水鸟'],[86,'青色湖心'],[135,'湖畔草原']
 ]},
 badain:{title:'巴丹吉林',detail:'沙峰 · 风纹 · 海子',sound:'风沙 · 湖畔微风',points:[
  [0,'起伏沙海'],[23,'沙山海子'],[67,'风蚀沙脊'],[101,'碧水沙湾'],[142,'金沙长坡']
 ]},
 coast:{title:'南澳海岸',detail:'灯塔 · 风车 · 海湾',points:[
  [0,'长山尾灯塔'],[24,'风车山岬'],[62,'跨海长桥'],[96,'渔港浮排'],[137,'青澳沙湾']
 ]}
}
export function signage(id,t){
 const {points,title}=journeys[id]||journeys.east
 let i=0
 while(i+1<points.length&&t>=points[i+1][0])i++
 const end=t>=endTime
 return {title,current:end?'旅程结束':points[i][1],next:end?'感谢一路相伴':
  points[i+1]?'下一站  '+points[i+1][1]:'窗外  '+points[i][1],progress:end?1:(i+1)/points.length}
}
export function journeyMenu(menu){
 const buttons=Object.entries(journeys).map(([id,{title,detail}])=>{
  const b=document.createElement('button')
  b.dataset.journey=id
  const name=document.createElement('span'),note=document.createElement('small')
  name.textContent=title
  note.textContent=detail
  b.append(name,note)
  return b
 })
 menu.replaceChildren(...buttons)
 return id=>{
  for(const b of buttons)b.setAttribute('aria-current',String(b.dataset.journey===id))
  document.querySelector('#journeyName').textContent=journeys[id].title
  document.title='山河入窗 · '+journeys[id].title
 }
}
