import './payment-pad.css'
import {hammerBubble,guideBubble} from './building-icons.ts'
import {homeHandoff,pickupAt,task} from './game.ts'
import {at,shadow,wash,label,txt,num,meter,disc,white,gold,red,stamp} from '../art/preview/woodcut.mjs'
import {levelPlate,siteName,storageBubble,studyTip,doorPlate,targetRibbon,workMarker} from './scene-tags.ts'
import {g,rect,circle,path,icon} from '../art/preview/icons.mjs'
import {current,mayMarch} from './land.ts'
import {tariff,materials,effects,waiting,padMotion,breathing} from './deposit.ts'
import {lots,posts,cells} from './design.ts'
import {buildings,zones,points,nextPoint,isChestOpen,production} from './campaign.ts'
import {wingTask,wingNames,attendants} from './wings.ts'
import {appointment} from './workers.ts'
const inFrame=(x,y)=>x>36&&x<788&&y>150&&y<1174
export const hand=()=>g('class="guide-hand"',path('M0 2Q-6 -6 2 -9Q8 -12 13 -5L31 15Q36 8 43 12Q51 6 58 14Q68 9 73 18L86 40Q92 51 80 65L59 82Q47 87 35 77L2 55Q-7 43 6 40L27 46Z','#f0d4a6','#192834',4)+path('M55 84L87 54L104 73L72 102Z','#2d5664','#192834',4))
// Symbols drawn for the price pad. Keep emblems clear of the two resource rows.
const mallet=g('transform="translate(5 -42) rotate(34)" stroke-linejoin="round"',
 path('M-7 -24H7L8 49Q-1 54 -8 49Z','#8e5129','#301e18',3)+
 path('M-4 -5H0L-1 47H-5Z','#e4a95d')+
 path('M-9 23H8V43H-9Z','#9e3220','#532315',2)+
 path('M-8 25L8 30M-8 32L8 37M-8 39L3 43','none','#eb7650',2.5)+
 path('M-42 -42Q-54 -25 -42 -7H44Q54 -22 45 -42Z','#744126','#301e18',3)+
 path('M-41 -40H44V-23H-46Z','#af6c36')+
 path('M-42 -36H43M-42 -28L39 -30M-43 -14L38 -17','none','#edb769',2)+
 '<ellipse cx="43" cy="-24" rx="10" ry="18" fill="#dda461" stroke="#432818" stroke-width="3"/>'+
 '<ellipse cx="44" cy="-24" rx="5" ry="11" fill="none" stroke="#a26338" stroke-width="2"/>'+
 [-32,24].map(x=>at(x,0,path('M0 -43H9Q0 -23 8 -6H-1Q-10 -24 0 -43Z','#dfaa54','#422917',2)+
  path('M-1 -36H6','none','#fff2ac',4)+circle(-1,-17,2,'#623716'))).join(''))
const kasa=g('transform="translate(0 -49)" stroke-linejoin="round"',
 path('M-54 4Q-1 -3 54 4Q46 18 0 18Q-46 18 -54 4Z','#432518','#291c14',3)+
 path('M-29 10Q-23 33 -2 37Q21 34 28 10','none','#a24324',4)+
 path('M-5 37L-9 52H7L3 36Z','#bc4223','#542211',2)+circle(-1,37,4,'#e9b564')+
 path('M-56 5Q-51 -7 -32 -19L-5 -42H5L33 -18Q50 -8 56 5Q1 -8 -56 5Z','#c48b3e','#302017',3)+
 path('M-2 -39L-36 -5L-13 -8L3 -38Z','#ffe09a')+
 path('M5 -37L14 -10L41 -3Z','#8a4526')+
 path('M-36 -15Q1 -26 36 -15L45 -8Q0 -18 -45 -8Z','#923422')+
 path('M-52 4Q0 -7 52 4M-7 -39H7','none','#ffdb82',3))

// Distinct silhouettes for the moving payments. A small HUD wheat sprig
// reads poorly in flight, so dispatch a tied bag of rice and a bundle of logs.
const log=at(0,0,
 path('M-31 -9H27V10H-31Q-40 1 -31 -9Z','#a75927','#472615',3.4)+
 path('M-30 -7H28V0H-34Z','#e59442')+
 path('M-26 -5H18M-25 6L10 5','none','#ffd08b',2)+
 circle(27,.5,10.9,'#ffd58a','#512c16',3)+circle(27,.5,5,'none','#b56e33',2))
export const cargoSymbols='<g id="cargo-wood" transform="rotate(-25)" stroke-linejoin="round">'+
 at(-2,-19,log)+at(3,-2,log)+at(-4,16,log)+
 path('M-16 -29Q-24 -4 -16 27H-5Q-13 -4 -5 -29Z','#264f52','#352516',2.8)+
 path('M-14 -27Q-21 0 -14 25','none','#8ebdaf',3.5)+'</g>'+
 '<g id="cargo-coin" stroke-linejoin="round">'+
 circle(0,5,35,'#b75e1d','#56290d',4)+circle(0,0,35,'#ffbd25','#67350f',3.7)+
 circle(0,-1,30,'#df8715','#ffe790',3.7)+circle(0,-2,25,'#ffcb39')+
 path('M-30 -9Q-21 -34 8 -31L1 -24Q-15 -25 -25 -8Z','#fffbc1')+
 path('M-11 -11H11V11H-11Z','#513019','#ae5514',4)+
 path('M-12 12H12V-11M-21 0H-16M16 0H21M0 -16V-21M0 16V21','none','#fff2a8',3)+
 path('M21 -35L24 -26L33 -23L24 -20L21 -11L18 -20L9 -23L18 -26Z','#fffcd7')+'</g>'+
 '<g id="cargo-food" stroke-linejoin="round">'+
 path('M-13 -19L-24 -34L-13 -39L-3 -32L8 -39L23 -35L14 -17Q32 -7 34 17Q35 36 1 36Q-35 36 -34 17Q-32 -8 -13 -19Z','#d7933f','#4c2b1e',4)+
 path('M-12 -16Q-27 -6 -29 14Q-29 26 -12 28H9Q28 25 26 9Q24 -6 10 -16Z','#ffe6a0')+
 path('M-11 -17Q-23 0 -19 15M6 -16Q14 -9 17 1M-14 -34L-8 -26','none','#fff7cc',4)+
 path('M-17 -24H17L14 -15H-14Z','#b64224','#682717',2.6)+
 path('M-5 -17L-13 -5M-2 -17L7 -7','none','#ad4126',4.5)+
 circle(0,10,14,'#347466','#fffad0',2.9)+
 path('M0 -1V20M-10 9H10M-7 2L7 16M7 2L-7 16','none','#fff8c0',2.7)+'</g>'

const sprite=(...args)=>typeof tile==='function'?tile(...args):''
const airTime=padMotion.flight
// Match the marker's world path. The midpoint control is above the straight
// segment. Project the moving point, not the endpoints, through the camera.
function paymentFlight(view,e){
 const t=e.age/airTime
 if(t<0||t>=1)return ''
 const p=e.from.map((a,i)=>a+(e.to[i]-a)*t)
 const h=padMotion.from*(1-t)+padMotion.to*t+2*padMotion.arc*t*(1-t)
 const [x,y]=view.project(p,h)
 const [right]=view.project([p[0]+.5,p[1]],h)
 const size=Math.max(23,Math.min(48,Math.abs(right-x)||36))
 return g('class="cargo-flight" data-cargo="'+e.kind+'"',icon(e.kind,x,y,size))
}

function amountRows(rows,bubble,court=false){
 return rows.map(({material,due,short},i)=>{
  const one=rows.length===1
  const y=bubble?(one?-6.6:i?14.4:-27.5):one?49:court?(i?53.6:12.5):(i?61.6:13.6)
  const size=bubble?39.2:49.6
  const price=due===0?
   g('class="price-check"',bubble?sprite('paid',0,0,36,27)||path('M-12 0L-4 8L13 -10','none','#236556',5):sprite('price-check',0,0,50,37.5)||path('M-12 0L-4 8L13 -10','none','#a1fb83',6)):
   num(0,0,due,(bubble?25.2:36.5)-(due>=100?3:0),short?'#ff4d4d':bubble?'#433f3f':'#fff')
  return g('class="price-row" data-material="'+material+'" data-due="'+due+'"'+(short?' data-short="true"':''),
   icon(material,bubble?-30.9:-41.4,y,size)+at(bubble?16.7:24.8,y-(bubble?(i?6.3:3.2):.5),price))
 }).join('')
}

// The cost bubble follows the actor. Its rows are independent of the ground
// layer's mask and retain the final balance while the last icons land.
const receipts=new WeakMap(),pulse=new WeakMap()
function accountBubble(view,pos,rows,alpha,scale){
 const [x,y]=view.project(pos,2)
 const side=x<232?1:-1
 const bx=Math.max(78,Math.min(746,x+side*150))
 const by=Math.max(191,Math.min(1120,y-80))
 const bg=sprite('price-bubble',0,0,149.35,109.2)||rect(-74,-55,148,110,'#e7dcd0','none',0,13)
 return at(bx,by,g('class="price-bubble" opacity="'+alpha+'" transform="scale('+scale+')"',
  g('transform="scale('+(-side)+' 1)"',bg)+amountRows(rows,true)))
}
function priceRows(cost,d){
 return materials(cost).map(material=>({
  material,due:Math.max(0,cost[material]-(d?.paid[material]||0)),short:!!d?.blocked?.includes(material)
 }))
}
function finalReceipt(s,view){
 const r=receipts.get(s)
 if(!r)return ''
 const age=s.clock-r.time
 if(r.scene!==s.scene||age<0||age>.8){receipts.delete(s);return ''}
 const pos=s.scene==='prison'?s.pos:s.wingPos
 const rows=priceRows(r.cost,r.deposit)
 const full=rows.every(a=>!a.due)
 let out=''
 if(full&&age>0&&age<.8){
  const [x,y]=view.project(r.point,.12)
  const ground=priceGround(s,view,r.point,x,y,rows,r.hire,r.narrow,r.court,r.emblem,r.upgrade,r.born)
  out=floorLayer(view,pos,r.point,x,y,ground)
 }
 if(age>.75)return out
 const enter=Math.min(1,(s.clock-r.start)/.2)
 const exit=Math.max(0,(age-.6)/.15)
 const alpha=(1-(1-enter)**2)*(1-exit*exit)
 const scale=(1-.15*(1-enter)**3)*(1-.15*exit*exit)
 return out+accountBubble(view,pos,rows,alpha,scale)
}

// The camera faces down the centre aisle. Sample the ground plane at the
// station so size, compression and diagonal drift follow its actual depth.
function groundTransform(view,p,x,y,radius){
 const [right]=view.project([p[0]+radius,p[1]],.12)
 const [nearX,nearY]=view.project([p[0],p[1]+radius],.12)
 const [farX,farY]=view.project([p[0],p[1]-radius],.12)
 const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
 const k=1
 const sx=clamp(Math.abs(right-x)||78,64,99)*k
 const sy=clamp(Math.abs(nearY-farY)/2||sx*.82,50,97)*k
 const skew=clamp((nearX-farX)/2,-14,14)
 return 'matrix('+sx/100+' 0 '+skew/100+' '+sy/100+' '+x+' '+y+')'
}

// The markers SVG sits above WebGL. Feather out the area occupied by the
// protagonist so the cost marker doesn't cover their head and shoulders.
function floorLayer(view,pos,p,x,y,ink){
 if(!pos||Math.abs(pos[0]-p[0])>2||Math.abs(pos[1]-p[1])>3)return ink
 const [footX,footY]=view.project(pos,.07)
 const [headX,headY]=view.project(pos,2.06)
 const h=footY-headY
 if(h<=0||footY<y-119||headY>y+119)return ink
 const id='price-hero-'+Math.round(100*p[0])+'-'+Math.round(100*p[1])
 const cx=(footX+headX)/2,cy=(footY+headY)/2
 const defs='<defs><radialGradient id="'+id+'-edge"><stop offset=".58" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>'+
  '<mask id="'+id+'" maskUnits="userSpaceOnUse" x="'+(x-132)+'" y="'+(y-132)+'" width="264" height="264">'+
  rect(x-132,y-132,264,264,'white')+
  '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(.52*h)+'" ry="'+(.76*h)+'" fill="url(#'+id+'-edge)"/></mask></defs>'
 return defs+g('mask="url(#'+id+')"',ink)
}

function priceGround(s,view,p,x,y,rows,hire,narrow,court,emblem,upgrade,born){
 const width=narrow?170:204
 const scale=breathing(Math.max(0,s.clock-born)).toFixed(4)
 const bg=sprite(narrow?'price-single':'price-dual',0,0,width,204)||rect(-width/2,-102,width,204,'#0008','#fffd',3,25)
 const sign=at(court?-4:0,narrow?-34.5:-46,g('transform="scale(1 '+(hire?1:.8)+')"',icon(emblem,0,0,hire?110.4:124)))
 const transform=groundTransform(view,p,x,y,s.scene==='wing'?1.16:.87)
 const corners=g('class="price-corners" transform="scale('+scale+')"',bg)
 return g('class="price-ground" transform="'+transform+'"',corners+sign+upgrade+amountRows(rows,false,court))
}
export function pad(s,view,p,cost=tariff(s)){
 const [x,y]=view.project(p,.12)
 if(x< -120||x>945||y<70||y>1430||!cost||!materials(cost).length)return ''
 const wing=s.scene==='wing',d=wing?s.wingDeposit:s.deposit
 const pos=wing||s.scene==='room'?s.wingPos:s.pos
 const action=wing?wingTask(s.wings):null
 const hire=wing?action?.kind==='hire':!!cost.food
 const court=!wing&&(p===posts.court.gate||p===posts.court2.gate)
 const emblem=hire?'ronin':court?'stamp':({clinic:'clinic',stable:'horse',range:'bow',dojo:'sword'})[action?.wing]||'build'
 const upgrade=action?.kind==='promote'?sprite('upgrade',44,-30,32):''
 const rows=priceRows(cost,d)
 const narrow=rows.length===1&&!hire
 const key=[s.scene,s.step,s.progress,action?.kind,...p].join('/')
 if(pulse.get(s)?.key!==key)pulse.set(s,{key,born:s.clock})
 const born=pulse.get(s).born
 const ground=priceGround(s,view,p,x,y,rows,hire,narrow,court,emblem,upgrade,born)
 if(d?.phase&&pos&&Math.hypot(pos[0]-p[0],pos[1]-p[1])<=.91){
  const last=receipts.get(s)
  const start=last?.deposit===d&&s.clock-last.time<.75?last.start:s.clock-d.phase.time
  receipts.set(s,{time:s.clock,start,scene:s.scene,deposit:d,cost,point:p,hire,narrow,court,emblem,upgrade,born})
 }
 return floorLayer(view,pos,p,x,y,ground)
}
export function effectsLayer(s,view){
 let out=''
 const words=[]
 for(const e of effects){
  if(e.scene!==s.scene)continue
  const t=e.age
  if(e.kind==='word'){
   const [x,y]=view.project(e.to,2.44)
   const width=Math.min(610,36+e.label.length*28)
   const left=Math.max(width/2+8,Math.min(816-width/2,x))
   let top=Math.min(1155,y-85*t)
   for(const prev of words){
    if(Math.abs(prev.x-left)<(prev.w+width)/2&&Math.abs(prev.y-top)<52)top=prev.y-54
   }
   if(top<139)continue
   words.push({x:left,y:top,w:width})
   out+=at(left,top,g('opacity="'+Math.min(1,(1.5-t)*3)+'"',
    wash(-width/2,-22,width,44,'#122432ed')+rect(-width/2+4,-15,4,30,gold)+txt(2,0,e.label,Math.min(28,(width-26)/e.label.length),white,'middle','print')))
  }else if(e.kind==='stamp'){
   const [x,y]=view.project(e.to,.3)
   const age=(t-.31)/.39
   if(age>=0)out+=at(x,y,g('opacity="'+(1-age)+'"',circle(0,0,48+107*age,'none',gold,5)+stamp(0,-40,'讫')))
  }else out+=paymentFlight(view,e)
 }
 return out+finalReceipt(s,view)
}
// Door numbers stay on the fixed jamb, never the moving door. Do not place
// them over a floor pad, a payment receipt, the actor or the side rails.
export function roomNumbers(s,view,p){
 if(s.step===15)return ''
 const [ax,ay]=view.project(s.pos,1.55)
 const [tx,ty]=p?view.project(posts[p].gate,.12):[-5000,-5000]
 const paying=!!tariff(s)
 const [cx,cy]=view.project(s.pos,2)
 const bx=Math.max(78,Math.min(746,cx+(cx<232?150:-150)))
 return cells.map((k,i)=>{
  if(i>=s.cells&&p!==k)return ''
  const [u,v]=posts[k].at
  const [x,y]=view.project([Math.sign(u)*2.055,v-.695],2.16)
  if(x<132||x>692||y<181||y>1160)return ''
  if(Math.abs(x-ax)<74&&Math.abs(y-ay)<105)return ''
  if(Math.abs(x-tx)<(paying?124:54)&&Math.abs(y-ty+22)<(paying?125:96))return ''
  if(paying&&s.deposit?.phase&&Math.abs(x-bx)<104&&Math.abs(y-cy+80)<94)return ''
  return at(Math.round(x),Math.round(y),doorPlate(i+1,p===k))
 }).join('')
}
export function indoorHints(s,view,p,charge,pin,offscreen=false){
 let out=''
 const gate=posts[p].gate
 if(s.step===15){
  const [a,b]=view.project([-2.74,5.19],1.97)
  if(charge>0)return at(a,b,meter(-72,-7,144,charge))
  return pin(a,b,'止水',disc('build',104)+at(43,7,hand()),182,185,'点击止水')
 }
 if(offscreen)return out
 if(tariff(s))return out+pad(s,view,gate)
 const [x,y]=view.project(s.pos,3.16)
 const wait=waiting(s)
 if(wait>0&&Math.hypot(s.pos[0]-gate[0],s.pos[1]-gate[1])<1)
  return out+at(x,y,wash(-97,-27,194,51)+txt(0,-1,'还要 '+Math.ceil(wait)+' 秒',25))
 if(charge>0){
  const action=p==='record'?(s.workTime<2?'换上囚衣':'登记按手印'):
   p==='exit'&&s.step===17?(s.workTime<2?'盖印中':'放人回家'):
   p==='lever'?'拉开门闩':pickupAt(s)?'接人':task(s).title
  out+=at(x,y,workMarker(action,charge))
 }
 return out
}
export function cityHints(s,view,pin,namesVisible=false,taken=[]){
 let out=''
 const c=s.campaign
 if(homeHandoff(s)){
  if((s.homeAt??0)>s.clock)return ''
  const [x,y]=view.project(lots.castle.at,0)
  return pin(Math.max(90,Math.min(734,x+53)),Math.max(209,Math.min(1100,y+14)),'prison',
   guideBubble('clinic')+at(31,6,g('transform="scale(.72)"',hand())),164,160,'进入奉行所')
 }
 if(s.step<38)return ''
 // Reserve the active command and battlefield marker first. A tucked-away
 // building label can still be reached by touching the building itself.
 const beat=current(s)
 if(beat?.at&&!beat.hall&&!beat.post&&!s.order&&!c.moving&&!['upgrade','build','assign','camp','second'].includes(beat.kind)){
  const [u,v]=view.project(beat.at,2)
  taken.push([Math.max(218,Math.min(u,606)),v-86,252,77])
  if(beat.kind==='battle')taken.push([u,v,166,135])
 }
 const room=(x,y,w,h)=>{
  if(y-h/2<136||y+h/2>1195||x-w/2<7||x+w/2>817)return false
  if(taken.some(([u,v,a,b])=>Math.abs(x-u)<(a+w)/2+5&&Math.abs(y-v)<(b+h)/2+5))return false
  taken.push([x,y,w,h])
  return true
 }
 // Let the nearest post win ties as the camera pans over the town.
 const centres=buildings.map((b,i)=>({i,b,xy:view.project(b.at,0)}))
 const distance=({xy:[x,y]})=>Math.hypot(x-412,y-732)
 centres.sort((a,b)=>distance(a)-distance(b))
 for(const {i,b,xy:[x,y]} of centres){
  if(b.area>c.cleared||!inFrame(x,y)||view.zoom>1.87)continue
  if(c.ready?.includes(i)){
   const top=Math.max(210,y-Math.min(275,165/view.zoom))
   const u=Math.max(69,Math.min(755,x))
   taken.push([u,top,134,136])
   out+=pin(u,top,'finish-b-'+i,hammerBubble,134,136,'确认'+b.name+'完工')
   continue
  }
  const value=Math.floor(c.stored[i]||0)
  const target=beat?.index===i&&['build','assign','camp','second'].includes(beat.kind)
  if(target){
   taken.push([x,y-60,160,128])
   out+=pin(x,y-60,'b-'+i,at(0,-34,hand()),160,128,b.name)
  }
  let storeX=x,storeY=y-92
  if(!target&&b.style==='institute'){
   const tip=studyTip(s,i)
   if(tip){
    // A staffed academy can still earn coins. Reserve space for both
    // markers without putting a harvest target over the research action.
    const width=tip.w+(value>0?112:0)
    const left=Math.max(8,Math.min(816-width,x-width/2))
    const u=left+tip.w/2,v=y-Math.min(205,125/view.zoom)
    if(room(u,v,tip.w,tip.h)){
     out+=tip.act?pin(u,v,tip.act,tip.body,tip.w,tip.h,tip.label):at(Math.round(u),Math.round(v),tip.body)
     storeX=left+tip.w+60
     storeY=v
    }
   }
  }
  if(value>0&&room(storeX,storeY,104,108)){
   out+=pin(storeX,storeY,'入库-'+i,storageBubble(production(i),value),100,108,b.name+'入库')
  }
  const level=c.levels[i]||0,w=b.name.length*25+68
  if(namesVisible&&room(x,y+47,w,60))
   out+=pin(x,y+47,'b-'+i,siteName(b.name,level),w,60,b.name)
  else if(!namesVisible&&level&&room(x,y+47,58,43))
   out+=at(Math.round(x),Math.round(y+47),levelPlate(level))
  if(namesVisible&&view.zoom<=1&&Math.hypot(x-412,y-732)<95&&c.workers.includes(i)&&room(x,y+103,250,41))
   out+=at(x,y+103,wash(-126,-20,252,40)+txt(0,0,appointment(b.staff),24))
 }
 if(!beat&&c.opened===c.cleared&&c.cleared<zones.length){
  const z=zones[c.cleared],[x,y]=view.project(z.at,2)
  if(inFrame(x,y))out+=pin(x,y,'zone',disc('search',80)+label(0,65,z.name+' · '+z.gate+'级',26),220,146)
 }
 for(const [i,p] of points.entries()){
  if(!mayMarch(s,i)||i!==nextPoint(c)&&!isChestOpen(c,i))continue
  const [x,y]=view.project(p.at,1.95)
  if(!inFrame(x,y))continue
  const boss=p.kind==='boss'
  out+=pin(x,y,'pt-'+i,at(0,-22,disc(p.kind==='chest'?'gift':boss?'hero':'sword',74)+wash(-76,33,152,46,boss?red:undefined)+txt(0,56,p.label+(boss?' 头目':''),24)),151,157)
 }
 if(c.moving)out+=at(412,231,wash(-136,-31,272,62)+txt(0,0,'前往 '+points[c.moving.index].label,29))
 return out
}
export function wingHints(s,view,pin,charge){
 const q=wingTask(s.wings)
 if(!q)return at(412,222,label(0,0,'四馆开始轮班',32))
 let out=at(412,203,label(0,0,wingNames[q.wing],34))
 if(s.wings.rooms[q.wing].staff||q.kind==='hire'){
  const staff=appointment(attendants[q.wing])
  const status=q.kind==='hire'?'待聘':q.kind==='promote'?'待安排':'在岗'
  out+=at(412,252,rect(-184,-21,368,42,'#162537da','none',0,21)+txt(0,0,staff+' · '+status,25))
 }
 const [x,y]=view.project(q.at,.3)
 const cost=materials(q.cost).length>0
 if(x<80||x>744){
  const edge=46+q.title.length*13
  out+=pin(x<80?edge:824-edge,y,'令',targetRibbon(q.title,x-412,0),2*edge,110,q.title)
 }else{
  const body=cost?'' :circle(0,0,53,'#e1a64051',gold,4)+icon(q.site?'sword':'quest',0,-6,68)
  if(cost)out+=pad(s,view,q.at,q.cost)
  if(charge&&!cost){
   const [u,v]=view.project(s.wingPos,3)
   out+=at(u,v,workMarker(q.title,charge))
  }
  out+=pin(x,y,'令',body,174,162,q.title)
 }
 return out+at(412,1100,rect(-375,-31,750,62,'#172432e8','#d6b575',2,18)+txt(0,0,q.detail,Math.min(27,690/q.detail.length),'#fff'))
}


