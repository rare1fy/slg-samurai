import type {BrushFX} from './brush-fx'

// Draw back to front into the caller's brush batch. The centre sways more
// slowly than the loose tongues along the edge. A single breeze carries
// both the ink wash and the sparks away from the source, towards +X.
export function fire(fx:BrushFX,x:number,y:number,z:number,time:number,size:number,seed=0,smoke=true){
 if(size<.002)return
 const t=time+seed,heat=.87+.12*Math.sin(t*9.4)+.06*Math.cos(t*17)
 if(smoke){
  for(let i=6;i>=0;i--){
   const u=(t*.51+i/7)%1,v=1-u
   const cx=x+size*(.92*u*u+.22*Math.cos(i*2.4+3*u)),cy=y+size*(.74+2.89*u)
   const r=size*(.29+.56*u)
   fx.wash(cx,cy,z-.212*size,r*1.12,r,0x533a44,.87*v**.87,i+2*u,.91,.025)
   fx.wash(cx-.32*r,cy+.21*r,z-.202*size,r*.71,r*.65,0xa99690,.43*v,i+u,.88)
  }
 }
 fx.wash(x,y+.022*size,z,1.12*size,.73*size,0xb5391f,.62*heat,t,0)
 fx.wash(x,y+.58*size,z,.94*size,1.02*size,0xff8424,.52*heat,t,.96)
 for(let j=-1;j<=1;j++){
  const phase=t*7.8+j*2.09,h=size*(j===0?1.64:1.01)*(.97+.16*Math.sin(phase)+.068*Math.cos(t*14+j))
  const base=x+j*.26*size,wide=size*(j?.227:.34)
  for(let k=0;k<3;k++)fx.ribbon(9,base,y,z,k===0?0xc92f12:k===1?0xff8c19:0xffffb9,k===0?0xff470d:k===1?0xffc117:0xffda36,
   (v,p)=>{
    const u=v*(1-k*.184)
    const wind=u*u*.296+.151*u*Math.sin(phase-u*6.1)+u*j*.14
    p.set(base+size*wind,y+h*u,z+k*.02*size)
    return wide*(1.17-.339*k)*Math.sin(Math.PI*v)**.53*(1-.54*v)*(1+.22*Math.sin(v*9-phase))
   },.99)
  fx.wash(base,y+.16*size,z+.084*size,wide*1.45,.274*size,0xffdf64,.85*heat,t,.95)
 }
 for(let i=0;i<11;i++){
  const u=(t*(.72+.14*(i%3))+i*.618)%1
  const bx=x+size*(.66*Math.cos(i*5.7)+.41*u*u+.09*Math.sin(i+9*u))
  const by=y+size*(.51+u*(1.4+.32*(i%4)))
  fx.stroke(bx,by,z+.11*size,-.059*size,-.172*size,0,.031*size*(1-.79*u),0xfffbad,0xff6118,1-u*u)
 }
}
