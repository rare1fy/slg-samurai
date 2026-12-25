import {roster} from '../art/edo-cast/roster.js'

// An appointment uses the actor's full name, even when the script uses
// a nickname. The post can differ from the trade on the original costume.
export type Worker={role:`${number}`|`${number}-work`,fullName:string,job:string}
export function worker(role:Worker['role'],post?:string):Worker{
 const actor=roster.get(role)
 if(!actor)throw new Error('工位缺少角色 '+role)
 const original=roster.get(actor.portrait)
 return {role,fullName:actor.fullName,job:post||original?.job||actor.job}
}
export const appointment=(person:Worker)=>person.job+' '+person.fullName
export const millHand=worker('149')
export const riceHead=worker('135')
export const riceHand=worker('115-work','农夫')
export const builder=worker('110')
