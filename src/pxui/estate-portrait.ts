// Agent cutouts and recruiting receipts are different subsets of the cast.
// A post without an illustrated officer shows its workplace, never another face.
import {busts} from '../cast-art.ts'
import layout from '../../ui/layout.json' with {type:'json'}

export function estatePortrait(role:string|number,fallback:string){
 const n=parseInt(String(role),10)
 const options=['agent-'+n,'ceremony-'+n,'b-quest-portrait-'+n,'raider-'+n]
 if(n===149)options.unshift('hero-bust-5')
 if(n===142)options.unshift('hero-bust-4')
 return options.find(k=>'assets/'+k+'.webp' in layout.assets)??fallback
}

// A few story officers only have dialogue art in the cast library.
// Reuse the bundle URL instead of shipping a second copy under ui/assets.
export function estatePortraitSrc(role:string|number,fallback:string){
 const key=estatePortrait(role,'')
 if(key)return 'assets/'+key+'.webp'
 return busts[parseInt(String(role),10)]||'assets/'+fallback+'.webp'
}
