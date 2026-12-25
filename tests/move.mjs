// Test operator. Read the displayed position and use only the normal key bindings.
// The player has no destination command, and the test never modifies a save.
import {posts} from '../src/design.ts'
export async function reachInspection(page){
 await walkPosts(page,0)
 await page.waitForSelector('#inspection[data-kind=wash]')
}
export async function walkPosts(page,step,repeat=0,untilDialogue=''){
 const targets=Object.fromEntries(Object.entries(posts).map(([k,p])=>[k,p.gate]))
 await page.waitForFunction(({targets,step,repeat,untilDialogue})=>{
  const main=document.querySelector('main')
  if(!main||!main.dataset.position)return false
  const d=main.dataset
  const current=d.post,driver=window.testKeys??={held:new Set()}
  const press=(...keys)=>{
    for(const k of driver.held)if(!keys.includes(k)){
     window.dispatchEvent(new KeyboardEvent('keyup',{key:k}))
     driver.held.delete(k)
    }
    for(const k of keys)if(!driver.held.has(k)){
     window.dispatchEvent(new KeyboardEvent('keydown',{key:k}))
     driver.held.add(k)
    }
  }
  if(untilDialogue&&untilDialogue===d.talk||step===0&&document.querySelector('#inspection[data-kind=wash]')||+d.step!==step||repeat&&document.querySelector('#hud').textContent.includes('1/2')){
    press();driver.goal=null
    return true
  }
  if(!current||!d.position||d.phase!=='play'){
    press();driver.goal=null
    return false
  }
  const [x,z]=d.position.split(',').map(Number),[a,b]=targets[current]
  if(driver.goal!==current){
   driver.goal=current
   driver.waypoints=step===0&&x>8.64?[[13.58,16.12],[a,b]]:step===0?[[0,16.12],[13.58,16.12],[a,b]]:
    step===1&&x>8.64?[[x,16.12],[2.9,16.12],[2.9,b],[a,b]]:
    Math.abs(z-b)>1?[ [0,z],[0,b],[a,b] ]:[[a,b]]
  }
  const path=driver.waypoints
  while(path.length&&Math.hypot(x-path[0][0],z-path[0][1])<(path.length===1?.48:.31))path.shift()
  if(!path.length){press();return false}
  const [u,v]=path[0],dx=u-x,dz=v-z
  if(Math.abs(dx)>Math.abs(dz))press(dx>0?'d':'a')
  else press(dz>0?'s':'w')
  return false
 },{targets,step,repeat,untilDialogue},{timeout:120000})
}
