// #521 First outdoor quest scroll unlock ritual (~2.1s), pure WebGL R.quad renderer.
// Stateless draw call: no triggers, no progress mutation, no DOM/text/timers, zero external assets.

export const QUEST_UNLOCK_ARRIVE_MS=1650
export const QUEST_UNLOCK_DURATION_MS=2100

type RawTex={w:number,h:number,data:Uint8Array}
const WHITE=[255,255,255,255],DIM=[10,12,18,255],GOLD=[255,234,148,255]
const SHOW_STARS=[[-.36,.03,1,0],[-.21,-.05,.82,.18],[.23,-.02,.95,.34],[.38,-.07,.86,.52],[-.11,.09,.78,.68],[.14,.08,.9,.82]] as const
const BURST_ANG=[0,.78,1.57,2.36,3.14,3.93,4.71,5.50] as const

const clamp=(v:number,lo=0,hi=1)=>v<lo?lo:v>hi?hi:v
const easeOut=(t:number)=>1-(1-clamp(t))**3
const easeIn=(t:number)=>{const x=clamp(t);return x*x}
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const bezier=(p0:number,pc:number,p1:number,t:number)=>(1-t)*(1-t)*p0+2*(1-t)*t*pc+t*t*p1

function makeTex(w:number,h:number,paint:(u:number,v:number,o:number[])=>void):RawTex{
 const data=new Uint8Array(w*h*4),o=[0,0,0,0]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  o[0]=o[1]=o[2]=o[3]=0;paint((x+.5)/w,(y+.5)/h,o)
  const i=(y*w+x)*4
  data[i]=clamp(o[0],0,255);data[i+1]=clamp(o[1],0,255);data[i+2]=clamp(o[2],0,255);data[i+3]=clamp(o[3],0,255)
 }
 return {w,h,data}
}

const tex=(R:any,k:string,build:()=>RawTex)=>R.region?.(k)||R.add?.(k,build())
const buildPx=():RawTex=>({w:2,h:2,data:new Uint8Array(16).fill(255)})

const buildBand=():RawTex=>makeTex(192,96,(u,v,o)=>{
 const d=Math.abs(v-(.67-.34*u)),hb=.21,mid=1-Math.abs(u-.5)*.45
 if(d<=hb){
  const ef=smooth(hb,hb-.025,d),rim=Math.exp(-(((d-(hb-.018))/.022)**2)),sh=1-.14*(d/hb)**2
  o[0]=255;o[1]=230+23*Math.max(rim,sh*.5);o[2]=172+68*rim+26*sh*mid;o[3]=255*Math.min(1,(.86+.14*rim)*ef)
 }else if(d<hb+.11){
  o[0]=255;o[1]=222;o[2]=140;o[3]=255*.42*(1-(d-hb)/.11)**2
 }
})

const buildGlow=():RawTex=>makeTex(96,96,(u,v,o)=>{
 const r=Math.hypot(u*2-1,v*2-1);if(r>=1)return
 const hot=Math.max(0,1-r/.42)**1.8
 o[0]=255;o[1]=182+73*Math.min(1,hot+(1-r)*.55);o[2]=52+203*hot;o[3]=255*(1-r)**2.1
})

const buildRays=():RawTex=>makeTex(128,128,(u,v,o)=>{
 const nx=u*2-1,ny=v*2-1,r=Math.hypot(nx,ny);if(r>=1)return
 const ang=Math.atan2(ny,nx),rad=(1-r)**1.55,inner=Math.max(0,1-r/.36)**2
 const bm=Math.min(1,Math.max(0,Math.cos(ang*4+.25))**4+Math.max(0,Math.cos(ang*6-.5))**5*.65)
 o[0]=255;o[1]=196+56*Math.min(1,inner+bm*.45);o[2]=64+178*inner+40*bm*rad
 o[3]=255*Math.min(1,bm*rad*.92+inner*.72)*Math.min(1,(1-r)*4)
})

const buildRing=():RawTex=>makeTex(96,96,(u,v,o)=>{
 const r=Math.hypot(u*2-1,v*2-1);if(r>=1)return
 const rg=Math.exp(-(((r-.78)/.085)**2)),ig=Math.exp(-(((r-.68)/.16)**2))*.32
 o[0]=255;o[1]=208+47*rg;o[2]=92+150*rg;o[3]=255*Math.min(1,rg+ig)*Math.min(1,(1-r)*6)
})

const buildStar=():RawTex=>makeTex(48,48,(u,v,o)=>{
 const ax=Math.abs(u*2-1),ay=Math.abs(v*2-1),r=Math.hypot(ax,ay)
 const st=clamp((1-(Math.sqrt(ax)+Math.sqrt(ay)))/.18),hl=r<1?(1-r)**2.6*.62:0
 o[0]=255;o[1]=224+31*st;o[2]=136+119*st;o[3]=255*Math.min(1,Math.max(st,hl))
})

function quadC(R:any,r:any,cx:number,cy:number,hw:number,hh:number,col:number[],a:number,bright=1,flipX=false){
 if(!r||a<=.005||hw<=0||hh<=0)return
 R.quad(r,flipX?r.w:0,0,flipX?0:r.w,r.h,cx-hw,cy-hh,cx+hw,cy+hh,col,a,0,bright)
}

export function drawQuestUnlock(
 R:any,scroll:any,elapsedMs:number,width:number,height:number,targetX:number,targetY:number,alpha:number
):void{
 if(!R||typeof R.quad!=='function')return
 if(!Number.isFinite(elapsedMs)||elapsedMs<0||elapsedMs>=QUEST_UNLOCK_DURATION_MS)return
 if(!(width>0&&height>0)||!Number.isFinite(alpha)||alpha<=0)return

 const t=elapsedMs,a0=clamp(alpha),s=Math.min(width,height*.58)
 const startX=width*.5,startY=height*.34,showSize=s*.30,endSize=s*.12
 const ctrlX=clamp(startX+(targetX-startX)*.72,s*.08,width-s*.08)
 const ctrlY=clamp(startY+(targetY-startY)*.14-s*.06,s*.08,height-s*.08)

 // 1. Full-screen dimming scrim (0..1380ms)
 if(t<1380){
  const px=tex(R,'__white',buildPx),dim=t<160?easeOut(t/160):t<1180?1:1-easeIn((t-1180)/200)
  if(px&&dim>.005)R.quad(px,.5,.5,1.5,1.5,0,0,width,height,DIM,dim*.58*a0,0,1)
 }

 // 2. Light diagonal band behind showcase scroll (220..1360ms)
 const star=tex(R,'quest-unlock-star',buildStar)
 if(t>=220&&t<1360){
  const band=tex(R,'quest-unlock-band',buildBand)
  const open=easeOut((t-220)/280),thick=.62+.38*easeOut((t-260)/300)
  const close=t>1140?1-easeIn((t-1140)/220):1,ba=Math.min(1,open*1.4)*close*a0
  const bh=s*.36*thick*(.35+.65*close),x1=width*open,glint=1+.18*Math.sin(clamp((t-420)/460)*Math.PI)
  if(band&&x1>1&&ba>.005){
   R.quad(band,0,0,band.w*open,band.h,0,startY-bh*.5,x1,startY+bh*.5,WHITE,ba,0,glint)
   if(open<.99)quadC(R,star,x1,startY+(.17-.34*open)*bh,s*.05,s*.05,WHITE,ba,1.3)
  }
 }

 // 3. Center golden glow, sunburst rays & twinkling sparkles (220..1380ms)
 const glow=tex(R,'quest-unlock-glow',buildGlow),rays=tex(R,'quest-unlock-rays',buildRays)
 if(t>=220&&t<1380){
  const gA=easeOut((t-220)/280)*(t>1120?1-easeIn((t-1120)/260):1)*a0
  const pulse=.94+.06*Math.sin((t-220)*.009),rr=s*(.36+.05*pulse)
  quadC(R,rays,startX,startY,rr,rr,WHITE,gA*.82,1.12)
  quadC(R,rays,startX,startY,rr*.86,rr*.86,GOLD,gA*.55,1.18,true)
  quadC(R,glow,startX,startY,s*.31*pulse,s*.31*pulse,WHITE,gA*.92,1.15)
  for(let i=0;i<SHOW_STARS.length;i++){
   const [ox,oy,sc,ph]=SHOW_STARS[i],cy=(((t-220)*.0012+ph)%1+1)%1,fl=Math.sin(cy*Math.PI)
   const sz=s*.036*sc*(.6+.5*fl)
   quadC(R,star,startX+ox*width,startY+oy*height-fl*s*.015,sz,sz,i%2?GOLD:WHITE,gA*fl*.95,1.15)
  }
 }

 // 4. Samurai quest scroll: pop-in -> showcase -> curved arc flight -> landing handoff
 // The exploration modal owns the entire surface until it closes.
 {
  let sx=startX,sy=startY,sz=showSize,sA=1,sBr=1
  if(t<340){
   const k=easeOut(t/340)
   sz=showSize*(1.65-.65*k-.05*Math.sin(k*Math.PI));sA=easeOut(t/90)
   sBr=1+.3*Math.sin(clamp((t-200)/220)*Math.PI)
  }else if(t<1220){
   const env=Math.sin(clamp((t-340)/880)*Math.PI)
   sy=startY+Math.sin((t-340)*.0055)*s*.008*env
   sz=showSize*(1+.025*Math.sin((t-340)*.006)*env);sBr=1.04+.06*Math.sin((t-340)*.008)
  }else if(t<QUEST_UNLOCK_ARRIVE_MS){
   const u=(t-1220)/(QUEST_UNLOCK_ARRIVE_MS-1220),p=u*u*(3-2*u)
   sx=bezier(startX,ctrlX,targetX,p);sy=bezier(startY,ctrlY,targetY,p)
   sz=showSize+(endSize-showSize)*(.35*u+.65*p);sBr=1.08+.18*u
   for(let i=3;i>=1;i--){
    const tp=p-i*.065
    if(tp>0){
     const tx=bezier(startX,ctrlX,targetX,tp),ty=bezier(startY,ctrlY,targetY,tp),tr=sz*(.58-i*.11)
     quadC(R,glow,tx,ty,tr,tr,GOLD,(.52-i*.13)*a0,1.2)
     quadC(R,star,tx,ty,tr*.42,tr*.42,WHITE,(.62-i*.16)*a0,1.2)
    }
   }
   quadC(R,glow,sx,sy,sz*.82,sz*.82,GOLD,.72*a0,1.22)
  }else{
   const h=clamp((t-QUEST_UNLOCK_ARRIVE_MS)/150)
   sx=targetX;sy=targetY;sz=endSize*(1+.18*Math.sin(h*Math.PI));sA=1;sBr=1+.55*(1-h)
  }
  if(scroll&&scroll.w>0&&scroll.h>0){
   const asp=scroll.w/scroll.h
   quadC(R,scroll,sx,sy,sz*.5*Math.min(1,asp),sz*.5/Math.max(1,asp),WHITE,sA*a0,sBr)
  }
 }

 // 5. Bottom-left golden impact burst at (targetX, targetY) (1650..2100ms)
 if(t>=QUEST_UNLOCK_ARRIVE_MS){
  const ring=tex(R,'quest-unlock-ring',buildRing)
  const b=(t-QUEST_UNLOCK_ARRIVE_MS)/(QUEST_UNLOCK_DURATION_MS-QUEST_UNLOCK_ARRIVE_MS),eb=easeOut(b)
  const coreA=(b<.16?.35+.65*(b/.16):clamp(1-(b-.16)/.76))*a0
  const rayA=(b<.14?.30+.70*(b/.14):clamp(1-(b-.14)/.78))*a0
  const ringA=(1-b)**1.3*.95*a0,rr=endSize*(.68+1.38*eb),gr=endSize*(.65+1.15*eb),ringR=endSize*(.45+1.45*eb)
  quadC(R,rays,targetX,targetY,rr,rr,WHITE,rayA*.88,1.32)
  quadC(R,rays,targetX,targetY,rr*.84,rr*.84,GOLD,rayA*.62,1.25,true)
  quadC(R,glow,targetX,targetY,gr,gr,WHITE,coreA,1.45)
  quadC(R,ring,targetX,targetY,ringR,ringR,GOLD,ringA,1.2)
  for(let i=0;i<BURST_ANG.length;i++){
   const ang=BURST_ANG[i],dist=endSize*(.28+1.25*eb)*(.85+.25*(i%2)),sz=endSize*(.24-.13*b)
   quadC(R,star,targetX+Math.cos(ang)*dist,targetY+Math.sin(ang)*dist,sz,sz,i%2?GOLD:WHITE,Math.sin(b*Math.PI)*a0,1.3)
  }
 }
}
