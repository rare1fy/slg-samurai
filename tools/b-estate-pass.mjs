// B estate, education and personal screens. Leave all live IDs and routes intact.
// Run on an in-memory copy of the editor document, never write the layout here.
import {exerciseTitles} from '../src/inspection/profile.ts'
const ink='#362619',muted='#75553d',red='#a6321b',pine='#225a48',cream='#fff1d3',line='#d9c49f',paper='#fff3d9',charcoal='#292620'
const src=k=>'assets/'+k+'.webp'
const rect=(id,x,y,w,h,fill)=>({id,type:'group',x,y,w,h,fill})
const img=(id,x,y,w,h,asset,fit='contain')=>({id,type:'image',x,y,w,h,src:src(asset),fit})
const label=(id,x,y,w,h,text,color=ink,fontSize=15)=>({id,type:'text',x,y,w,h,text,color,fontSize,align:'center',valign:'center'})
const box=(x,y,w,h)=>({x,y,w,h})
function edit(root,prefix){
 const nodes=new Map()
 const index=n=>{if(n.id)nodes.set(n.id,n);n.children?.forEach(index)}
 index(root)
 const get=k=>nodes.get(prefix+k)
 const set=(k,fields)=>{
  const n=get(k)
  if(!n)throw Error('Missing estate node '+prefix+k)
  for(const [a,v] of Object.entries(fields))if(v===null)delete n[a];else n[a]=v
  return n
 }
 const add=(k,n,first=false)=>{
  const p=k?get(k):root
  if(nodes.has(n.id))return
  p.children[first?'unshift':'push'](n)
  index(n)
 }
 const place=(k,x,y,w,h,opts={})=>set(k,{...box(x,y,w,h),...opts})
 const font=(k,size,color=ink,extra={})=>set(k,{fontSize:size,color,outline:null,...extra})
 const action=(k,frame='b_red',size=19)=>font(k,size,frame==='b_gold'?ink:cream,{frame})
 const head=(k,title,width,height=60)=>{
  const full=width===412
  set(k,{frame:null,fill:charcoal,h:height})
  font(title,full?27:24,cream,{align:'center',x:46,y:0,w:width-92,h:height})
  const stem=k.replace(/_head$/,'')
  if(get(stem+'_back'))set(stem+'_back',{h:height})
  if(get(stem+'_arrow'))place(stem+'_arrow',10,(height-32)/2,32,32,{tint:cream})
  add(k,rect(prefix+stem+'_estate_gold',0,height-2,width,1,'#c8a366'))
  for(const side of [-1,1])add(k,label(prefix+stem+'_estate_'+(side<0?'l':'r'),width/2-7+side*(full?64:75),0,14,height,'◆','#e6bc78',9))
 }
 return {get,set,add,place,font,action,head,nodes}
}

function profiles(layout){
 for(const id of ['role','power','pact','tech','avatar','confirm','mail','exercises']){
  const screen=layout.screens['profile_'+id]
  const {add,set,get,place,font,action,head,nodes}=edit(screen,'profile_')
  const panel=id+'_panel'
  const decorate=(key,x,y,w,h,image,fit='contain')=>add(key,img('profile_'+key+'_estate_'+image,x,y,w,h,image,fit),true)
  if(id==='mail'){
   set('mail_bg',{frame:'b_paper',fill:null})
   head('mail_head','mail_title',412,66)
   add('',img('profile_mail_scene',0,66,412,116,'cover-night','cover'))
   place('mail_clip',9,182,394,548)
   set('letters',{layout:{dir:'column',gap:0}})
   for(let i=0;i<25;i++){
    const key='mail_'+i
    set(key,{fill:null,h:76})
    place(key+'_icon',8,16,50,45,{src:src('b-icon-mail')})
    font(key+'_from',16,ink,{x:68,y:8,h:24,text:'奉行所来信'})
    if(!i){
     set(key+'_from',{x:124,w:245})
     add(key,{...label('profile_mail_latest',67,10,48,21,'最新',cream,13),frame:'b_red'})
    }
    font(key+'_body',13,ink,{x:68,y:32,w:307,h:37})
    add(key,rect('profile_'+key+'_divider',9,75,376,1,line))
   }
   font('mail_empty',22,muted,{y:404})
   continue
  }
  set(id+'_shade',{fill:'#211712',opacity:.67})
  set(panel,{frame:null,fill:null})
  add(panel,{...rect('profile_'+id+'_paper',0,0,'fill','fill',undefined),abs:true,frame:'b_paper'},true)
  set(id+'_foot',{fill:null})
  head(id+'_head',id+'_title',370,60)
  for(const n of nodes.values()){
   const k=n.id.slice(8)
   if(k.endsWith('_key'))font(k,15,ink)
   if(k.endsWith('_value'))font(k,15,red)
   if(k.endsWith('_line')&&n.h===1)set(k,{fill:line})
  }
  if(get(id+'_summary')){
   set(id+'_summary',{h:122})
   const banner=id+'_banner'
   place(banner,2,0,366,122,{layout:null,fill:null})
   set(id+'_icon',{visible:false})
   const photo=id==='role'?'cover-town':id==='pact'?'cover-night':'b-quest-battle'
   decorate(banner,0,0,366,122,photo,'cover')
   add(banner,rect('profile_'+id+'_estate_tint',0,0,366,122,'#24140955'),true)
   const list=get(banner).children
   const photoIndex=list.findIndex(n=>n.type==='image'&&n.src===src(photo))
   if(photoIndex>0)list.unshift(...list.splice(photoIndex,1))
   font(id+'_hero',id==='tech'?23:29,cream,{x:24,y:60,w:280,h:49,align:'left',outline:'#321e10'})
   const chip={role:'奉 行',power:'总战力',pact:'同 盟',tech:'同盟科技'}[id]
   add(banner,{...label('profile_'+id+'_estate_tag',23,24,90,28,chip,cream,15),frame:'b_red'})
  }
  if(id==='role'){
   set('role_hero',{mock:{v:'赤松景久'},w:207})
   add('role_banner',img('profile_role_lord',210,-12,159,134,'hero-bust-0'))
   const stats=get('role_panel').children
   const pair=['castle','districts'].map(k=>get(k))
   if(!get('overview')){stats.splice(stats.indexOf(pair[0]),2,{id:'profile_overview',type:'group',...box(0,0,370,80),children:pair})}
   pair.forEach((v,i)=>{
    const k=i?'districts':'castle'
    place(k,184*i,0,184,80)
    place(k+'_key',0,8,184,24,{align:'center',color:muted})
    place(k+'_value',0,32,184,37,{align:'center',fontSize:22})
    place(k+'_line',17,79,150,1)
   })
   for(const [i,k] of ['role_profile','role_look','role_shield'].entries()){
    set(k+'_line',{h:61})
    decorate(k+'_line',17,10,40,40,['b-icon-fan','b-icon-city','hero-armor'][i])
    place(k,0,0,370,61,{frame:null,color:ink,fontSize:19,outline:null,align:'left',pad:[91,0]})
    add(k+'_line',label('profile_'+k+'_next',318,0,40,61,'›',red,31))
    add(k+'_line',rect('profile_'+k+'_rule',18,60,334,1,line))
   }
  }
  if(id==='power'||id==='pact'){
   const power=id==='power'
   const icons=power?['hero-sword','hero-blade','b-icon-city','building-1','b-icon-world','b-icon-hero','building-10','b-icon-alliance']:[170,142,153,138,139].map(i=>'b-quest-portrait-'+i)
   for(const [i,icon] of icons.entries()){
    const k=(power?'power_':'ally_')+i,h=power?46:51
    set(k,{h})
    place(k+'_key',69,0,169,h,{fontSize:16})
    place(k+'_value',230,0,119,h,{fontSize:17})
    set(k+'_line',{y:h-1})
    add(k,img('profile_'+k+'_portrait',18,3,42,h-6,icon))
   }
   if(!power){
    action('pact_tech','b_dark')
    action('pact_visit')
   }
  }
  if(id==='tech'){
   action('donate')
   set('tech_progress',{h:60})
   set('tech_progress_line',{y:59})
   add('tech_progress',{id:'profile_donation',type:'bar',...box(19,40,331,9),value:0,max:3,bg:'#493827',fill:'#efbf63',showValue:false})
  }
  if(id==='avatar'){
   set('story',{h:168})
   decorate('story',2,0,366,119,'cover-night','cover')
   place('portrait',237,-11,132,130,{src:src('hero-bust-0')})
   font('mode',14,cream,{frame:'b_red',...box(16,17,188,26),align:'center'})
   font('quest',21,cream,{...box(17,45,221,68),outline:'#321e10'})
   font('detail',13,muted,{...box(15,119,341,49),align:'center'})
   font('manual_value',14,red,{x:112,w:239})
   for(let i=0;i<3;i++)action('save_'+i,['b_pine','b_dark','b_red'][i],17)
   const icons=['daily','b-icon-fan','b-icon-city','hero-slips','b-icon-food','b-icon-sword','hero-drum','building-10']
   for(const [i,icon] of icons.entries()){
    const k='option_'+i
    if(!get(k+'_row')){
     const group={type:'group',id:'profile_'+k+'_row',...box(0,0,168,40),children:[img('profile_'+k+'_icon',1,6,27,27,icon),get(k),rect('profile_'+k+'_rule',1,39,166,1,line)]}
     get('options').children[i]=group
    }
    place(k,29,0,139,40,{frame:null,outline:null,align:'center',color:ink,fontSize:14})
   }
   set('options',{h:176})
   font('instructions',13,muted)
   action('switch','b_gold',18)
   font('version',12,muted)
  }
  if(id==='confirm'){
   if(!get('confirm_scenery'))get(panel).children.splice(2,0,img('profile_confirm_scenery',0,0,370,113,'cover-night','cover'))
   font('warning',16,red,{h:116})
   font('saved_value',14,red,{x:100,w:251})
   action('cancel','b_dark')
   action('confirm_go','b_red')
  }
  if(id==='exercises'){
   const items=get('replays')
   set('replays',{h:465,layout:null})
   font('replay_intro',14,muted)
   for(const [i,key] of Object.keys(exerciseTitles).entries()){
    const k='ex_'+i
    if(!get(k+'_row')){
     const asset=key==='range'?'b-quest-portrait-170':'b-estate-case-'+key
     if(key!=='range')layout.assets[src(asset)]??={mode:'smooth',density:2}
     items.children[i]={id:'profile_'+k+'_row',type:'group',...box(13+i%3*116,Math.floor(i/3)*116,111,111),frame:'b_dark',children:[
      img('profile_'+k+'_still',2,2,107,107,asset,key==='range'?'contain':'cover'),
      rect('profile_'+k+'_caption',2,81,107,28,'#2d190edd'),get(k)]}
    }
    place(k,0,0,111,111,{frame:null,outline:null,fontSize:14,label:'',color:cream})
    const row=items.children[i]
    if((key==='writ'||key==='report')&&!row.children.some(n=>n.id==='profile_'+k+'_prop')){
     row.children.splice(1,0,img('profile_'+k+'_prop',18,7,75,73,key==='writ'?'b-icon-quest':'daily'))
    }
    if(!row.children.find(n=>n.id==='profile_'+k+'_name'))row.children.splice(2,0,label('profile_'+k+'_name',0,81,111,28,exerciseTitles[key],cream,14))
   }
   action('replay_back','b_dark')
  }
 }
}

function training(layout){
 for(const key of ['gate','drills','clinic']){
  const prefix='training_'+key+'_'
  const {get,set,font,place,action,add,head}=edit(layout.screens['training_'+key],prefix)
  set('mask',{fill:'#1e1512a8'})
  set('panel',{frame:'b_paper'})
  head('head','title',374,60)
  add('head',img(prefix+'crest',327,13,31,31,'crest'))
  if(key==='gate'){
   set('panel',{h:456})
   add('panel',img(prefix+'scenery',17,76,340,170,'hero-veranda','cover'),true)
   place('building',108,88,156,139)
   font('name',22,ink,{y:258})
   font('state',17,muted,{y:299})
   place('go',22,364,330,55)
   action('go')
   continue
  }
  const clinic=key==='clinic'
  place('summary',17,75,340,101,{frame:null})
  add('summary',rect(prefix+'shade',0,0,340,101,'#3b180a78'),true)
  add('summary',img(prefix+'scene',0,0,340,101,clinic?'view-farm':'cover-town','cover'),true)
  if(!clinic)set('shade',{fill:'#791e13bd'})
  place('symbol',3,2,97,98,{src:src(clinic?'herb':'study-2')})
  font('total',22,cream,{x:108,y:19,w:222,align:'left',outline:'#3c1f0f'})
  set('capacity',{x:111,y:67,w:204,bg:'#4c341d',fill:'#f0c36a',fillHi:'#ffe6a2',fillLo:'#c18640'})
  if(clinic){
   set('panel',{h:414})
   set('stock',{y:180})
   set('rule',{y:226,fill:line})
   font('stock_title',15)
   font('herbs',18)
   font('per',15,ink,{y:228})
   font('effect',16,ink,{y:228})
   font('cost',16,muted,{y:276,frame:'b_row'})
   place('go',23,337,328,50)
   action('go')
  }else{
   set('panel',{h:552})
   set('body',{y:182})
   action('clinic','b_pine',16)
   for(const k of ['batch','food_qty','coin_qty'])font(k,k==='batch'?15:13)
   set('food_icon',{src:src('b-icon-food')})
   for(let i=0;i<4;i++){
    const k='lane_'+i
    add(k,img(prefix+k+'_flag',3,7,30,44,'b-study-flag','cover'))
    add(k,label(prefix+k+'_rank',4,8,28,33,['一','二','三','四'][i],cream,14))
    set(k+'_rule',{fill:line})
    font(k+'_label',14,ink,{x:40,y:4,h:27,w:71})
    for(const suffix of ['_time','_status'])font(k+suffix,13,muted,{x:113,y:4,w:117,h:27,align:'right'})
    set(k+'_progress',{x:40,y:34,w:189,h:8,fill:'#e5b656',fillHi:'#fcd781',fillLo:'#ca8739',bg:'#4b3620'})
    place(k+'_go',239,8,97,44)
    action(k+'_go','b_pine',17)
   }
  }
 }
}

function study(layout){
 for(const k of ['guide','tree','info','queue']){
  const doc=layout.screens['study_'+k]
  const {get,set,add,place,font,action,head,nodes}=edit(doc,'study_')
  if(k==='guide'||k==='tree'){
   set(k+'_bg',{fill:null,frame:'b_paper'})
   head(k+'_head',k+'_title',412,66)
   set(k+'_tint',{visible:false})
   set(k+'_scene',{visible:k==='guide'})
   if(k==='guide'){
    place('guide_scene',0,66,412,374)
    place('guide_icon',85,150,242,195,{src:src('building-36')})
    font('guide_title2',22,ink,{y:472})
    font('guide_explain',15,muted,{y:510})
    place('guide_go',24,30,364,48,{ay:'bottom'})
    action('guide_go')
    continue
   }
   set('tree_dock',{fill:'#f1ddba',y:66,ay:null})
   for(const n of nodes.values()){
    const id=n.id.slice(6)
    if(/^branch_\d+$/.test(id))set(id,{y:132})
    if(/^path_\d+_\d+_(on|off)_\d+$/.test(id))set(id,{fill:id.includes('_on_')?red:'#be9c70'})
    if(!/^subject_\d+$/.test(id))continue
    // Keep the existing dependency graph, branching and hits. Use the
    // estate's circular ivory medallion instead of blue inventory squares.
    set(id+'_tile',{frame:null})
    add(id+'_tile',img(n.id+'_disc',7,0,80,80,'seal-ivory'),true)
    place(id+'_art',17,9,60,60)
    place(id+'_band',9,102,76,22,{fill:'#593f29'})
    font(id+'_level',14,cream,{...box(9,102,76,22)})
    font(id+'_name',15,ink,{y:77,h:24})
    set(id+'_focus',{visible:false,frame:null})
    set(id+'_slot',{x:67,y:5,frame:'b_red',outline:null})
    set(id+'_lock',{x:66,y:47})
   }
  }else{
   const p=k==='info'?'info':'popup'
   set(p+'_panel',{frame:null,fill:null})
   add(p+'_panel',{...rect('study_'+p+'_paper',0,0,'fill','fill',undefined),abs:true,frame:'b_paper'},true)
   set(p+'_shade',{fill:'#1e1512'})
   set(p+'_head',{frame:'seal_ink',h:59})
   font(p+'_title',24,cream,{h:59})
   place(p+'_close',330,12,34,34)
   action(p+'_close','b_seal',22)
   if(k==='info'){
    set('info_title',{text:'{v}',mock:{v:'营造术'}})
    set('effect',{h:123})
    add('effect',rect('study_effect_tone',16,12,345,103,'#5223109e'),true)
    add('effect',img('study_effect_back',16,12,345,103,'b-study-landscape','cover'),true)
    set('effect_tile',{frame:null,x:21,y:21})
    place('effect_art',0,0,86,86)
    font('effect_name',21,cream,{y:20,outline:'#412317'})
    font('effect_desc',15,cream,{y:52,outline:'#412317'})
    font('effect_gain',15,'#ffda86',{y:78,outline:'#412317'})
    for(let i=0;i<7;i++){
     const q='cost_'+i
     set(q+'_band',{y:40,h:1,fill:line})
     font(q+'_count',15)
     font(q+'_title',15)
    }
    for(const a of ['duration_value','busy_title','message'])font(a,15,a==='message'?red:muted)
    set('duration',{frame:null})
    add('duration',rect('study_duration_band',17,5,344,35,'#ead5b28c'),true)
    if(!get('needs_title')){
     const card=get('info_panel').children
     card.splice(card.findIndex(n=>n.id==='study_effect')+1,0,label('study_needs_title',0,0,378,37,'◆　研究条件　◆','#8d4527',16))
    }
    set('busy_bar',{fill:'#e5b459',fillHi:'#ffdb81',fillLo:'#c68f48',bg:'#594433'})
    place('commit',22,11,334,48)
    action('commit')
    action('assign','b_pine',17)
    action('collect','b_red',17)
    set('info_tail',{fill:null})
    continue
   }
  }
  for(let i=0;i<2;i++){
   const key=(k==='tree'?'tree':'popup')+'_queue_'+i
   const w=get(key).w
   set(key,{frame:null,fill:i?'#eddab8':'#f6e6c9'})
   set(key+'_port',{x:31,frame:null})
   font(key+'_slot',14,cream,{x:5,y:18,w:22,h:25,frame:'b_red'})
   font(key+'_name',14,ink,{x:86,y:7,w:w-168})
   font(key+'_state',14,red,{x:86,y:30,w:w-172})
   place(key+'_bar',86,36,w-228,8,{bg:'#50361d',fill:'#e8b459',fillHi:'#fddb81',fillLo:'#c68738'})
   font(key+'_time',13,ink,{x:w-145,y:27,w:63,h:25})
   action(key+'_button','b_pine',16)
  }
 }
}

function estates(layout){
 const dir='building_'
 {
  const {get,set,place,font,head,action}=edit(layout.screens.building_catalog,dir)
  set('catalog',{fill:null,frame:'b_paper',ay:null,h:'fill'})
  head('catalog_head','catalog_heading',412,65)
  set('catalog_line',{visible:false})
  place('catalog_pages',0,111,412,605)
  for(let i=0;i<3;i++){
   const k='tab_'+i
   place(k,i*137,65,i===2?138:137,46)
   action(k,i===0?'b_red':'b_dark',16)
   set(k,{label:['城内建造','生产营造','职人名册'][i]})
  }
  for(let i=0;i<9;i++){
   const k='lot_'+i
   set(k,{x:9+133*(i%3),y:9+Math.floor(i/3)*194,h:184,frame:'b_row'})
   set(k+'_paper',{h:180,fill:'#f9eace'})
   set(k+'_art',{y:3,h:102})
   font(k+'_name',16,ink,{y:104,h:25})
   font(k+'_status',13,red,{y:128,h:22,fill:null})
   for(let j=0;j<3;j++){
    set(k+'_cost_'+j,{y:156})
    font(k+'_price_'+j,12,ink,{y:151})
    font(k+'_low_'+j,12,red,{y:151})
   }
  }
  // Include a full overscan row so a partial drag cannot reveal blank cards.
  if(!get('lot_9')){
   const list=get('catalog_pages').children
   for(let i=0;i<3;i++){
    const n=JSON.parse(JSON.stringify(list[i]).replaceAll('building_lot_'+i,'building_lot_'+(i+9)))
    n.y=591
    n.visible=false
    list.push(n)
   }
  }
 }
 {
  const {get,set,add,place,font,head,action}=edit(layout.screens.building_roster,dir)
  set('roster',{w:378})
  set('roster_paper',{fill:null,frame:'b_paper'})
  set('roster_out',{fill:'#231b15'})
  head('roster_head','roster_heading',378)
  set('roster_line',{visible:false})
  set('book_pages',{h:370})
  action('book_local','b_red',16)
  action('book_town','b_dark',16)
  action('book_visit','b_red',17)
  action('book_new','b_dark',17)
  for(let i=0;i<11;i++){
   const k='worker_'+i
   set(k,{y:i*74,h:74})
   set(k+'_back',{h:74,fill:i%2?'#fcf0d9':'#f0e0c1'})
   add(k,img('building_'+k+'_face',14,6,64,61,'hero-bust-5'))
   font(k+'_name',17,ink,{...box(86,4,164,33),align:'left'})
   font(k+'_role',13,muted,{...box(86,36,73,29),align:'left'})
   font(k+'_site',13,muted,{...box(161,36,91,29),align:'left'})
   font(k+'_status',15,pine,{x:247,w:97,h:74})
   font(k+'_arrow',21,'#a97335',{h:74})
  }
 }
}

// The radial, upgrade and service screens already have the correct B assets.
export function apply(layout){
 estates(layout)
 profiles(layout)
 training(layout)
 study(layout)
 // PXUI uses integer font atlas cells. The browser font renderer applies
 // the design's optical sizes without scaling the underlying hit boxes.
 function normalize(node){
  if(node.fontSize&&![12,24,36,48].includes(node.fontSize)){
   node.displaySize=node.fontSize
   node.fontSize=node.fontSize>=20?24:12
  }
  node.children?.forEach(normalize)
 }
 for(const [id,screen] of Object.entries(layout.screens)){
  if(/^(building_(roster|catalog)|study_(guide|tree|info|queue)|training_(drills|clinic|gate)|profile_\w+)$/.test(id))normalize(screen)
 }
 return layout
}
