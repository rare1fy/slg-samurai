import {chatRows} from './messages.ts'
import {servicePanel} from './services.ts'
import {levyPower} from './civic.ts'
import {buildings,zones,districtCost} from './campaign.ts'
import {lots,keys,type Lot} from './design.ts'
import {power,price,maxLotLevel,type State,type Cost} from './game.ts'
import {builder,worker} from './workers.ts'
import {wingPower} from './wings.ts'

type Icon=(id:string)=>string
const button=(id:string,content:string,style='')=>'<button class="'+style+'" data-act="'+id+'">'+content+'</button>'
const bar=(title:string,back='关')=>'<h1 id="heading">'+button(back,'<svg viewBox="0 0 48 36" aria-label="返回"><path d="M3 18 21 2V11H44V25H21V34Z" fill="#e2f1ff" stroke="#e2f1ff" stroke-linejoin="round" stroke-width="3"/></svg>','works-back')+title+'</h1>'
const dialog=(title:string,content:string)=>'<div class="works-panel">'+bar(title)+'<div class="works-body">'+content+'</div></div>'
const t=(n:number)=>[Math.floor(n/3600),Math.floor(n/60)%60,Math.floor(n)%60].map(x=>String(x).padStart(2,'0')).join(':')
const row=(a:string,b:string|number)=>'<div class="works-row"><span>'+a+'</span><b>'+b+'</b></div>'
const clean=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')

function buildQueue(s:State,pict:Icon){
 const o=s.order
 const active=o?'<div class="works-job">'+pict('build')+'<div><strong>'+lots[o.lot].name+'　Lv.'+s.levels[o.lot]+' <i class="scene-gain-arrow" aria-hidden="true"></i> '+(s.levels[o.lot]+1)+'</strong>'+
  '<div class="work-progress"><i style="width:'+100*(1-o.left/o.time)+'%"></i><span>'+(o.left>0?t(Math.ceil(o.left)):'待确认')+'</span></div></div></div>'+
  button('l-'+o.lot,o.left?'定位建筑':'前往确认','works-go'):
  '<div class="works-job">'+pict('build')+'<strong>建造队列空闲</strong></div>'+button('建造','前往建造','works-go')
 const ready=(s.campaign.ready||[]).map(i=>button('b-'+i,pict('tools')+buildings[i].name+'　待确认 <i class="scene-next" aria-hidden="true"></i>','works-link')).join('')
 return dialog('建造队列',row(builder.fullName,(o?1:0)+' / 1')+active+ready)
}
const lotIcon:Record<Lot,string>={castle:'city',house:'hero',mill:'wood',farm:'food',prison:'clinic'}
const iconByStyle:Record<string,string>={
 camp:'lantern',radar:'radar',merchant:'trade',archive:'secret',institute:'research',lumber:'wood',
 carnival:'gift',training:'siege',barracks:'hero',alliance:'alliance',warehouse:'bag',ranch:'horse',
 farm:'food',iron:'iron',equip:'tools',squad:'siege',clinic:'herb',defense:'city',outpost:'radar'
}
function catalog(s:State,id:string,pict:Icon){
 const economic=id==='营造-生产'
 const card=(action:string,name:string,icon:string,lv:number,status:string,cost:Cost)=>
  button(action,'<strong>'+name+'</strong><div>'+pict(icon)+'</div><span>'+(lv?'Lv.'+lv+'　':'')+status+'</span><small>'+
    keys(cost).map(k=>'<span class="'+(s.stock[k] < (cost[k] ?? 0) ? 'short':'')+'">'+pict(k)+cost[k]+'</span>').join('')+'</small>','works-cell')
 const local=keys(lots).filter(k=>k!=='prison'&&economic===(k==='farm'||k==='mill')).map(k=>{
  const lv=s.levels[k],ready=s.order?.lot===k,full=lv>=maxLotLevel(k)
  return card('l-'+k,lots[k].name,lotIcon[k],lv,ready?(s.order?.left?'施工中':'待确认'):full?'已满级':lv?'升级':'建造',full||ready?{}:price(s,k))
 })
 const wards=buildings.map((b,i)=>{
  if(b.area>s.campaign.cleared||economic!==['farm','lumber','warehouse','iron','merchant'].includes(b.style))return ''
  const lv=s.campaign.levels[i]||0,done=s.campaign.ready?.includes(i),escort=!lv&&i===24&&!!s.land?.active&&!s.land.done.includes(127)
  const locked=lv>=s.levels.castle||escort
  return card('b-'+i,b.name,iconByStyle[b.style]||'city',lv,done?'待确认':lv>=maxLotLevel('castle')?'已满级':locked?(escort?'需先押送':'需升级天守阁'):lv?'升级':'修复',done||locked?{}:districtCost(lv,i))
 })
 return '<div class="works-tray">'+bar('建造')+'<div class="works-scroll">'+local.join('')+wards.join('')+'</div><div class="works-nav">'+
  button('建造','城内',economic?'':'is-current')+button('营造-生产','生产',economic?'is-current':'')+button('职人名册','职人名册','works-staff')+'</div></div>'
}
function ability(s:State,pict:Icon){
 const allies=(s.land?.members.length||0)*8+(s.land?.trained.reduce((a,v)=>a+v*5,0)||0)
 return dialog('战力', '<div class="works-power">'+pict('siege')+power(s).toLocaleString('zh-CN')+'</div>'+
   row('基础',10)+row('奉行武艺',s.hero*35)+row('天守阁',s.levels.castle*25)+row('武家屋敷',s.levels.house*46)+
   row('领地',s.owned.length*12+s.campaign.cleared*8)+row('家臣和足轻',allies)+row('分馆',wingPower(s.wings))+row('练兵与同盟',levyPower(s)))
}
function pact(s:State,pict:Icon){
 const i=buildings.findIndex(b=>b.style==='alliance'),hall=buildings[i],c=s.campaign,lv=c.levels[i]||0
 const members=s.land?.members.map(id=>row(worker(String(id) as Parameters<typeof worker>[0]).fullName,'战力 +8')).join('')||''
 return dialog('同盟','<div class="works-power">'+pict('alliance')+hall.name+'</div>'+
  row(zones[hall.area-1].name,lv?'Lv.'+lv:c.cleared>=hall.area?'待修复':'未收复')+
  (members||'')+button('同盟科技','同盟科技','works-link')+button(c.cleared>=hall.area?'b-'+i:'推图',lv?'前往盟约堂':c.cleared>=hall.area?'前往修复':'前往街区','works-go'))
}
export function cityPanel(s:State,id:string,pict:Icon):string|undefined{
 const service=servicePanel(s,id,pict)
 if(service)return service
 if(id==='战力')return ability(s,pict)
 if(id==='建造队列')return buildQueue(s,pict)
 if(id==='建造'||id==='营造-生产')return catalog(s,id,pict)
 if(id==='同盟')return pact(s,pict)
 if(id==='身份')return dialog('身份','<div class="works-power">'+pict('fan')+'赤松景久　奉行</div>'+
    row('天守阁','Lv.'+s.levels.castle)+row('已开放街区',s.campaign.cleared+' / '+zones.length)+button('头像','个人档案','works-go')+button('装扮','天守阁装扮','works-link')+button('防护罩','防护罩','works-link'))
 if(id==='记录')return '<div class="works-view local-chat">'+bar('领地聊天')+
  '<div class="works-scroll chat-scroll">'+chatRows(s)+'</div><div class="chat-send"><input maxlength="80" aria-label="聊天内容" placeholder="仅同一浏览器的游戏窗口可见">'+button('发送消息','发送')+'</div></div>'
 if(id==='邮件')return '<div class="works-view">'+bar('邮件')+'<div class="works-scroll">'+
  s.log.map((text,i)=>'<div class="works-message">'+pict('mail')+'<div><strong>'+(i?'':'最新　')+'奉行所来信</strong><p>'+clean(text)+'</p></div></div>').join('')+'</div></div>'
}
