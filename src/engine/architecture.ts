import type {Group} from 'three'
import {pi,oak,cedar,dark,cream,tile,mid,ink,rust,gold,teal,stone,group,box,cyl,puff,torus,rng} from './kit'

export function lamp(p:Group,x:number,y:number,z:number,s=1){
 const a=group(p,x,y,z);a.scale.setScalar(s)
 cyl(a,ink,0,0,0,.175,1.15)
 puff(a,0xff4824,0,0,0,.411,.54,.411)
 for(const i of [-2,-1,0,1,2])cyl(a,0xff7040,0,i*.14,0,i===0?.422:Math.abs(i)===2?.36:.402,.035)
 cyl(a,gold,0,-.65,0,.045,.19)
}
export function flag(p:Group,x:number,y:number,z:number,color=teal){
 const a=group(p,x,y,z)
 cyl(a,dark,0,0,0,.069,1.44).rotation.z=pi/2
 for(const i of [-1,1])cyl(a,gold,i*.73,0,0,.075,.12).rotation.z=pi/2
 box(a,color,0,-1,0,1.19,1.98,.082)
 torus(a,cream,0,-.85,.056,.321,.048)
 cyl(a,cream,0,-.85,.062,.187,.034).rotation.x=pi/2
 box(a,gold,0,-1.85,.05,1.14,.056,.028)
}
export function logs(p:Group,x:number,y:number,z:number){
 for(let i=0;i<3;i++){
  const u=x+(i===2?0:i===0?-.34:.34),v=y+(i===2?.91:.32)
  cyl(p,oak,u,v,z,.334,1.93,.334,10).rotation.x=pi/2
  cyl(p,0xffbf71,u,v,z+.976,.286,.051,.286,10).rotation.x=pi/2
  cyl(p,0xdb894d,u,v,z+1,.14,.038).rotation.x=pi/2
 }
}
export function desk(p:Group,x:number,z:number,books=true){
 const a=group(p,x,0,z)
 for(const i of [-1,1])box(a,cedar,.97*i,.45,0,.24,.9,1.11)
 box(a,oak,0,.975,0,2.59,.259,1.33,.07)
 box(a,0xe09857,0,1.09,0,2.64,.115,1.36)
 if(!books)return
 box(a,cream,0,1.17,0,.92,.061,.81)
 for(let i=-2;i<=2;i++)box(a,cedar,i*.131,1.21,0,.036,.014,.56-i*.054,0)
 for(let i=0;i<3;i++)box(a,i===2?teal:0xffdca0,-.877,1.23+i*.135,0,.589,.131,.78).rotation.y=.1*i
 box(a,ink,.825,1.263,0,.414,.253,.414)
 cyl(a,dark,.799,1.576,0,.034,.752).rotation.z=.32
}

export function coins(p:Group,x:number,y:number,z:number){
 for(let i=0;i<3;i++){
  cyl(p,0xf39c09,x,y+i*.119,z,.251,.131)
  cyl(p,0xffd225,x,y+.06+i*.119,z,.251,.052)
 }
 box(p,0xb7630e,x,y+.335,z,.097,.028,.097)
}
