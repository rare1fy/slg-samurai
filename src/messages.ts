import type {State} from './game.ts'
import {office} from './civic.ts'

export type Message={own:boolean,text:string,time:number}
const recent=(s:State)=>s.civic?.messages||[]
export const escapeText=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
export function headline(s:State){
 const messages=recent(s).slice(-3).map(m=>[m.own?'我':'领地',m.text])
 return [...s.log.slice(0,3-messages.length).reverse().map(line=>['城报',line]),...messages]
}
export function chatRows(s:State){
 const records=s.log.slice(0,5).reverse().map(line=>'<div class="chat-news">'+escapeText(line)+'</div>')
 const rows=recent(s).map(m=>{
  const time=new Date(m.time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})
  return `<div class="chat-line${m.own?' mine':''}"><strong>${m.own?'我':'领地'}　${time}</strong><p>${escapeText(m.text)}</p></div>`
 })
 return records.concat(rows).join('')
}
// Only other active game windows on the same browser origin are recipients.
// No network calls, synthetic messages or shared save mutations.
export function messages(current:()=>State,open:()=>boolean){
 const bus=typeof BroadcastChannel==='function'?new BroadcastChannel('akamatsu-town-chat-v1'):null
 function add(text:string,own:boolean){
  const s=current(),c=office(s)
  c.messages=[...recent(s),{own,text,time:Date.now()}].slice(-50)
  if(!open()){c.unread=(c.unread||0)+1;return}
 }
 if(bus)bus.onmessage=e=>{
  if(typeof e.data==='string'&&e.data.trim()&&e.data.length<=80)add(e.data,false)
 }
 return (input:HTMLInputElement|string)=>{
  const text=(typeof input==='string'?input:input.value).trim().slice(0,80)
  if(!text)return
  bus?.postMessage(text)
  add(text,true)
  if(typeof input!=='string')input.value=''
 }
}
