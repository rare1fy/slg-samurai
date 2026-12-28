// Faceted expression shapes share a single mesh and the
// block head's vertex-colored material (Dyed cloth): zero pixel stickers,
// zero anime eye shine/blush, razor-sharp at any zoom and automatically
// compatible with 3D mud shaders and flat-shaded samurai silhouettes.
import * as T from 'three'
import {fitHead} from './likeness.js'

const UNIT = 0.002
const HEAD_Y = 235
const CREASE = 12

// Exact front/cheek plane depth of model.js head() across y in [125, 232].
const cheekZ = x => 54 - Math.max(0, Math.abs(x) - CREASE) * 0.408

const mixHex = (a, b, t) => {
  const ch = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

// All named Edo cast members (heroes, officers, bosses, townsfolk artisans,
// and named convicts such as 146 Tsuchiya Isaburo) carry sculpted brows,
// restrained geometric eyes, age planes, and distinct expressions.
// Only unnamed distant crowd extras that explicitly opt in stay simplified.
const FACELESS_IDS = new Set()

function isFaceless(cfg) {
  if (cfg?.faceless) return true
  const num = parseInt(String(cfg.id ?? cfg.seed ?? 0), 10)
  return FACELESS_IDS.has(num)
}

// Clip a 2D polygon against half-plane x >= bound (side = 1) or x <= bound (side = -1).
function clipHalfX(poly, bound, side) {
  if (!poly.length) return []
  const out = []
  const inside = p => side > 0 ? p[0] >= bound - 1e-6 : p[0] <= bound + 1e-6
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]
    const ina = inside(a), inb = inside(b)
    if (ina && inb) {
      out.push(b)
    } else if (ina && !inb) {
      const t = (bound - a[0]) / (b[0] - a[0])
      out.push([bound, a[1] + (b[1] - a[1]) * t])
    } else if (!ina && inb) {
      const t = (bound - a[0]) / (b[0] - a[0])
      out.push([bound, a[1] + (b[1] - a[1]) * t], b)
    }
  }
  return out
}

// Split a 2D polygon across the two vertical cheek creases x = -12 and x = +12
// so every triangle hugs the faceted head surface with zero floating seams.
function splitCreases(poly) {
  const pieces = []
  const left = clipHalfX(poly, -CREASE, -1)
  if (left.length >= 3) pieces.push(left)
  const mid = clipHalfX(clipHalfX(poly, -CREASE, 1), CREASE, -1)
  if (mid.length >= 3) pieces.push(mid)
  const right = clipHalfX(poly, CREASE, 1)
  if (right.length >= 3) pieces.push(right)
  return pieces
}

// Ensure CCW winding in guide (x right, y down) -> CW in 3D (x right, y up) so +Z faces outward.
function orientFront(poly) {
  let area2 = 0
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]
    area2 += x0 * y1 - x1 * y0
  }
  // In guide coords (Y down), negative shoelace area gives +Z outward normal in 3D (Y up).
  return area2 > 0 ? poly.slice().reverse() : poly
}

function mirrorX(poly, s) {
  return s < 0 ? poly.map(([x, y]) => [-x, y]) : poly
}

function buildFaceGeometry(cfg) {
  const pos = []
  const colors = []
  const v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3()
  const e1 = new T.Vector3(), e2 = new T.Vector3(), n = new T.Vector3()

  // Exact same baked directional facet shading as art/kagehisa-block/model.js.
  function tri(hex, a, b, c, shade = true) {
    v0.set(a[0], a[1], a[2])
    v1.set(b[0], b[1], b[2])
    v2.set(c[0], c[1], c[2])
    e1.subVectors(v1, v0)
    e2.subVectors(v2, v0)
    n.crossVectors(e1, e2)
    if (n.lengthSq() < 1e-10) return
    n.normalize()
    const col = new T.Color(hex)
    if (shade) {
      col.multiplyScalar(
        1 + 0.2 * Math.max(0, n.y) + 0.035 * n.z
          - 0.44 * Math.max(0, -n.y)
          - 0.13 * Math.abs(n.x) - 0.045 * n.x
      )
    }
    for (const p of [v0, v1, v2]) {
      pos.push(p.x * UNIT, p.y * UNIT, p.z * UNIT)
      colors.push(col.r, col.g, col.b)
    }
  }

  const pt = (x, y, dz) => [x, HEAD_Y - y, cheekZ(x) + dz]

  // Flush polygonal decal hugged tight against the head planes (no Z-fighting).
  function flat(hex, poly2d, offsetZ = 0.35, shade = true) {
    for (const piece of splitCreases(poly2d)) {
      const p = orientFront(piece)
      const p0 = pt(p[0][0], p[0][1], offsetZ)
      for (let i = 2; i < p.length; i++) {
        tri(hex, p0, pt(p[i - 1][0], p[i - 1][1], offsetZ), pt(p[i][0], p[i][1], offsetZ), shade)
      }
    }
  }

  // Sculpted 3D relief prism following the head contour (top highlight + dark underside!).
  function relief(hex, poly2d, baseZ = 0.25, thickZ = 2.2) {
    for (const piece of splitCreases(poly2d)) {
      const p = orientFront(piece)
      const topZ = baseZ + thickZ
      const f0 = pt(p[0][0], p[0][1], topZ)
      for (let i = 2; i < p.length; i++) {
        tri(hex, f0, pt(p[i - 1][0], p[i - 1][1], topZ), pt(p[i][0], p[i][1], topZ), true)
      }
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length]
        const fa = pt(a[0], a[1], topZ), fb = pt(b[0], b[1], topZ)
        const ba = pt(a[0], a[1], baseZ), bb = pt(b[0], b[1], baseZ)
        tri(hex, fa, ba, bb, true)
        tri(hex, fa, bb, fb, true)
      }
    }
  }

  const {
    temper = 'stern', mark = 'none', age = 30,
    skin = 0xe2a47f, hair = 0x312933, sex = 'm',
  } = cfg
  const idStr = String(cfg.id ?? '')
  const seed = (cfg.seed || 0) >>> 0
  const female = sex === 'f'
  const senior = age >= 54
  const faceless = isFaceless(cfg)
  const hasMask = cfg.style === 'mask' || idStr === '174'
  const hasMoustache = mark === 'moustache' || mark === 'beard' || idStr === '138'
  const hasBeard = mark === 'beard' || idStr === '138'
  const hasPatch = mark === 'patch'
  const {profile}=cfg
  const baseProp = cfg.prop
  const isVariant = /-(cell|held|work)$/.test(idStr)
  const artisanCivilian = ['saki', 'ume', 'shizu'].includes(profile) || seed === 106
  const restrained = baseProp === 'prison' || (!artisanCivilian && (baseProp === 'patch' || baseProp === 'apron')) || (isVariant && (baseProp === 'patch' || baseProp === 'apron'))

  // Palette derived cleanly from character hair and skin (warm cohesive low-poly values).
  const deepInk = mixHex(hair, 0x141016, 0.78)
  const silverFacial = senior || profile === 'moritsuna' || profile === 'naizen' || seed === 119
  const newWhiteBrow = profile === 'genpachi' || profile === 'shosuke' || profile === 'isuke' || profile === 'soan'
  const softSilverBrow = profile === 'shizu' || profile === 'yoshino' || seed === 103
  const browCol = seed === 119
    ? mixHex(hair, 0xdad6d0, 0.14)
    : silverFacial
      ? mixHex(hair, 0xeeebe5, profile === 'genzo' || profile === 'moritsuna' ? 0.38 : newWhiteBrow ? 0.40 : softSilverBrow ? 0.34 : 0.22)
      : mixHex(hair, 0x1b151a, 0.32)
  const beardCol = silverFacial ? mixHex(hair, 0xded9d1, profile === 'genzo' || profile === 'moritsuna' ? 0.30 : newWhiteBrow ? 0.32 : 0.16) : mixHex(hair, 0x1a151b, 0.18)
  const socketCol = mixHex(skin, 0x6b2c1a, female ? 0.11 : (temper === 'fierce' || senior ? 0.28 : 0.20))
  const creaseCol = mixHex(skin, 0x5c2418, 0.18)
  const mouthMaleCol = mixHex(skin, 0x3a1816, 0.56)
  const mouthFemCol = senior ? mixHex(skin, 0x8f3a36, 0.58) : mixHex(skin, 0xa82e2b, 0.74)
  const eyeCol = female ? mixHex(hair, 0x12151e, 0.82) : 0x151116

  if(seed===139)flat(0x773f2c,[[-39,176],[-35,172],[-31,177],[-35,181]],.65,false)
  if (profile === 'yashichi' || profile === 'tsuru') {
    for (const s of [-1,1]) {
      for (const [x,y,r] of [[21,178,1.7],[28,183,1.6],[35,176,2.2],[40,184,1.7],[15,183,1.3]]) {
        const v=y+(s<0?1:-1)
        flat(0xa35232,mirrorX([[x-r,v],[x,v-r],[x+r,v],[x,v+r]],s),.45,false)
      }
    }
  } else if (mark === 'freckles' && !hasMask && ['ume', 'harukichi', 'akane'].includes(profile)) {
    const freckCol = mixHex(skin, 0x8e4226, profile === 'harukichi' ? 0.46 : 0.38)
    for (const s of [-1, 1]) {
      for (const [x, y, r] of [[19, 178, 1.5], [27, 182, 1.6], [34, 177, 1.7], [38, 184, 1.4]]) {
        const v = y + (s < 0 ? 0.8 : -0.8)
        flat(freckCol, mirrorX([[x - r, v], [x, v - r], [x + r, v], [x, v + r]], s), 0.42, false)
      }
    }
  }
  if (profile==='jinroku'||profile==='genji'||profile==='soji'||profile==='genzo'||profile==='sohei'||profile==='sobei'||profile==='rikizo') {
    relief(mixHex(skin,0x773321,.19),[[-9,179],[-4,173],[6,174],[11,182],[3,186],[-7,184]],.3,3)
  }
  // Master Blacksmith Tetsunosuke (175): bold signature geometric black key/spiral tattoo on right brow/temple.
  if (profile==='tetsunosuke') {
    flat(0x1b1822,[[-48,108],[-26,108],[-26,114],[-48,114]],.55,false)
    flat(0x1b1822,[[-48,114],[-42,114],[-42,138],[-48,138]],.55,false)
    flat(0x1b1822,[[-48,132],[-28,132],[-28,138],[-48,138]],.55,false)
    flat(0x1b1822,[[-34,120],[-28,120],[-28,132],[-34,132]],.55,false)
    flat(0x1b1822,[[-42,120],[-34,120],[-34,125],[-42,125]],.55,false)
  }
  // Sumo Wrestler Rikizo (131): pale vertical scar cutting through right eyebrow.
  if (profile==='rikizo') {
    flat(mixHex(skin,0xf4dfd0,.55),[[-28,132],[-23,132],[-26,158],[-31,158]],.54,false)
  }
  if (profile==='araki'||profile==='shino') {
    const s=profile==='shino'?-1:1
    flat(mixHex(skin,0x802018,.71),mirrorX([[46,169],[43,177],[18,197],[24,188]],s),.54,false)
    if(profile==='araki'){
      flat(0x7e392e,[[24,176],[30,177],[43,193]],.61,false)
      relief(beardCol,[[-48,185],[-39,207],[-12,226],[14,226],[39,204],[48,185],
       [46,214],[18,232],[-19,232],[-46,214]],.4,2.2)
      for(const side of [-1,1])flat(beardCol,mirrorX([[2,190],[14,189],[25,198],[12,194],[2,194]],side),.5,false)
    }
  }
  if (profile==='denji'){
    flat(0xed9324,[[-50,173],[-15,188],[-36,188],[-49,203],[-43,188]],.65,false)
  }

  // 1) SCULPTED FACIAL HAIR / STUBBLE / WAR PAINT / SCARS / GLASSES (both Tier 1 & Tier 2)
  if (!hasMask) {
    if (profile === 'shigenobu') {
      // Kurose Shigenobu (138): sleek sculpted ronin chin goatee + sharp jawline trim (never a heavy lumberjack block).
      relief(beardCol, [
        [-22, 211], [22, 211], [19, 230], [0, 235], [-19, 230],
      ], 0.35, 2.8)
    } else if (profile === 'kuro') {
      // Warden Kuro (150): neat trimmed magistrate chin & jaw beard.
      relief(beardCol, [
        [-40, 198], [-28, 212], [28, 212], [40, 198],
        [42, 216], [28, 231], [-28, 231], [-42, 216],
      ], 0.32, 2.6)
    } else if (profile === 'kanemitsu') {
      // Elder Kanemitsu (167): slender scholarly white chin goatee.
      relief(beardCol, [
        [-24, 208], [24, 208], [18, 233], [-18, 233],
      ], 0.35, 2.8)
    } else if (profile === 'isuke') {
      // Veteran Miner Kanayama Isuke (117, busts/117.webp): trimmed silver chin & jaw goatee framing his stern mouth.
      relief(beardCol, [
        [-31, 206], [-18, 211], [18, 211], [31, 206],
        [27, 229], [0, 234], [-27, 229],
      ], 0.34, 2.8)
    } else if (hasBeard) {
      // Bold Police-Chief faceted jaw & chin beard band wrapping cleanly across both cheeks.
      const thick = ['yagoro','juzo','naizen','tadanobu'].includes(profile) ? 4.0 : 3.0
      relief(beardCol, [
        [-47, 186], [-37, 206], [-18, 212], [18, 212], [37, 206], [47, 186],
        [49, 214], [38, 231], [-38, 231], [-49, 214],
      ], 0.3, thick)
    } else if (mark === 'stubble') {
      // Subtle warm-toned lower jaw bevel (zero grey mask edge or pixel dots).
      const stubCol = mixHex(skin, 0x4b261c, 0.13)
      flat(stubCol, [
        [-43, 206], [-24, 211], [24, 211], [43, 206],
        [45, 216], [36, 231], [-36, 231], [-45, 216],
      ], 0.24, true)
    }

    if (hasMoustache) {
      // Tailored moustaches so elder walrus, curled merchant, silver handlebar and thin ronin styles read distinctly.
      const mCol = mixHex(beardCol, 0x120f14, silverFacial ? 0.04 : 0.12)
      if (profile === 'moritsuna') {
        // Thick upturned silver handlebar moustache (ceremony-152.webp).
        relief(mCol, [
          [0, 183], [16, 184], [36, 194], [46, 186], [45, 196], [31, 205],
          [14, 198], [0, 197], [-14, 198], [-31, 205], [-45, 196], [-46, 186], [-36, 194], [-16, 184],
        ], 0.65, 4.4)
      } else if (profile === 'sobei') {
        // Thin curled upturned smug merchant moustache (busts/156.webp).
        relief(mCol, [
          [0, 188], [15, 190], [32, 193], [40, 185], [38, 194], [28, 199],
          [12, 196], [0, 195], [-12, 196], [-28, 199], [-38, 194], [-40, 185], [-32, 193], [-15, 190],
        ], 0.6, 3.0)
      } else if (profile === 'tetsunosuke' || profile === 'genzo') {
        // Massive thick drooping walrus moustache (busts/139.webp & busts/175.webp).
        const outer = profile === 'tetsunosuke' ? 44 : 42
        const drop = profile === 'tetsunosuke' ? 218 : 216
        relief(mCol, [
          [0, 182], [18, 184], [outer, 201], [outer - 3, drop],
          [18, 202], [0, 199], [-18, 202], [-outer + 3, drop],
          [-outer, 201], [-18, 184],
        ], 0.65, 4.8)
      } else if (profile === 'shigenobu') {
        // Crisp narrow ronin moustache framing the mouth cleanly.
        relief(mCol, [
          [0, 187], [14, 189], [31, 200], [28, 206],
          [13, 196], [0, 194], [-13, 196], [-28, 206], [-31, 200], [-14, 189],
        ], 0.55, 3.0)
      } else if (profile === 'shosuke') {
        // Elder Farmer Inada Shosuke (111, ceremony-111.webp): warm arched snowy-white moustache framing his sunny smile.
        relief(mCol, [
          [0, 184], [15, 186], [36, 196], [34, 204],
          [15, 196], [0, 194], [-15, 196], [-34, 204], [-36, 196], [-15, 186],
        ], 0.62, 3.6)
      } else if (profile === 'isuke') {
        // Veteran Miner Kanayama Isuke (117, busts/117.webp): arched stern silver moustache curving cleanly down corners.
        relief(mCol, [
          [0, 184], [15, 186], [35, 202], [32, 212],
          [16, 197], [0, 195], [-16, 197], [-32, 212], [-35, 202], [-15, 186],
        ], 0.62, 3.6)
      } else if (profile === 'soan') {
        // Wood Store Keeper Kurata Soan (122, ceremony-122.webp): neat curved snowy-white keeper moustache.
        relief(mCol, [
          [0, 185], [16, 187], [38, 198], [35, 205],
          [16, 197], [0, 195], [-16, 197], [-35, 205], [-38, 198], [-16, 187],
        ], 0.62, 3.6)
      } else {
        const drop = senior ? 213 : 207
        const outer = senior ? 41 : 36
        const topY = senior ? 184 : 186
        const midY = senior ? 198 : 196
        relief(mCol, [
          [0, topY], [15, topY + 3], [outer, 201], [outer - 3, drop],
          [16, midY + 3], [0, midY], [-16, midY + 3], [-outer + 3, drop],
          [-outer, 201], [-15, topY + 3],
        ], 0.6, 4.0)
      }
    }
  }

  // Sculpted battle paint (Kabuki kumadori slashes — triple angled marks on Genjuro 166, paired stripes on Fumi 118, broad bars on Tomekichi 159)
  if (mark === 'paint' && !hasMask) {
    if (profile === 'genjuro') {
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          flat(0xb82b25, mirrorX([[18 + k * 7, 178 + k * 3], [22 + k * 7, 176 + k * 3], [25 + k * 7, 194 + k * 2], [21 + k * 7, 196 + k * 2]], s), 0.38, false)
        }
      }
    } else if (profile === 'fumi') {
      // Sunagawa Fumi (118, ceremony-118.webp): crisp paired thin horizontal vermilion cheek stripes on both cheeks.
      for (const s of [-1, 1]) {
        flat(0xaa3028, mirrorX([[18, 177.5], [41, 176], [41.5, 181], [18.5, 182.5]], s), 0.40, false)
        flat(0xaa3028, mirrorX([[19.5, 185.5], [40.5, 184], [41, 189], [20, 190.5]], s), 0.40, false)
      }
    } else {
      for (const s of [-1, 1]) {
        flat(0xa82824, mirrorX([[16, 178], [42, 172], [44, 181], [19, 186]], s), 0.36, true)
        flat(0x9a2420, mirrorX([[21, 190], [43, 185], [44, 191], [24, 196]], s), 0.36, true)
      }
    }
  }

  // Sculpted diagonal scar (clean razor wedge sitting cleanly behind eye & brow layers)
  if (mark === 'scar') {
    const scarCol = mixHex(skin, 0x7b221e, 0.72)
    if (idStr === '141') {
      // Kagehisa's signature vertical brow/forehead scar on viewer's left (character right, x < 0)
      flat(scarCol, [[-23, 129], [-19.5, 129], [-21.5, 152], [-25, 152]], 0.34, false)
    } else if (seed===171) {
      // His right cheek (viewer left), between the eye and the black wrap.
      flat(scarCol,[[-17,169],[-25,176],[-42,182],[-32,174]],.65,false)
    } else if (profile === 'gonroku') {
      flat(scarCol, [[-24,128],[-19,128],[-37,187],[-47,210],[-40,183]],.36,false)
    } else if (!hasMask) {
      const s = seed % 2 ? 1 : -1
      flat(scarCol, mirrorX([[18, 146], [21.5, 146], [33.5, 196], [30, 196]], s), 0.33, false)
    }
  }

  // 3D rectangular glasses (exact Police Chief detective/director style — open frames so eyes read cleanly!)
  if (mark === 'glasses') {
    const frameCol = 0x222026
    // Nose bridge
    relief(frameCol, [[-9, 159], [9, 159], [9, 163.5], [-9, 163.5]], 1.4, 2.8)
    for (const s of [-1, 1]) {
      // Open crisp rectangular frames (eyes & socket show cleanly inside, just like Police Chief director_m_2)
      relief(frameCol, mirrorX([[8, 152], [41, 152], [41, 156.5], [8, 156.5]], s), 1.4, 3.0)
      relief(frameCol, mirrorX([[8, 173], [41, 173], [41, 177.5], [8, 177.5]], s), 1.4, 3.0)
      relief(frameCol, mirrorX([[8, 156], [12.5, 156], [12.5, 174], [8, 174]], s), 1.4, 3.0)
      relief(frameCol, mirrorX([[36.5, 156], [41, 156], [41, 174], [36.5, 174]], s), 1.4, 3.0)
      // Side temple arm wrapping toward ear
      relief(frameCol, mirrorX([[40, 157], [50, 158], [50, 162.5], [40, 161.5]], s), 1.0, 2.2)
    }
  }

  // Tier 2 faceless NPCs stop right here — crisp, clean, sculptural Police Chief silhouettes!
  if (faceless) {
    return finishGeo(pos, colors)
  }

  // 2) TIER 1 SCULPTED POLICE CHIEF FEATURES (Named Cast / Heroes / Officers / Bosses / Named Artisans)
  // Subtle forehead brow line on seniors & weathered craftsmen (clean minimal bar, no pixel clutter)
  if (senior && !hasMask) {
    flat(creaseCol, [[-17, 134], [17, 134], [15, 136.5], [-15, 136.5]], 0.30, true)
  } else if ((seed === 102 || seed === 119) && !hasMask) {
    flat(mixHex(skin, 0x5c2418, 0.13), [[-14, 135], [14, 135], [12, 137.2], [-12, 137.2]], 0.30, true)
  }
  // Restrained glabella frown tick for stern/fierce weathered elders & giants (117, 125, 119, 109)
  if ((profile === 'isuke' || profile === 'yoshino' || seed === 119 || seed === 109) && !hasMask) {
    flat(creaseCol, [[-2.4, 146], [2.4, 146], [1.8, 155], [-1.8, 155]], 0.31, true)
  }
  // Subtle warm age smile crease near outer cheeks on kind senior elders (111, 116, 122, 103)
  if ((profile === 'shosuke' || profile === 'shizu' || profile === 'soan' || seed === 103) && !hasMask) {
    const softCrease = mixHex(skin, 0x5c2418, 0.14)
    for (const s of [-1, 1]) {
      flat(softCrease, mirrorX([[34, 169], [40, 171], [38.5, 173], [32.5, 171]], s), 0.28, true)
    }
  }

  // Character-left eye is at x > 0 (s = +1), matching character.js 3D eyepatch at x = +26.
  const regions = []
  const tag = (kind, from) => regions.push({kind, from, to: pos.length})
  const glassesLift = mark === 'glasses' ? -3.5 : 0
  const youngArtisan = seed === 105 || profile === 'harukichi'
  const smilingArc = profile === 'shosuke' || profile === 'shizu'
  for (const s of [-1, 1]) {
    const underPatch = hasPatch && s === 1

    // A) Eye socket shadow plane (starts cleanly at x = 12 to keep the center nose bridge crisp & bright!)
    if (!underPatch && !youngArtisan && (!female || temper === 'fierce' || temper === 'stern')) {
      const sockPoly = female
        ? [[13, 154], [38, 153], [36, 169], [15, 170]]
        : [[12, 150], [41, 148], [39, 174], [14, 172]]
      flat(socketCol, mirrorX(sockPoly, s), 0.25, true)
    }
    // Weary guarded lower-eye shadow on 146 Tsuchiya Isaburo (labor convict)
    if (seed === 146 && !underPatch) {
      flat(mixHex(skin, 0x5c2418, 0.16), mirrorX([[16, 169], [32, 168.5], [30, 172.5], [17, 172.5]], s), 0.28, true)
    }

    // B) Minimal dark geometric eye — ZERO sclera, ZERO anime sparkle, ZERO blush!
    if (!underPatch) {
      if (smilingArc) {
        // Two strictly convex quads form a clean smiling crescent eye that blinks smoothly toward y=165.
        const lift = profile === 'shosuke' ? -0.4 : 0.4
        const arcInk = profile === 'shizu' ? 0x1b161e : eyeCol
        const first = pos.length
        flat(arcInk, mirrorX([[13.5, 166.8 + lift], [23.5, 159.2 + lift], [24.5, 164.0 + lift], [16.2, 168.4 + lift]], s), 0.44, false)
        flat(arcInk, mirrorX([[23.5, 159.2 + lift], [36, 164.6 + lift], [33.5, 167.8 + lift], [24.5, 164.0 + lift]], s), 0.44, false)
        tag('eye', first)
      } else {
        let eyePoly
        if (female) {
          // Confident graceful Police Chief female polygon eye (director_w_1 / secretary_w_1)
          if (temper === 'fierce' || temper === 'stern') {
            eyePoly = [[15.5, 159.5], [32.5, 157.5], [34, 166], [17, 167.5]]
          } else {
            eyePoly = [[16, 159.5], [31.5, 158.5], [33, 166.5], [17, 167]]
          }
        } else if (temper === 'fierce') {
          // Deep-set narrow fierce predator wedge tucked right beneath heavy blade brow
          eyePoly = [[15, 161.5], [31, 157.5], [31, 166.5], [16, 167.5]]
        } else if (temper === 'smug') {
          // Cool half-lidded sharp rectangle
          eyePoly = [[16, 161], [31, 159.5], [31, 167], [16, 167.5]]
        } else if (temper === 'wary') {
          eyePoly = [[16, 160], [31, 160.5], [31, 168], [16, 167.5]]
        } else {
          // Stern / calm / warm male: compact resolute dark geometric block tucked under brow
          eyePoly = [[16, 160], [30, 159], [30, 168], [16, 168]]
        }
        if(profile==='ine'||profile==='tatsukichi'||profile==='sohei')eyePoly=[[12,166],[19,159],[30,158],[37,164],[28,162],[20,163],[14,168]]
        if(profile==='soji')eyePoly=[[13,162],[34,158],[33,165],[18,168]]
        if(profile==='constable')eyePoly=[[15,160.5],[33.5,156.5],[32,166],[16.5,167.5]]
        if(profile==='aya'||profile==='chiyo'||profile==='suzu')eyePoly=[[14,162],[37,155],[30,166],[16,168]]
        if(profile==='genji'||profile==='seikichi')eyePoly=[[14,163],[35,156],[33,165],[15,170]]
        if(profile==='sobei')eyePoly=[[14,163],[35,161],[34,166],[16,167]]
        if(profile==='heir'&&seed===133)eyePoly=[[14,157],[32,157],[33,170],[15,170]]
        // Tailored artisan & 146 eye silhouettes for clear close-up personality
        if (profile === 'saki') eyePoly = [[15.5, 160], [31.5, 158.5], [32.5, 166.5], [16.5, 167]]
        if (profile === 'sachi' || profile === 'akane') eyePoly = [[15, 160.5], [34, 157], [32.5, 166], [16.5, 167.5]]
        if (profile === 'sumi' || profile === 'yoshino') eyePoly = [[15, 161], [34, 158.5], [33, 166], [16.5, 167]]
        if (profile === 'koharu' || profile === 'fumi' || profile === 'hagi') eyePoly = [[15.5, 160], [33.5, 157.5], [32, 166.5], [16.5, 167]]
        if (profile === 'ume') eyePoly = [[16, 160.5], [32, 159.5], [31.5, 166.5], [16.5, 167]]
        if (profile === 'genpachi') eyePoly = [[15, 161], [32.5, 159], [31.5, 166.5], [16, 167]]
        if (profile === 'juro') eyePoly = [[15.5, 161.5], [33, 159.5], [32, 166.5], [16.5, 167]]
        if (profile === 'harukichi' || seed === 105) eyePoly = [[15.5, 158.5], [31.5, 158.5], [31.5, 168.5], [16, 168.5]]
        if (profile === 'isuke') eyePoly = [[15, 162], [32, 158.5], [31.5, 166.5], [16, 167.5]]
        if (profile === 'soan' || seed === 103) eyePoly = [[16, 160.5], [31.5, 159.5], [31, 167], [16.5, 167.5]]
        if (seed === 102) eyePoly = [[16, 160.5], [31, 159.5], [30.5, 167.5], [16.5, 167.5]]
        if (seed === 106) eyePoly = [[15.5, 160.5], [31.5, 159], [31, 167], [16, 167.5]]
        if (seed === 146) eyePoly = [[15, 162], [32, 161.5], [31.5, 167.5], [16, 167.5]]
        const first = pos.length
        flat(eyeCol, mirrorX(eyePoly, s), 0.44, false)
        tag('eye', first)
      }
    }

    // C) Sculpted 3D beveled blade brow (the unmistakable silhouette of Police Chief heroes!)
    let browPoly
    if (female) {
      if (temper === 'fierce' || temper === 'stern') {
        // Clean katana-arch heroine brow with breathing room above eye (Chiyo / Aya / Shino)
        browPoly = [[11, 150], [30, 143], [41, 147], [39.5, 151.5], [29.5, 148.5], [12, 154.5]]
      } else {
        // Graceful arched brow (Ine / Hatsu / Suzu — matches secretary_w_1)
        browPoly = [[12, 149.5], [29, 143.5], [41, 148.5], [39, 152.5], [28.5, 148.5], [13, 153.5]]
      }
    } else if (temper === 'fierce') {
      // Massive low-crushing V-blade boss brow (Kumazo / Genba — matches suspect_boss_m_2/5)
      browPoly = [[7, 154], [39, 141], [43, 149], [10, 162]]
    } else if (temper === 'smug') {
      // Asymmetric cocky brow (Yoshitane / Genji)
      browPoly = s === 1
        ? [[10, 151], [32, 141], [43, 146], [41, 152], [31, 148.5], [11, 157]]
        : [[9, 153.5], [39, 146.5], [42, 153], [11, 159.5]]
    } else if (temper === 'wary') {
      // Angular tense brow (Yashichi — sharp geometric structure, never droopy/cute)
      browPoly = [[11, 149], [31, 147.5], [42, 152], [40, 157.5], [30, 154], [12, 155.5]]
    } else if (temper === 'warm' || temper === 'calm') {
      // Clean level-angled steady brow
      browPoly = [[11, 149.5], [35, 146], [42, 149.5], [40, 155], [34, 152.5], [12, 156]]
    } else {
      // Stern samurai magistrate brow (Kagehisa / Genzo / Kurose — matches director_m_1/4)
      browPoly = [[9, 152.5], [38, 143], [43, 150], [11, 159.5]]
    }
    if(profile==='soji')browPoly=[[9,148],[41,140],[43,149],[13,157]]
    if(profile==='constable')browPoly=[[10.5,150.5],[29.5,143],[40.5,146.5],[39,151],[29,148],[11.5,154.5]]
    if(profile==='genzo'||profile==='moritsuna')browPoly=[[7,152],[38,139],[45,147],[41,154],[11,162]]
    if(profile==='genji')browPoly=[[6,151],[17,151],[36,139],[45,141],[40,151],[14,162],[7,159]]
    if(profile==='yashichi'&&restrained)browPoly=[[9,142],[15,144],[39,151],[39,155],[15,151],[10,148]]
    // Tailored artisan & 146 brow shapes matching portrait, age, occupation & clearance
    if (profile === 'saki') browPoly = [[12, 148], [28, 143], [39.5, 147.5], [38, 151], [27.5, 147.5], [13, 151.5]]
    if (profile === 'sachi') browPoly = [[10.5, 150.5], [29, 142.5], [41, 146.5], [39.5, 151.5], [28.5, 148], [11.5, 155]]
    if (profile === 'genpachi') browPoly = [[8, 149.5], [37, 138.5], [44, 145], [41, 151.5], [11, 156.5]]
    if (profile === 'koharu') browPoly = [[11, 149], [28.5, 143], [40.5, 146.5], [39, 151], [28, 148], [12, 153.5]]
    if (profile === 'sumi') browPoly = [[10.5, 149.5], [31, 145], [41.5, 147], [40, 151.5], [30.5, 150], [11.5, 154]]
    if (profile === 'shosuke') browPoly = [[10, 147], [26, 140.5], [41, 145], [39.5, 151.5], [26, 147.5], [11.5, 153]]
    if (profile === 'ume') browPoly = [[12, 149], [28, 144.5], [39.5, 149], [38, 153], [27.5, 149], [13, 153]]
    if (profile === 'harukichi') browPoly = [[11, 147.5], [31, 144.5], [40.5, 147.5], [39, 153.5], [30, 151], [12, 153.5]]
    if (profile === 'shizu') browPoly = [[12.5, 147.5], [27.5, 143], [39.5, 148.5], [38, 152], [27, 147.5], [13.5, 151.5]]
    if (profile === 'isuke') browPoly = [[7.5, 151], [38, 138], [44.5, 145.5], [41, 152.5], [10.5, 158.5]]
    if (profile === 'fumi') browPoly = [[11, 149.5], [29, 143.5], [40.5, 147.5], [39, 151.5], [28.5, 148.5], [12, 153.5]]
    if (profile === 'juro') browPoly = s === 1
      ? [[10, 149.5], [30, 140.5], [41.5, 145.5], [40, 151], [29.5, 147.5], [11, 155]]
      : [[10, 152.5], [37, 146], [41, 152], [11.5, 158]]
    if (profile === 'akane') browPoly = [[10.5, 150.5], [30, 142], [41, 145.5], [39.5, 150.5], [29.5, 147.5], [11.5, 155]]
    if (profile === 'soan') browPoly = [[9.5, 148], [29, 141.5], [42, 145.5], [40.5, 152], [28.5, 148.5], [11, 154.5]]
    if (profile === 'hagi') browPoly = [[11.5, 149], [28.5, 143.5], [40, 147.5], [38.5, 151.5], [28, 148], [12.5, 153]]
    if (profile === 'yoshino') browPoly = [[9, 151.5], [32, 142.5], [42, 147], [40, 152.5], [31, 148.5], [10.5, 156.5]]
    if (seed === 102) browPoly = [[10, 150.5], [34, 145.5], [41, 149], [39.5, 155], [33, 152], [11, 156.5]]
    if (seed === 103) browPoly = [[11, 149], [29, 144.5], [40.5, 148.5], [39, 154], [28.5, 150.5], [12, 154.5]]
    // Keep 105 & 106 outer brows <= 37 so they cleanly clear model.js's default side lock without clipping.
    if (seed === 105) browPoly = [[11, 146.5], [26.5, 148.5], [37, 152], [35.5, 156.5], [26, 153.5], [11.5, 151.5]]
    if (seed === 106) browPoly = [[10.5, 149], [28, 145.5], [37.5, 148.5], [36, 154], [27.5, 151.5], [11.5, 155]]
    if (seed === 119) browPoly = [[8, 151], [38.5, 138.5], [44.5, 146], [41, 153], [10.5, 158.5]]
    if (seed === 146) browPoly = [[10, 151.5], [28.5, 147.5], [40, 150.5], [38.5, 156], [28, 153.5], [11, 157]]
    if (glassesLift) browPoly = browPoly.map(([x, y]) => [x, y + glassesLift])
    const first = pos.length
    const heavyBrow = profile==='genzo'||profile==='moritsuna'||profile==='naizen'||profile==='tetsunosuke'||profile==='isuke'||profile==='genpachi'||seed===119
    const sturdyBrow = profile==='soan'||profile==='shosuke'||seed===109||seed===102
    const browThick = heavyBrow ? 3.2 : sturdyBrow ? 2.8 : profile==='yoshino' ? 2.1 : female ? 1.5 : 2.3
    relief(browCol, mirrorX(browPoly, s), 0.35, browThick)
    tag('brow', first)
  }

  // Subtle clean beauty mark mole (geometric diamond, never blurry)
  if (mark === 'mole' && !hasMask) {
    const s = seed % 2 ? 1 : -1
    flat(deepInk, mirrorX([[24, 189], [27, 191.5], [24, 194], [21, 191.5]], s), 0.36, false)
  }

  // The corners stay pinned when the jaw opens. Split both lips at the
  // same five points so each cheek has a clean edge even at full voice.
  if (!hasMask) {
    const grin = profile==='ine'||profile==='tatsukichi'||(!restrained&&['genji','yashichi','denji','sohei','genjuro'].includes(profile))
    const worried = restrained || profile==='jinroku' || profile==='tsuru' || seed===146 || seed===105
    const warmArtisan = !restrained && (profile==='saki'||profile==='shosuke'||profile==='harukichi'||profile==='shizu'||profile==='ume'||seed===106)
    const gentle = warmArtisan || profile==='soji'||profile==='hatsu'||profile==='chigusa'||profile==='soan'||seed===103||(female && (temper==='warm'||temper==='calm'))
    const w = grin ? (profile==='genji'||profile==='tatsukichi'?29:21)
      : hasMoustache ? (profile==='shosuke'?14.5 : seed===106?13 : profile==='soan'?13 : 11)
      : profile==='harukichi' ? 16.5
      : profile==='saki' ? 15
      : profile==='genpachi' || profile==='juro' ? 15.5
      : worried ? (seed===105 ? 11.5 : seed===146 ? 15.5 : 16)
      : profile==='soji' ? 19 : female ? 13 : 12
    const lip = grin?0x582429 : female?mouthFemCol : mixHex(mouthMaleCol,0x411820,(profile==='genpachi'||profile==='soan'||profile==='shosuke') ? .38 : .26)
    const y = profile==='sohei'?204 : hasMoustache ? (profile==='shosuke'||seed===106||profile==='soan' ? 200.5 : 202) : grin?198 : profile==='heir'?196 : worried ? (seed===146||seed===105 ? 199 : 198) : female?199:200
    const bend = grin ? -6
      : worried ? (seed===146 ? 3.8 : seed===105 ? 2.2 : 5)
      : warmArtisan ? (profile==='saki'||profile==='harukichi'||profile==='shosuke' ? -4.4 : -3.6)
      : gentle ? -3
      : temper==='fierce' ? 2.5
      : (profile==='isuke'||seed===102||profile==='yoshino') ? 1.4
      : 0
    const thickness = grin?(profile==='genji'?16:12) : profile==='heir'?10 : female ? (profile==='saki'?5.6:6) : (profile==='genpachi'||profile==='soan'||profile==='shosuke' ? 4.2 : 3.7)
    const smugSkew = temper === 'smug' ? (!restrained && (profile==='genpachi'||profile==='juro') ? -2.5 : -1.8) : 0
    const top = u => y + bend * Math.abs(u) + smugSkew * u
    const height = u=>thickness*(1-Math.abs(u)*(grin?.7:.49))
    for (const x of [-1,-.5,0,.5]) {
      const a=x, b=x+.5, corner=u=>[w*u,top(u)], edge=u=>[w*u,top(u)+height(u)]
      const first=pos.length
      flat(lip,[corner(a),corner(b),edge(b),edge(a)],.51,false)
      // Linear interpolation between ends also handles a vertex introduced
      // by clipping a triangle at x = ±12.
      regions.push({kind:'lip',from:first,to:pos.length,top,height,w,grin,hasMoustache})
      if(grin){
        const l=Math.max(a,-.81),r=Math.min(b,.81)
        const tooth=(u,d)=>[w*u,top(u)+1.1+d*height(u)*.31]
        const first=pos.length
        flat(0xffedce,[tooth(l,0),tooth(r,0),tooth(r,1),tooth(l,1)],.81,false)
        regions.push({kind:'teeth',from:first,to:pos.length,w,grin})
      }
    }
  }
  return finishGeo(pos, colors, regions)
}

function finishGeo(pos, colors, regions) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  if (!regions) return g
  // Only these four relative offsets live in the shared geometry. A clone
  // gets its own influences, never new geometry, materials or draw calls.
  const targets=['lid','brow','jaw','corners'].map(name=>{
    const a=new T.BufferAttribute(new Float32Array(pos.length),3)
    a.name=name
    return a
  })
  for (const r of regions) {
    for (let i=r.from;i<r.to;i+=3) {
      const x=pos[i]/UNIT,y=HEAD_Y-pos[i+1]/UNIT,k=i/3
      if(r.kind==='eye')targets[0].setY(k,(y-165)*.87*UNIT)
      else if(r.kind==='brow')targets[1].setY(k,(Math.abs(x)-23)*.34*UNIT)
      else {
        const u=x/r.w,v=Math.abs(u)
        const bottom=r.kind==='lip' && y>r.top(u)+r.height(u)*.5
        const dy=bottom?(r.hasMoustache?6:r.grin?7:11):-1.75
        targets[2].setY(k,-dy*(1-v*v)*UNIT)
        // On a broad grin, lowering the corners also relaxes the jaw.
        // Keep the narrow teeth strip inside the lip in both shapes.
        targets[3].setY(k,(r.grin?v*9+(bottom?6*(1-v):0):v*5)*UNIT)
      }
    }
  }
  g.userData.grin=regions.some(r=>r.grin)
  g.morphTargetsRelative=true
  g.morphAttributes.position=targets
  return g
}

const geoCache = new Map()
const noop = () => {}
const drivers=new WeakMap()

// Blink time stays on the scene clock, independent of play/pause or a line
// switch. Non-voiced calls (e.g. a guard yawning) retain their own rhythm.
function animate(mesh,seed){
  const weights=mesh.morphTargetInfluences
  const period=3.15+(seed%13)*.139
  const grin=mesh.geometry.userData.grin
  return (mood='idle',t=0,opening)=>{
    const cycle=(t+seed*.731)%period
    const close=Math.max(0,1-Math.abs(cycle-.085)/.085)
    const pain=mood==='hurt'||mood==='wounded'
    const hard=mood==='angry'||mood==='battle'||mood==='command'||mood==='report'
    const soft=mood==='soft'
    const wary=mood==='alarm'||mood==='alarmed'
    const pleased=mood==='pleased'
    const inquiry=mood==='inquiry'
    const proud=mood==='defiant'
    const talk=mood==='talk'?Math.max(0,Math.sin(17*t+.3))*.67:0
    weights[0]=Math.max(close,pain?.85:pleased?.72:soft?.55:hard?.27:proud?.24:inquiry?.16:0)
    weights[1]=pain||wary?-.94:soft||pleased?-.56:hard?.88:inquiry?.61:proud?.4:mood==='rally'?.6:0
    weights[2]=opening??(pain?.42:hard&&mood==='battle'?.25:talk)
    weights[3]=mood==='smile'||pleased?(grin?0:1):proud?.52:pain||wary?-.9:hard?(grin?-1:-.49):inquiry?-.34:0
  }
}

export function speakFace(head,mood,time,opening){
  drivers.get(head)?.(mood,time,opening)
}

export function attachFace(head, cfg) {
  const key = String(cfg?.id ?? cfg?.seed ?? 'actor') + (cfg?.profile ? '/' + cfg.prop : '')
  let geo = geoCache.get(key)
  if (!geo) {
    geo = buildFaceGeometry(cfg || {})
    if(cfg?.profile)fitHead(geo,cfg)
    geoCache.set(key, geo)
  }
  if (geo.attributes.position.count > 0) {
    // Share the head's own vertex-colored Dyed cloth material for seamless shading & mud shader support!
    const mat = head.material
    const mesh = new T.Mesh(geo, mat)
    mesh.name = 'FaceSculpt'
    head.add(mesh)
    if(mesh.morphTargetInfluences){
      const drive=animate(mesh,cfg?.seed||0)
      drivers.set(head,drive)
      return drive
    }
  }
  return noop
}

// Preserved export signature for offline sticker tooling compatibility.
export function facePixels(_cfg, _mood = 'idle', _blink = 0, _mouth = 0) {
  return {data: new Uint8Array(40 * 40 * 4), width: 40, height: 40}
}
