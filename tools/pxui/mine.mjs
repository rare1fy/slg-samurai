// The story stage shares the city's portrait column and existing Edo art.
const node=(id,type,x,y,w,h,props)=>({id:'mine_'+id,type,x,y,w,h,...props})
const group=(id,x,y,w,h,children,p)=>node(id,'group',x,y,w,h,{children,...p})
const img=(id,src,x,y,w,h,p)=>node(id,'image',x,y,w,h,{src:'assets/'+src+'.webp',fit:'contain',...p})
const text=(id,v,x,y,w,h,p)=>node(id,'text',x,y,w,h,{text:'{v}',mock:{v},fontSize:12,color:'#fffcf5',outline:'#0f192a',valign:'center',align:'center',...p})
const screen=(...children)=>({visible:false,z:66,attach:'column',children})
const bot={ay:'bottom'},big={fontSize:24},center={ax:'center',ay:'center'},hide={visible:false}
const tag=(id,children,props)=>node(id,'world',0,0,58,57,{pivot:[.5,1],preview:[50,43],clamp:2,children,...props})
const portraits=[-2,222,110].map((x,i)=>img('cast_'+i,['agent-170','agent-138','agent-141'][i],x,1,160,158))
const rows=Array.from({length:4},(_,i)=>group('order_'+i,14,267+49*i,350,45,[
 text('mark_'+i,'✓',5,0,40,45,{...big,color:'#aaff82'}),
 text('goal_'+i,['重信入队','守住稻田','审问刀疤','招募关口绫'][i],59,0,273,45,{...big,align:'left'}),
],{frame:'row'}))
const gifts=['gem','coin','wood','food'].map((k,i)=>group('gift_'+i,49+i*73,188,62,62,[
 img('item_'+i,k,4,2,54,48),text('amount_'+i,[5,500,300,300][i],0,42,60,18,{align:'right'})
],{frame:i?'item_silver':'item_purple'}))
export const screens={
 mine_board:screen(
  group('board_block',0,0,'fill','fill',[],{fill:'#091626b0',pe:true}),
  group('board_card',0,0,378,543,[
   group('cast',0,0,378,162,portraits,{fill:'#233850'}),
   group('band',0,131,378,47,[text('title','得力干将',0,0,378,47,{...big,color:'#ffda82'})],{frame:'header'}),
   group('rewards',0,0,378,260,gifts),
   ...rows,
   node('accept','button',67,474,244,54,{label:'{v}',mock:{v:'领取奖励'},frame:'blue',fontSize:24,color:'#fff9ed',outline:'#162d4b',act:'accept'})
  ],{...center,frame:'panel',pe:true})
 ),
 mine_field:screen(
  group('badge',0,85,110,57,[
   img('seal','mission',0,0,54,54),text('order_name','得力干将',41,4,65,48)
  ],{frame:'nav',act:'tasks',...hide}),
  group('objective',0,84,217,50,[
   node('objective_bg','image',0,4,219,42,{src:'assets/hero-band.png',tint:'#0f4876df'}),
   img('objective_person','agent-139',1,-8,67,60),text('objective_text','修复铁山',70,5,139,40,{align:'left'})
  ],bot),
  tag('marker',[
   img('balloon','bubble',2,1,54,56),img('symbol','build',10,5,38,38),
   text('number',1000,-6,34,70,18,hide),img('finger','hand',41,10,58,57,{anim:'bob'})
  ],{pe:true,act:'marker'}),
  group('timer',0,-17,116,24,[
   node('fill','bar',0,2,116,20,{value:40,max:100,showValue:false,bg:'#132839',fill:'#71c326',fillHi:'#b9e45d',fillLo:'#37991a'}),
   text('seconds','00:00:05',0,0,116,24)
  ],{...center,...hide})
 ),
 mine_return:screen(
  group('home',0,0,100,72,[
   group('home_bg',0,8,105,70,[],{frame:'nav'}),img('home_icon','city',7,-12,86,61),
   text('home_name','主城',0,43,100,27,big),img('home_hand','hand',-19,-17,49,49,{anim:'bob'})
  ],{...bot,ax:'right',act:'city'})
 ),
 mine_skip:screen(node('skip','button',8,9,80,38,{frame:'nav',label:'快进 »',fontSize:12,ax:'right',color:'#fffcf5',act:'skip'})),
 mine_desk:screen(
  tag('desk_tag',[img('desk_plate','circle',6,5,46,46),img('desk_symbol','mono-book',13,12,32,32),
   node('desk_progress','bar',4,49,50,6,{value:42,max:100,showValue:false,bg:'#223346',fill:'#89de33',fillHi:'#c2e983',fillLo:'#58ab14'})],{preview:[27,33]}),
  text('desk_hint','拖动行走，站进柜台前的方框',0,79,412,25,bot)
 ),
 mine_dialog:screen(
  group('tap',0,0,'fill','fill',[],{pe:true,act:'next'}),
  img('left','agent-141',-20,153,282,294,{...bot,...hide}),
  img('right','agent-139',-20,153,282,294,{...bot,ax:'right'}),
  group('talk',0,44,412,141,[
   group('paper',0,0,412,141,[],{fill:'#f5eedc'}),
   group('trim',0,0,412,3,[],{fill:'#bd9453'}),
   text('by','大场源藏',16,-34,380,42,{...big,align:'right',color:'#ffe4a6'}),
   text('quote','井助领了工札，正等着上工。赶紧派他下铁山开工！',21,15,371,97,{fontSize:24,align:'left',valign:'top',color:'#202e3b',outline:'',wrap:true}),
   text('arrow','▼',355,106,42,31,{color:'#273b4b',anim:'bob',outline:''})
  ],bot)
 ),
 mine_cut:screen(group('black',0,0,'fill','fill',[],{fill:'#10141b',pe:true}),text('caption','派遣职人',0,0,412,56,{...center,...big})),
}
