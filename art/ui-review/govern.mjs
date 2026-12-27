import {roster} from '../edo-cast/roster.js'
export function govern(U){
 const cards=[],{head,img,tabs,btn,bar,backdrop,panel}=U
 const box=(cl,body)=>'<div class="gv-'+cl+'">'+body+'</div>'
 const add=(id,name,body,cover='service')=>cards.push({id:'b_govern_'+id,name,group:'营造与职人',covers:['building_'+cover],html:box('root',body)})
 const list=(rows,fn)=>rows.map(fn).join('')
 const pair=(a,b)=>box('row','<span>'+a+'</span><b>'+b+'</b>')
 const sub=t=>box('sub','〈　'+t+'　〉')
 const footer=(t,tone='red')=>box('footer',btn(t,tone))
 const pop=(t,s)=>backdrop('town')+panel(t,box('body',s),368)
 const cover=(icon,title,sub='',theme='')=>'<div class="b-cover gv-cover '+theme+'">'+img(icon,105)+box('label','<strong>'+title+'</strong>'+(sub?'<p>'+sub+'</p>':''))+'</div>'
 const castle=cover('building-5','天守阁','Lv.4')
 const gains=sub('升级效果')+list([['建筑等级','4','5'],['战力','3,400','3,425'],['街区建筑等级上限','4','5'],['家臣等级上限','15','25']],([t,a,b])=>pair(t,a+'<i>➜</i><em>'+b+'</em>'))
 const needs=(a)=>list(a,([icon,title,amount,insufficient])=>pair(img(icon,26)+title,(amount||'')+(insufficient?box('goto',insufficient):'<em>　✓</em>')))
 for(let k=0;k<4;k++){
  const state=['升级天守阁','升级材料不足','营造进行中','完工待确认'][k]
  const status=k<2?sub('所需条件')+needs([['building-12','西门城防 3级'],['wood','木材',k?'76 / 120':'2,206 / 120',k?'获取':''],['food','稻米','3,110 / 80'],['coin','铜钱','5,020 / 400']])+footer(k?'查看缺口':'升级　·　60 秒'):k===2?box('clock','营造中　　00:36'+bar(.4)):footer('前往确认')
  add('upgrade_'+k,state,pop('天守阁',cover('building-5','天守阁',['Lv.4','Lv.4','施工中','待确认'][k])+gains+status),'upgrade')
 }
 add('restore','修复街区建筑',pop('烽火楼',cover('building-28','烽火楼','待修复','night')+sub('修复效果')+pair('建筑等级','0　➜　1')+sub('所需条件')+needs([['city','天守阁 1级'],['coin','铜钱','327 / 50'],['wood','木材','440 / 20']])+footer('修复')),'upgrade')
 const tile=([id,name,level,state],index)=>{
  const materials=id===5?{wood:120,food:80,coin:400}:id===1?{wood:135,coin:400}:id<4?{wood:level*30,food:level*20,coin:level*100}:{coin:50*(level+1),wood:20*(level+1)}
  return box('tile',img('building-'+id,94)+'<strong>'+name+'</strong><small>'+(level?'Lv.'+level+'　':'')+(state||'升级')+'</small>'+box('cost',state==='施工中'||state==='待确认'?bar(state==='施工中'?.4:1):list(Object.entries(materials),([k,v])=>'<span>'+img(k,15)+v+'</span>')))
 }
 for(const economic of [false,true]){
  const sites=economic?[[2,'制材所',2],[3,'稻田',3],[6,'铁山',2],[7,'铁砂场',2],[8,'铁匠铺',1],[9,'米仓',2],[10,'木仓',1],[11,'铁仓',1],[15,'商人町',0,'修复']]:[[5,'天守阁',4,'施工中'],[1,'武家屋敷',3],[12,'西门',3],[13,'旅笼',1],[14,'勘定所',1],[16,'祭场',1],[17,'史料馆',0,'修复'],[18,'前哨',1,'待确认'],[19,'本阵',1]]
  add(economic?'production':'catalog',economic?'生产建筑':'城内建筑',head('建造')+tabs(['城内建造','生产营造','职人名册'],+economic)+box('tiles',list(sites,tile)),'catalog')
 }
 const nameOf=id=>roster.get(String(id)).fullName
 const pic=id=>id===149?'hero-bust-5':id===135?'../edo-cast/avatars/135.webp':'ceremony-'+id
 const resident=([id,site,job,state],i)=>box('resident',box('face',img(pic(id),64))+box('subject','<strong>'+nameOf(id)+'</strong><small>'+job+'　·　'+site+'</small>')+box('state '+(['待安排','待修复'].includes(state)?'idle':''),state)+'<i>›</i>')
 const rosterGroups=[[[149,'制材所','木匠','在岗'],[135,'稻田','庄头','负责人'],[115,'稻田','农夫','在岗'],[104,'制材所','木匠','第二班'],[113,'稻田','农夫','第二班']],[[117,'铁山','矿师','在岗'],[118,'铁砂场','淘砂人','在岗'],[125,'米仓','粮仓总管','在岗'],[122,'木仓','库守','待安排'],[124,'铁仓','仓吏','在岗']]]
 for(const town of [0,1])add('staff_'+town,town?'街区职人':'城内与四馆',head('职人名册')+tabs(['城内与四馆','街区　8 / 33'],town)+box('book',list(rosterGroups[town],resident))+box('dock',btn('管理新田','dark')+btn('巡查分馆','red')),'roster')
 const service=(id,title,art,name,rows,action,feature='',scene='')=>add(id,title,pop(title,cover(art,name,'',scene)+list(rows,([a,b])=>pair(a,b))+feature+(action?footer(action):'')))
 service('queue','建造队列','build','天守阁　4级 → 5级',[['宫本澄','1 / 1']],'定位建筑',box('clock','00:36'+bar(.4))+pair('前哨','待确认　›'))
 service('quick','建造加速','building-5','天守阁',[['剩余时间','00:36'],['持有勾玉',img('gem',26)+' 75']],img('gem',26)+' 1　立即完成')
 service('recall','派工','building-6','铁山　2级',[['在岗','矿师　金山井助'],['空闲工匠','3 人'],['铁砂库存','158 / 320']],'召回','','farm')
 service('protect','防护罩','city','天守阁',[],'开启防护',box('note','防护持续 1 小时，主动出征前需解除防护。'),'night')
 service('unshield','解除防护','city','守城中　00:38:10',[],'解除并出征',box('note','出征会解除防护罩。确定继续？'),'fight')
 const cloth=list(['绀青','朱赤','松绿'],(t,i)=>box('fabric c'+i,'<b>'+U.crest(31)+'</b>'+t+(i?'':'<small>已使用</small>')))
 service('cloth','天守阁装扮','building-5','旗帜与门柱',[],'',box('flags',cloth))
 const slots=ids=>box('seats',Array.from({length:4},(_,i)=>ids[i]?box('seat',img(pic(ids[i]),74)+'<span>'+nameOf(ids[i])+'</span>'):box('empty','＋')).join(''))
 for(const [id,title,building,ids,rows,done] of [
  ['farm','稻田　1级',3,[],[['每小时产出','+0'],['产满用时','—']],false],
  ['farm_done','稻田　1级',3,[115],[['每小时产出','+7,200'],['产满用时','1 分 20 秒']],true],
  ['shift','制材所　2级',2,[149,104],[['每小时产出','+28,800'],['产满用时','0 分 40 秒']],true],
  ['store','米仓　1级',9,[125],[['稻米保护','+20%'],['在岗库管','1 / 4']],true],
  ['horse','骑马营　1级',19,[152,168],[['离线收益上限','9 小时 31 分'],['驻营加成','+1 小时 31 分']],true]]){
   add(id,title.replace('　1级','').replace('　2级','')+(done?' · 已派遣':' · 派遣'),pop(title,cover('building-'+building,title.split('　')[0],ids.length+' / 4','farm')+slots(ids)+box('seated '+(done?'done':''),list(rows,([a,b])=>pair(a,b)))+(done?box('inactive','已派遣'):footer('派遣','teal'))+box('finger '+(done?'close':'go'),img('hand',60))))
 }
 return cards
}
