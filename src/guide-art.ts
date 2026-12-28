// The ring's bright edge sits at 72% of the texture radius. Both renderers
// use the same optical profile. Its centre stays transparent over the target.
const rim:[number,string][]=[
 [0,'#ff932400'],[.51,'#ff982500'],[.60,'#ff942318'],[.675,'#ff932c74'],
 [.70,'#ffb631ee'],[.72,'#fffbd4ff'],[.733,'#ffda6dff'],[.755,'#ffa12ab3'],
 [.815,'#ff801c42'],[.93,'#ff811308'],[1,'#fa790000']]
const core:[number,string][]=[[0,'#ffffeaff'],[.1,'#fffcd6ff'],[.3,'#ffdf6aab'],[.64,'#ff9a2450'],[1,'#ff831300']]
function radial(id:string,stops:typeof rim){
 return '<radialGradient id="'+id+'">'+stops.map(([t,color])=>'<stop offset="'+t+'" stop-color="'+color+'"/>').join('')+'</radialGradient>'
}
export const guideDefs=radial('tap-rim',rim)+radial('tap-core',core)
export function lightTexture(hot=false){
 const canvas=document.createElement('canvas'),size=hot?64:192
 canvas.width=canvas.height=size
 const r=size/2,ctx=canvas.getContext('2d')!,g=ctx.createRadialGradient(r,r,0,r,r,r)
 for(const [t,col] of hot?core:rim)g.addColorStop(t,col)
 ctx.fillStyle=g;ctx.fillRect(0,0,size,size)
 return canvas
}

// The layout hand boxes mark the old fingertip. Only draw the artwork
// outside them, preserving normal clipping, z-order and the original hits.
type Region={w:number,h:number}
type Batch={
 region:(name:string)=>Region|undefined
 add:(name:string,source:HTMLCanvasElement)=>Region
 quad:(r:Region,u:number,v:number,u1:number,v1:number,x:number,y:number,x1:number,y1:number,color:number[],alpha:number)=>void
}
type Bounds={x:number,y:number,w:number,h:number,hidden?:boolean}
// Bind the pulse to the live target, including its parent's scale while the
// radial menu opens. The legacy hand's own bob must not move the ring.
const focus:Record<string,string>={
 building_invitation_hand:'building_arc_1_item_0_icon',building_dispatch_hand:'building_service_go',
 building_dispatch_close_hand:'building_dispatch_close',home_return_hint:'home_return_pic',home_quest_hint:'home_quest_action',
 mine_board_hand:'mine_accept',mine_badge_hand:'mine_badge',mine_finger:'mine_symbol',
 mine_enlist_hand:'mine_enlist',mine_home_hand:'mine_home_icon',
 road_profile_hand:'road_profile_go',road_profile_done_hand:'road_profile_back',
 road_deploy_hand:'road_deploy_guide',road_deploy_dispatch_hand:'road_deploy_auto',
 inn_go_hint:'inn_dispatch',inn_close_hint:'inn_staff_close',inn_turn_hint:'inn_turn',
 inn_draw_hint:'inn_one',inn_exit_hint:'inn_exit',inn_recruit_hint:'inn_recruit',
 warrant_hand:'warrant_post',chase_hand:'chase_throw',fair_ride_hand:'fair_ride_reins'
}
const white=[255,255,255,255]
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
function ease(t:number){const f=clamp(t);return f*f*(3-2*f)}
export function gestureRenderer(canvas:HTMLCanvasElement){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
 return function drawSprite(d:{src:string,id:string},R:Batch,sprite:Region,x0:number,y0:number,x1:number,y1:number,time:number,opacity:number,rect:(id:string)=>Bounds|null){
  if(d.src!=='assets/hand.webp')return false
  const w=x1-x0,h=y1-y0,k=canvas.width/412
  const attack=d.id.startsWith('road_deploy_'),controls=d.id==='fair_ride_hand'||d.id==='chase_hand'
  const compact=d.id.startsWith('inn_')||d.id==='mine_enlist_hand'
  const side=(compact?48:attack?108:controls?82:90)*k, radius=(compact?17:attack?33:d.id==='mine_finger'?34:27)*k
  const b=rect(focus[d.id])
  const target=b&&!b.hidden&&b.w>0&&b.h>0?b:null
  // Prefer the right end of a broad command so characters remain legible.
  const x=target?(target.x+target.w*(target.w>130?(compact?.84:.75):.5))*k:x0+.275*w
  const y=target?(target.y+target.h*.5)*k:y0+.26*h
  // Keep the tavern guide off the ticket balance, cooldown and assignment state.
  const sx=x+side+13*k>canvas.width||d.id==='inn_draw_hint'?-1:1
  const sy=y+side+13*k>canvas.height||d.id==='mine_finger'||/^(inn_close_hint|inn_exit_hint|mine_board_hand|road_deploy_dispatch_hand|building_dispatch_hand|building_dispatch_close_hand|road_profile_hand)$/.test(d.id)?-1:1
  const still=reduced.matches,t=still?.4:time%1
  const press=ease((t-.38)/.22)-ease((t-.68)/.32)
  const hit=still?0:Math.max(0,1-Math.abs(t-.605)*6.6)
  const ring=R.region('tap-rim')||R.add('tap-rim',lightTexture())
  const hot=R.region('tap-core')||R.add('tap-core',lightTexture(true))
  function light(r:Region,px:number,py:number,s:number,a:number){
   if(a>.01)R.quad(r,0,0,r.w,r.h,px-s,py-s,px+s,py+s,white,a*opacity)
  }
  const wave=(t+.39)%1
  light(ring,x,y,radius*(1.48-.17*press),.84+.16*hit)
  if(!still){
   light(ring,x,y,radius*(1.14+wave*1.18),.85*(1-wave)**1.4)
   light(hot,x+sx*7*k,y+sy*7*k,16*k,hit)
   // The small motes collapse onto the ring just before contact.
   const f=clamp((t-.14)/.48)
   for(let i=0;i<5&&f>0&&f<1;i++){
    const a=i*1.257+.55*f,r=radius*(1.72-.95*f*f)
    light(hot,x+Math.cos(a)*r,y+Math.sin(a)*r,5*k,Math.sin(f*Math.PI))
   }
  }
  const s=side*(1-.07*press),gap=(controls?18:14)*k+5*k*(1-press)-s*.087
  const l=x+sx*gap-(sx<0?s:0),top=y+sy*gap-(sy<0?s:0)
  R.quad(sprite,sx<0?sprite.w:0,sy<0?sprite.h:0,sx<0?0:sprite.w,sy<0?0:sprite.h,l,top,l+s,top+s,white,opacity)
  return true
 }
}
