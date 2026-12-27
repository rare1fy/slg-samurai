import {readRetainers} from './retainers'
import {type State,forces} from './game'
import {roadParty,roadLabels,roadTrain,roadCap,promote} from './battle/road'
import {cost,power,roadMerit,type Challenge} from './battle/combat'
import {replaceProgress} from './saves'
import {cooldown} from './retainer-pub'
import {busts,fulls} from './cast-art'
import {fx} from './foley'
import './road-house.css'

const face=(id:number)=>id===3?138:id===4?142:id
const art=(id:number,full=false)=>(full&&fulls[face(id)])||busts[face(id)]
const button=(k:string,name:string,off=false)=>'<button data-house="'+k+'"'+(off?' disabled':'')+'>'+name+'</button>'
const draws=[[153,10],[-1,190],[170,1],[4,1],[-2,100],[3,4]]
export function roadHouse(host:HTMLElement,s:State,demo:boolean,draw:boolean,done:()=>void){
 const roster=readRetainers(demo)
 if(!roster||!s.land){done();return}
 const r=roster
 const stage=s.levels.castle>=5?13:s.land.members.includes(153)?12:s.land.members.includes(142)?8:7
 const o:Challenge={stage,force:forces(s),boss:false,title:'赤松家臣',road:true}
 const team=roadParty(stage)
 const road:NonNullable<typeof r.road>=r.road??={slots:[],aya:1,hunter:1}
 const shards=road.shards??={},skill=road.technique??={}
 const layer=document.createElement('div')
 layer.id='road-house';layer.tabIndex=-1;layer.setAttribute('role','dialog')
 let tab=0,id=-1,filter=0,prize='',pulse=0,held=0,repeat=0
 const labels=(i:number)=>roadLabels(r,o,i)
 const clear=()=>{clearTimeout(repeat);repeat=0;held=0}
 function shut(){
  clear();clearInterval(pulse)
  window.removeEventListener('keydown',keys,true)
  layer.remove();done()
 }
 const step=(i:number)=>roadMerit(r,i)
 const stars=(i:number)=>'<div class="rh-stars">'+Array.from({length:5},(_,j)=>'<span style="--shine:'+Math.max(0,Math.min(100,(step(i)-j*6)*100/6))+'%">★</span>').join('')+'</div>'
 function hand(){
  const wait=cooldown(r.pub,'hero')
  const card=road.invitation
  const title=card?card.id<0?(card.id===-1?'修行经验':'技能书'):labels(card.id).h.name+'碎片':''
  const pic=card&&card.id>=0?'<img src="'+art(card.id)+'" alt="">':card?'<em>'+(card.id===-1?'修行':'秘传')+'</em>':''
  const info=card?.seen?'<div class="rh-loot">'+pic+'<strong>'+title+' × '+card.amount+'</strong></div>':
   card?'<button class="rh-card" data-house="flip"><em>赤松</em><strong>轻触翻牌</strong></button>':
    '<div class="rh-cast">'+team.map(i=>'<img src="'+art(i)+'" alt="">').join('')+'</div>'
  const h=Math.floor(wait/3600)
  return '<h2>赤松酒屋</h2>'+info+'<p>招募券 × '+r.pub.tickets+'　'+(wait?'免费寻访还需 '+h+'时'+Math.floor(wait/60%60)+'分':'可免费寻访')+'</p><footer>'+button('team','查看家臣')+button('draw',wait?'寻访一次 · 1券':'免费寻访',!!card&&!card.seen||wait>0&&r.pub.tickets<1)+'</footer>'
 }
 function list(){
  return '<h2>出阵家臣</h2><nav>'+['全部','前排','后排'].map((n,i)=>button('f'+i,n,i===filter)).join('')+'</nav><div class="rh-team">'+team.filter(i=>!filter||filter===(labels(i).h.front?1:2)).map(i=>{
   const {lv,h}=labels(i)
   const alert=(shards[i]??0)>=2+Math.floor(step(i)/6)||lv<roadCap(stage)&&r.experience>=cost(lv)
   return button('pick'+i,'<img src="'+art(i)+'" alt=""><b>'+h.name+'</b><small>Lv.'+lv+'</small>'+stars(i)+(alert?'<i></i>':''))
  }).join('')+(s.land!.done.includes(106)&&!filter?'<div class="rh-shadow"><img alt="" src="'+art(137)+'">荒木甚内<br>未入队</div>':'')+'</div><footer>'+button('inn','前往酒屋',!s.land!.done.includes(85))+'</footer>'
 }
 function person(){
  const {h,lv,atk,hp}=labels(id)
  const n=step(id),need=2+Math.floor(n/6),sh=shards[id]??0,skillLv=skill[id]??0
  const stats='<div class="rh-nums"><span>攻击<b>'+atk+'</b></span><span>体力<b>'+hp+'</b></span><span>战力<b>'+power(hp,atk)+'</b></span></div>'
  const action=tab===0?button('level',lv>=roadCap(stage)?'需提升天守阁':'按住升级　'+cost(lv),lv>=roadCap(stage)||r.experience<cost(lv)):
    tab===1?button('rank',n>=30?'已满星':'升星　'+sh+' / '+need,n>=30||sh<need):
    button('skill',n<6?'一星解锁':skillLv>=9?'已精通':'修习　'+r.books+' / 100',n<6||skillLv>=9||r.books<100)
  const info=tab===0?'修行经验　'+r.experience:tab===1?'本星进度　'+n%6+' / 6　　满星强化招式':h.skill+'　Lv.'+(skillLv+1)+'　'+h.description
  return '<h2>'+h.name+'　Lv.'+lv+'</h2><div class="rh-full">'+button('prev','‹')+'<img src="'+art(id,true)+'" alt="">'+button('next','›')+'</div>'+stars(id)+stats+'<p>'+info+'</p><footer>'+action+'</footer><nav>'+['属性','星级','技能'].map((v,k)=>button('t'+k,v,tab===k)).join('')+'</nav>'
 }
 function render(){
  layer.innerHTML='<article>'+button('back','×')+(draw?hand():id<0?list():person())+(prize?'<button class="rh-gold" data-house="ok"><b>★</b>'+prize+'<small>轻触继续</small></button>':'')+'</article>'
 }
 function save(){
  if(!replaceProgress(demo,s,r)){shut();return false}
  fx('upgrade');render();return true
 }
 function level(){
  if(!roadTrain(r,o,id))return false
  return save()
 }
 function act(k:string){
  if(prize){prize='';render();return}
  if(k==='back'){
   if(draw||id<0){shut();return}
   id=-1
  }else if(k==='inn')draw=true
  else if(k==='team'){id=-1;draw=false}
  else if(k==='draw'){
   if(road.invitation&&!road.invitation.seen)return
   if(cooldown(r.pub,'hero')){
    if(!r.pub.tickets)return
    r.pub.tickets--
   }else r.pub.next.hero=Date.now()+70*3600000
   const [who,n]=draws[(Math.max(1,r.pub.count.hero++)-1)%draws.length]
   if(who===-1)r.experience+=n
   else if(who===-2)r.books+=n
   else shards[who]=(shards[who]??0)+n
   road.invitation={id:who,amount:n,seen:false}
   save();return
  }else if(k==='flip'&&road.invitation){
   road.invitation.seen=true;save();return
  }else if(k==='rank'){
   if(!promote(r,id))return
   if(step(id)%6===0)prize=labels(id).h.name+' 晋升　招式伤害 +40%'
   save();return
  }else if(k==='skill'){
   if(step(id)<6||r.books<100||(skill[id]??0)>=9)return
   skill[id]=(skill[id]??0)+1;r.books-=100;save();return
  }else if(k.startsWith('pick')){id=Number(k.slice(4));tab=0}
  else if(k==='next'||k==='prev')id=team[(team.indexOf(id)+team.length+(k==='next'?1:-1))%team.length]
  else if(/^t\d$/.test(k))tab=Number(k[1])
  else if(/^f\d$/.test(k))filter=Number(k[1])
  fx('uiTap');render()
 }
 function keys(e:KeyboardEvent){
  e.stopPropagation()
  if(e.key==='Escape'&&!e.repeat)act('back')
 }
 let tapped=false
 layer.onpointerdown=e=>{
  tapped=e.isPrimary&&e.button===0
  e.stopPropagation()
  if(!e.isPrimary||e.button!==0||!(e.target as Element).closest('[data-house=level]:enabled'))return
  e.preventDefault();layer.setPointerCapture(e.pointerId);held=e.pointerId
  function more(){if(held&&level())repeat=window.setTimeout(more,196)}
  if(level())repeat=window.setTimeout(more,368)
 }
 layer.onpointerup=layer.onpointercancel=layer.onlostpointercapture=clear
 layer.oncontextmenu=e=>e.preventDefault()
 layer.onclick=e=>{
  e.stopPropagation()
  const k=(e.target as Element).closest<HTMLElement>('[data-house]')?.dataset.house
  if(e.detail&&!tapped)return
  tapped=false
  if(k==='level'){if(!e.detail)level();return}
  if(k)act(k)
 }
 host.append(layer);render();layer.focus({preventScroll:true})
 window.addEventListener('keydown',keys,true)
 pulse=window.setInterval(()=>{if(draw&&!held&&layer.isConnected)render()},30000)
}
