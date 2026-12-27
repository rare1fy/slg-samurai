export function img(src,size=32){
 const link=/[/.]/.test(src)?src:'../../ui/assets/'+src+(src==='ceremony-rays'||src==='hero-glow'||src==='hero-fade'||src==='hero-band'?'.png':'.webp')
 return '<img class="u-img" style="width:'+size+'px;height:'+size+'px" alt="" src="'+link+'">'
}
export function icon(src,size=24){return img('mono-'+src,size)}
export function crest(size=32){
 return '<svg class="u-crest" width="'+size+'" height="'+size+'" viewBox="-50 -50 100 100" fill="currentColor">'+[0,72,144,216,288].map(a=>'<path transform="rotate('+a+')" d="M-2 -12 C-8 -11 -19 -14 -20 -26 Q-20 -40 -6 -44 L0 -37 L6 -44 Q20 -40 20 -26 C19 -14 8 -11 2 -12 L0 -24Z"/>').join('')+'<circle r="7"/><circle r="48" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>'
}
export function head(title,right=''){return '<div class="u-head"><span class="u-back"></span><div class="u-heading"><i></i>'+title+'<i></i></div><aside>'+right+'</aside></div>'}
export function btn(title,tone='gold'){return '<div class="u-button u-'+tone+'"><span>'+title+'</span></div>'}
export function tabs(arr,n=0){return '<div class="u-tabs">'+arr.map((t,i)=>'<div class="'+(n===i?'on':'')+'">'+t+'</div>').join('')+'</div>'}
export function item(src,n='',tone='gold',size=50){return '<span class="u-item u-it-'+tone+'" style="height:'+size+'px;width:'+size+'px">'+img(src,Math.round(size*.85))+(n!==''?'<strong style="font-size:'+Math.max(10,Math.round(size*.235))+'px">'+n+'</strong>':'')+'</span>'}
export function bar(p,tone='gold'){return '<div class="u-bar"><i class="u-'+tone+'" style="width:'+Math.min(100,Math.max(.5,p*100))+'%"></i></div>'}
export function close(){return '<span class="u-close"></span>'}
export function backdrop(scene='town'){return '<div class="u-shade" style="background-image:url('+scene+'.png)"></div>'}
export function panel(title,inner,w=370){return '<div class="u-modal" style="width:'+w+'px"><div class="u-modalTitle">'+crest(22)+'<b>'+title+'</b>'+close()+'</div><div class="u-modalBody">'+inner+'</div></div>'}
export function dot(n=''){return '<i class="u-dot">'+n+'</i>'}

