// Single source of truth for character artwork. Literal new URL(..., import.meta.url)
// lets Vite inline each WebP exactly once, works in direct Node ESM tests, and stays
// safe inside CJS esbuild test bundles where import.meta.url is undefined.
const safe=(fn:()=>string)=>{try{return fn()}catch{return ''}}

// Square map portraits are safe for the formation rail, never as dialogue busts.
export const raiderFaces:Record<number,string>={
 127:safe(()=>new URL('../ui/assets/raider-127.webp',import.meta.url).href),
 128:safe(()=>new URL('../ui/assets/raider-128.webp',import.meta.url).href),
 131:safe(()=>new URL('../ui/assets/raider-131.webp',import.meta.url).href),
 154:safe(()=>new URL('../ui/assets/raider-154.webp',import.meta.url).href),
 159:safe(()=>new URL('../ui/assets/raider-159.webp',import.meta.url).href),
 160:safe(()=>new URL('../ui/assets/raider-160.webp',import.meta.url).href),
 163:safe(()=>new URL('../ui/assets/raider-163.webp',import.meta.url).href),
}
export const busts:Record<number,string>={
 104:safe(()=>new URL('../ui/assets/ceremony-104.webp',import.meta.url).href),
 107:safe(()=>new URL('../ui/assets/ceremony-107.webp',import.meta.url).href),
 111:safe(()=>new URL('../ui/assets/ceremony-111.webp',import.meta.url).href),
 113:safe(()=>new URL('../ui/assets/ceremony-113.webp',import.meta.url).href),
 118:safe(()=>new URL('../ui/assets/ceremony-118.webp',import.meta.url).href),
 119:safe(()=>new URL('../ui/assets/ceremony-119.webp',import.meta.url).href),
 123:safe(()=>new URL('../ui/assets/ceremony-123.webp',import.meta.url).href),
 122:safe(()=>new URL('../ui/assets/ceremony-122.webp',import.meta.url).href),
 124:safe(()=>new URL('../ui/assets/ceremony-124.webp',import.meta.url).href),
 125:safe(()=>new URL('../ui/assets/ceremony-125.webp',import.meta.url).href),
 108:safe(()=>new URL('../art/edo-cast/busts/108.webp',import.meta.url).href),
 115:safe(()=>new URL('../art/edo-cast/busts/115.webp',import.meta.url).href),
 117:safe(()=>new URL('../art/edo-cast/busts/117.webp',import.meta.url).href),
 126:safe(()=>new URL('../art/edo-cast/busts/126.webp',import.meta.url).href),
 130:safe(()=>new URL('../art/edo-cast/busts/130.webp',import.meta.url).href),
 132:safe(()=>new URL('../art/edo-cast/busts/132.webp',import.meta.url).href),
 133:safe(()=>new URL('../art/edo-cast/busts/133.webp',import.meta.url).href),
 135:safe(()=>new URL('../art/edo-cast/busts/135.webp',import.meta.url).href),
 136:safe(()=>new URL('../art/edo-cast/busts/136.webp',import.meta.url).href),
 137:safe(()=>new URL('../art/edo-cast/busts/137.webp',import.meta.url).href),
 138:safe(()=>new URL('../art/edo-cast/busts/138.webp',import.meta.url).href),
 139:safe(()=>new URL('../art/edo-cast/busts/139.webp',import.meta.url).href),
 140:safe(()=>new URL('../art/edo-cast/busts/140.webp',import.meta.url).href),
 141:safe(()=>new URL('../art/edo-cast/busts/141.webp',import.meta.url).href),
 142:safe(()=>new URL('../art/edo-cast/busts/142.webp',import.meta.url).href),
 143:safe(()=>new URL('../art/edo-cast/busts/143.webp',import.meta.url).href),
 144:safe(()=>new URL('../art/edo-cast/busts/144.webp',import.meta.url).href),
 145:safe(()=>new URL('../art/edo-cast/busts/145.webp',import.meta.url).href),
 147:safe(()=>new URL('../art/edo-cast/busts/147.webp',import.meta.url).href),
 148:safe(()=>new URL('../art/edo-cast/busts/148.webp',import.meta.url).href),
 149:safe(()=>new URL('../art/edo-cast/busts/149.webp',import.meta.url).href),
 150:safe(()=>new URL('../art/edo-cast/busts/150.webp',import.meta.url).href),
 151:safe(()=>new URL('../art/edo-cast/busts/151.webp',import.meta.url).href),
 152:safe(()=>new URL('../ui/assets/ceremony-152.webp',import.meta.url).href),
 153:safe(()=>new URL('../art/edo-cast/busts/153.webp',import.meta.url).href),
 155:safe(()=>new URL('../art/edo-cast/busts/155.webp',import.meta.url).href),
 156:safe(()=>new URL('../art/edo-cast/busts/156.webp',import.meta.url).href),
 158:safe(()=>new URL('../art/edo-cast/busts/158.webp',import.meta.url).href),
 162:safe(()=>new URL('../art/edo-cast/busts/162.webp',import.meta.url).href),
 164:safe(()=>new URL('../art/edo-cast/busts/164.webp',import.meta.url).href),
 165:safe(()=>new URL('../art/edo-cast/busts/165.webp',import.meta.url).href),
 166:safe(()=>new URL('../art/edo-cast/busts/166.webp',import.meta.url).href),
 168:safe(()=>new URL('../ui/assets/ceremony-168.webp',import.meta.url).href),
 170:safe(()=>new URL('../art/edo-cast/busts/170.webp',import.meta.url).href),
 171:safe(()=>new URL('../art/edo-cast/busts/171.webp',import.meta.url).href),
 172:safe(()=>new URL('../art/edo-cast/busts/172.webp',import.meta.url).href),
 173:safe(()=>new URL('../art/edo-cast/busts/173.webp',import.meta.url).href),
 174:safe(()=>new URL('../art/edo-cast/busts/174.webp',import.meta.url).href),
 175:safe(()=>new URL('../art/edo-cast/busts/175.webp',import.meta.url).href),
 176:safe(()=>new URL('../art/edo-cast/busts/176.webp',import.meta.url).href)
}

// Dedicated bust for the ordinary female second patrol/escort constable (separate from 147 and hero 132).
export const constableBust=safe(()=>new URL('../art/edo-cast/busts/constable.webp',import.meta.url).href)

export const avatars:Record<number,string>={
 130:safe(()=>new URL('../art/edo-cast/avatars/130.webp',import.meta.url).href),
 132:safe(()=>new URL('../art/edo-cast/avatars/132.webp',import.meta.url).href),
 135:safe(()=>new URL('../art/edo-cast/avatars/135.webp',import.meta.url).href),
 138:safe(()=>new URL('../art/edo-cast/avatars/138.webp',import.meta.url).href),
 139:safe(()=>new URL('../art/edo-cast/avatars/139.webp',import.meta.url).href),
 141:safe(()=>new URL('../art/edo-cast/avatars/141.webp',import.meta.url).href),
 142:safe(()=>new URL('../art/edo-cast/avatars/142.webp',import.meta.url).href),
 147:safe(()=>new URL('../art/edo-cast/avatars/147.webp',import.meta.url).href),
 149:safe(()=>new URL('../art/edo-cast/avatars/149.webp',import.meta.url).href)
}

export const fulls:Record<number,string>={
 132:safe(()=>new URL('../art/edo-cast/full/132.webp',import.meta.url).href),
 139:safe(()=>new URL('../art/edo-cast/full/139.webp',import.meta.url).href),
 141:safe(()=>new URL('../art/edo-cast/full/141.webp',import.meta.url).href),
 142:safe(()=>new URL('../art/edo-cast/full/142.webp',import.meta.url).href),
 149:safe(()=>new URL('../art/edo-cast/full/149.webp',import.meta.url).href)
}
