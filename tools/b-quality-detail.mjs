import {readFileSync} from 'node:fs'
import {rarity} from '../art/edo-ui/runtime/progression.mjs'
const path=name=>'assets/'+name+'.webp'
export function apply(layout){
 for(const {file} of JSON.parse(readFileSync('art/edo-ui/experience/b-quality/parts.json','utf8')))
  layout.assets['assets/'+file]??={mode:'smooth',density:3}
 function edit(area,run){
  const root=layout.screens['hero_'+area],prefix='hero_'+area+'_',index=new Map()
  function walk(n){if(n.id)index.set(n.id.slice(prefix.length),n); n.children?.forEach(walk)}
  walk(root)
  function get(id){if(!id)return root;if(!index.has(id))throw Error(prefix+id);return index.get(id)}
  const set=(k,o)=>Object.assign(get(k),o)
  const box=(k,x,y,w,h,o={})=>set(k,{x,y,w,h,...o})
  function art(id,file,x,y,w,h,parent='',before){
   if(!index.has(id)){
    const host=get(parent),n={id:prefix+id,type:'image'}
    host.children??=[]
    if(before)host.children.splice(host.children.indexOf(get(before)),0,n)
    else host.children.push(n)
    index.set(id,n)
   }
   const n=box(id,x,y,w,h,{type:'image',src:path(file),fit:'stretch'})
   for(const key of ['fill','frame','tint','fontSize','text','outline','color','align','valign','mock','opacity'])delete n[key]
   return n
  }
  function stars(k,x,y,size,step,count=5){
   box(k,x,y,size+step*(count-1),size)
   for(let j=0;j<count;j++)art(k+'_'+j,j<(count===5?4:1)?'b-petal-5-5':'b-petal-5-0',step*j,0,size,size)
  }
  function back(){
   set('back',{label:'',y:area==='pub'?1:5})
   art('back_icon','mono-back',9,10,30,30,'back')
  }
  run({get,set,box,art,stars,back})
 }
 edit('list',({set,box,art,stars,back})=>{
  back()
  art('veil','b-roster-dark',0,0,'fill','fill')
  set('shadow',{visible:false});set('foot',{visible:false})
  set('head',{frame:'b_ink',h:66});set('heading',{h:63});set('formation',{y:7})
  box('horse',16,6,29,29);box('formation_title',47,0,33,42,{outline:null,displaySize:13})
  for(let i=0;i<4;i++)box('filter_'+i,14+96*i,80,96,38,{frame:'',fill:i?'#35271e':'#a33420'})
  box('cards',13,133,386,326,{layout:{dir:'row',gap:6,wrap:true}})
  for(let i=0;i<6;i++){
   const k='card_'+i,p=k+'_',q=rarity[i].toLowerCase()
   box(k,0,0,92,160)
   art(p+'edge','b-card-'+q,0,0,92,155)
   for(const key of ['base','tone','light'])set(p+key,{visible:false})
   art(p+'face','b-bust-cut-'+i,3,9,86,121)
   art(p+'shade','b-card-shade',3,3,86,149)
   art(p+'rarity','b-quality-'+q,2,5,38,20)
   art(p+'slot_bg','b-slot-number',5,69,21,21,k,p+'slot')
   box(p+'slot',5,69,21,21,{frame:'',outline:null})
   box(p+'status',1,96,90,19,{outline:'#26180e'})
   box(p+'grade',1,114,90,17,{outline:null,displaySize:12})
   stars(p+'stars',10,133,14,14.5)
   box(p+'pieces',1,130,90,20,{outline:null,displaySize:11})
   art(p+'dot','b-dot-ready',74,-2,18,18)
  }
  box('count_ornament',117,450,178,52);set('owned',{y:489,outline:null})
  set('recruit',{y:30,h:46});box('lantern',25,-7,49,58)
 })
 for(const [i,area] of ['attr','rank','skill','awake'].entries())edit(area,({get,set,box,art,stars,back})=>{
  const base=[302,387,341,322][i],w=[510,416,472,464][i]
  box('full',(412-w)/2,82,w,w*1.5)
  box('bust',35,82,342,365)
  set('base',{h:base});set('paper_edge',{y:base-2})
  art('dusk','b-portrait-shade',0,base-1,412,[365,278,325,345][i])
  set('sheet',{h:base-63})
  back()
  art('job_bg','b-hero-job',128,64,156,26);set('job_icon',{visible:false})
  box('job',138,64,136,26,{displaySize:13})
  if(i!==0)art('medal','b-medal-'+(i===3?'ur':'ssr'),86,66,41,22)
  for(const side of ['prev','next']){
   box(side,side==='prev'?3:360,base+17,49,51,{label:''})
   art(side+'_arrow','b-hero-arrow-'+(side==='prev'?'left':'right'),4,0,40,49,side)
  }
  box('power',126,base-19,160,38)
  art('power_bg','b-power-frame',0,0,160,38)
  box('power_icon',28,5,28,28);box('strength',57,0,82,38,{displaySize:21,align:'center'})
  if(i===3){
   set('veranda',{tint:'#594631'})
   art('aura','b-hero-disc',36,89,340,340)
   for(let j=0;j<5;j++)art('awake_star_'+j,'b-petal-5-5-red',87+j*22,13,22,22,'card')
   box('progress',203,6,109,34)
  }
  if(!i){
   for(let j=0;j<4;j++){
    const k='gear_'+j,p=k+'_'
    box(k,j%2?330:14,j<2?138:236,68,84,{frame:''})
    art(p+'bg','b-gear-'+(j<2?'on':'off'),4,0,60,60,k,p+'icon')
    box(p+'icon',10,6,48,48)
    art(p+'caption','b-gear-caption',-2,62,72,22,k,p+'name')
    box(p+'name',0,62,68,22)
    art(p+'add','b-gear-add',44,39,21,21);art(p+'on','b-gear-check',44,39,21,21)
    set('stat_'+j,{y:53});set('stat_value_'+j,{y:18,displaySize:17})
   }
   art('rarity','b-medal-ur',76,16,49,26)
   box('level',129,10,60,37,{displaySize:17});stars('stars',193,17,23,22)
   set('table_paper',{y:52,h:62});set('line',{y:52})
   set('actions',{y:133,h:47});set('training',{y:184,h:21})
   for(const k of ['main','train'])set(k,{h:47,w:178,displaySize:19})
  }
  if(i===1||i===2){
   const preview=i===1
   for(let j=0;j<5;j++){
    const k='slot_'+j,p=k+'_'
    set(k,{frame:'',w:preview?60:65,h:preview?62:72})
    art(p+'bg','b-spell-normal',2,0,preview?56:59,preview?56:59,k,p+'icon')
    box(p+'icon',10,8,preview?40:43,preview?40:43)
    art(p+'lock','hero-lock',33,32,25,25,k)
    if(preview)stars(p+'stars',9,44,14,14,3)
    else{
     set(k,{x:j===0||j===2?15:333,y:100+Math.floor(j/2)*75})
     art(p+'caption','b-gear-caption',-1,55,65,19,k,p+'state')
     box(p+'state',-1,55,65,19)
     set(p+'mark',{frame:'',fill:''})
    }
   }
  }
  if(i===1){
   stars('stars',52,13,27,27)
   box('progress',194,9,128,34,{displaySize:16})
   set('previews',{y:147,layout:{dir:'row',justify:'center',gap:6}})
   set('costs',{y:212,h:115})
   set('plus',{text:'＋'})
   const glint=art('glint','hero-glow',0,0,26,26,'stars')
   Object.assign(glint,{visible:false,src:'assets/hero-glow.png'})
   for(const k of ['mixed','star'])set(k,{y:38,h:43,displaySize:18})
   set('drill',{y:82,h:30});set('main',{y:238,h:48})
   for(const k of ['own_bg','blend_bg'])set(k,{visible:false})
  }
  if(i===3||i===1){
   set('line',{y:54});set('table_paper',{y:54,h:89})
   for(let j=0;j<3;j++){
    set('stat_'+j,{y:60+25*j})
    set('stat_label_'+j,{x:27,align:'center'})
    set('stat_value_'+j,{x:88,displaySize:17,align:'center'})
    set('next_'+j,{x:211,displaySize:17,align:'center'})
    set('arrow_'+j,{x:181})
   }
  }
  if(i===2){
   box('type',265,14,61,20,{align:'center',fill:'#286157',color:'#fff6db',displaySize:11})
   box('heading',27,6,237,34,{align:'right',displaySize:17})
   box('hint',15,43,350,52,{displaySize:14})
   set('line',{visible:false});set('table_paper',{visible:false})
   set('division',{y:105,fill:'#bc906580'})
   for(let j=0;j<3;j++){
    set('bonus_'+j,{y:115})
    box('bonus_icon_'+j,17,0,16,16)
    box('bonus_effect_'+j,0,0,122,42,{displaySize:13})
   }
  }
  if(i===2||i===3){
   set('main',{w:226,h:46,displaySize:19})
   set('actions',{y:i===2?193:160,h:46})
  }
 })
 edit('tip',({set,box,art})=>{
  box('card',23,226,366,161,{frame:''})
  art('plate','b-states-tip',0,0,366,161,'card','heading')
  box('close',322,6,37,35);box('description',19,42,329,41,{displaySize:13})
  box('gate',19,80,329,18);set('rule',{visible:false});set('divider',{y:101,w:338})
  for(let j=0;j<3;j++){
   box('bonus_'+j,12+114*j,109,112,44)
   box('bonus_icon_'+j,14,0,16,16)
   box('bonus_effect_'+j,0,0,112,42,{align:'center',outline:null,wrap:true,displaySize:13})
  }
  for(const n of [4,5])for(let j=0;j<n;j++)art('arrow_'+n+'_'+j,'b-states-pointer',170+(j-(n-1)/2)*66,157,26,15)
 })
 edit('dialog',({art,set,box})=>{
  set('title',{displaySize:22});set('intro',{displaySize:14});set('note',{displaySize:13})
  art('crest','b-states-crest',73,17,24,24,'box')
  art('track','b-states-bar',0,0,326,10,'content','note')
  art('bar','b-states-fill',1,2,324,6,'track')
  box('ok',75,429,226,46)
  for(let j=0;j<6;j++){
   set('pic_'+j,{fill:'',frame:''})
   art('grade_bg_'+j,'b-item-gold',14,1,68,68,'item_'+j,'pic_'+j)
   art('grade_'+j,'b-quality-'+rarity[j].toLowerCase(),15,2,30,16,'item_'+j,'label_'+j)
  }
 })
 edit('pub',({art,set,back,box})=>{
  back()
  set('head',{h:67});set('back',{y:9});box('title',65,7,176,50)
  set('wallet',{visible:false})
  for(let i=0;i<2;i++){
   box(i?'jade_icon':'ticket_icon',265+68*i,18,26,29)
   box(i?'jade':'tickets',293+68*i,14,49,36)
  }
  set('veranda',{tint:'#b5a18a'})
  box('deal',0,67,412,49,{frame:''})
  art('deal_strip','b-states-offer',0,0,412,49,'deal','deal_title')
  art('deal_chest','gift',10,3,42,42,'deal','deal_title')
  box('deal_title',49,0,88,49,{displaySize:16})
  for(let i=0;i<3;i++){
   box('deal_item_'+i,133+i*59,8,56,34,{fill:''})
   set('deal_bg_'+i,{visible:false})
   box('deal_image_'+i,1,3,27,27)
   box('deal_amount_'+i,25,0,31,34,{outline:null,align:'center'})
  }
  box('deal_pill',320,9,80,31,{fill:'#ffe3ab'})
  box('deal_gem',331,11,26,27)
  box('deal_price',357,8,32,32,{color:'#6d311d',displaySize:18})
  box('deal_done',320,9,80,31,{color:'#6d311d',outline:null})
  box('nameplate',343,153,50,233,{fill:'#edcf96'})
  box('rim',2,2,46,229,{fill:'#2a1b15f0'})
  box('name',5,48,40,118,{displaySize:23})
  box('job',13,167,24,55,{fill:'#ac3922',displaySize:12,outline:null})
  art('crest','b-states-crest',354,165,28,28)
  art('medal','b-medal-ssr',344,165,48,26)
  for(const [j,key] of ['info','box10','box50'].entries()){
   set(key,{y:142+83*j})
   if(j)art(key+'_dot','b-dot-ready',49,-1,18,18)
  }
  set('base',{h:198});set('offer',{h:263})
  box('context_bg',0,0,412,65,{fill:'#2e1d15e8',type:'group'})
  set('context',{y:3});set('free',{y:75})
  for(const k of ['once','ten'])set(k,{y:109,h:47})
  set('terms',{y:164});set('tabs_bg',{y:214,h:49});set('tabs_edge',{y:213})
  art('light','b-hero-disc',36,126,340,340)
  for(let i=0;i<2;i++){
   set('pool_'+i,{y:215,h:48,frame:'',fill:i?'#35271e':'#a33420'});set('pool_title_'+i,{h:48,displaySize:17})
   art('pick_grade_'+i,'b-quality-'+(i?'sr':'ssr'),0,0,25,13,'pick_'+i)
  }
 })
 // All four item surfaces read the grade on the prize itself, including road rewards.
 function reward(n){
  if(/^(ledger_item_\d+|ceremony_(win|reward)_prize_\d+)_rank$/.test(n.id||'')){
   const bag=n.id.startsWith('ledger_')
   Object.assign(n,{type:'image',src:path('b-quality-ur'),x:2,y:2,w:bag?34:30,h:bag?18:16,fit:'stretch',visible:false})
   for(const key of ['text','color','outline','fontSize','mock','align','valign'])delete n[key]
  }
  if(/^road_target_drop\d+_rank$/.test(n.id||'')){
   Object.assign(n,{type:'image',src:path('b-quality-ur'),x:1,y:1,w:23,h:12,fit:'stretch',visible:false})
   for(const key of ['text','color','outline','fontSize','mock','align','valign'])delete n[key]
  }
  if(n.id==='prize_card'&&!n.children.some(v=>v.id==='prize_grade'))
   n.children.push({id:'prize_grade',type:'image',src:path('b-quality-ur'),x:9,y:14,w:32,h:17,visible:false})
  n.children?.forEach(reward)
 }
 for(const k of ['ledger_bag','ceremony_win','ceremony_reward','shared_prize','road_target'])reward(layout.screens[k])
}
