import type {Cost,State} from './game.ts'
import {keys} from './design.ts'

// Only guaranteed completion payouts go on the ledger. In-world earnings
// (release fees, orders, combat loot) continue to settle at their own events.
export function openingPay(id:number):Cost{
 const coin=id===11||id===14?50:id===13||id===15?100:20
 return id===38?{coin,food:1000,wood:1000,iron:300,jade:10,herb:10}:{coin}
}
export const shiftPay={coin:65,wood:20,food:15}
export const bountyPay={jade:10}
export function credit(s:State,pay:Cost){
 for(const k of keys(pay))s.stock[k]+=pay[k]!
}
