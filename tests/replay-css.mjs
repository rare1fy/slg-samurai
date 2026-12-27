import {readFileSync} from 'node:fs'

// The two standalone replays use esbuild with an empty CSS loader, unlike Vite.
export function replayCss(...scenes){
 return ['game','fonts/type','land-scenes',...scenes]
  .map(name=>readFileSync('src/'+name+'.css','utf8')).join('\n')
  .replace(/\.\/(?:fonts\/)?(land|reading|strong|print)\.woff/g,(_,name)=>
   'data:font/woff;base64,'+readFileSync('src/fonts/'+name+'.woff').toString('base64'))
}
