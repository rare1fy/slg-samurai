// The story stage shares the city's portrait column and existing Edo art.
const node=(id,type,x,y,w,h,props)=>({id:'mine_'+id,type,x,y,w,h,...props})
const group=(id,x,y,w,h,children,p)=>node(id,'group',x,y,w,h,{children,...p})
const img=(id,src,x,y,w,h,p)=>node(id,'image',x,y,w,h,{src:'assets/'+src+'.webp',fit:'contain',...p})
const text=(id,v,x,y,w,h,p)=>node(id,'text',x,y,w,h,{text:'{v}',mock:{v},fontSize:12,color:'#fffcf5',outline:'#0f192a',valign:'center',align:'center',...p})
const screen=(...children)=>({visible:false,z:66,attach:'column',children})
const bot={ay:'bottom'},big={fontSize:24},center={ax:'center',ay:'center'},hide={visible:false}
const tag=(id,children,props)=>node(id,'world',0,0,58,57,{pivot:[.5,1],preview:[50,43],clamp:2,children,...props})
// Original layered pieces from the B chapter and story boards, exported by tools/b-mine-parts.mjs.
const part=(id,key,x,y,w,h,p)=>img(id,'b-mine-'+key,x,y,w,h,{fit:'stretch',...p})
const portraits=[-19,70,188].map((x,i)=>img('cast_'+i,['agent-170','agent-138','agent-141'][i],x,i===1?2:25,i===1?183:156,i===1?211:183,{z:i===1?1:0}))
const rows=Array.from({length:4},(_,i)=>group('order_'+i,20,289+37*i,294,33,[
 img('disc_'+i,'seal-ivory',20,7,18,18,{tint:'#327259'}),
 text('mark_'+i,'✓',20,7,18,18,{color:'#fff3d6',outline:''}),
 text('goal_'+i,['重信入队','守住稻田','审问佐助','招募关口绫'][i],54,0,230,33,{...big,align:'left',color:'#362216',outline:''}),
 group('line_'+i,0,32,294,1,[],{fill:'#9364306b'}),
]))
const gifts=['gem','coin','wood','food'].map((k,i)=>group('gift_'+i,45+i*63,222,54,54,[
 part('tile_'+i,i?'tile-green':'tile-purple',0,0,54,54),
 img('item_'+i,k,7,3,40,40),text('amount_'+i,[5,500,300,300][i],0,34,54,17,{outline:'#1c231d'})
]))
export const screens={
 mine_pledge:screen(
  group('enlist_block',0,0,'fill','fill',[],{fill:'#1a100ed9',pe:true}),
  group('enlist_body',0,0,412,648,[
   node('enlist_glow','image',-53,15,518,510,{src:'assets/hero-glow.png',tint:'#fad78065'}),
   img('enlist_aya','agent-170',25,-8,362,431),
   part('enlist_foot','pledge',25,370,362,252),
   part('enlist_stamp','seal',304,390,56,82),
   text('enlist_title','骑射　·　侍大将',21,387,370,24,{color:'#593c22',outline:''}),
   text('enlist_name','关口绫',21,407,370,52,{fontSize:36,color:'#372011',outline:''}),
   ...['hero-bow','hero-horse','hero-armor'].map((icon,i)=>group('enlist_skill_'+i,93+i*81,463,64,75,[
    img('enlist_skill_pic_'+i,icon,5,0,54,54),
    text('enlist_skill_label_'+i,['疾矢','连射','护送'][i],0,51,64,24,{color:'#372011',outline:''})
   ])),
   part('enlist_button','gold',66,551,280,45),
   node('enlist','button',66,549,280,50,{label:'招　募',fontSize:24,color:'#542816',outline:'',act:'pledge'}),
   img('enlist_hand','hand',248,560,62,62,{anim:'bob'})
  ],center)
 ),
 mine_board:screen(
  group('board_block',0,0,'fill','fill',[],{fill:'#151317b5',pe:true}),
  group('board_card',0,12,334,527,[
   group('sheet',0,0,334,449,[],{frame:'b_paper'}),
   part('sky','sky',5,5,324,183),
   group('cast',5,-19,324,207,portraits,{clip:true}),
   group('band',5,103,324,85,[
    part('veil','shade',0,0,324,85),
    img('crest_l','crest',63,44,21,21,hide),
    img('crest_r','crest',240,44,21,21,hide),
    text('title','得力干将',0,18,324,39,{...big,color:'#fff1ce',outline:'#291a0c'}),
    part('clock','clock',115,61,16,16,hide),
    text('expiry','23:59:58',10,57,324,25,{color:'#fffdf4',outline:'#241912',...hide})
   ]),
   group('rewards',0,0,334,277,[
    part('clouds','clouds',91,188,152,35),
    ...[23,232].map((x,i)=>group('rule_'+i,x,206,79,1,[],{fill:'#aa7a446f',...hide})),
    text('gifts_title','奖励',0,188,334,35,{color:'#674622',outline:''}),...gifts
   ]),
   ...rows,
   part('accept_bg','pine',92,476,150,48),
   node('accept','button',82,472,170,56,{label:'{v}',mock:{v:'领取奖励'},fontSize:24,color:'#fff5da',act:'accept'}),
   img('board_hand','hand',220,465,59,59,{anim:'bob',...hide})
  ],{...center,pe:true})
 ),
 mine_field:screen(
  group('badge',0,109,106,56,[
   part('seal','objective',0,0,106,56),text('order_name','已完成',0,31,100,23,{color:'#ffe277',outline:'#27180e'}),
   img('badge_hand','hand',57,24,62,62,{anim:'bob'})
  ],{act:'tasks',...hide}),
  group('objective',0,49,162,44,[
   part('objective_bg','tag',0,0,162,44),
   img('objective_person','build',10,1,42,42),text('objective_text','修复铁山',53,0,103,44,{color:'#fff0cb',outline:''})
  ],bot),
  tag('marker',[
   part('balloon','marker',-22,-31,102,108),img('symbol','build',7,-12,44,44),
   text('number','1,000',0,27,58,22,{frame:'b_ink',color:'#ffdb96',outline:'',...hide}),
   img('finger','hand',45,-8,58,57,{anim:'bob'})
  ],{pe:true,act:'marker'}),
  group('timer',0,-104,208,60,[
   part('timer_back','tag',0,0,208,60),
   img('timer_icon','build',13,9,42,42),
   node('fill','bar',62,35,127,9,{value:40,max:100,showValue:false,bg:'#6e5841',fill:'#3a9b75',fillHi:'#92e9bc',fillLo:'#277057'}),
   text('seconds','00:00:05',62,7,127,24)
  ],{...center,...hide})
 ),
 mine_return:screen(
  group('home',10,14,100,82,[
   img('home_icon','city',7,-7,86,66),part('home_bg','tag',19,52,62,27),
   text('home_name','主城',0,52,100,27,{color:'#fff1cf',outline:''}),img('home_hand','hand',-9,-18,49,49,{anim:'bob'})
  ],{...bot,ax:'right',act:'city'})
 ),
 mine_skip:screen(
  part('skip_plate','tag',14,22,78,34,{ax:'right'}),
  node('skip','button',8,15,90,48,{label:'快进 »',fontSize:12,ax:'right',color:'#fff3d3',act:'skip'})
 ),
 mine_desk:screen(
  tag('desk_tag',[img('desk_plate','seal-ivory',6,1,46,46),img('desk_symbol','mono-book',13,8,32,32,{tint:'#70331e'}),
   node('desk_progress','bar',4,49,50,6,{value:42,max:100,showValue:false,bg:'#352218',fill:'#50bc8a',fillHi:'#bdedcf',fillLo:'#2e704f'})],{preview:[27,33]}),
  group('desk_prompt',0,79,412,37,[text('desk_hint','拖动行走，站进柜台前的方框',0,0,412,37,{frame:'b_ink',color:'#ffedbe',outline:''})],bot)
 ),
 mine_dialog:screen(
  group('tap',0,0,'fill','fill',[],{pe:true,act:'next'}),
  img('left','agent-141',-8,121,292,310,{...bot,...hide}),
  img('right','agent-139',-8,121,292,310,{...bot,ax:'right'}),
  group('talk',0,0,412,142,[
   part('paper','dialog',0,0,412,142),
   group('trim',247,-23,152,38,[
    part('speaker_plate','name',0,0,152,38),
    text('by','大场源藏',19,0,114,38,{...big,color:'#ffe09c',outline:'#6c2413'})
   ]),
   text('quote','井助领了工札，正等着上工。赶紧派他下铁山开工！',25,28,362,102,{fontSize:24,align:'left',valign:'top',color:'#332011',outline:'',wrap:true}),
   part('arrow','arrow',374,110,16,12,{anim:'bob'})
  ],bot)
 ),
 mine_cut:screen(
  group('black',0,0,'fill','fill',[],{fill:'#060d15de',pe:true}),
  ...[0,1].flatMap(i=>[0,3].map(y=>group('cut_rule_'+i+'_'+y,22,55+y,368,1,[],{fill:'#e4c47380',ay:i?'bottom':'top'}))),
  img('cut_crest','crest',0,-89,50,50,center),
  text('caption','派遣职人',0,-12,412,56,{...center,...big,color:'#ffdfa2',outline:'#29160f'}),
  part('cut_seal','town',0,76,56,98,center)
 ),
}
