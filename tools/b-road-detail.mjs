// B road boards. Preserve all button owners and the live world projection.
export function apply(layout){
 const src=k=>'assets/'+k+'.webp'
 function panel(area,edit){
  const prefix='road_'+area+'_',root=layout.screens['road_'+area],map=new Map()
  function index(n){if(n.id)map.set(n.id.slice(prefix.length),n);n.children?.forEach(index)}
  index(root)
  function get(id){if(!map.has(id))throw Error(prefix+id);return map.get(id)}
  const set=(id,d)=>Object.assign(get(id),d)
  const box=(id,x,y,w,h,d)=>set(id,{x,y,w,h,...d})
  function art(id,file,x,y,w,h,parent='sheet',before){
   if(!map.has(id)){
    const group=get(parent),n={id:prefix+id,type:'image'}
    group.children??=[]
    group.children.splice(before?group.children.indexOf(get(before)):group.children.length,0,n)
    map.set(id,n)
   }
   const n=box(id,x,y,w,h,{type:'image',src:src(file),fit:'stretch'})
   for(const k of ['frame','fill','outline','tint','opacity','text','fontSize','mock','color','align','valign'])delete n[k]
   return n
  }
  if(['team','house','card','profile'].includes(area)){
   const width=get('sheet').w
   box('header',4,4,width-8,49)
   box(area==='profile'?'name':'title',52,1,width-104,52,{displaySize:21})
   for(const sign of [-1,1])art('floret'+(sign+1),'b-states-crest',width/2-11+sign*69,16,22,22)
  }
  edit({set,box,art,get})
 }
 panel('team',({box,art,set})=>{
  box('grid',17,121,350,322,{layout:{dir:'row',gap:6,wrap:true}})
  for(let i=0;i<3;i++)box('filter'+i,17+i*117,68,117,38,{frame:'',fill:i?'#35271e':'#a33420',displaySize:15})
  for(let j=0;j<5;j++){
   const k='unit'+j,p=k+'_'
   box(k,0,0,83,156,{frame:''})
   art(p+'edge','b-card-ssr',0,0,83,155,k,p+'face')
   art(p+'face','b-road-bust-153',3,9,77,114)
   art(p+'shade','b-card-shade',3,3,77,149)
   art(p+'grade','b-quality-ssr',2,4,36,19,k)
   box(p+'name',0,95,83,20,{displaySize:13,outline:'#301e18'})
   box(p+'level',0,113,83,18,{outline:null})
   box(p+'stars',6,134,71,15)
   for(let i=0;i<5;i++)art(p+'stars'+i,'b-petal-6-0',i*14,0,14,14)
   art(p+'dot','b-dot-ready',66,-1,18,18)
  }
  box('inn',79,461,226,45,{displaySize:18})
 })
 panel('profile',({box,art,set,get})=>{
  art('grade','b-medal-sr',15,66,48,26)
  box('landscape',4,51,322,216)
  box('portrait',50,53,230,230,{fit:'contain'})
  art('shade','b-portrait-shade',4,51,322,216)
  const host=get('sheet'),idx=host.children.indexOf(get('shade'))+1
  if(!host.children.some(n=>n.id==='road_profile_foot'))host.children.splice(idx,0,{id:'road_profile_foot',type:'group',x:3,y:266,w:324,h:297,fill:'#fdf0d6'})
  art('power_band','b-power-frame',85,247,160,38)
  box('power_icon',115,251,29,29);box('power',145,247,76,38,{align:'center',outline:null,displaySize:20})
  for(const side of ['prev','next']){
   set(side,{label:''})
   art(side+'_art','b-hero-arrow-'+(side==='prev'?'left':'right'),3,3,40,49,side)
  }
  box('stats_bg',15,337,300,84)
  box('level',0,-13,286,36,{displaySize:21})
  box('ranks',22,289,286,133)
  box('star',68,0,150,31)
  for(let i=0;i<5;i++)art('star'+i,'b-petal-6-0',30*i,0,30,30)
  art('glint','hero-glow',0,0,25,25,'star').visible=false
  set('glint',{src:'assets/hero-glow.png'})
  box('progress',7,27,128,20,{displaySize:13})
  for(let i=0;i<6;i++)art('pip'+i,'b-road-step-0',136+21*i,32,21,11,'ranks')
  for(let i=0;i<3;i++){
   const y=51+26*i
   for(const k of ['after','rank_label','now','arrow'])set(k+i,{y,h:26,displaySize:k==='rank_label'?13:16,align:'center'})
   set('arrow'+i,{color:'#497d62'})
   set('icon'+i,{visible:false})
   set('caption'+i,{y:43,displaySize:13})
   set('stat'+i,{y:63,displaySize:17})
   box('tab'+i,4+i*107.3,516,107.3,46,{frame:'',fill:i?'#35271e':'#a33420',displaySize:15})
  }
  box('skill_art',54,2,38,38,{frame:''})
  box('technique',98,6,174,30,{displaySize:18,align:'left'})
  box('effect',4,43,278,41,{displaySize:13,align:'center'})
  box('bonus',1,86,284,33,{displaySize:12,align:'center',wrap:true})
  box('go',52,451,226,46,{displaySize:18})
  art('dot','b-dot-ready',264,447,18,18)
 })
 panel('tip',({art,box,set})=>{
  art('backing','b-road-promotion',0,0,318,230);set('lining',{visible:false})
  box('title',8,48,302,37,{displaySize:26,outline:null})
  box('stars',53,66,212,42)
  box('name',10,93,298,27,{outline:null,displaySize:18})
  box('message',12,119,294,43,{outline:null,displaySize:14})
  box('ok',79,169,160,43,{displaySize:18})
 })
 panel('card',({art,set,box,get})=>{
  box('flip',77,54,230,309,{frame:''})
  art('inset','b-road-card',0,0,230,309)
  set('seal',{visible:false})
  box('hint',38,215,158,39,{text:'赤松',displaySize:19})
  box('face',92,63,200,268,{frame:''})
  art('backing','b-road-reveal',0,0,200,268,'face','art')
  box('art',18,20,164,227,{fit:'contain'})
  art('caption','b-portrait-shade',18,16,164,235)
  const host=get('face')
  host.children.sort((a,b)=>Number(a.id.endsWith('_qty'))-Number(b.id.endsWith('_qty')))
  box('qty',15,217,170,30,{displaySize:17,color:'#fff6dd',outline:'#321813'})
  box('drop',13,188,174,30,{displaySize:18})
  art('grade','b-quality-ssr',18,18,41,22,'face')
  art('ticket','hero-slips',91,375,32,32)
 })
 panel('house',({art,set})=>{
  for(const id of ['left','right','host','backing','haze_mask','mist_mask','slip_band'])set(id,{visible:false})
  art('trio','b-road-trio',5,52,374,318,'sheet','foot')
  set('foot',{y:370,h:154,fill:'#fdf0d6'})
  art('dot','b-dot-ready',351,451,18,18)
 })
 panel('deploy',({art,box,set})=>{
  for(let i=0;i<3;i++)set('filter'+i,{frame:'',fill:i?'#35271e':'#a33420',displaySize:15})
  for(let i=0;i<4;i++){
   const k='unit'+i
   art(k+'_step','b-petal-6-0',3,3,17,17,k)
   box(k+'_rank',2,2,32,19,{text:'　{count}',outline:null,displaySize:12})
   art(k+'_check','b-gear-check',65,1,23,23)
   box(k+'_image',3,3,83,96,{fit:'stretch'})
  }
 })
}
