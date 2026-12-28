import {createRoster,heroes,type Roster} from './battle/combat.ts'
import {develop,resolvePoint} from './campaign.ts'
import type {InnDisplay} from './pxui/inn.ts'
import {fx} from './foley.ts'
import {power,type State} from './game.ts'
import {current,landAct,syncLand,type LandState} from './land.ts'
import {cooldown,pubRecord,transactPub,type PubRecord} from './retainer-pub.ts'
import {autoSlot,battleSlot,replaceProgress,validRoster} from './saves.ts'
import * as growth from '../art/edo-ui/runtime/progression.mjs'

type Part='host'|'staff'|'draw'
type Page='reward'|'staff'|'draw'|NonNullable<LandState['firstTavern']>
type Book=Roster&{pub:PubRecord,recruits:boolean[],pieces:number[],books:number,wild:Record<string,number>}
const inn=21,hero=4
const interval=(72*60-125)*60
const unreadable='无法读取家臣名册，请检查存档。'
const failed='暂时无法存档，请重试。'

function readBook(demo:boolean){
 try{
  const raw=localStorage.getItem(battleSlot(demo))
  const book:Book=raw===null?createRoster():JSON.parse(raw)
  if(!validRoster(book))return
  book.pub=pubRecord(book.pub??{tickets:0} as PubRecord,demo)
  return book
 }catch{return}
}

const roadTickets=(i:number)=>i===2?2:i===8?3:0
export function chestItems(index:number,demo:boolean){
 const amount=roadTickets(index)
 return amount?[{name:'招募券',amount,owned:readBook(demo)?.pub.tickets,art:'assets/hero-slips.webp',tone:'gold' as const,description:'在赤松酒屋寻访家臣时使用。'}]:[]
}

// One transaction covers both inventories and the removed map object.
export function claimRoadChest(s:State,demo:boolean,index=2){
 if(index!==2&&index!==8)return false
 const next=structuredClone(s),book=readBook(demo)
 if(!book||!resolvePoint(next,index,true))return false
 book.pub.tickets+=roadTickets(index)
 if(!replaceProgress(demo,next,book))return false
 Object.assign(s,next)
 return true
}

// Save the current card along with its gameplay effect. Reopening a face-up
// card must never roll another award or reset the time of the free search.
export function tavernOrder(s:State,demo:boolean,action:string,now=Date.now()){
 const next=structuredClone(s),b=current(next),l=next.land,c=next.campaign
 if(!l||s.scene!=='city')return '请先回到城下。'
 const step=l.firstTavern
 let book:Book|undefined
 if(action==='next'&&!step&&b?.kind==='reward'&&b.index===1&&!l.rewards.includes(1)){
  landAct(next,l.cursor)
  if(!l.rewards.includes(1))return '请先平定宿场街，回所复命。'
  l.firstTavern='host'
 }else if(action==='dispatch'&&!step&&b?.kind==='assign'&&b.index===inn){
  // The returned landlord is among the townsfolk freed in the last battle.
  // A restored town may already have sent every available hand elsewhere.
  if(!c.workers.includes(inn)){
   next.artisans=Math.max(1,next.artisans)
   develop(next,inn,'入驻')
  }
  if(!c.workers.includes(inn))return '酒屋还在修缮，请先确认完工。'
  syncLand(next)
  l.firstTavern='ready'
 }else if(action==='free'&&!step&&b?.kind==='summon'&&b.actor===142&&c.workers.includes(inn)){
  book=readBook(demo)
  if(!book)return unreadable
  // This invitation is a guaranteed story recruit, independent of the
  // regular random fragment pool. No tickets or pieces are spent.
  book.pub.count.hero++
  book.pub.next.hero=Math.max(book.pub.next.hero,now+interval*1000)
  l.firstTavern='back'
 }else if(action==='flip'&&step==='back'){
  l.firstTavern='face'
 }else if(action==='recruit'&&step==='face'&&b?.kind==='summon'&&b.actor===142){
  book=readBook(demo)
  if(!book)return unreadable
  growth.init(book,demo)
  book.recruits[hero]=true
  landAct(next,l.cursor)
  if(!l.members.includes(142))return '请先完成酒屋的委任。'
  l.firstTavern='signed'
 }else if(action==='close'&&step==='signed'){
  l.firstTavern='return'
 }else if(action==='confirm'&&step==='host'||action==='close'&&(step==='ready'||step==='return')){
  delete l.firstTavern
 }else if((action==='one'||action==='two')&&(step==='signed'||step==='return')){
  book=readBook(demo)
  if(!book)return unreadable
  growth.init(book,demo)
  const pieces=book.pieces.slice()
  for(let n=action==='two'?2:1;n>0;n--){
   const result=transactPub(book,'hero','one',next.stock.jade,now)
   if(typeof result==='string')return result
  }
  if(book.pub.last)book.pub.last.pieces=book.pieces.map((v,i)=>v-pieces[i])
 }else return '这一步已完成。'
 try{
  if(book){
   if(!replaceProgress(demo,next,book))return failed
  }else{
   next.saved=Date.now()
   localStorage.setItem(autoSlot(demo),JSON.stringify(next))
  }
 }catch{return failed}
 Object.assign(s,next)
 return ''
}

function timer(seconds:number){
 const two=(n:number)=>String(Math.floor(n)%60).padStart(2,'0')
 const days=Math.floor(seconds/86400)
 return (days?days+'天 ':'')+two(seconds%86400/3600)+':'+two(seconds/60)+':'+two(seconds)
}
export function offerHunter(display:InnDisplay,done:()=>void){
 let resolved=false
 const press=(id:string)=>{
  if(id!=='recruit'||resolved)return
  resolved=true
  window.removeEventListener('keydown',enter,true)
  display(null);fx('recruit');done()
 }
 const enter=(e:KeyboardEvent)=>{
  if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();press('recruit')}
 }
 window.addEventListener('keydown',enter,true)
 display({page:'hunter'},press)
}

export function openFirstTavern(display:InnDisplay,s:State,demo:boolean,part:Part,done:(msg:string)=>void){
 let busy=false,closed=false,clock=0,message=0,notice='',delta=0
 let page:Page=s.land?.firstTavern??(part==='host'?'reward':part)
 const keys=new AbortController()
 function draw(turn?:number,closing?:number){
  const book=readBook(demo)
  clearInterval(clock)
  function update(){
   if(closed)return
   display({page,level:s.campaign.levels[inn],coins:s.stock.jade,tickets:book?.pub.tickets,
    clock:book?timer(cooldown(book.pub,'hero')):'',rank:growth.rarity[hero],power:power(s),delta,turn,closing,notice},act)
  }
  update()
  if(page==='return'&&!closing)clock=window.setInterval(update,1000)
 }
 function say(text:string){
  notice=text;draw()
  clearTimeout(message)
  message=window.setTimeout(()=>{notice='';if(!closed&&!busy)draw()},2500)
 }
 function finish(){
  closed=true;clearInterval(clock);clearTimeout(message)
  keys.abort();display(null);done('')
 }
 function act(action:string){
  if(busy||closed)return
  if(action==='close'&&(page==='staff'||page==='draw'||page==='back')){
   fx('uiBack');finish();return
  }
  const before=power(s)
  const error=tavernOrder(s,demo,action)
  if(error){fx('uiDeny');say(error);return}
  notice=''
  if(action==='one'||action==='two'){
   const gain=readBook(demo)?.pub.last?.pieces
   say('专属碎片　'+gain?.map((n,i)=>n?heroes[i].name+' × '+n:'').filter(Boolean).join('　'))
   fx('chest');return
  }
  const next=s.land?.firstTavern
  if(!next){
   fx(action==='confirm'?'uiConfirm':'uiBack')
   busy=true;draw(undefined,performance.now())
   window.setTimeout(finish,180);return
  }
  if(action==='flip'){
   busy=true;fx('cardLift')
   draw(performance.now())
   window.setTimeout(()=>{busy=false;page=next;draw();fx('cardSet')},670)
   return
  }
  if(action==='recruit')delta=power(s)-before
  fx(action==='close'?'uiBack':action==='next'?'chest':action==='free'?'cardSet':'recruit')
  page=next;draw()
 }
 window.addEventListener('keydown',e=>{
  const close=e.key==='Escape'&&['staff','ready','draw','return','back','signed'].includes(page)
  const advance=e.key==='Enter'||e.key===' '
  if(e.repeat||!close&&!advance)return
  e.preventDefault();e.stopImmediatePropagation()
  const k=close?'close':({reward:'next',host:'confirm',staff:'dispatch',ready:'close',draw:'free',back:'flip',face:'recruit',signed:'close',return:'close'} as const)[page]
  if(k)act(k)
 },{capture:true,signal:keys.signal})
 draw()
 fx(page==='reward'?'chest':'uiOpen')
}
