import {readRetainers} from './retainers'
import {type State,forces} from './game'
import {roadParty,roadLevel,roadLabels,roadTrain,roadLevelCap,promote,learnRoad,roadSkillLevel} from './battle/road'
import {cost,roadMerit,type Challenge,type Roster} from './battle/combat'
import {lesson} from './battle/lessons'
import {replaceProgress} from './saves'
import {cooldown} from './retainer-pub'
import {battleResearch} from './research'
import {showRoad,roadBonusText,type RoadTip} from './pxui/road'
import {fx} from './foley'

type TownRoster=NonNullable<ReturnType<typeof readRetainers>>
type House={roster:TownRoster,jade:number,inn:boolean,shadow:boolean}
const draws=[[4,10],[-1,5000],[170,1],[3,1],[-2,100],[4,2]]

export function roadHouse(_host:HTMLElement,s:State,demo:boolean,draw:boolean,done:()=>void){
 const roster=readRetainers(demo)
 if(!roster||!s.land){done();return}
 const stage=s.levels.castle>=5?13:s.land.members.includes(153)?12:s.land.members.includes(142)?8:7
 const levelCap=s.levels.castle>=5?25:s.levels.castle>=4?15:10
 const o:Challenge={stage,levelCap,force:forces(s),study:battleResearch(s),boss:false,title:'赤松家臣',road:true}
 const house={roster,jade:s.stock.jade,inn:s.land.done.includes(85),shadow:s.land.done.includes(106)}
 return menu(roster,o,roadParty(stage),-1,()=>replaceProgress(demo,s,roster),done,house,draw&&house.inn)
}

export function roadCourse(r:Roster,o:Challenge,team:number[],id:number,persist:()=>void,done:()=>void){
 return menu(r,o,team,id,()=>{persist();return true},done)
}

function menu(r:Roster,o:Challenge,team:number[],id:number,persist:()=>boolean,done:()=>void,house?:House,draw=false){
 const road:NonNullable<Roster['road']>=r.road??={slots:[],aya:1,hunter:1}
 const stopEvents=new AbortController()
 const options={capture:true,signal:stopEvents.signal}
 let tip:RoadTip|undefined
 let tab=0,filter=0,pulse=0,repeat=0,closed=false
 // A reload can restore an unopened card, but it must not issue the prize again.
 let card=!!road.invitation&&!road.invitation.seen,turned=0
 const required=()=>house?undefined:lesson(r,o)
 function stop(){clearTimeout(repeat);repeat=0}
 function dispose(){
  if(closed)return
  closed=true
  stop();clearInterval(pulse);stopEvents.abort()
  showRoad()
 }
 function back(){
  if(closed||required())return
  stop();fx('uiBack')
  if(tip)tip=undefined
  else if(house&&!draw&&id>=0)id=-1
  else{dispose();done();return}
  render()
 }
 function render(){
  if(closed)return
  const page=draw?card?'card':'house':id<0?'team':'profile'
  showRoad({page,r,o,id,team,tab,filter,tip,turned,goal:required()?.level,
   house:house&&{inn:house.inn,shadow:house.shadow,jade:house.jade,tickets:house.roster.pub.tickets,
    wait:cooldown(house.roster.pub,'hero'),books:house.roster.books}},act)
  clearInterval(pulse)
  if(page==='house')pulse=window.setInterval(render,1000)
 }
 function save(){
  if(!persist()){dispose();done();return false}
  fx('upgrade');render();return true
 }
 function level(){
  const guide=required()
  if(closed||tip||tab!==0||id<0||draw||!guide&&r.experience<cost(roadLevel(r,id))||!roadTrain(r,o,id))return false
  if(roadLevel(r,id)===roadSkillLevel){
   const {h}=roadLabels(r,o,id)
   tip={title:'习得新招式',name:h.skill,message:h.description}
  }
  return save()&&!tip&&(!guide||!!required())&&roadLevel(r,id)<roadLevelCap(o)
 }
 // During the first lessons, let the player read the change before
 // repeating. A held button still stops at the current lesson goal.
 function more(){if(level())repeat=window.setTimeout(more,house?196:required()?300:218)}
 function act(k:string){
  if(closed)return
  if(k==='back'||k==='ok'){back();return}
  if(tip)return
  stop()
  if(k==='level'){
   const initial=required()?(roadLevel(r,id)===1?610:440):330
   if(level())repeat=window.setTimeout(more,house?368:initial)
   return
  }
  if(required())return
  if(k==='next'||k==='prev')id=team[(team.indexOf(id)+team.length+(k==='next'?1:-1))%team.length]
  else if(/^t[012]$/.test(k))tab=Number(k[1])
  else if(!house)return
  else if(k==='inn'&&house.inn){draw=true;card=!!road.invitation&&!road.invitation.seen}
  else if(k==='team'){id=-1;draw=card=false}
  else if(k==='draw'&&draw){
   const {pub}=house.roster
   if(road.invitation&&!road.invitation.seen)return
   if(cooldown(pub,'hero')){
    if(!pub.tickets)return
    pub.tickets--
   }else pub.next.hero=Date.now()+70*3600000
   const [who,n]=draws[(Math.max(1,pub.count.hero++)-1)%draws.length]
   if(who===-1)r.experience+=n
   else if(who===-2)house.roster.books+=n
   else{
    const shards=road.shards??={}
    shards[who]=(shards[who]??0)+n
   }
   road.invitation={id:who,amount:n,seen:false}
   card=true;turned=0
   save();return
  }else if(k==='flip'&&card&&road.invitation&&!road.invitation.seen){
   road.invitation.seen=true;turned=performance.now();save();return
  }else if(k==='rank'&&tab===1){
   if(!promote(r,id))return
   if(roadMerit(r,id)%6===0){
    const {h,special}=roadLabels(r,o,id)
    tip={title:'晋升',name:h.name,message:h.abilityReady?'当前'+roadBonusText(special):'招式强化将在十级生效'}
   }
   save();return
  }else if(k==='skill'&&tab===2){
   if(!learnRoad(house.roster,id))return
   save();return
  }else if(k.startsWith('pick')&&team.includes(Number(k.slice(4)))){id=Number(k.slice(4));tab=0}
  else if(/^f[012]$/.test(k))filter=Number(k[1])
  else return
  fx('uiTap');render()
 }
 // The pxui surface captures the pointer at #play. Stop a hold even when
 // the pointer releases outside the button or the browser loses focus.
 for(const name of ['pointerup','pointercancel','lostpointercapture','blur'])window.addEventListener(name,stop,options)
 document.addEventListener('visibilitychange',stop,options)
 if(house)window.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();if(!e.repeat)back()}
 },options)
 render()
 return {dispose,back}
}
