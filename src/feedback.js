import './payment-pad.css'
import {hammerBubble,guideBubble} from './building-icons.ts'
import {homeHandoff,pickupAt,task} from './game.ts'
import {at,shadow,wash,label,txt,num,meter,disc,white,gold,red,stamp} from '../art/preview/woodcut.mjs'
import {levelPlate,siteName,storageBubble,studyTip,doorPlate,targetRibbon,workMarker,prisonerBadge} from './scene-tags.ts'
import {g,rect,circle,path,icon} from '../art/preview/icons.mjs'
import {current,mayMarch} from './land.ts'
import {tariff,materials,effects,waiting,padMotion,breathing} from './deposit.ts'
import {lots,posts,cells} from './design.ts'
import {buildings,zones,points,production,districtAt} from './campaign.ts'
import {encounterState} from './engine/encounter-stage.ts'
import {wantedClock,wolfBoardStep,campIncome,campClock,archiveIncome} from './field-status.ts'
import {wingTask,wingNames,attendants} from './wings.ts'
import {appointment} from './workers.ts'
import {stage,topOffset,bottomOffset} from './viewport.ts'
const inFrame=(x,y)=>x>36&&x<788&&y>stage.safeTop+150&&y<stage.h-stage.safeBottom-290
const guideRays=[0,60,120,180,240,300].map(a=>
 '<g transform="rotate('+a+')"><path class="guide-ray" d="M32 -3.4L62 0L32 3.4L39 0Z" fill="#fff1b8" stroke="#e89c28" stroke-width="1"/></g>'
).join('')
const guideGlove=path('M0 2Q-6 -6 2 -9Q8 -12 13 -5L31 15Q36 8 43 12Q51 6 58 14Q68 9 73 18L86 40Q92 51 80 65L59 82Q47 87 35 77L2 55Q-7 43 6 40L27 46Z','#f0d4a6','#192834',4)+path('M55 84L87 54L104 73L72 102Z','#2d5664','#192834',4)
export const hand=(focus=true)=>focus?g('class="guide-pointer" pointer-events="none"',
 g('class="guide-converge"',
  circle(0,0,34,'none','#ffd97a',5.5)+
  circle(0,0,26,'none','#fff6cf',2.5))+
 g('class="guide-converge guide-converge-2"',
  circle(0,0,34,'none','#ffb83c',4.5))+
 g('class="guide-rays"',guideRays)+
 g('class="guide-impact"',
  circle(0,0,13,'#fff7d077','#ffdf7f',3.2)+
  circle(0,0,5.5,'#ffffff'))+
 g('class="guide-hand"',guideGlove)
):g('class="guide-hand" pointer-events="none"',guideGlove)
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
 const by=Math.max(stage.safeTop+191,Math.min(stage.h-stage.safeBottom-344,y-80))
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

// A player should be able to read the next action from the floor, even
// when the top of the corridor is outside the camera.
const annexEmblems={
 expand:g('stroke-linejoin="round"', [0,90,180,270].map(deg=>
  g('transform="rotate('+deg+')"',path('M3 -15L19 -31L9 -41H43V-7L32 -18L16 -2Z','#fff3cf','#482b1f',4))
 ).join('')),
 grille:g('stroke-linecap="round"',
  path('M-44 -30H44M-44 30H44M-35 -27V28M-12 -27V28M12 -27V28M35 -27V28','none','#40261d',16)+
  path('M-44 -30H44M-44 30H44M-35 -27V28M-12 -27V28M12 -27V28M35 -27V28','none','#fff2d3',9)+
  rect(8,-9,24,21,'#e7a54c','#472210',3,4)+circle(20,1,3.6,'#39240f')),
 questioning:g('stroke-linejoin="round"',
  path('M5 -8Q49 -17 49 8Q49 26 35 27L39 39L20 29Q-4 29 -4 9Z','#e9be76','#42251d',4)+
  path('M-48 -13Q-48 -36 -15 -36Q21 -36 21 -13Q21 10 -10 10L-32 25L-29 8Q-48 4 -48 -13Z','#fff6d8','#452c20',4)+
  [-30,-14,2].map(x=>circle(x,-13,4.1,'#43291d')).join('')),
 recruit:kasa
}
const annexSigns={44:'expand',45:'grille',46:'questioning',47:'recruit',48:'recruit',93:'expand',94:'grille',95:'questioning',96:'recruit',97:'recruit'}
function priceGround(s,view,p,x,y,rows,hire,narrow,court,emblem,upgrade,born){
 const width=narrow?170:204
 const scale=breathing(Math.max(0,s.clock-born)).toFixed(4)
 const bg=sprite(narrow?'price-single':'price-dual',0,0,width,204)||rect(-width/2,-102,width,204,'#0008','#fffd',3,25)
 const sign=emblem==='recruit'?kasa:at(court?-4:0,narrow?-34.5:-46,g('transform="scale(1 '+(hire?1:.8)+')"',annexEmblems[emblem]||icon(emblem,0,0,hire?110.4:124)))
 const transform=groundTransform(view,p,x,y,s.scene==='wing'?1.16:.87)
 const corners=g('class="price-corners" transform="scale('+scale+')"',bg)
 return g('class="price-ground" transform="'+transform+'"',corners+sign+upgrade+amountRows(rows,false,court))
}
export function pad(s,view,p,cost=tariff(s)){
 const [x,y]=view.project(p,.12)
 if(x< -120||x>945||y<stage.safeTop+70||y>stage.h-34||!cost||!materials(cost).length)return ''
 const wing=s.scene==='wing',d=wing?s.wingDeposit:s.deposit
 const pos=wing||s.scene==='room'?s.wingPos:s.pos
 const action=wing?wingTask(s.wings):null
 const hire=wing?action?.kind==='hire':!!cost.food
 const court=!wing&&(p===posts.court.gate||p===posts.court2.gate)
 const tag=s.scene==='room'&&annexSigns[current(s)?.id]
 const emblem=tag||(hire?'ronin':court?'stamp':({clinic:'clinic',stable:'horse',range:'bow',dojo:'sword'})[action?.wing??(s.scene==='room'?s.land?.hall:undefined)]||'build')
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
   let top=Math.min(stage.h-stage.safeBottom-309,y-85*t)
   for(const prev of words){
    if(Math.abs(prev.x-left)<(prev.w+width)/2&&Math.abs(prev.y-top)<52)top=prev.y-54
   }
   if(top<stage.safeTop+139)continue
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
  if(x<132||x>692||y<stage.safeTop+181||y>stage.h-stage.safeBottom-304)return ''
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
  const [a,b]=view.project([-2.85,2.95],1.97)
  if(charge>0)return at(a,b,workMarker('堵住漏水',charge,'water'))
  return pin(a,b,'止水',disc('build',104)+at(43,7,hand()),182,185,'点击止水')
 }
 if(offscreen)return out
 if(tariff(s))return out+pad(s,view,gate)
 const [x,y]=view.project(s.pos,3.16)
 const wait=waiting(s)
 if(wait>0&&Math.hypot(s.pos[0]-gate[0],s.pos[1]-gate[1])<1){
  const total=s.step===17?12:20
  return out+at(x,y,workMarker('还剩 '+Math.ceil(wait)+' 秒',Math.max(0,1-wait/total),s.step===17?'labor':'jail'))
 }
 if(charge>0){
  const action=p==='record'?(s.workTime<2?'换上囚衣':'登记按手印'):
   p==='exit'&&s.step===17?(s.workTime<2?'盖印中':'放人回家'):
   p==='lever'?'拉开门闩':pickupAt(s)?'接人':task(s).title
  const kind=p==='record'?(s.workTime<2?'cloth':'photo'):p==='exit'?'release':p==='lever'?'key':
   pickupAt(s)?'escort':p==='shop'?'labor':p.startsWith('court')?'court':p==='office'?'water':'work'
  out+=at(x,y,workMarker(action,charge,kind))
 }
 return out
}
// Sheriff Wars style overhead radial progress badges over active inmates in cells & carpentry benches.
// Only real timers draw radial progress; ambient inmates after Step 22 show static status icons (no fake loops).
export function prisonerBadges(s,view){
 let out=''
 const putBadge=(pos,kind,ratio,ready=false,key='')=>{
  const head=key&&view.inmateHeads?.get(key)
  const [x,y]=head?view.project([head[0],head[2]],head[1]):view.project(pos,2.55)
  if(x<48||x>776||y<stage.safeTop+156||y>stage.h-stage.safeBottom-284)return
  out+=at(Math.round(x),Math.round(y),prisonerBadge(kind,ratio,ready))
 }
 const i=s.step
 // Active Cell 1 & Cell 2 serving real sentences (20s)
 if(i>=5&&(i<10||i===10&&!s.escorting)){
  const rem=s.sentence[0]||0,ratio=rem>0?1-rem/20:1
  putBadge([-3.38,5.39],'jail',ratio,rem<=0,'cell-0')
 }
 if(i>=9&&(i<13||i===13&&!s.escorting)){
  const rem=s.sentence[1]||0,ratio=rem>0?1-rem/20:1
  putBadge([3.38,5.39],'jail',ratio,rem<=0,'cell-1')
 }
 // Expanded cells 1..6: ONLY render badge when an inmate has actually been escorted into that cell!
 if(i>=22){
  for(let j=0;j<Math.min(s.cells,cells.length);j++){
   const key='exp-cell-'+j
   if(!view.inmateHeads?.has(key))continue
   const [cx,cz]=posts[cells[j]].at,side=Math.sign(cx)
   putBadge([side*3.3,cz+0.4],'jail',null,false,key)
  }
  // Live autonomous courtroom interrogation progress rings (Step 29+)
  for(const cIdx of [0,1,'east','west']){
   const key='auto-court-'+cIdx
   if(!view.inmateHeads?.has(key))continue
   const ratio=view.inmateProgress?.get(key)??null
   putBadge([cIdx?6.52:-6.52,-17.02],'court',ratio,ratio!==null&&ratio>=.96,key)
  }
 }
 // Carpentry workshop real labor progress badges (12s) + Step 17 ready-for-release bench badges
 if(i>=13&&i<17){
  const rem0=s.service[0]||0
  putBadge([-2.2,-25.56],'labor',rem0>0?1-rem0/12:1,rem0<=0,'bench-1')
 }
 if(i>=15&&i<17){
  const rem1=s.service[1]||0
  putBadge([2.2,-25.56],'labor',rem1>0?1-rem1/12:1,rem1<=0,'bench-2')
 }
 if(i===17&&!s.escorting){
  if(s.progress===0){
   const r0=s.service[0]||0,r1=s.service[1]||0
   putBadge([-1.4,-15.75],'labor',r0>0?1-r0/12:1,r0<=0,'wait-0')
   putBadge([-1.4,-17.76],'labor',r1>0?1-r1/12:1,r1<=0,'wait-1')
  }else if(s.leg===0){
   const r1=s.service[1]||0
   putBadge([-1.4,-17.76],'labor',r1>0?1-r1/12:1,r1<=0,'wait-1')
  }
 }
 // Expanded workshop benches after Step 22: live cyclic labor ring once staff automation is running (Step 28+)
 if(i>=22){
  const activeBenches=[
   [[-2.2,-25.56],'bench-1'],[[2.2,-25.56],'bench-2'],
   ...(i>=24?[[[-6,-25.56],'bench-0']]:[]),
   ...(i>=26?[[[6,-25.56],'bench-3']]:[])
  ]
  activeBenches.forEach(([p,key])=>{
   const ratio=view.inmateProgress?.has(key)?view.inmateProgress.get(key):null
   putBadge(p,'labor',ratio,false,key)
  })
 }
 return out
}
export function cityHints(s,view,pin,namesVisible=false,taken=[]){
 let out=''
 const c=s.campaign
 if(homeHandoff(s)){
  if((s.homeAt??0)>s.clock)return ''
  const [x,y]=view.project(lots.castle.at,0)
  return pin(Math.max(90,Math.min(734,x+53)),Math.max(stage.safeTop+209,Math.min(stage.h-stage.safeBottom-364,y+14)),'prison',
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
  if(y-h/2<stage.safeTop+136||y+h/2>stage.h-stage.safeBottom-269||x-w/2<7||x+w/2>817)return false
  if(taken.some(([u,v,a,b])=>Math.abs(x-u)<(a+w)/2+5&&Math.abs(y-v)<(b+h)/2+5))return false
  taken.push([x,y,w,h])
  return true
 }
 // Let the nearest post win ties as the camera pans over the town.
 const centres=buildings.map((b,i)=>({i,b,xy:view.project(districtAt(s,i),0)}))
 const distance=({xy:[x,y]})=>Math.hypot(x-412,y-stage.h/2)
 centres.sort((a,b)=>distance(a)-distance(b))
 for(const {i,b,xy:[x,y]} of centres){
  if(b.area>c.cleared||!inFrame(x,y)||view.zoom>1.87)continue
  if(i===11&&s.land&&(c.opened>=3||s.land.archiveDue!==undefined||c.levels[11])){
   const top=Math.max(stage.safeTop+206,y-Math.min(235,155/view.zoom))
   const due=s.land.archiveDue,earned=Math.floor(archiveIncome(s))
   if(due!==undefined){
    const left=Math.max(0,due-Date.now())
    taken.push([x,top,172,152])
    out+=at(x,top,workMarker(campClock(Math.ceil(left/1000)),1-left/5000,'labor'))
    continue
   }
   if(!c.ready?.includes(11)){
    if(!c.levels[11]){
     taken.push([x,top,138,134])
     out+=pin(x,top,'修建-11',hammerBubble,138,134,'修建史料馆')
    }else if(earned&&room(x,top,142,137)){
     const badge=shadow(circle(0,-11,43,'#fff5dd','#432f20',4)
      +path('M-19 21L-3 44L21 19','#fff5dd','#432f20',3)
      +path('M0 -48L10 -25L34 -23L16 -6L21 17L0 5L-21 17L-16 -6L-34 -23L-10 -25Z','#ed9a19','#713711',3)
      +path('M0 -42L0 -12L-28 -21L-9 -20Z','#ffef92')
      +rect(-55,31,110,38,'#432318eb','#f4dbab',2,7)+num(0,50,String(earned),25))
     out+=pin(x,top,'史料馆经验',badge,142,137,'收取修行经验 '+earned)
    }
    if(namesVisible&&room(x,y+45,216,54))out+=pin(x,y+45,'b-11',siteName(b.name,c.levels[11]||0),216,54,b.name)
    continue
   }
  }
  // Both wagons belong to a single deployment. Keep the front wagon live
  // and avoid an extra production bubble overlapping the guide hand.
  if((i===13||i===14)&&s.land?.seals.includes(2)){
   if(i===13&&beat?.kind==='camp'&&!s.dialogue&&!view.herding){
    const top=view.project(districtAt(s,i),2.44)[1]
    taken.push([x,top,150,147])
    out+=pin(x,top,'b-13',guideBubble('ronin')+at(32,9,hand()),150,147,'骑马营 · 派遣守卫')
   }else if(i===13&&!view.herding&&!s.dialogue&&!s.land.herdPending){
    const supply=campIncome(s)
    if(supply){
     const top=view.project(districtAt(s,i),2.72)[1]
     const chest=shadow(circle(0,-22,42,'#fff2cd','#452a20',4)
      +path('M-32 -20V-35Q-30 -49 -13 -49H16Q32 -47 32 -35V0H-32Z','#7f3c1c','#362118',4)
      +path('M-22 -48V0H-13V-48Z M13 -48V0H21V-48Z M-32 -30H32V-20H-32Z','#f5b547','#4c260d',2)
      +rect(-7,-29,14,18,'#ffdc67','#4e291d',2,3)+circle(0,-22,3,'#301e21')
      +rect(-78,18,156,41,'#291e1adc',supply.seconds>=supply.cap?'#ffc846':'#f7dbc0',2,7)
      +num(0,39,campClock(supply.seconds),26))
     taken.push([x,top,162,126])
     out+=pin(x,top,'营地物资',chest,162,126,'领取骑马营物资')
     if(namesVisible&&room(x,y+43,218,51))out+=pin(x,y+43,'b-13',siteName('骑马营',c.levels[i]||1),218,51,'骑马营')
    }
   }
   continue
  }
  if(c.ready?.includes(i)){
   const top=Math.max(stage.safeTop+210,y-Math.min(275,165/view.zoom))
   if(s.warehouseAt!==undefined&&beat?.index===i){
    const rem=Math.max(0,s.warehouseAt-s.clock)
    out+=at(x,top,workMarker('施工中　'+Math.ceil(rem)+' 秒',1-rem/5))
    continue
   }
   const u=Math.max(69,Math.min(755,x))
   taken.push([u,top,134,136])
   out+=pin(u,top,'finish-b-'+i,hammerBubble,134,136,'确认'+b.name+'完工')
   continue
  }
  const value=Math.floor(c.stored[i]||0)
  const target=beat?.index===i&&['build','assign','camp','second'].includes(beat.kind)
  if(target){
   taken.push([x,y-60,160,128])
   if(beat.kind==='build'&&(beat.id>=49&&beat.id<=51||beat.id>=84&&beat.id<=88||beat.id===107))out+=pin(x,y-95,'修建-'+i,hammerBubble+at(32,9,hand()),160,155,b.name)
   else if(beat.kind==='assign'&&(beat.id===84||beat.id>=90&&beat.id<=92)||beat.kind==='second'||beat.id>=53&&beat.id<=55)out+=pin(x,y-95,'staff-'+i,guideBubble('ronin')+at(32,9,hand()),160,155,b.name)
   else out+=pin(x,y-60,'b-'+i,at(0,-34,hand()),160,128,b.name)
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
  if(namesVisible&&view.zoom<=1&&Math.hypot(x-412,y-stage.h/2)<95&&c.workers.includes(i)&&room(x,y+103,250,41))
   out+=at(x,y+103,wash(-126,-20,252,40)+txt(0,0,appointment(b.staff),24))
 }
 if(!beat&&c.opened===c.cleared&&c.cleared<zones.length){
  const z=zones[c.cleared],[x,y]=view.project(z.at,2)
  if(inFrame(x,y))out+=pin(x,y,'zone',disc('search',80)+label(0,65,z.name+' · '+z.gate+'级',26),220,146)
 }
 if(beat?.kind==='flag'&&beat.at&&!s.dialogue&&!view.raisingFlag&&!s.land?.seals.includes(beat.index)){
  const [x,y]=view.project(beat.at,1.46)
  if(inFrame(x,y))out+=pin(x,y,'插旗',hand(),165,206,'插旗开放'+zones[beat.index-1].name)
 }
 if(wolfBoardStep(beat)==='poster'&&!s.dialogue){
  const art=shadow('<use href="#shogun-wanted" x="-61" y="-64" width="122" height="122"/>'+rect(-77,28,154,40,'#412317e8','#eec57d',2,7)+num(0,48,wantedClock(),26))
  out+=pin(87,topOffset()+264,'黑狼悬赏',art+at(39,20,hand()),161,148,'黑狼悬赏榜')
 }
 const patrol=s.land?.done.includes(108)&&s.levels.castle<6
 if((patrol||beat?.title==='重燃烽火')&&!s.dialogue){
  const [x,y]=view.project(buildings[22].at,3.44)
  if(inFrame(x,y)){
   const notice=path('M-43 -31Q-47 -60 -15 -60H25Q51 -60 51 -30V1Q51 27 26 27H0L-28 49L-22 27Q-43 22 -43 1Z','#fff0d6','#291b1c',4)
   out+=pin(x+69,y,'烽火侦察',notice+'<use href="#shogun-quest" x="-34" y="-57" width="76" height="76"/>'+(patrol?'':at(29,-25,hand())),166,163,'烽火楼侦察图')
  }
 }
 return out+encounterHints(s,view,pin)
}
const katana=path('M-36 31L-23 16L-28 10L-22 6L-18 9Q3 -13 36 -38Q26 -16 -12 16L-8 21L-14 26L-18 22L-30 36Z','#e69324','#782718',3)
 +path('M-19 12Q11 -19 35 -36Q26 -16 -14 16Z','#ffdb4a')
 +path('M-14 16Q24 -20 35 -36Q24 -13 -14 16Z','#fff4b6')
 +path('M-27 11L-23 7L-9 20L-13 25Z M-34 31L-30 35L-27 32L-31 28Z','#ffdf5f')
 +path('M-28 26L-24 30M-24 22L-20 26','none','#fff3aa',2)
const crossed=g('stroke-linejoin="round"',g('transform="scale(-1,1)"',katana)+katana+circle(0,1,4,'#ffec9c'))
const shout=g('transform="rotate(-8)" stroke-linejoin="round"',
 path('M-50 -1Q-52 -31 -4 -32Q48 -34 52 -7Q55 19 14 24L4 40L-3 25Q-47 26 -50 -1Z','#fff9e1','#391e20',4)
 +path('M-52 -15L-66 -22L-54 -25ZM-44 -28L-54 -41L-41 -35ZM52 -10L64 -19L57 -6Z','#e74b29','#562417',2)
 +g('transform="skewX(-12)" stroke="#8e2518" stroke-width=".9"',txt(5,-3,'救命！',28,'#da331d')))

// The same projected badges are visible behind portrait dialogue. Omitting
// the pin callback leaves them decorative while dialogue owns the input.
export function encounterHints(s,view,pin){
 const c=s.campaign,stageView=view.encounter
 if(!c.opened||s.scene!=='city'||s.incident)return ''
 let out=''
 for(const [i,p] of points.entries()){
  const state=encounterState(s,i,stageView)
  if(!state||state==='watch')continue
  const [x,y]=view.project(stageView?.focus(i)??p.at,0)
  if(x<0||x>824||y<stage.safeTop+75||y>stage.h-stage.safeBottom-80)continue
  const rescue=state==='rescue'||state==='surrounded',cache=state==='cache'
  const selected=stageView?.selected===i||i===10&&c.moving?.index===10,phase=s.clock*3.7+i
  const scale=Math.min(1.12,Math.max(.56,12.6/(view.width||12.6)))
  const lift=cache?57:rescue?116:i===11?174:p.kind==='boss'||p.kind==='loss'?148:110
  const help=rescue&&(state==='surrounded'||stageView?.returning||selected||Math.sin(phase*.59)>.36)
  if(p.area===2&&stageView?.crossing&&!rescue||i===11&&(s.dialogue||c.moving))continue
  const v=Math.round(y-(lift+4*Math.sin(phase))*scale)
  if(help)out+=at(Math.round(x+26*scale),v,g('pointer-events="none" transform="scale('+scale.toFixed(2)+')"',shout))
  else if(!cache&&!selected){
   let embers=''
   for(let j=0;j<6;j++){
    const u=(s.clock*1.14+i*.79+j*.618)%1
    const dx=Math.round(11*Math.sin(phase+j)+6*Math.sin(11*u)),dy=Math.round(-9-53*u)
    embers+=at(dx,dy,g('opacity="'+Math.sin(Math.PI*u).toFixed(2)+'"',path('M0 9Q-9 4 -3 -6L-1 -2L5 -15Q2 -1 6 2Q6 10 0 9Z',j%2?'#c63812':'#ed691c')))
   }
   out+=at(Math.round(x),v,g('pointer-events="none" transform="scale('+scale.toFixed(2)+')"',embers+crossed))
  }
  if(pin&&state!=='surrounded'&&!c.moving&&mayMarch(s,i)){
   const h=Math.max(110,(lift+(i===11?147:77))*scale)
   out+=pin(x,y+(i===11?79:31)-h/2,'pt-'+i,'',Math.max(104,(i===11?337:rescue?179:115)*scale),h,rescue?p.area===2?'救援猎户':'救援酒井掌柜':i===11?'拦截车队':p.label)
  }
 }
 return out
}
export function wingHints(s,view,pin,charge){
 const q=wingTask(s.wings),topY=topOffset(),botY=bottomOffset()
 if(!q)return at(412,topY+222,label(0,0,'四馆开始轮班',32))
 let out=at(412,topY+203,label(0,0,wingNames[q.wing],34))
 if(s.wings.rooms[q.wing].staff||q.kind==='hire'){
  const staff=appointment(attendants[q.wing])
  const status=q.kind==='hire'?'待聘':q.kind==='promote'?'待安排':'在岗'
  out+=at(412,topY+252,rect(-184,-21,368,42,'#162537da','none',0,21)+txt(0,0,staff+' · '+status,25))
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
 return out+at(412,1100+botY,rect(-375,-31,750,62,'#172432e8','#d6b575',2,18)+txt(0,0,q.detail,Math.min(27,690/q.detail.length),'#fff'))
}


