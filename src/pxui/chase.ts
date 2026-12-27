export type ChaseState={
 seconds:number,count:number,archery:boolean,paused:boolean,ready:boolean,
 cooldown:number,outcome:string,opacity:number,first:boolean,coast:boolean
}
export type ChaseDisplay=(state:ChaseState|null,send:(action:string)=>void)=>void

export function bindChase(ui:any,send:(id:string)=>void,reduced:boolean){
 const node=(id:string)=>ui.node('chase_'+id)
 const value=(id:string,v:string)=>{
  const h=node(id)
  if(h.vars?.v!==v)h.set({vars:{v}})
 }
 const action=node('throw'),pause=node('pause'),rim=node('rim'),frames=node('frames')
 action.on('tap',()=>send('throw'))
 pause.on('tap',()=>send('pause'))
 return (m:ChaseState)=>{
  const first=m.first&&!m.archery,held=m.paused||m.cooldown>0
  value('timer','00:'+String(m.seconds).padStart(2,'0'))
  node('timer').color=m.seconds<=5?'#ff795e':'#fff5db'
  value('count',(m.archery?'命中 ':'擒获 ')+m.count)
  node('bow').visible=m.archery
  node('net').visible=!m.archery
  pause.visible=m.archery&&!m.coast
  value('pause_label',m.paused?'继续':'暂停')
  node('controls').visible=!m.coast
  node('outcome').visible=!!m.outcome&&m.opacity>0&&!m.coast
  if(m.coast){node('instruction').visible=false;return}
  if(m.outcome&&m.opacity>0){
   value('outcome',m.outcome)
   node('outcome').set({opacity:m.opacity,color:m.outcome==='落空'?'#ffd1ae':'#fff5db'})
  }
  node('instruction').visible=m.first
  value('hint',m.archery?'靠近木靶时放箭':'靠近逃犯时撒网')
  action.disabled=held
  const pulse=reduced||held||!first&&!m.ready?0:(1+Math.cos(performance.now()*.008))*.5
  const hand=node('hand')
  hand.visible=first
  if(first)hand.set({x:hand.data.x+Math.round(6*pulse),y:hand.data.y+Math.round(7*pulse)})
  const grid=Math.round(frames.data.w/rim.data.w)
  const i=Math.floor((1-Math.max(0,Math.min(1,m.cooldown)))*(grid*grid-1))
  frames.set({x:-(i%grid)*rim.data.w,y:-Math.floor(i/grid)*rim.data.h})
  rim.set({scale:1+.045*pulse,opacity:m.paused?.45:1})
 }
}
