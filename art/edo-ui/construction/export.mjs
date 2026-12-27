// Cut the two original atlases, keeping alpha on the brush buttons.
// Run from project root with FFMPEG set when ffmpeg isn't on PATH.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const here='art/edo-ui/construction/'
function cut(source,name,left,top,width,height,w,h){
 const input=here+source+'.png',png=readFileSync(input)
 if(png.readUInt32BE(16)!==1254||png.readUInt32BE(20)!==1254)throw Error('Check the atlas sizing before exporting.')
 execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-i',input,'-vf',
  'crop='+[width,height,left,top].join(':')+',scale='+w+':'+h+':flags=lanczos','-frames:v','1','-c:v','libwebp','-q:v','93','ui/assets/'+name+'.webp'])
}
;['town','farm','mine','mill'].forEach((art,i)=>{
 // The reflection at the bottom of the first strip overhangs the next cell.
 const y=[2,342,629,942][i],bottom=[312,625,939,1253][i]
 cut('panoramas','view-'+art,0,y,1254,bottom-y,896,224)
})
;['red','pine','pale','ink'].forEach((name,i)=>{
 cut('brush','brush-'+name,15,[111,409,708,1007][i],1224,179,768,114)
})
