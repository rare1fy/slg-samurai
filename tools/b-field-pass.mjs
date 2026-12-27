// B references 011,112–147,176–183,219. Patch the generated PXUI trees,
// retaining existing target, input, reward, timer, world and tutorial node IDs.
const ink='#37291f', umber='#765438', paper='#fff1d4', gold='#f5d18a', red='#9c321f', pine='#216044'
const shade='#1e140ed0', night='#2a2019', light={color:paper,outline:null}, dark={color:ink,outline:null}
const pos=(x,y,w,h)=>({x,y,w,h})
const asset=k=>'assets/'+k+'.webp'
const row={dir:'row',align:'center',justify:'center',gap:8},column={dir:'column',align:'center'}
const palette={bg:'#453025',fill:'#dfa442',fillHi:'#f5d992',fillLo:'#cc873a'}
const type=(key,children,frame)=>({type:'group',id:key,children,...frame&&{frame}})
const paint=(name,x,y,w,h,props)=>({type:'image',...pos(x,y,w,h),src:asset(name),fit:'contain',...props})
const box=(x,y,w,h,frame,children=[],props)=>({...type('',children,frame),...pos(x,y,w,h),...props})
const txt=(text,x,y,w,h,color=ink,fontSize=12,props)=>({type:'text',text,...pos(x,y,w,h),fontSize,color,align:'center',valign:'center',...props})
const skin=(frame,more)=>({frame,...(['b_gold','b_ivory','b_row'].includes(frame)?dark:light),...more})
function page(name,root){
 const prefix=name+'_',nodes=new Map()
 function walk(n){if(n.id)nodes.set(n.id,n);n.children?.forEach(walk)}
 walk(root)
 const key=k=>k.startsWith('_')?'field'+k:prefix+k
 function get(k){return typeof k==='string'?nodes.get(key(k)):k}
 function set(k,patch){
  const n=get(k)
  if(n)Object.assign(n,patch)
  return n
 }
 function insert(parent,id,spec,before){
  const target=get(parent),children=target.children
  if(get(id))return get(id)
  const added={...spec,id:key(id)}
  const i=before?children.indexOf(get(before)):-1
  if(i<0)children.push(added);else children.splice(i,0,added)
  walk(added)
  return added
 }
 function move(parent,...ids){
  const target=get(parent)
  const group=ids.map(get).filter(Boolean)
  for(const n of [root,...nodes.values()]){
   if(n.children?.some(c=>group.includes(c)))n.children=n.children.filter(c=>!group.includes(c))
  }
  target.children.push(...group)
 }
 function under(parent,id,spec){return insert(parent,id,spec,get(parent).children[0])}
 function strip(parent,id,name,x,y,w,h,before,tint='#ffffff'){
  return insert(parent,id,paint(name,x,y,w,h,{fit:'stretch',tint}),before)
 }
 for(const n of nodes.values()){
  if(n.type==='text'&&['#203950','#162e47','#173048','#234d70'].includes(n.color))n.color=ink
  if(n.type==='button')n.outline=null
  if(n.type==='bar'&&!name.startsWith('road_')&&!name.startsWith('ceremony_'))Object.assign(n,palette)
 }
 return {root,get,set,insert,under,move,strip,nodes}
}
function city(name,{root,get,set,insert,under,move,strip}){
 const modal=get('sheet')
 set('mask',{fill:shade})
 set('header',{w:376,h:58,frame:'b_ink'})
 set('title',{...pos(52,0,272,58),...light,align:'center'})
 set('back',{w:54,h:58})
 set('arrow',{...pos(16,16,24,25),tint:paper})
 if(name==='duty'){
  get('header').children=get('header').children.filter(n=>n.id!=='world_duty_seal')
  set('crest',{x:334,y:16})
  set('landscape',{src:asset('b-study-landscape'),y:-50,h:202})
  set('wash',{opacity:.65})
  return
 }
 insert('header','seal',paint('crest',334,16,26,26))
 set(modal,{x:18,w:376,frame:'b_paper',layout:{...column,gap:8}})
 set('space',{h:10})
 function landscape(group,tint='#ffffff'){
  if(get(group+'_art_bg')){
   set(group+'_art_wash',{y:-64,h:221,opacity:.44})
   return
  }
  set(group,{clip:true,h:105,frame:''})
  const first=get(group).children[0]
  strip(group,group+'_art_bg','b-study-landscape',0,-39,336,202,first,tint)
  insert(group,group+'_art_wash',paint('b-study-caption',0,-64,336,221,{fit:'stretch',opacity:.44}),first)
  insert(group,group+'_wash',box(0,0,336,105,'',[],{fill:'#25160865'}),first)
 }
 function pair(a,b,width=163,size=24){
  const buttons=insert(modal,'actions',box(0,0,336,49,'',[],{layout:row}),'space')
  set(a,{...skin('b_pine'),w:width,h:48,fontSize:size})
  set(b,{...skin('b_red'),w:width,h:48,fontSize:size})
  if(!buttons.children.length)move(buttons,a,b)
 }
 if(name==='search'){
  for(let i=0;i<4;i++){
   const k='site_'+i
   set(k,{h:82,frame:i?'b_row':'b_red'})
   set(k+'_art',{...pos(9,9,65,64),src:asset(['study-1','b-icon-wood','herb','study-4'][i])})
   set(k+'_name',{x:89,y:13})
   set(k+'_state',{x:90,y:47})
   set(k+'_check',{y:13,color:gold,fontSize:24})
   insert(k,k+'_arrow',txt('›',296,14,24,52,umber,24,{visible:i!==0}))
  }
  pair('manage','inspect')
 }else if(name==='order'){
  insert(modal,'route',box(0,0,336,105),'order_0')
  landscape('route')
  insert('route','origin',paint('study-4',8,20,72,66))
  insert('route','route_band',box(81,50,176,3,'',[],{fill:'#f9da92'}))
  insert('route','route_crest',paint('siege',136,14,64,65))
  insert('route','destination',paint('study-1',260,18,66,66))
  pair('manage','follow')
 }else if(name==='teams'||name==='dispatch'){
  if(name==='teams'&&!get('summary')){
   insert(modal,'summary',box(0,0,336,105),'teams')
   insert('summary','icon',paint('horse',9,8,89,89))
   insert('summary','label',txt('{v}',112,13,212,38,paper,24,{mock:{v:'二番队'},align:'left'}))
   insert('summary','description',txt('{v}',113,49,211,41,paper,12,{mock:{v:'鱼鳞阵　节省体力'},align:'left'}))
   insert(modal,'orders',txt('◆　行军队列　◆',0,0,336,30,umber),'space')
   move(modal,'order_0','order_1','order_2','order_3','search','space')
  }
  for(let i=0;i<4;i++){
   const k='team_'+i,active=get(k).frame==='gold'||get(k).frame==='b_red'
   set(k,{frame:active?'b_red':'b_row'})
   for(const part of ['_name','_state'])set(k+part,active?light:dark)
  }
  set('search',{...skin('b_red'),w:326})
  set('send',{...skin('b_red'),w:326})
  set('add',{...skin('b_row'),color:pine})
  set('other',{color:umber})
  set('force_val',{color:red,fontSize:24})
  set('tactic',{x:65,w:155})
  set('effect',{x:65,w:155})
  insert('formation','insignia',paint('hero-armor',4,4,54,51))
  if(name==='dispatch')insert('energy','bottle',paint('potion',238,3,22,22))
 }else if(name==='archive'){
  pair('wanted','search',162,12)
  set('note',{w:336,h:54,fill:'#f0dfbf',pad:[7,9]})
  for(const id of [171,133,166,126,156]){
   set('record_'+id+'_art',{fill:'#644131'})
   set('record_'+id+'_place',{color:umber})
   set('record_'+id+'_state',{align:'center',frame:'b_ivory'})
  }
 }else if(name==='campaign')set('open',{...skin('b_red'),w:326})
 if(get('summary')){
  landscape('summary',name==='dispatch'?'#f3a18d':'#ffffff')
  set('icon',{...pos(5,9,93,86)})
  set('label',{...pos(107,14,222,34),...light,outline:night})
  set('description',{...pos(108,47,218,49),...light,outline:night,wrap:true})
 }
 for(let i=0;i<4;i++){
  const k='order_'+i
  set(k+'_bar',{...palette,h:8})
  set(k+'_time',{color:red})
 }
}

function field(name,{root,get,set,insert,under,strip}){
 set('bg',{fill:'#fcf0d6'})
 set('head',{h:62,frame:'b_ink'})
 set('back',{h:62})
 set('arrow',{...pos(13,16,29,30)})
 const energy=!!get('bag')
 set('heading',{...pos(energy?51:55,0,energy?214:302,62),...light,align:'center'})
 if(!energy)under('head','title_lining',paint('b-heading',41,17,330,30,{fit:'stretch'}))
 if(energy){
  set('bag',{frame:'',y:13})
  under('bag','stock',paint('b-energy',0,0,130,37,{fit:'stretch'}))
  set('energy',{outline:null})
 }
 if(get('tabs')){
  set('tabs',{y:62,h:46,fill:night})
  for(let i=0;i<2;i++){
   const active=+(name==='history'||name==='treasure')===i
   set('tab_'+i,{...pos(i*206,0,206,46),fill:null,frame:active?'b_red':'b_dark'})
   set('label_'+i,{...light,w:206,h:46})
   set('count_'+i,{x:164,y:2})
  }
 }
 set('go',{...skin('b_red'),x:23,w:366})
 set('next',skin('b_dark'));set('prev',skin('b_dark'))
 if(name==='trade'){
  set('_road',{src:asset('b-study-landscape'),...pos(0,108,412,239)})
  strip(root,'wash','b-study-caption',0,194,412,153,'_wagon')
  set('_journey',{...pos(60,119,292,40),frame:'b_dark'})
  set('_journey_name',{x:43})
  insert('_journey','origin',paint('building-5',15,2,36,36))
  insert('_journey','market',paint('building-15',238,2,36,36))
  set('_wagon',{...pos(112,148,188,166)})
  set('_cart_bar',{y:310,h:22})
  set('_cart_state',{y:308})
  insert(root,'manifest_bg',box(15,361,382,55,'b_dark'),'_manifest')
  set('_manifest',{x:30,y:358,color:paper})
  set('_minus',{...skin('b_gold'),x:236,y:366})
  set('_plus',{...skin('b_gold'),x:341,y:366})
  set('_units',{color:paper,y:366,x:276})
  set('_rule_0',{visible:false})
  for(const k of ['_wallet_item','_jade'])set(k+'_0_icon',{src:asset('b-icon-gem'),...pos(-9,-7,42,42)})
  for(let i=0;i<2;i++){
   const k='_cargo_'+i
   set(k+'_icon',{...pos(-12,-12,52,52),src:asset(i?'b-icon-wood':'b-icon-food'),frame:i?'item_blue':'item_green'})
   set(k+'_amount',{x:44,w:74})
  }
 }else if(name==='history'){
  for(let i=0;i<5;i++){
   const k='_record_'+i
   set(k,{y:119+i*94,h:89})
   set(k+'_state',{frame:'b_ivory',color:pine})
   set(k+'_cost',{y:30,x:46,color:umber})
   insert(k,'jade_'+i,paint('b-icon-gem',14,26,27,27))
  }
 }else if(name==='secret'||name==='treasure'){
  set('scene',{src:asset('b-study-landscape'),y:108,h:127})
  set('shade',{y:108,fill:'#2d1c12',opacity:.49})
  strip(root,'band','b-power',0,108,275,127,'leader')
  if(!get('headshot')){
   const clip=insert(root,'headshot',box(226,108,178,127,'',[],{clip:true}),'leader')
   clip.children.push(get('leader'))
   root.children=root.children.filter(n=>n!==get('leader'))
  }
  set('leader',{...pos(0,0,170,208),src:asset('agent-132')})
  set('title',{y:122,outline:null})
  set('progress',{y:164,outline:null})
  set('bar',{y:201})
  for(let i=0;i<4;i++){
   const k='row_'+i
   set(k,{...pos(11,245+101*i,390,95),frame:'b_row'})
   set(k+'_medal',{x:7,y:15,w:65,h:65,frame:''})
   set(k+'_medal_art',{...pos(0,0,65,65)})
   set(k+'_title',{x:77,y:7,color:ink})
   set(k+'_state',{x:78,y:36})
   set(k+'_pay',{x:78})
   set(k+'_open',{...skin(i?'b_gold':'b_pine'),x:286,w:93})
   set(k+'_done',{x:289,w:88,frame:'b_ivory',color:red})
   set(k+'_line',{visible:false})
  }
 }else if(name==='brief'){
  strip(root,'scene','b-study-landscape',0,62,412,239,'medal')
  strip(root,'wash','b-study-caption',0,114,412,187,'medal')
  set('medal',{...pos(123,64,166,147),frame:''})
  set('medal_art',{...pos(0,0,166,147)})
  set('title',{y:207,...light})
  set('bar',{y:254});set('summary',{y:252,...light,outline:night})
  for(const [k,y] of [['_staff_band',309],['_pay_band',473]]){
   set(k,{...pos(29,y,354,34),fill:''})
   strip(root,k+'_rules','b-heading',46,y+2,320,30,k)
  }
  set('staff',{y:307,color:umber})
  set('_staff',{y:345,h:122})
  set('_pay_title',{y:471,color:umber})
  set('pay',{y:529,x:74})
  for(let i=0;i<3;i++){
   const k='pay_'+i
   set(k,{h:86})
   set(k+'_icon',{...pos(13,0,64,64),frame:['item_gold','item_blue','item_green'][i]})
   set(k+'_amount',{...pos(0,66,92,22),align:'center'})
  }
  for(let i=0;i<5;i++){
   const k='_agent_'+i
   set(k,{frame:'b_dark',h:118})
   set(k+'_name',{y:88})
   set(k+'_face',{h:89})
   set(k+'_mark',{...pos(-3,-3,82,124),frame:'thin'})
   insert(k+'_mark','selected_'+i,paint('b-seal',53,-2,30,30))
   insert(k+'_mark','check_'+i,txt('✓',53,-2,30,30,paper,24))
  }
 }else if(name==='locked'){
  set('scene',{...pos(0,62,412,391),src:asset('b-study-landscape')})
  set('_tower',{...pos(53,91,306,308)})
  set(insert(root,'wash',paint('b-study-caption',0,287,412,166,{fit:'stretch'}),'title'),{opacity:.46})
  insert(root,'lock',paint('hero-lock',176,264,60,65),'title')
  set('title',{y:487,color:umber})
  set('hint',{y:535,color:ink})
 }else if(name==='radar'){
  set('level',{y:62,x:45,color:ink})
  set('held',{y:62,color:ink})
  insert(root,'tower_icon',paint('radar',13,65,30,32),'level')
  const map=set('_map',{y:104,fill:'#c7bf91',frame:'b_ink',clip:true})
  // Retain the real travel waypoints. Remove the schematic radar-grid layer.
  map.children=map.children.filter(n=>!/^field_(ring_|horizontal|vertical|radar_(farm|castle|post)$)/.test(n.id))
  if(!get('map_background')){
   const first=map.children[0]
   strip(map,'map_background','b-study-landscape',-75,-12,598,405,first,'#d7dfa3')
   insert(map,'map_haze',box(0,0,372,372,'',[],{fill:'#a8af683d'}),first)
  }
  insert(map,'map_relief',paint('b-icon-world',-98,-64,555,532,{fit:'stretch',opacity:.68,tint:'#accda9'}),'map_haze')
  set('map_haze',{fill:'#a8af683d'})
  for(const n of map.children)if(n.id.startsWith('field_route_'))Object.assign(n,{fill:'#fff4bd',w:4,h:4})
  for(const k of ['rice','bamboo','port','fort','home']){
   const id='_pin_'+k
   set(id+'_medal',{frame:k==='rice'?'item_gold':'b_row'})
   set(id+'_label',{x:-7,w:94,fill:'#312316f0',outline:null})
  }
  set('target',{...pos(13,484,386,78),frame:'b_row'})
  set('_target',{x:5,frame:''})
  set('_target_art',{...pos(0,0,58,58)})
  set('_target_name',{x:69,w:208,color:ink})
  set('_target_status',{x:69,w:208})
  set('_target_action',{...skin('b_gold'),x:279})
  set('actions',{h:72,y:570})
  for(const [id,key] of [['_battle','b-icon-sword'],['_treasures','chest'],['_archive','wanted']]){
   const n=set(id,{frame:'',h:72,color:ink,pad:[45,0,0,0],label:'{v}'})
   // Keep the icon within the live button so hidden actions take it with them.
   n.children??=[]
   insert(n,id+'_art',paint(key,37,0,46,46))
  }
 }
}

function road(name,{root,get,set,insert,under,strip}){
 set('veil',{fill:shade})
 const sheet=get('sheet')
 if(['house','card','team','profile'].includes(name)){
  const profile=name==='profile',w=sheet.w
  set(sheet,{frame:'b_paper'})
  set('back',{...skin('b_seal'),...pos(w-45,8,36,36),fontSize:24})
  const heading=profile?'name':'title'
  if(!get(heading))insert(sheet,heading,txt('赤松酒屋',0,0,w,51,paper,24),'back')
  const head=set(heading,{...pos(52,0,w-104,52),align:'center',...light})
  const before=head
  insert(sheet,'header',box(4,4,w-8,45,'b_ink'),before)
  for(const x of [w/2-83,w/2+61])insert(sheet,'crest'+x,paint('crest',x,15,22,22),before)
 }
 if(name==='house'||name==='card'){
  set('scene',{...pos(5,49,374,321),src:asset('inn-room')})
  set('halo',{...pos(7,49,370,316),opacity:.38})
  set('team',{...skin('b_pine'),x:19,y:name==='card'?42:456})
  set('draw',{...skin('b_red'),x:200,y:name==='card'?42:456})
  if(name==='house'){
   set('warm',{...pos(5,49,374,321),fill:'#351e1280'})
   set('left',{...pos(5,92,237,264)})
   set('right',{...pos(150,84,229,274)})
   for(const k of ['haze_mask','backing','foot','title_band','slip_band'])set(k,{visible:false})
   set('host',{...pos(56,125,271,245)})
   set('mist_mask',{...pos(5,277,374,93)})
   set('mist',{tint:'#2f170d'})
   set('jade',{...pos(11,14,20,21),src:asset('b-icon-gem')})
   set('owned',{...pos(30,12,57,25),fill:null})
   set('slips',{...pos(120,377,34,34)})
   set('tickets',{...pos(157,376,115,35),...dark,fontSize:12,text:'招募券　{value}'})
   set('countdown',{...pos(11,410,362,33),color:red,outline:null})
   set('dot',{...pos(352,454,15,15)})
  }else{
   set('shade',{...pos(5,49,374,321),fill:'#21110b5c'})
   set('flip',{...pos(115,81,154,237),frame:'item_gold'})
   set('inset',{...pos(4,4,146,229),fill:'#85291b'})
   set('seal',{...pos(36,65,82,82),src:asset('crest'),tint:'#ffda95'})
   set('hint',{...pos(0,177,154,44),...light,fontSize:24,text:'名帖'})
   set('face',{...pos(115,81,154,237)})
   set('art',{...pos(4,4,146,163)})
   set('qty',{...pos(4,135,145,30),fontSize:24,outline:night})
   set('caption',{...pos(5,170,144,61),fill:night})
   set('drop',{...pos(5,170,144,61)})
   if(!get('remaining')){
    const ticket=get('tickets')
    get('actions').children=get('actions').children.filter(n=>n!==ticket)
    sheet.children.push(ticket)
    const ask=insert(sheet,'flip_note',{type:'button'})
    delete ask.text
    set(ask,{type:'button',...pos(84,456,216,54),fontSize:24,label:'轻触翻牌',...skin('b_red')})
    insert(sheet,'remaining',txt('{value}',0,411,384,30,red,12,{mock:{value:'下次免费　09:59:00'}}))
   }
   set('tickets',{...dark,y:377})
   set('actions',{y:414,h:103})
  }
 }else if(name==='team'){
  set('base',{fill:'#fff1d4',y:114,h:331})
  set('grid',{y:124})
  for(let i=0;i<3;i++)set('filter'+i,{y:62,...skin(i?'b_dark':'b_red')})
  for(let i=0;i<5;i++){
   const k='unit'+i
   set(k,{h:151})
   set(k+'_face',{...pos(2,3,79,105)})
   set(k+'_shade',{...pos(2,52,79,97),tint:'#201611'})
   set(k+'_name',{y:91})
   set(k+'_level',{y:110})
   set(k+'_stars',{y:130})
  }
  set('inn',{...skin('b_red'),x:72,w:240})
 }else if(name==='profile'){
  // Keep the same upgrade/hold and tutorial anchors as the original sheet.
  set('base',{...pos(4,48,322,220),fill:'#e7c398'})
  strip(sheet,'landscape','b-study-landscape',4,48,322,220,'halo')
  set('halo',{y:48,h:220,opacity:.34})
  set('portrait',{...pos(15,51,300,215)})
  set('shade',{y:152,h:116,tint:'#311d10'})
  set('grade',{...pos(11,59,56,32),...skin('b_gold')})
  set('class',{...pos(280,57,36,36)})
  set('prev',{y:143,outline:night})
  set('next',{y:143,outline:night})
  set('power_band',{...pos(74,249,182,39),src:asset('b-dark'),tint:'#ffffff'})
  set('power_icon',{y:254,src:asset('b-icon-sword')})
  set('power',{y:249,color:gold})
  set('stats_bg',{fill:'#f6e6c6',y:300,h:119})
  set('level',{color:red,outline:null})
  for(let i=0;i<3;i++){
   set('icon'+i,{visible:false})
   set('caption'+i,{y:43,color:umber,outline:null})
   set('stat'+i,{y:64,...dark})
   set('rank_label'+i,dark);set('now'+i,dark)
   set('arrow'+i,{color:red,outline:null})
   set('after'+i,{color:pine,outline:null})
   set('tab'+i,skin(i?'b_dark':'b_red'))
  }
  for(const k of ['progress','effect','guide'])set(k,dark)
  set('technique',{color:red,outline:null})
  set('bonus',{color:pine,outline:null})
  set('go',skin('b_red'))
 }else if(name==='tip'){
  set(sheet,{frame:'b_ink'})
  under(sheet,'lining',box(-3,-3,324,233,'',[],{fill:'#e2b074'}))
  insert(sheet,'backing',box(0,0,318,227,'b_ink'),'crown')
  strip(sheet,'stars','b-heading',18,53,282,31,'crest')
  set('message',{color:paper})
  set('ok',skin('b_red'))
 }else if(name==='deploy'){
  set('title_band',{h:54,frame:'b_ink'})
  set('title',{x:56,w:268,h:54,align:'center',outline:null})
  set('exit',{y:4})
  set('train',{y:8,frame:''})
  set('dot',{y:8})
  set('buff',{x:10,y:62,w:174})
  set('enemy',{x:228,y:62,w:174})
  set('ally_band',{...pos(12,1,170,42),fill:'#173f35e8'})
  set('foe_band',{...pos(-11,1,169,42),fill:'#772319e8'})
  set('ally_icon',{...pos(48,10,24,24),src:asset('b-icon-sword'),tint:'#fff3ce'})
  set('enemy_icon',{...pos(101,10,24,24),src:asset('b-icon-sword'),tint:'#fff3ce'})
  set('blue',{...pos(72,0,76,44),fontSize:24})
  set('red',{...pos(20,0,79,44),fontSize:24})
  set('foe',{x:132})
  set('more',{x:149})
  set('flag',{...pos(182,60,48,48)})
  set('flag_cloth',{...pos(0,0,48,48),frame:'b_ink'})
  set('stage',{...pos(0,0,48,48),fontSize:24})
  set('foot',{fill:'#f8ebcd'})
  set('panel',{h:300,frame:'b_paper'})
  set('filter_band',{fill:night})
  for(let i=0;i<3;i++){
   set('filter'+i,skin(i?'b_dark':'b_red'))
   set('tier'+i,{frame:'b_row',fill:null})
   set('kind'+i,{color:red,outline:null})
   set('req'+i,dark)
   set('bonus'+i,dark)
  }
  set('summary',{frame:'b_paper'})
  set('heading',{...pos(3,3,338,39),frame:'b_ink',...light})
  set('clear',{fill:shade})
  set('cards',{x:12,y:71,w:388,h:106,layout:{...row,gap:8}})
  for(let i=0;i<4;i++){
   const k='unit'+i
   set(k,{w:89,h:102})
   set(k+'_image',{w:85,h:96})
   set(k+'_shade',{w:85,h:98,fill:'#3f291429'})
   set(k+'_fade',{...pos(2,39,85,61),tint:'#23180e'})
   set(k+'_class',{...pos(7,73,22,22)})
   set(k+'_level',{...pos(28,74,55,21)})
   set(k+'_check',{...pos(60,1,27,25),color:paper,frame:'b_pine',outline:null,fontSize:12})
   set(k+'_rank',{...pos(1,1,43,21),fill:night,outline:null})
  }
  set('tip',{y:187})
  set('auto',{...pos(14,235,182,54),...skin('b_pine')})
  set('start',{...pos(212,235,185,54),...skin('b_red')})
 }else if(name==='action'){
  set('time',{x:12,y:12})
  set('time_band',{src:asset('b-dark'),tint:'#ffffff'})
  set('speed',{...pos(252,10,67,42),ay:'top',...skin('b_dark')})
  set('skip',{...pos(327,10,74,42),ay:'top',...skin('b_dark')})
  set('row',{y:10,h:124,layout:{dir:'row',gap:6,justify:'center'}})
  for(let i=0;i<5;i++){
   const k='slot'+i
   set(k,{w:74,h:124})
   set(k+'_timer',{...pos(1,0,72,25),frame:'b_dark',color:gold,outline:null})
   set(k+'_body',{...pos(0,24,74,100)})
   set(k+'_frame',{w:74,h:84})
   set(k+'_face',{...pos(2,2,70,81)})
   set(k+'_shade',{...pos(2,37,70,46),tint:'#29160e'})
   set(k+'_level',{...pos(0,59,74,21)})
   set(k+'_track',{...pos(0,85,74,10),fill:night})
   set(k+'_hp',{...pos(1,86,72,8)})
  }
 }else if(name==='target'){
  // The existing encounter card already has the B prize grid, dynamic height,
  // anchored pointer and world projection. Preserve its size and hit targets.
  set('weapon',{src:asset('b-icon-sword')})
  set('head',{frame:'b_ink'})
  set('go',skin('b_red'))
 }
}

function ceremony(name,{root,get,set,insert,move,strip}){
 // Center the entire receipt, including the crest and live footer. Empty rows
 // collapse, so a two-item delivery and a ten-item battle report share a shell.
 function fixContinue(){
  // Opening a tooltip and the initial input lock both hide the continue hint.
  // Keep its line reserved so the underlying prize targets do not shift.
  if(name==='win'&&!get('next_dock')){
   const slot=insert('receipt','next_dock',box(0,0,332,46),'next')
   move(slot,'next')
  }
 }
 if(get('receipt')){
  if(!get('ray_mask')){
   const mask=insert('crest','ray_mask',box(0,-188,412,296,'',[],{clip:true}),'emblem')
   move(mask,'glow','rays')
   set('glow',{y:151});set('rays',{y:61})
  }
  fixContinue()
  return
 }
 const battle=name==='win'||name==='loss',loss=name==='loss',hire=name==='hire'
 set('backdrop',{fill:'#1d120cca'})
 set('shadow',{tint:'#241408',opacity:.42})
 const stack=insert(root,'receipt',box(0,0,412,'hug','',[],{ay:'center',layout:column}))
 const panel=insert(stack,'paper',box(0,0,386,'hug','b_paper',[],{layout:{...column,gap:5}}))
 insert(panel,'top_gap',box(0,0,370,29))
 set('crest',{...pos(0,-108,412,142),abs:true})
 const mask=insert('crest','ray_mask',box(0,-188,412,296,'',[],{clip:true}),'emblem')
 move(mask,'glow','rays')
 set('glow',{...pos(58,151,296,186),opacity:.54})
 set('rays',{...pos(-2,61,416,416),opacity:.54,tint:'#ffd99d'})
 set('emblem',{...pos(113,0,186,103)})
 set('ribbon',{...pos(83,87,246,49),src:asset(loss?'b-dark':'b-red'),tint:'#ffffff'})
 set('title',{...pos(84,87,244,49),...light,fontSize:24})
 for(const id of ['rim_top','rim_bottom','mark_left','mark_right','spark_0','spark_1','spark_2','spark_3','spark_4'])set(id,{visible:false})
 if(battle){
  set('mission',{...dark,fontSize:12,h:39,w:345})
  move(panel,'mission')
  const tabs=insert(panel,'categories',box(0,0,354,44,'b_dark',[],{layout:{...row,gap:0}}))
  move(tabs,'prizes','stats','taken')
  for(const k of ['prizes','stats','taken'])set(k,{w:118,h:44,...skin(k==='prizes'?'b_red':'b_dark')})
  set('tabs_edge',{visible:false})
  insert(panel,'gap',box(0,0,354,4))
  set('scores',{h:278})
  for(let i=0;i<6;i++){
   set('name_'+i,dark);set('points_'+i,{color:red,outline:null})
   set('bar_'+i,{...palette,h:9,bg:'#e8d3aa'})
   set('taken_bar_'+i,{fill:'#6c93ab',fillHi:'#8eafbf',fillLo:'#507584',bg:'#e8d3aa',h:9})
  }
 }
 if(get('prizes_grid')){
  const win=name==='win',cell=win?68:82,side=cell-6
  set('prizes_grid',{w:359,h:win?95:109,layout:{dir:'row',wrap:true,gap:4,justify:'center'}})
  for(let i=0;i<(win?10:6);i++){
   const k='prize_'+i
   set(k,{w:cell,h:cell+26})
   set(k+'_frame',{...pos(3,0,side,side)})
   set(k+'_icon',{...pos(3,3,side-6,side-6)})
   set(k+'_rank',{x:3,w:side-6})
   set(k+'_qty',{x:1,w:side-4,y:side-18})
   set(k+'_mark',{y:side-18})
   set(k+'_label',{...pos(0,side+3,cell,28),...dark})
  }
  if(!win)insert(panel,'gap',box(0,0,354,10))
  move(panel,'prizes_grid','note')
  set('note',{color:red,outline:null})
 }
 if(loss){
  move(panel,'options','xp','story')
  for(const k of ['tavern','improve'])set(k,{frame:'b_row',h:84,w:350})
  set('options',{w:350,h:'hug'})
  set('tavern_band',{visible:false})
  set('host',{...pos(7,7,69,69),src:asset('siege')})
  set('teacher',{...pos(7,7,69,69)})
  for(const k of ['recruit_title','train_title','prompt','story','xp'])set(k,dark)
  set('recruit',{x:243,...skin('b_gold')})
  set('train',{x:243,...skin('b_gold')})
  set('confirm',skin('b_dark'));set('retry',skin('b_gold'))
 }
 if(battle)move(panel,'scores')
 if(name==='built'){
  move(panel,'subtitle','peace','rows')
  set('rows',{h:'hug'})
  set('peace',dark);set('subtitle',dark)
  for(let i=0;i<4;i++){
   set('row_'+i,{fill:i%2?'#fff0d6':'#f5e4c4',h:44})
   for(const k of ['label_','new_','arrow_','old_'])set(k+i,{h:43,outline:null})
  }
 }
 if(hire){
  set('contract_title',{...pos(0,0,296,50),ay:'top',...skin('b_red'),fontSize:24})
  set('contract',{...pos(0,0,334,318),ay:'top',frame:'b_paper'})
  set('contract_portrait',{x:54})
  set('contract_paper',{x:6,w:322})
  for(const k of ['contract_name','contract_job','contract_bonus'])set(k,{x:7,w:320,outline:null})
  set('staff',{w:370,h:193,layout:{...row,gap:3}})
  move(panel,'contract_title','contract','staff')
  for(let i=0;i<4;i++)set('worker_name_'+i,{...dark,fill:'#fff1d4'})
 }
 insert(panel,'bottom_gap',box(0,0,354,11))
 insert(stack,'action_gap',box(0,0,354,22))
 for(const k of ['footer','actions','claim','next'])set(k,{x:0,y:0,ay:'top'})
 set('next',{...light,fontSize:12,h:46})
 set('actions',{w:382,h:110})
 for(let i=0;i<4;i++)set('go_'+i,skin(i?'b_dark':'b_red'))
 move(stack,'footer','next','actions','claim','crest')
 fixContinue()
 // The crest extends above the paper. Its visual center moves with the content.
 stack.y=36
}
export function apply(layout){
 for(const [id,screen] of Object.entries(layout.screens)){
  const [section,name]=id.split('_')
  const pass=({world:city,field,road,ceremony})[section]
  if(pass)pass(name,page(id,screen))
 }
 return layout
}
