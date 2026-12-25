// Import only an empty destination on the first run. Old UI keys stay intact.
// Each profile carries its own battle save so unrelated campaigns never mix.
try {
 const marker='akamatsu-ui-import-v1'
 if(localStorage.getItem(marker)===null){
  for(const profile of ['story','demo']){
   const name=profile+'-v2'
   if(localStorage.getItem('akamatsu-'+name)!==null)continue
   for(const suffix of [name,'battle-'+profile+'-v1']){
    const old=localStorage.getItem('akamatsu-edo-ui-'+suffix)
    if(old!==null&&localStorage.getItem('akamatsu-'+suffix)===null)localStorage.setItem('akamatsu-'+suffix,old)
   }
  }
  const sound=localStorage.getItem('akamatsu-edo-ui-sound')
  if(sound!==null&&localStorage.getItem('akamatsu-sound')===null)localStorage.setItem('akamatsu-sound',sound)
  localStorage.setItem(marker,'1')
 }
}catch{/* Storage can be disabled on file: URLs. Play in memory. */}
export {}

