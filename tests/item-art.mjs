// Provide the same inline atlas and symbol definitions as Vite in offline panel tests.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'

const atlas=file=>'data:image/webp;base64,'+readFileSync(new URL('../art/shogun/'+file+'.webp',import.meta.url),'base64')
const hook=registerHooks({load(url,context,next){
 if(!url.endsWith('/art/shogun/edo-relief.webp?inline'))return next(url,context)
 return {format:'module',source:'export default '+JSON.stringify(atlas('edo-relief')),shortCircuit:true}
}})
export const {symbols}=await import('../src/shogun-icons.js').finally(()=>hook.deregister())
export const itemCss=readFileSync(new URL('../src/items.css',import.meta.url),'utf8')
 .replace('../art/shogun/items.webp',atlas('items'))
