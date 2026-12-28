// Edo riding festival. Scroll the three paintings inside the paper frame.
import {screens as chase} from './chase.mjs'
const ink='#192e41',paper='#f5e9ce',cream='#fff9ec',gold='#ffdb80'
const large={fontSize:24},white={...large,outline:'#112337'},left={align:'left'}
const node=(id,type,x,y,w,h,props)=>({id:'fair_'+id,type,x,y,w,h,...props})
const box=(id,x,y,w,h,children=[],props)=>node(id,'group',x,y,w,h,{children,...props})
const pic=(id,key,x,y,w,h=w)=>node(id,'image',x,y,w,h,{src:'assets/'+key+'.webp',fit:'contain'})
const txt=(id,text,x,y,w,h,color=ink,props)=>node(id,'text',x,y,w,h,{text,color,fontSize:12,align:'center',valign:'center',...props})
const val=(id,v,x,y,w,h,color=ink,props)=>txt(id,'{v}',x,y,w,h,color,{mock:{v},...props})
const btn=(id,label,x,y,w,h,frame='nav',props)=>node(id,'button',x,y,w,h,{label,frame,color:cream,fontSize:12,outline:ink,...props})
const panel=(id,title,h,items,close=true)=>({
 visible:false,z:86,attach:'column',children:[
  box(id+'_shade',0,0,'fill','fill',[],{fill:'#07172c',pe:true,opacity:.65}),
  box(id+'_panel',0,0,388,h,[
   box(id+'_head',0,0,388,51,[
    val(id+'_title',title,16,1,310,48,cream,{...white,...left}),
    ...close?[btn(id+'_back','×',336,1,50,48,'',white)]:[]
   ],{frame:'header'}),
   ...items
  ],{ax:'center',ay:'center',pe:true,fill:paper})
 ]
})
const choices=['流镝马','御马术','回旗竞速']
const feed=box('viewport',14,128,360,308,[
 box('feed',0,0,360,378,choices.map((v,i)=>box('row'+i,0,129*i,360,120,[
  pic('art'+i,'fair-'+i,0,0,360,120),
  txt('name'+i,v,12,24,140,32,cream,{...white,...left}),
  val('count'+i,'今日剩余　3 / 3',14,60,144,27,cream,{outline:ink,...left}),
  btn('rule'+i,'规则',13+v.length*24,19,38,41,'glass')
 ])))
],{clip:true})
const shopLink=(id,y)=>box(id,0,y,388,64,[
 pic(id+'_icon','mono-bag',117,4,31),
 txt(id+'_label','祭典商店',151,4,111,32,cream,white),
 val(id+'_amount','持有祭券　0',0,34,388,23,gold)
],{frame:'nav'})
const main=panel('main','赤松骑马祭',514,[
 box('points',14,62,360,56,[
  txt('points_label','总积分',12,2,136,22,ink,left),
  val('total','0',12,21,183,32,ink,{...large,...left}),
  btn('exchange','换祭券',227,6,124,44,'gold')
 ],{fill:'#ddc9a9'}),feed,shopLink('shop_link',450)
])
const preview=panel('preview','流镝马',355,[
 pic('preview_art','fair-0',14,65,360,120),
 val('preview_name','流镝马',28,88,144,39,cream,{...white,...left}),
 btn('preview_rules','赛规',27,132,80,38),
 val('goal','三十秒内射中十靶',14,193,360,21),
 txt('score_cap','最高可得 200 积分',14,212,360,23,'#984415'),
 val('preview_count','今日剩余　3 / 3',16,236,180,42),
 btn('record_link','今日记录',208,236,160,42),
 btn('play','开始挑战',60,291,268,50,'gold',white)
])
const info=panel('info','流镝马 · 赛规',350,[
 ...[0,1,2].flatMap(i=>[
  txt('number'+i,['一','二','三'][i],16,79+i*60,31,30,cream,{frame:'nav'}),
  val('line'+i,'靠近木靶时点按弓箭。',59,65+i*60,307,56,ink,{wrap:true,...left})
 ]),
 txt('reset','每项每日三次，协调世界时零点重置。',12,251,364,29,'#7c4e2c'),
 btn('info_action','{v}',73,289,242,48,'blue',{mock:{v:'今日记录'}})
])
const exchange=panel('cash','积分换券',374,[
 txt('rate','每 10 积分换 1 张祭券，余分保留',10,60,368,32),
 box('cash_card',19,96,350,155,[
  val('digits','00060',6,9,338,62,cream,{fontSize:36,outline:ink}),
  btn('claim','{v}',65,80,220,58,'gold',{...white,mock:{v:'领 6 张'}})
 ],{frame:'nav'}),
 val('received','已领取 6 张祭券',10,254,368,47,'#446423',large),
 shopLink('cash_shop',310)
])
const products=['家臣招募券','兵法抄本','营造加速','修行经验箱','木材补给箱','军粮补给箱','铁料补给箱']
const icons=['hero-slips','book','mono-speed','star','wood','food','iron']
const shop=panel('shop','祭典商店',538,[
 btn('balance','{v}',178,6,149,39,'gold',{mock:{v:'祭券　140　＋'}}),
 ...products.map((v,i)=>box('item'+i,12+123*(i%3),60+105*Math.floor(i/3),117,100,[
  box('item_frame'+i,35,4,48,48,[pic('item_art'+i,icons[i],3,3,42)],{frame:i===0?'item_gold':'item_blue'}),
  txt('item_name'+i,v,1,53,115,20,cream,{outline:ink}),
  val('price'+i,'5 祭券',1,73,115,22,gold)
 ],{frame:'nav'})),
 box('detail',11,380,366,149,[
  val('product','军粮补给箱',6,7,354,26,cream,white),
  val('description','军粮 +500',8,33,350,22,cream),
  btn('less','−',12,63,43,42,'blue',large),
  box('range',60,63,168,42,[
   node('slider','bar',0,15,168,12,{value:1,max:10,showValue:false,bg:'#101e33',fill:'#fdba42',fillHi:'#ffe7a3',fillLo:'#ba7222'})
  ]),
  btn('more','＋',232,63,43,42,'blue',large),
  val('quantity','× 20',275,62,87,43,cream),
  val('error','',6,105,171,42,'#ffc297',{wrap:true}),
  btn('buy','{v}',180,107,176,36,'gold',{mock:{v:'100 祭券　兑换'}})
 ],{frame:'nav',visible:false})
])
const gift=panel('gift','祭典赏品',323,[
 box('inspect',144,76,100,100,[pic('reward_icon','food',5,5,90)],{frame:'item_gold'}),
 val('reward_name','军粮补给箱 × 2',10,186,368,37,ink,large),
 val('reward_effect','军粮 +500 × 2',10,221,368,37,ink,{wrap:true}),
 val('receipt','轻触空白处返回',10,277,368,32,'#734423')
],false)
const result=panel('result','本场结束',305,[
 val('result_message','命中 1 靶',10,67,368,55,ink,{...large,wrap:true}),
 txt('score','本场积分',10,126,368,28),
 val('score_total','20',10,149,368,65,'#ad4e21',{fontSize:36}),
 btn('again','再来一次',14,232,176,55,'blue',white),
 btn('ok','确定',198,232,176,55,'gold',white)
],false)
// Reuse the chase artwork, safe-area anchors and full ring frame. Each copy
// has its own handles so a riding pause never shares an action with archery.
function chasePart(id){
 const find=nodes=>nodes?.map(n=>n.id==='chase_'+id?n:find(n.children)).find(Boolean)
 const part=structuredClone(find(chase.fair_chase.children))
 function rename(n){
  n.id=n.id.replace(/^chase_/,'fair_ride_')
  if(n.id==='fair_ride_timer')n.mock.v='00:20'
  if(n.id==='fair_ride_count')n.mock.v='0 分'
  n.children?.forEach(rename)
 }
 rename(part)
 return part
}
const band=(id,x,w,fill,fillHi,fillLo)=>node('ride_'+id,'bar',x,0,w,16,{
 value:1,max:1,showValue:false,fill,fillHi,fillLo
})
const ride={attach:'column',visible:false,z:88,children:[
 chasePart('clock'),chasePart('score'),
 {...chasePart('pause'),visible:true,act:'fair-pause'},
 box('ride_prompt',0,75,285,45,[
  val('ride_hint','点按收缰，让指针停在绿格内',0,0,285,45,cream,{scale:1.25})
 ],{ax:'center',frame:'brush_ink'}),
 // ay:scale measures both y and h in percent. Anchor the fixed-height ink
 // strip inside the group so its brush never extends behind the seal.
 box('ride_meter',0,70,350,6,[
  box('ride_meter_ink',0,0,350,42,[],{frame:'brush_ink'}),
  box('ride_warning',0,0,350,42,[],{frame:'brush_red',visible:false}),
  box('ride_track',21,13,308,16,[
   band('loose',0,75,'#d0582f','#ffad4c','#9e3022'),
   band('steady',75,158,'#83be4d','#c6ef86','#477c38'),
   band('tight',233,75,'#d0582f','#ffad4c','#9e3022'),
   box('ride_needle',140,-9,10,34,[
    box('ride_pointer',2,2,6,30,[],{fill:'#fff9d9'})
   ],{fill:'#422617'})
  ])
 ],{ax:'center',ay:'scale'}),
 box('ride_controls',0,34,196,152,[
  box('ride_reins',47,50,102,102,[
   chasePart('seal'),
   {...chasePart('rim'),x:0,y:0},
   txt('ride_label','收缰',0,0,102,102,'#ffecb9',{fontSize:24,outline:'#78251a'})
  ],{pe:true,act:'fair-reins'}),
  {...chasePart('hand'),visible:true}
 ],{ax:'center',ay:'bottom'}),
 box('ride_break',0,0,'fill','fill',[
  box('ride_shade',0,0,'fill','fill',[],{fill:'#07172c',opacity:.65,pe:true}),
  txt('ride_rest','歇马',0,-92,260,68,'#ffe6a9',{ax:'center',ay:'center',frame:'brush_ink',fontSize:36}),
  btn('ride_continue','继续',0,0,190,61,'brush_red',{ax:'center',ay:'center',...white}),
  btn('ride_retire','结束本场',0,80,190,61,'brush_pine',{ax:'center',ay:'center',...white})
 ],{visible:false})
]}
export const screens={fair_main:main,fair_preview:preview,fair_info:info,fair_cash:exchange,fair_shop:shop,fair_gift:gift,fair_result:result,fair_ride:ride}
