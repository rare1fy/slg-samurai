import fs from 'node:fs'
import path from 'node:path'
function change(code,from,to){
 if(!code.includes(from))throw new Error('对白接口已变化 '+from)
 return code.replace(from,()=>to)
}
function main(s){
 s=change(s,'if(s.line!==oldLine)s.lineTime=0',[
  'if(s.line!==oldLine)s.lineTime=0',
  ' play.dataset.line=String(s.line)',
  " play.dataset.talk=s.phase==='enter'?'':s.dialogue",
  ' if(s.dialogue)view.refreshSpeakingFace(s)'
 ].join('\n'))
 s=change(s,'if(document.hidden){stopSounds();stopInput();save()}','if(document.hidden){stopSounds(true);stopInput();save()}')
 return s
}
function view(s){
 const mark="if(line&&s.phase!=='enter')this.faces("
 const start=s.indexOf(mark)
 if(start<0)throw Error('Portrait interface changed')
 const call=s.slice(start,s.indexOf('\n',start))
 const clock='s.lineTime<line[1].length/25?s.lineTime:-1'
 const updated=change(call,clock,'(clock?clock.playing:s.lineTime<line[1].length/25)?s.lineTime:-1')
 return "import {voiceClock} from './voice.ts'\n"+change(s,call,[
  'this.refreshSpeakingFace(s)',
  ' }',
  ' refreshSpeakingFace(s:State){',
  "  if(!s.dialogue||s.phase==='enter')return",
  '  const t=s.clock,line=scenes[s.dialogue]?.lines[s.line]',
  "  const clock=voiceClock(s.dialogue+'_'+s.line)",
  '  '+updated
 ].join('\n'))
}
export default function dialogPlugin(root){
 const voices=fs.readdirSync(path.join(root,'src/audio/akamatsu/ja')).filter(f=>/\.(mp3|ogg)$/i.test(f)).sort().map(f=>f.slice(0,-4))
 const plugin={
  name:'edo-dialogue',enforce:'pre',
  transform(src,id){
   const f=id.replaceAll('\\','/').split('?')[0]
   if(!/\/src\/(main|view|incident|land-scenes|mix)\.ts$/.test(f))return
   let s=src.replaceAll('\r\n','\n')
   if(f.endsWith('/main.ts'))s=main(s)
   if(f.endsWith('/view.ts'))s=view(s)
   if(f.endsWith('/incident.ts')){
    s=change(s,'function stopSounds(){','function stopSounds(keepLine=false){')
    s=change(s,'stopVoice();for(const el of voices)','if(!keepLine)stopVoice();for(const el of voices)')
    if(!s.includes('function paymentSound('))s+="\nexport function paymentSound(done=false){fx(done?'buildDone':'coins')}\n"
   }
   if(f.endsWith('/land-scenes.ts')){
    s=change(s,'layer.onpointerdown=layer.onpointerup=event=>event.stopPropagation()',[
     'let pressed=-1',
     ' layer.onpointerdown=event=>{event.stopPropagation();pressed=index}',
     ' layer.onpointerup=event=>event.stopPropagation()'
    ].join('\n'))
    s=change(s,'else if(duration&&age>.15)',"else if(duration&&(!event.detail||pressed===index))")
   }
   if(f.endsWith('/mix.ts')){
    // A pending autoplay retry must not start a stale line on pointerup
    // just before the click selects the next subtitle.
    s=change(s,"if((e.target as Element)?.id!=='enable-audio')unlock()",
     "if((e.target as Element)?.id!=='enable-audio'&&document.getElementById('story')?.hidden&&!document.querySelector('#prologue[data-line],#land-scene,#play[data-phase=raid],#play[data-phase=bridge],#play[data-phase=rescue]'))unlock()")
    s=change(s,"document.addEventListener('keydown',unlock,true)",
     "document.addEventListener('keydown',e=>{if(document.getElementById('story')?.hidden||![' ','Enter','Escape'].includes(e.key))unlock()},true)")
   }
   return {code:s,map:null}
  }
 }
 return {plugin,voices}
}
