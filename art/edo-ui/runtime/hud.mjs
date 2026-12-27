// The host still owns scene selection, task visibility, commands, payment and saves.
// Only SVG presentation is substituted, in memory, before Vite parses the modules.
const virtual = 'virtual:akamatsu-hud-slices'
const resolved = '\0' + virtual

function svgModule(assets) {
  const tiles = Object.entries(assets).filter(([key]) =>
    /^(?:icon-[a-z-]+|quest-scroll|seal-order|corner-(?:red|blue)|resource|price-(?:dual|single|check|bubble)|bubble(?:-ready)?|paid|upgrade|badge|dock|dot|action|hand|tag|level)$/.test(key))
  const defs = tiles.map(([id, url]) =>
    '<symbol id="ui-cut-' + id + '" viewBox="0 0 100 100" preserveAspectRatio="none">' +
    '<image width="100" height="100" preserveAspectRatio="none" href="' + url + '"/></symbol>'
  ).join('')
  return 'export const tileDefs=' + JSON.stringify(defs) + '\n' +
    'const keys=new Set(' + JSON.stringify(tiles.map(([id]) => id)) + ')' + String.raw`
export function tile(id,x,y,w,h=w){
 if(!keys.has(id))return ''
 return '<use href="#ui-cut-'+id+'" x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'"/>'
}
export function artIcon(fallback){
 return (name,x,y,d)=>{
  const id='icon-'+(name==='jade'?'gem':name)
  return keys.has(id)?tile(id,x,y,d):fallback(name,x,y,d)
 }
}
export function markerBubble(name,size,ready=false){
 return tile(ready?'bubble-ready':'bubble',0,size*.075,size*1.1,size*1.27)+tile('icon-'+name,0,0,size*.74)
}
`
}

// An upstream layout change must never produce a silently half-skinned build.
function span(code, start, stop, markup) {
  const a = code.indexOf(start)
  const b = code.indexOf(stop, a + start.length)
  if (a < 0 || b < 0) throw new Error('HUD source changed near ' + start + ' / ' + stop)
  return code.slice(0, a) + markup + '\n' + code.slice(b)
}
function swap(code, from, to) {
  if (!code.includes(from)) throw new Error('HUD source changed near ' + from)
  return code.replace(from, () => to)
}

function feedback(code) {
  if (code.includes('const guideGlove=path(')) {
    code = swap(code, 'const guideGlove=path(', "const guideGlove=tile('hand',43,33,166,163)||path(")
  } else code = swap(code, "export const hand=()=>g('class=\"guide-hand\"',path(",
    "export const hand=()=>g('class=\"guide-hand\"',tile('hand',43,33,166,163)||path(")
  // The scene-tag renderer already owns resource bubbles, price labels
  // and hammer icons. Only the guide hand still needs the HUD skin.
  if(code.includes("from './scene-tags.ts'"))return code
  code = swap(code, "const resource=m=>m==='iron'?'sword':m", 'const resource=m=>m')
  code = span(code, '// Symbols drawn for the price pad.', '// Distinct silhouettes', '')
  code = swap(code, 'disc(iconName,60)', 'markerBubble(iconName,69,true)')
  code = swap(code, "circle(0,0,58,'#e1a64051',gold,5)", "(tile('action',0,0,125,109)||circle(0,0,58,'#e1a64051',gold,5))")
  code = swap(code, 'if(materials(q.cost).length)out+=pad(s,view,q.at,q.cost),body=\'\'', `const priced=materials(q.cost).length>0
 if(priced){out+=pad(s,view,q.at,q.cost);body=''}`)
  code = swap(code, "body+label(0,94,q.title,25)", "body+(priced?'':label(0,94,q.title,25))")
  return code
}

export default function hudSkin(assets) {
  return {
    name: 'akamatsu-hud-slices', enforce: 'pre',
    resolveId(id) { if (id === virtual) return resolved },
    load(id) { if (id === resolved) return svgModule(assets) },
    transform(source, id) {
      const file = id.replaceAll('\\', '/').split('?')[0]
      if (!/\/src\/(hud|feedback)\.js$/.test(file)) return
      const code = source.replace(/\r\n/g, '\n')
      const skinned = file.endsWith('/hud.js') ? swap(code, 'emblems(leader)', 'emblems(leader)+tileDefs') : feedback(code)
      const icons = swap(skinned, ',icon', ',icon as plainIcon')
      const hasTag = icons.includes(',tag}')
      const alias = hasTag ? swap(icons, ',tag}', ',tag as plainTag}') : icons
      return {
        code: "import {tile,tileDefs,markerBubble,artIcon} from '" + virtual + "'\n" +
          "const icon=artIcon(plainIcon)\n" + (hasTag ? String.raw`
function tag(x,y,name,level,color){
 const w=name.length*25+62
 const plate=tile('tag',0,0,w,49)
 if(!plate||color==='#be4327')return plainTag(x,y,name,level,color)
 return at(x,y,plate+tile('level',21-w/2,0,47)+num(21-w/2,0,level,22)+txt(18,0,name,23,white,'middle','print'))
}
` : '') + alias,
        map: null,
      }
    },
  }
}
