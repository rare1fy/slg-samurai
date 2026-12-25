import {readdirSync,readFileSync,existsSync} from 'node:fs'

// Build a bank for the offline HTML. Never enumerate the audition folders or
// copy the local model, history files or Chinese masters into the game.
export function audioSource(rehearsal=false){
 const bank={}
 for(const folder of ['akamatsu/ja','akamatsu/zh','bgm','fx','']){
  const dir='src/audio/'+folder
  if(folder.startsWith('akamatsu/')&&!existsSync(dir))continue
  for(const name of readdirSync(dir)){
   if(!/\.(mp3|ogg)$/i.test(name))continue
   const key=folder==='bgm'?name.split('-')[0]:(folder?folder+'/':'')+name.slice(0,-4)
   if(rehearsal&&folder==='bgm'&&!['01','03','05','09'].includes(key))continue
   const data=readFileSync(dir+'/'+name)
   if(data.length<900)throw Error('Incomplete audio: '+name)
   bank[key]='data:audio/'+(name.endsWith('.ogg')?'ogg':'mpeg')+';base64,'+data.toString('base64')
  }
 }
 return 'export const bank='+JSON.stringify(bank)
}
