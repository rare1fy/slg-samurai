// Design positions on the 412 × 732 painted town. No state is written to the game.
export function estate(U,icon,mode='rest',anime=false){
 const guided=['first','focus','wanted','one'].includes(mode)
 const level={first:2,focus:2,one:2,wanted:3}[mode]||5
 const signs=[
  ['castle','天守阁',level,189,385],
  ['smith','铁匠铺',2,112,133],
  ['rice','米仓',2,232,104],
  ['house','武家屋敷',2,361,331],
  ['mill','制材所',2,100,553]
 ]
 const board=([id,n,lv,x,y])=>'<div class="lot lot-'+id+'" data-lot="'+id+'" style="--x:'+x+'px;--y:'+y+'px"><div class="lot-sign"><b>'+lv+'</b><span>'+n+'</span></div></div>'
 const spot=(id,src,amount,x,y,side=false)=>'<div class="lot-bubble bubble-'+id+(side?' side':'')+'" data-target="'+id+'" style="--x:'+x+'px;--y:'+y+'px"><i></i>'+src+(amount?'<span>'+amount+'</span>':'')+'</div>'
 const door='<svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor"><path d="M1 10L12 1L23 10L21 12L12 5L3 12ZM5 12L12 7L19 12V21H5Z" fill-rule="evenodd"/><path fill="#fff7dd" d="M12 11l1.2 2.5 2.8.4-2 2 .5 2.6-2.5-1.2-2.5 1.2.5-2.6-2-2 2.8-.4z"/></svg>'
 let scene=signs.filter((s,j)=>!guided||!j||j===4).map(board).join('')
 scene+=spot('wood',icon('wood',27),'166',99,464)
 if(!guided||mode==='wanted'||mode==='focus'||mode==='one')scene+=spot('door',door,'',286,320,true)
 return '<section class="estate">'+scene+'</section>'
}
export function arc(U,mode='wheel',state={}){
 const one=mode==='one',speed=mode==='speed'
 const actions=state.actions||(one?[['upgrade','升级']]:speed?[['detail','详情'],['shield','防护罩'],['speed','加速'],['paint','装扮'],['ronin','职人']]:[['upgrade','升级'],['ronin','派工'],['clinic','进入']])
 const items=actions.map(([key,n],i)=>{
  const a=(i-(actions.length-1)/2)*26*Math.PI/180
  return '<button class="lot-action act-'+key+'" data-action="'+key+'" style="--u:'+Math.sin(a)*129.87+'px;--v:'+(Math.cos(a)*129.87-9.62)+'px;--i:'+i+'"><i>'+U.icon(key,27)+'</i><b>'+n+'</b></button>'
 }).join('')
 const time=state.time||'00:36',value=state.percent??40
 return '<section class="arc arc-'+mode+'"><div class="arc-title"><b>'+(state.level||(one?'2':'5'))+'级</b>天守阁</div>'+(speed?'<div class="arc-time" style="background:linear-gradient(90deg,#139554 '+value+'%,#1d241ee8 '+value+'%)">'+time+'</div>':'')+items+'</section>'
}
