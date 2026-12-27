import type {Group} from 'three'
import {shade} from '../engine/kit'
import {Carpenter,beam,cedar,gold,ink,paper,pi,sides} from '../engine/edo-scenes/joinery'

// Looking back through the partly open lattice towards the magistrate's office.
// The opening frames the head even when the prisoner leans away from the jet.
export function holdingCell(root:Group){
 const b=new Carpenter(149),iron=0x343944,oak=0x835e49
 b.box(beam,0,-.092,0,5,.08,5)
 for(let i=-5;i<=5;i++){
  const z=i*.39,cut=(b.rnd()-.5)*1.74
  for(const [l,r] of [[-2.5,cut],[cut,2.5]]){
   b.box(b.pick([0x86624b,0x8e6851,0xa07558,0x916f58]),(l+r)/2,-.03,z,r-l-.009,.06,.381)
  }
 }
 b.box(paper,0,1.35,-1.79,5,2.7,.16)
 b.box(oak,0,.27,-1.68,5,.54,.084)
 for(const y of [.54,.96,1.38,1.97,2.34])b.box(cedar,0,y,-1.65,5,.035,.044)
 for(const s of sides){
  for(let i=0;i<5;i++)b.box(cedar,s*(.48+.41*i),1.38,-1.645,.035,1.76,.048)
  for(let i=0;i<7;i++){
   const x=s*(.39+i*.22)
   b.box(i%2?0x513b33:0x65473a,x,1.06,-1.13,i?.078:.119,2.12,.106)
  }
  for(const y of [.16,1.48,2.06]){
   b.box(beam,s*1.06,y,-1.102,1.46,.114,.134)
   b.box(oak,s*1.06,y+.061,-1.101,1.46,.012,.138)
   b.box(iron,s*.39,y,-1.106,.129,.142,.163)
   b.ball(0x69717b,s*.39,y,-1.022,.021,.021,.009)
  }
 }
 b.box(beam,0,2.17,-1.13,4,.118,.2)
 b.box(iron,0,.039,-1.13,4,.078,.18)
 // The brass lock hangs loose on the left leaf.
 b.at(-.60,1.48,-1.016,0,()=>{
  b.box(iron,0,0,0,.21,.098,.052)
  for(const s of sides)b.box(iron,.06*s,-.027,.064,.029,.118,.033)
  b.box(ink,0,.024,.062,.14,.031,.044)
  b.box(0xaf793c,0,-.139,.067,.229,.157,.098)
  b.box(gold,0,-.129,.119,.209,.127,.013)
  b.box(0xe7bb72,0,-.075,.128,.2,.015,.008)
  b.ball(ink,0,-.124,.125,.026,.026,.01)
  b.box(ink,0,-.151,.125,.023,.043,.01)
 })
 // A low bench against the right-hand rail and a loose, iron-bound pail.
 for(const x of [.54,1.39]){
  b.box(beam,x,.177,-.66,.107,.354,.302)
  b.box(iron,x,.048,-.66,.118,.092,.311)
 }
 b.box(oak,.965,.302,-.66,1.14,.081,.28)
 for(const s of sides)b.box(cedar,.965,.376,-.66+s*.102,1.14,.076,.196)
 b.at(-.55,0,-.32,.28,()=>{
  for(let i=0;i<10;i++)b.at(0,0,0,i*pi/5,()=>{
   b.box(i%2?0xa57b50:0xb38a62,0,.17,.178,.122,.34,.022)
   for(const y of [.064,.272])b.box(iron,0,y,.188,.129,.029,.018)
  })
  b.rod(0x5e9197,0,.277,0,.18,.01)
  b.bar(oak,[-.08,.201,0],[-.16,.456,0],.022)
 })
 const cell=b.flush(root,'暂存牢房')
 shade(root,0,-1.04,3,.69,.004,.34)
 shade(root,.91,-.65,1.43,.67,.004,.47)
 shade(root,-.55,-.32,.65,.61,.004,.62)
 return cell
}
