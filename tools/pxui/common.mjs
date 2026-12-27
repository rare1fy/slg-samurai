const value=(id,y,h,text,color='#fff9ed')=>({id,type:'text',x:15,y,w:226,h,text:'{v}',mock:{v:text},fontSize:12,color,wrap:true,valign:'center'})
export const screens={
 shared_notice:{attach:'column',z:200,visible:false,children:[
  {id:'notice_content',type:'text',text:'{message}',mock:{message:'勾玉不足'},fontSize:12,x:0,y:68,w:'hug',h:'hug',pad:[33,8],ax:'center',ay:'top',align:'center',frame:'glass',color:'#fff9ed',outline:'#121b31'}
 ]},
 shared_prize:{attach:'column',z:190,visible:false,children:[
 {id:'prize_clear',type:'group',x:0,y:0,w:412,h:1200,pe:true},
 {id:'prize_card',type:'world',x:0,y:0,pivot:[.5,1],preview:[50,51],clamp:8,w:270,h:112,children:[
 {id:'prize_plate',type:'group',x:0,y:0,w:270,h:112,frame:'nav'},
 value('prize_title',7,23,'木材 × 2,000','#ffdc83'),
 value('prize_content',31,41,'用于营造和升级建筑。'),
 value('prize_count',75,22,'已拥有  15,382','#c5efeb')
 ]}]}
}
