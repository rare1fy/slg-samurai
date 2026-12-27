// The speaking actor supplies the anchor in normalized device coordinates.
export const screens={training_briefing:{
 attach:'viewport',safe:false,visible:false,z:90,children:[
  {id:'muster_field',type:'group',x:0,y:0,w:'fill',h:'fill',pe:true,children:[]},
  {id:'muster_bubble',type:'world',x:0,y:-4,w:170,h:78,pivot:[.5,1],preview:[50,38],clamp:6,children:[
   {id:'muster_paper',type:'image',src:'assets/speech.webp',x:0,y:0,w:170,h:78},
   {id:'muster_words',type:'text',x:5,y:0,w:160,h:63,text:'{v}',mock:{v:'上回贼人劫狱，\n咱们吃了大亏。'},fontSize:12,scale:1.5,align:'center',valign:'center',color:'#2d201b'}
  ]},
  {id:'muster_intro',type:'group',x:0,y:0,w:'fill',h:'fill',fill:'#080807',visible:false,children:[
   {id:'muster_title',type:'text',x:0,y:0,w:270,h:54,ax:'center',ay:'center',fontSize:24,text:'奉行所　点卯',color:'#fff7de',align:'center',valign:'center'}
  ]}
 ]
}}
