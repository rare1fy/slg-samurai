type Action=(id:string)=>void
type Presenter=(id:string,act?:Action,ready?:()=>boolean)=>void
let presenter:Presenter|undefined
let dismissTip:(()=>boolean)|undefined
export function connectBattle(fn:Presenter,back?:()=>boolean){presenter=fn;dismissTip=back}
export function closeBattleTip(){return dismissTip?.()??false}
export function battleOverlay(id:string,act?:Action,ready?:()=>boolean){
 if(!presenter)return false
 presenter(id,act,ready)
 return true
}