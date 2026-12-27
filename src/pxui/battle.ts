type Action=(id:string)=>void
type Presenter=(id:string,act?:Action)=>void
let presenter:Presenter|undefined
export function connectBattle(fn:Presenter){presenter=fn}
export function battleOverlay(id:string,act?:Action){
 if(!presenter)return false
 presenter(id,act)
 return true
}