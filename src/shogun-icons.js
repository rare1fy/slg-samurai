// Atlas cells are trimmed in viewBox space. The PNG stays intact and loads once.
import source from '../art/shogun/edo-relief.webp?inline'
const frames={
 hero:[23,13,257,267],world:[281,25,253,230],city:[514,13,247,255],fan:[761,61,234,185],quest:[982,37,257,225],
 build:[42,285,219,234],research:[269,268,237,249],gift:[508,280,244,241],lantern:[755,268,226,254],wanted:[988,277,246,244],
 siege:[23,522,252,232],alliance:[272,525,237,232],mail:[508,538,242,197],bag:[751,529,238,215],chat:[992,539,250,209],
 daily:[32,772,219,229],trade:[260,779,249,224],secret:[520,769,234,221],radar:[767,746,201,259],tools:[992,773,234,223],
 food:[35,1010,225,223],wood:[263,1013,243,221],iron:[511,1031,237,197],gem:[764,1010,198,225],coin:[991,1007,232,238]
}
export const symbols='<image id="edo-items" width="1254" height="1254" href="'+source+'"/>'+
 Object.entries(frames).map(([key,[x,y,w,h]])=>{
  // Projecting a non-square symbol into a square viewport exposes adjacent icons
  // in the transparent margins. Mask the few interleaved corners as well.
  const edge={city:'514,13 761,13 761,268 514,268 514,183 537,147 537,13',world:'281,25 534,25 534,80 515,174 515,255 281,255',
   fan:'761,61 995,61 995,167 897,246 761,246',quest:'1005,37 1239,37 1239,262 982,262 982,193 1005,163'}[key]
  return '<clipPath id="edo-cut-'+key+'">'+(edge?'<polygon points="'+edge+'"/>':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>')+
   '</clipPath><symbol id="shogun-'+key+'" viewBox="'+[x,y,w,h].join(' ')+'" overflow="hidden"><use href="#edo-items" clip-path="url(#edo-cut-'+key+')"/></symbol>'
 }).join('')
export function mark(key,x,y,w,h=w){
 if(!Object.prototype.hasOwnProperty.call(frames,key))return ''
 const [, ,width,height]=frames[key],ratio=Math.min(w/width,h/height)
 w=width*ratio;h=height*ratio
 return '<use href="#shogun-'+key+'" x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'"/>'
}
