// Keep the two identifying marks in the same portrait coordinates on the
// scroll, the handheld record and both sides of the comparison.
const marks=[
 {d:'M205 140l22-17m-15 6 4 6m2-10 4 6',color:'#91301b',width:2.5},
 {d:'M60 286l-3 6m15-3-3 6m14-1-4 6m15-1-5 6m15 1-5 6m13 2-5 6',color:'#ffdd98',width:3}
]

export const likenessOverlay='<svg viewBox="0 0 396 405" fill="none" aria-hidden="true">'+
 marks.map(({d,color,width})=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'"/>').join('')+'</svg>'

export function markLikeness(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){
 c.save()
 c.translate(x,y)
 c.scale(w/396,h/405)
 for(const {d,color,width} of marks){
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke(new Path2D(d))
 }
 c.restore()
}
