// Dynamic responsive logical stage anchored to a 824-unit design width (matching 1cqw = 8.24).
// On 9:16 desktop/standard viewports H === 1464 (pixel-identical to original calibration).
// On tall phones (19.5:9, 20:9, 21:9), H expands smoothly (e.g. 1783..1920) so the 3D world
// fills 100% of the screen edge-to-edge while top/bottom HUD groups hug safe areas cleanly.
export const BASE_W = 824
export const BASE_H = 1464

export const stage = {
 w: BASE_W,
 h: BASE_H,
 safeTop: 0,
 safeBottom: 0,
}

export function syncStage(el?: Element | null){
 if(typeof window === 'undefined' || !el) return stage
 const r = el.getBoundingClientRect()
 if(r.width > 0 && r.height > 0){
  stage.h = Math.max(1200, Math.min(2300, Math.round(BASE_W * r.height / r.width)))
  const cs = getComputedStyle(el)
  const st = parseFloat(cs.scrollPaddingTop) || 0
  const sb = parseFloat(cs.scrollPaddingBottom) || 0
  stage.safeTop = Math.max(0, Math.min(180, Math.round(st * BASE_W / r.width)))
  stage.safeBottom = Math.max(0, Math.min(140, Math.round(sb * BASE_W / r.width)))
 }
 return stage
}

export const topOffset = () => stage.safeTop
export const bottomOffset = () => stage.h - BASE_H - stage.safeBottom
export const midOffset = () => Math.round((stage.h - BASE_H) / 2)

export function verticalFovForAspect(baseFovDeg: number, aspect: number, refAspect = BASE_W / BASE_H){
 if(!aspect || aspect >= refAspect) return baseFovDeg
 return 2 * Math.atan(Math.tan(baseFovDeg * Math.PI / 360) * (refAspect / aspect)) * 180 / Math.PI
}
