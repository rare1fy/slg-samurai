import type {CityArt} from './building-art.ts'

// The old DOM wheel (also used by the standalone preview) and the live
// pxui wheel share the same painted mono sprites. The SVG is only a host.
export function wheelIcon(key:string){
 const name=key==='office'?'clinic':key
 const src=new URL(`../ui/assets/mono-${name}.webp`,import.meta.url).href
 return '<svg viewBox="0 0 64 64" aria-hidden="true"><image width="64" height="64" href="'+src+'"/></svg>'
}

// Artwork has no hit regions. The surrounding pin remains responsible for
// the click, including when the camera is moving or a radial menu is open.
export function badgeImage(id:CityArt,x:number,y:number,w:number,h=w){
 return '<use href="#site-img-'+id+'" x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'"/>'
}
const plateScale=1.5,plateOffset=1
// b-mine-marker.webp is 204 × 216. Its painted rim is centred at (102, 98).
// xMidYMid meet scales the long side into a square and retains the bottom tip.
export function badgeDialY(size:number){
 return plateOffset+(98-216/2)*plateScale*size/216
}
export function badgePlate(size=108,ready=false,y=0){
 // The mine marker has a soft halo beyond the double gold ring. Keep
 // that padding outside the visual diameter and preserve the short tip.
 return ready?badgeImage('ready',0,y,size):badgeImage('plate',0,y+plateOffset,plateScale*size)
}
function bubble(state:string,body:string){
 return '<g class="build-harvest" data-site-state="'+state+'" pointer-events="none">'+body+'</g>'
}
export const invitationBubble=bubble('summon',badgePlate(114)+badgeImage('ticket',0,-4,74))
const sizes={clinic:72,sword:83,ronin:86,build:74,ticket:71,quest:74,world:74}
export function guideBubble(key:keyof typeof sizes|'office'){
 if(key==='office')return bubble(key,badgeImage('office',0,0,92))
 return bubble(key,badgePlate(114)+badgeImage(key,0,-4,sizes[key]))
}
// The mine's repair mallet is idle. Completion uses the construction
// queue's hammer and the shop's check. Only the hammer swings.
export const repairBubble=guideBubble('build')
export const hammerBubble=bubble('finish',badgePlate(134,true)+
 '<g class="hammer-swing">'+badgeImage('finish',-6,-14,80)+'</g>'+
 '<g class="site-check">'+badgeImage('check',24,14,51)+'</g>')
