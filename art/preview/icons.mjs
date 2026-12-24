export const g=(attributes,body)=>'<g '+attributes+'>'+body+'</g>'
export const circle=(x,y,r,fill,s='none',w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'"/>'
export const rect=(x,y,w,h,fill,s='none',sw=0,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+sw+'"/>'
export const path=(d,fill,s='none',w=0)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'"/>'
// Bounding boxes for UI sprites in the transparent 1254px master.
const atlas={
 portrait:[18,19,250,268], food:[282,46,224,227], wood:[508,52,240,218], herb:[750,45,234,225], gem:[988,54,250,208],
 coin:[25,296,236,227], sword:[272,286,230,238], build:[520,293,207,231], gift:[750,287,230,234], quest:[990,288,244,232],
 city:[17,527,244,236], star:[274,538,227,215], alliance:[500,530,249,230], mail:[749,568,229,169], bag:[985,531,246,226],
 hero:[17,775,248,230], world:[267,772,234,221], ronin:[501,769,242,229], horse:[747,764,234,235], search:[991,770,232,228],
 clinic:[16,1009,250,226], fan:[269,1029,248,195], lantern:[529,1001,200,238], help:[737,1032,259,183], potion:[1001,1000,233,242]
}
export function icon(name,x,y,size){
 const [u,v,w,h]=atlas[name]
 return '<svg x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'" viewBox="'+[u,v,w,h].join(' ')+'" overflow="hidden"><use href="#sprites"/></svg>'
}
export const defs=Object.entries({
 top:['#366da9','#4c8dcc'],bottom:['#599ed8','#3966aa'],bubble:['#ffffff','#fff2d5'],
 jade:['#6beeda','#13ae98'],gold:['#ffe783','#ffae36'],blue:['#82d5ff','#3982c8'],
 tag:['#3879a4','#31618e'],ink:['#203f5bd4','#24344cbd'],fade:['#20324ace','#26395712'],
 peach:['#fff9e9','#ffe7ae'],pale:['#e7f8ff','#aeceee']
}).map(([id,c])=>'<linearGradient id="'+id+'" x2="'+(id==='fade'?1:0)+'" y2="'+(id==='fade'?0:1)+'">'+c.map((f,i)=>'<stop offset="'+i+'" stop-color="'+f+'"/>').join('')+'</linearGradient>').join('')
