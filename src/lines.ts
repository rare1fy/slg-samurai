import pickups from '../voice/recording/playback.json' with {type:'json'}
import script from '../voice/recording/script.json' with {type:'json'}

// Subtitle choice is independent of casting and playback. URL parameters also
// work on the standalone file build without touching the player's save.
export const subtitleLanguage = new URLSearchParams(globalThis.location?.search).get('subtitles')==='ja'?'ja':'zh'
export const voiceLanguage=new URLSearchParams(globalThis.location?.search).get('voice')??'ja'
const byId=new Map([...script,...pickups].map(row=>[row.id,row]))

// Old takes reuse positional keys. Only an exact match may supply a translation.
// The Chinese source always wins over a stale export from the recording tool.
export function dialogue(id:string,original:string):string{
 const row=byId.get(id)
 return subtitleLanguage==='ja'&&row?.zh===original?row.ja:original
}

// The narrative dialog uses textContent. Trial and incident captions are
// inserted into HTML/SVG and need escaping at the point of insertion.
export function escapeLine(text:string){
 return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
}
