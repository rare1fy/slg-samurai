// pxui core — data-driven pixel UI rendered into a WebGL canvas. Platform-agnostic: it never touches document/window; everything
// platform-specific (canvas, touch, images, files, safe area, time) comes through `platform` (src/platform/*.js).
//
//   const UI = createUI({ platform, gl, three, font });   // gl: any WebGL context (three: renderer.getContext()); three: optional, for resetState()
//   await UI.load('ui/layout.json');                     // or UI.load(layoutObject, { base })
//   loop: renderer.render(scene, camera); UI.render();
//   UI.node('hp').text = '12'; UI.node('b_go').on('tap', fn); UI.list('st').render(items, (it, h) => …); UI.world('plate').follow(() => ({ nx, ny }));
//
// Units: layout values are ART px. One art px = round(unit.artPx × devicePixelRatio) device px (integer, so every pixel is exact).
// Font sizes are CSS px (12/24/36/48 = 1×…4× the 12 px Fusion Pixel design size).
import { createRenderer } from './gl.js';
import { paintFrame, paintIcon, DEF_PAL, rgba, FRAME_KINDS, FRAME_KIND_NAMES, ICONS, ICON_NAMES } from './paint.js';
import { createFont, parseRich, layoutText } from './text.js';

export const VERSION = '1.0.0';
export const FONT_SIZES = [12, 24, 36, 48];
const isNum = v => typeof v === 'number' && isFinite(v);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sidOf = (id, scope) => scope ? id + '@' + scope : id;
const fillVars = (s, vars, mock) => String(s ?? '').replace(/\{(\w+)\}/g, (m, k) => vars && vars[k] != null ? vars[k] : mock && mock[k] != null ? mock[k] : m);
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

export function createUI(opts = {}) {
  const platform = opts.platform; if (!platform) throw new Error('pxui: createUI needs { platform }');
  const three = opts.three || null;
  let gl = opts.gl || (three && three.getContext && three.getContext()) || null;
  if (!gl) { const cv = platform.canvas || platform.createCanvas(); gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: true }) || cv.getContext('experimental-webgl'); }
  const R = createRenderer(gl);
  const st = {
    layout: null, base: opts.base || '', u: 2, M: null, assetMap: opts.assets || (typeof globalThis !== 'undefined' && globalThis.__PXUI_BAKED && globalThis.__PXUI_BAKED.assets) || null,
    SC: new Map(), RN: new Map(), H: new Map(), LISTS: new Map(), WORLDS: new Map(),
    states: [], stateCur: null, shown: {}, assetVer: {}, img: new Map(), frames: new Map(),
    dirty: true, dynamic: false, pass: 0, hits: [], drawn: [], ed: { on: false, forceShow: false, safe: null, preview: true, showAll: false },
    frozen: false, uploads: [], fontData: opts.font || null, listeners: new Set(), layoutListeners: new Set(), pointer: new Set(), press: null, missingWarned: new Set(),
  };
  let font = createFont(opts.font, { rasterize: platform.rasterizeGlyph ? (ch, size) => platform.rasterizeGlyph(ch, size) : null });

  // ---------------------------------------------------------------- theme
  const theme = () => (st.layout && st.layout.theme) || {};
  const pal = () => ({ ...DEF_PAL, ...(theme().palette || {}) });
  const colorOf = (c, fb) => { if (c == null || c === '') return fb; const p = theme().palette || {}; return p[c] || DEF_PAL[c] || c; };
  const colRGBA = (c, fb) => rgba(colorOf(c, fb));
  function resolveSrc(src) { if (!src) return ''; if (st.assetMap && st.assetMap[src]) return st.assetMap[src]; if (/^(data:|blob:|https?:|\/|wxfile:|ttfile:)/.test(src)) return src; const v = st.assetVer[src], base = (st.layout && st.layout.remoteBase) || st.base; return base + src + (v ? (src.includes('?') ? '&' : '?') + 'v=' + v : ''); }
  function assetMeta(src) { const a = (st.layout && st.layout.assets) || {}; const m = a[src] || {}; const mode = m.mode || 'pixel'; return { mode, density: m.density || (mode === 'pixel' ? 1 : st.u) }; }
  let waitingForImage = false;
  function image(src) {   // -> { w, h, region } once loaded
    const url = resolveSrc(src); if (!url) return null;
    const prev = st.img.get(url);
    if (prev && !prev.retry) {
      if (!prev.ok && !prev.err) waitingForImage = true;
      return prev.ok ? prev : null;
    }
    waitingForImage = true;
    const e = { ok: false, attempt: prev ? prev.attempt + 1 : 1 };
    st.img.set(url, e);
    platform.loadImage(url).then(im => {
      if (st.img.get(url) !== e) return;
      e.w = im.width; e.h = im.height;
      st.uploads.push(() => { e.region = R.add('img:' + url, im); e.ok = !!e.region; });
      st.dirty = true;
    }).catch(err => {
      e.err = String(err);
      // A weak connection can fail while opening a panel. Retry only if the
      // image is still needed on a later frame, never in a hidden background tab.
      if (e.attempt < 3 && !url.startsWith('data:') && platform.setTimeout) {
        platform.setTimeout(() => {
          if (st.img.get(url) === e) { e.retry = true; st.dirty = true; }
        }, e.attempt * 1000);
      } else platform.log?.('[pxui] image failed: ' + url.slice(0, 160));
    });
    return null;
  }
  function frameInfo(name, paint = true) {   // -> { region, slice:[t,r,b,l] texels, tp: device px per texel, inset:[t,r,b,l] art px, repeat, fill }
    if (!name) return null; const F = (theme().frames || {})[name]; if (!F) return null; const S = st.M.S;
    if (F.proc || !F.src) { const N = F.n || 12, B = F.s || 4, key = 'f:' + (F.proc || 'plate') + ':' + N + ':' + B + ':' + hashStr(JSON.stringify(pal()));
      let r = R.region(key); if (!r) r = R.add(key, paintFrame(F.proc || 'plate', N, B, pal()));
      return { region: r, slice: [B, B, B, B], tp: S, inset: [B, B, B, B], repeat: F.repeat || 'repeat', fill: true }; }
    const im = paint && image(F.src), m = { ...assetMeta(F.src), ...(F.mode ? { mode: F.mode } : {}), ...(F.density ? { density: F.density } : {}) };
    const sl = Array.isArray(F.slice) ? F.slice : [F.slice || 4, F.slice || 4, F.slice || 4, F.slice || 4];
    const tp = m.mode === 'pixel' ? Math.max(1, Math.round(S / m.density)) : S / m.density;
    return { region: im ? im.region : null, slice: sl, tp, inset: sl.map(v => Math.round(v / m.density)), repeat: F.repeat || 'stretch', fill: F.fill !== false };
  }
  const padOf = p => p == null ? [0, 0, 0, 0] : isNum(p) ? [p, p, p, p] : p.length === 2 ? [p[0], p[1], p[0], p[1]] : [p[0] || 0, p[1] || 0, p[2] || 0, p[3] || 0];   // [l,t,r,b]; [h,v]
  function insets(rn) { const d = eff(rn), f = d.frame ? frameInfo(d.frame, false) : null, p = padOf(d.pad), fi = f ? f.inset : [0, 0, 0, 0];
    return { l: fi[3] + p[0], t: fi[0] + p[1], r: fi[1] + p[2], b: fi[2] + p[3] }; }
  function eff(rn) { const h = st.H.get(rn.sid); return h && h._n ? Object.assign({}, rn.d, h.ov) : rn.d; }
  function defSize(d, axis) { const v = axis === 'w' ? d.w : d.h; if (v != null) return v; if (['text', 'button', 'icon', 'image', 'list', 'world'].includes(d.type)) return 'hug'; return d.layout && d.layout.dir ? 'hug' : 'fill'; }

  // ---------------------------------------------------------------- text measurement (bitmap font; CSS px -> art px)
  function textLayout(rn, str, size, color, maxArt) {
    const h = st.H.get(rn.sid), d = eff(rn), s = fillVars(str, h && h.vars, d.mock), lh = d.lineHeight || 1;
    const full = d.full && d.full.startsWith(s) ? d.full : null;
    const key = (full ?? s) + '|' + (full ? s.length : '') + '|' + size + '|' + color + '|' + maxArt + '|' + lh;
    rn._tc = rn._tc || new Map(); let r = rn._tc.get(key); if (r) return r; if (rn._tc.size > 8) rn._tc.clear();
    r = layoutText(parseRich(full ?? s, size, color), font, maxArt == null ? Infinity : maxArt * st.u, lh);
    if (full && s.length < full.length) r = { ...r, limit: parseRich(s, size, color).filter(tk => tk.k !== 'br').length };
    rn._tc.set(key, r); return r;
  }
  const cssToArt = v => Math.ceil(v / st.u - 1e-6);
  function btnInfo(rn, d) {
    const fs = d.fontSize || 24, sfs = d.subSize || 12, lab = d.label != null && d.label !== '' ? textLayout(rn, d.label, fs, d.color, null) : null, sub = d.sub != null && d.sub !== '' ? textLayout(rn, d.sub, sfs, d.subColor || 'parch', null) : null;
    const isz = d.icon ? (d.iconSize || 12) : 0, gap = d.gap ?? 2, lw = lab ? cssToArt(lab.w) : 0, lh = lab ? cssToArt(lab.h) : 0, sw = sub ? cssToArt(sub.w) : 0, sh = sub ? cssToArt(sub.h) : 0;
    const cw = Math.max(lw, sw), ch = lh + sh, top = d.iconPos === 'top';
    const w = top ? Math.max(isz, cw) : isz + (isz && cw ? gap : 0) + cw, h = top ? isz + (isz && ch ? gap : 0) + ch : Math.max(isz, ch);
    const icon = isz ? (top ? { x: Math.floor((w - isz) / 2), y: 0, s: isz } : { x: 0, y: Math.floor((h - isz) / 2), s: isz }) : null;
    const cx = top ? 0 : isz + (isz && cw ? gap : 0), cy = top ? isz + (isz && ch ? gap : 0) : Math.floor((h - ch) / 2), colW = top ? w : cw;
    return { w, h, icon, lab, sub, labPos: lab ? { x: cx + Math.floor((colW - lw) / 2), y: cy } : null, subPos: sub ? { x: cx + Math.floor((colW - sw) / 2), y: cy + lh } : null };
  }
  function intrinsic(rn) {
    if (rn._ip === st.pass && rn._iw === rn._wHint) return rn._in; const d = eff(rn), I = insets(rn); let w = 0, h = 0; rn._iw = rn._wHint;
    const fixedW = isNum(d.w) ? d.w : (rn._wHint ?? null);
    if (d.type === 'text') { const t = textLayout(rn, d.text, d.fontSize || 24, d.color, d.wrap && fixedW != null ? Math.max(1, fixedW - I.l - I.r) : null); w = cssToArt(t.w); h = cssToArt(t.h); }
    else if (d.type === 'button') { const b = btnInfo(rn, d); w = b.w; h = b.h; }
    else if (d.type === 'icon') { w = h = 12 * (d.iconScale || 1); }
    else if (d.type === 'image') { const im = image(d.src); if (im) { const am = assetMeta(d.src), k = d.imgScale || 1; w = Math.round(im.w / am.density * k); h = Math.round(im.h / am.density * k); } }
    else if (d.type === 'bar') { w = 36; h = 6; }
    else if (d.type === 'list' || (d.layout && d.layout.dir)) { rn._ip = st.pass; return (rn._in = flowIntrinsic(rn)); }
    else { for (const k of rn.kids) { if (!shown(k)) continue; const kd = eff(k); if (kd.type === 'world') continue; const ks = sizeAbs(k); if ((kd.ax || 'left') === 'left') w = Math.max(w, (kd.x || 0) + ks.w); if ((kd.ay || 'top') === 'top') h = Math.max(h, (kd.y || 0) + ks.h); } rn._ip = st.pass; return (rn._in = { w, h }); }
    rn._ip = st.pass; return (rn._in = { w: w + I.l + I.r, h: h + I.t + I.b });
  }
  function sizeAbs(k) { const d = eff(k), w = defSize(d, 'w'), h = defSize(d, 'h'); return { w: isNum(w) ? w : w === 'hug' ? intrinsic(k).w : 0, h: isNum(h) ? h : h === 'hug' ? intrinsic(k).h : 0 }; }
  const flowKids = rn => rn.kids.filter(k => shown(k) && !eff(k).abs && k.d.type !== 'world');
  const flowOf = d => d.layout && d.layout.dir ? d.layout : d.type === 'list' ? { dir: 'column', ...(d.layout || {}) } : null;
  function flowIntrinsic(rn) { const d = eff(rn), L = flowOf(d) || { dir: 'column' }, row = L.dir === 'row', I = insets(rn), gap = L.gap || 0; let main = 0, cross = 0, n = 0;
    const W = isNum(d.w) ? d.w : rn._wHint, avail = W != null ? W - I.l - I.r : null;
    for (const k of flowKids(rn)) { const kd = eff(k), mw = row ? defSize(kd, 'w') : defSize(kd, 'h'), cw = row ? defSize(kd, 'h') : defSize(kd, 'w');
      k._wHint = row ? (isNum(mw) ? mw : null) : (isNum(cw) ? cw : (avail != null && (cw === 'fill' || L.align === 'stretch' || kd.alignSelf === 'stretch')) ? avail : null);
      const ki = intrinsic(k); main += isNum(mw) ? mw : (row ? ki.w : ki.h); cross = Math.max(cross, isNum(cw) ? cw : (row ? ki.h : ki.w)); n++; }
    main += Math.max(0, n - 1) * gap; return row ? { w: main + I.l + I.r, h: cross + I.t + I.b } : { w: cross + I.l + I.r, h: main + I.t + I.b }; }

  // ---------------------------------------------------------------- visibility
  function shown(rn) {
    const d = eff(rn);
    if (d.type === 'world' && !rn.isClone) { const W = st.WORLDS.get(rn.sid), hasF = W && W.fn, spawns = W && W.spawns.size; if (!hasF && !(st.ed.on && st.ed.preview && !spawns)) return st.ed.forceShow; }
    if (d.visible === false) return st.ed.forceShow; return true;
  }
  const ghost = rn => st.ed.forceShow && (eff(rn).visible === false || (rn.d.type === 'world' && !rn.isClone && !(st.WORLDS.get(rn.sid) || {}).fn && !(st.ed.on && st.ed.preview)));

  // ---------------------------------------------------------------- layout (art px, integers)
  function resolveAxis(mode, pos, size, end, ps, intr) {
    pos = pos || 0; const len = v => isNum(v) ? v : v === 'hug' ? intr : null;
    switch (mode) {
      case 'right': case 'bottom': { const l = len(size) ?? Math.max(0, ps - pos); return [ps - pos - l, l]; }
      case 'center': { const l = len(size) ?? ps; return [Math.floor((ps - l) / 2) + pos, l]; }
      case 'stretch': return [pos, Math.max(0, ps - pos - (end || 0))];
      case 'scale': { const s = Math.round(ps * pos / 100); return [s, isNum(size) ? Math.round(ps * size / 100) : (len(size) ?? ps - s)]; }
      default: { const l = len(size) ?? Math.max(0, ps - pos); return [pos, l]; }
    }
  }
  function layoutKids(rn, W, H) {
    const d = eff(rn), I = insets(rn), L = flowOf(d), inFlow = L ? new Set(flowKids(rn)) : new Set();
    if (L) flow(rn, [...inFlow], L, I, W, H);
    for (const k of rn.kids) {
      if (inFlow.has(k)) continue; const kd = eff(k);
      if (!st.ed.on && !shown(k)) { k.dev = null; continue; }
      if (kd.type === 'world') { worldPlace(k, W, H); continue; }
      if (L && !shown(k)) { const s = sizeAbs(k); k.box = { x: I.l, y: I.t, w: s.w || 8, h: s.h || 8 }; continue; }
      const sw = defSize(kd, 'w'), sh = defSize(kd, 'h'); k._wHint = null;
      const [x, w] = resolveAxis(kd.ax || 'left', kd.x, sw === 'fill' ? null : sw, kd.r, W, sw === 'hug' ? intrinsic(k).w : 0);
      if (sw !== 'hug') k._wHint = w;
      const [y, h] = resolveAxis(kd.ay || 'top', kd.y, sh === 'fill' ? null : sh, kd.b, H, sh === 'hug' ? intrinsic(k).h : 0);
      k.box = { x, y, w, h };
    }
    for (const k of rn.kids) if (st.ed.on || shown(k)) layoutKids(k, k.box.w, k.box.h);
    if (rn.d.type === 'text' || rn.d.type === 'button' || rn.d.type === 'bar') contentLayout(rn);
  }
  function flow(rn, kids, L, I, W, H) {
    const row = L.dir !== 'column', gap = L.gap || 0, cMain = Math.max(0, row ? W - I.l - I.r : H - I.t - I.b), cCross = Math.max(0, row ? H - I.t - I.b : W - I.l - I.r);
    const items = kids.map(k => { const kd = eff(k), mw = row ? defSize(kd, 'w') : defSize(kd, 'h'), cw = row ? defSize(kd, 'h') : defSize(kd, 'w'), crossFill = cw === 'fill' || ((L.align === 'stretch' || kd.alignSelf === 'stretch') && !isNum(cw));
      k._wHint = row ? (isNum(mw) ? mw : null) : (isNum(cw) ? cw : crossFill ? cCross : null); const ki = intrinsic(k);
      return { k, fill: mw === 'fill', main: isNum(mw) ? mw : mw === 'fill' ? 0 : (row ? ki.w : ki.h), crossFill, cross: isNum(cw) ? cw : (row ? ki.h : ki.w), al: kd.alignSelf || L.align || 'start' }; });
    const lines = []; let cur = [], used = 0;
    for (const it of items) { if (L.wrap && cur.length && used + gap + it.main > cMain) { lines.push(cur); cur = []; used = 0; } used += (cur.length ? gap : 0) + it.main; cur.push(it); }
    if (cur.length) lines.push(cur);
    let cOff = 0;
    for (const line of lines) {
      const fills = line.filter(i => i.fill), sum = line.reduce((a, i) => a + i.main, 0) + gap * (line.length - 1); let free = cMain - sum;
      if (fills.length && free > 0) { const each = Math.floor(free / fills.length); let rem = free - each * fills.length; for (const f of fills) { f.main += each + (rem > 0 ? 1 : 0); rem--; } free = 0; }
      const lineCross = L.wrap ? Math.max(...line.map(i => i.cross)) : cCross; let pos = 0, g = gap; const J = L.justify || 'start';
      if (free > 0) { if (J === 'center') pos = Math.floor(free / 2); else if (J === 'end') pos = free; else if (J === 'between' && line.length > 1) g = gap + Math.floor(free / (line.length - 1)); }
      for (const it of line) { const cs = it.crossFill ? lineCross : it.cross, co = it.al === 'center' ? Math.floor((lineCross - cs) / 2) : it.al === 'end' ? lineCross - cs : 0;
        it.k.box = row ? { x: I.l + pos, y: I.t + cOff + co, w: it.main, h: cs } : { x: I.l + cOff + co, y: I.t + pos, w: cs, h: it.main }; pos += it.main + g; }
      cOff += lineCross + gap;
    }
  }
  // content placement for text / button / bar inside the box (art px offsets)
  function contentLayout(rn) {
    const d = eff(rn), I = insets(rn), b = rn.box, iw = b.w - I.l - I.r, ih = b.h - I.t - I.b;
    if (d.type === 'text') { const t = textLayout(rn, d.text, d.fontSize || 24, d.color, d.wrap ? Math.max(1, iw) : null), tw = cssToArt(t.w), th = cssToArt(t.h), al = d.align || 'left', va = d.valign || 'top';
      rn._c = { t, x: I.l + (d.wrap ? 0 : al === 'center' ? Math.floor((iw - tw) / 2) : al === 'right' ? iw - tw : 0), y: I.t + (va === 'center' ? Math.floor((ih - th) / 2) : va === 'bottom' ? ih - th : 0), wrapW: d.wrap ? iw : 0, al }; }
    else if (d.type === 'button') { const bi = btnInfo(rn, d), al = d.align || 'center'; rn._c = { bi, x: I.l + (al === 'left' ? 0 : al === 'right' ? iw - bi.w : Math.floor((iw - bi.w) / 2)), y: I.t + Math.floor((ih - bi.h) / 2) }; }
    else if (d.type === 'bar') { const val = Number(d.value ?? 0), max = Math.max(1, Number(d.max ?? 100)), h = st.H.get(rn.sid); const txt = d.showValue === false ? '' : fillVars(d.label ?? '{value}', { value: val, max, ...(h && h.vars || {}) }, d.mock);
      const t = txt ? layoutText(parseRich(txt, d.fontSize || 24, d.color || '#ffffff'), font, Infinity) : null; rn._c = { t, val, max }; }
  }
  // world-anchored: the anchor comes from follow(): { x, y } CSS px of the canvas, or { nx, ny } NDC (-1..1, y up) — the node's pivot sits on it, plus the editable offset (x, y)
  function worldPlace(k, W, H) {
    const d = eff(k), s = sizeAbs(k), W0 = st.WORLDS.get(k.isClone ? k.spawnOf : k.sid), sp = k.isClone ? W0 && W0.spawns.get(k.spawnKey) : W0, M = st.M;
    let a = null; if (sp && sp.fn) { try { a = sp.fn(); } catch (e) { a = null; } }
    const pa = absOf(k.parent); let ax, ay;
    if (a && (isNum(a.nx) || isNum(a.x))) { const dx = isNum(a.nx) ? (a.nx + 1) / 2 * M.cw : a.x * M.dpr, dy = isNum(a.ny) ? (1 - a.ny) / 2 * M.ch : a.y * M.dpr; ax = dx / M.S - pa.x; ay = dy / M.S - pa.y; k.anchored = true; }
    else { const pv = d.preview || [50, 50]; ax = W * pv[0] / 100; ay = H * pv[1] / 100; k.anchored = false; }
    const pv = d.pivot || [0.5, 1]; let x = Math.round(ax + (d.x || 0) - pv[0] * s.w), y = Math.round(ay + (d.y || 0) - pv[1] * s.h);
    const c = d.clamp; if (isNum(c)) { x = clamp(x, c, Math.max(c, W - s.w - c)); y = clamp(y, c, Math.max(c, H - s.h - c)); }
    k.offscreen = !!(a && a.hide); k.box = { x, y, w: s.w, h: s.h };
  }
  function absOf(rn) { let x = 0, y = 0; for (let r = rn; r; r = r.parent) { x += r.box.x; y += r.box.y; if (r.isScreen) return { x: x + r.sx, y: y + r.sy }; } return { x, y }; }

  // ---------------------------------------------------------------- metrics + root rects
  function metrics() {
    const v = platform.canvasSize(), cw = gl.drawingBufferWidth, ch = gl.drawingBufferHeight, dpr = v.w ? cw / v.w : 1, u = st.u;
    const S = Math.max(1, Math.round(u * dpr)); return { cw, ch, vw: v.w, vh: v.h, dpr, S, W: Math.floor(cw / S), H: Math.floor(ch / S) };
  }
  function safeArt() { const sa = st.ed.safe || platform.safeArea() || {}, M = st.M, f = v => Math.ceil(((v || 0) * M.dpr) / M.S - 1e-6); return { top: f(sa.top), bottom: f(sa.bottom), left: f(sa.left), right: f(sa.right) }; }
  function rootRect(sd) {
    const M = st.M, L = st.layout || {}, sa = sd.safe === false ? { top: 0, bottom: 0, left: 0, right: 0 } : safeArt();
    let x = 0, w = M.W; if (sd.attach !== 'viewport') { w = Math.min(M.W, (L.column && L.column.maxWidth) || 240); x = Math.floor((M.W - w) / 2); }
    const l = Math.max(0, sa.left - x), r = Math.max(0, sa.right - (M.W - x - w));
    return { x: x + l, y: sa.top, W: Math.max(0, w - l - r), H: Math.max(0, M.H - sa.top - sa.bottom) };
  }

  // ---------------------------------------------------------------- build the node tree (pure data; rebuilt on every layout/structure change)
  function buildAll() {
    if (!st.layout) return; st.u = (st.layout.unit && st.layout.unit.artPx) || 2; const oldRN = st.RN; st.RN = new Map(); st._oldRN = oldRN;
    const screens = st.layout.screens || {};
    for (const name of [...st.SC.keys()]) if (!screens[name]) st.SC.delete(name);
    for (const [name, sd] of Object.entries(screens)) {
      const rn = { sid: '#' + name, d: { type: 'group', id: '#' + name }, kids: [], parent: null, isScreen: true, screen: name, box: { x: 0, y: 0, w: 0, h: 0 }, sx: 0, sy: 0 };
      rn.kids = (sd.children || []).map(c => build(c, '', rn, name)); addSpawns(rn); st.SC.set(name, { name, d: sd, rn, shown: false });
    }
    st._oldRN = null; st.dirty = true;
  }
  function build(d, scope, parent, screen, ci) {
    const sid = sidOf(d.id, scope), prev = st._oldRN && st._oldRN.get(sid), rn = { sid, d, kids: [], parent, scope, screen, box: prev ? prev.box : { x: 0, y: 0, w: 0, h: 0 }, dev: prev ? prev.dev : null, ...(ci || {}) }; st.RN.set(sid, rn);   // keep last rects until the next frame (editor hit-testing)
    for (const c of d.children || []) rn.kids.push(build(c, scope, rn, screen));
    if (d.type === 'list' && d.template) { const LH = st.LISTS.get(sid), n = LH && LH.items ? LH.items.length : (st.ed.on && st.ed.preview ? (d.preview ?? 3) : 0);
      for (let i = 0; i < n; i++) rn.kids.push(build(d.template, sid + '#' + i, rn, screen, { isClone: true, listOf: sid, index: i })); }
    addSpawns(rn); return rn;
  }
  function addSpawns(rn) { const extra = [];
    for (const k of rn.kids) { if (k.d.type !== 'world' || k.isClone) continue; const W = st.WORLDS.get(k.sid); if (!W) continue;
      for (const key of W.spawns.keys()) extra.push(build(k.d, k.sid + '#' + key, rn, rn.screen, { isClone: true, spawnOf: k.sid, spawnKey: key })); }
    rn.kids.push(...extra); }

  function layoutAll() {
    if (!st.layout) return; st.dirty = false; st.pass++; st.M = metrics();
    for (const S of st.SC.values()) {
      const sd = S.d, on = S.name in st.shown ? st.shown[S.name] : sd.visible !== false; S.shown = on || st.ed.showAll || (st.ed.forceShow && st.ed.solo === S.name);
      const R0 = rootRect(sd); S.rect = R0; const rn = S.rn; rn.sx = R0.x; rn.sy = R0.y; rn.box = { x: 0, y: 0, w: R0.W, h: R0.H };
      if (S.shown || st.ed.on) layoutKids(rn, R0.W, R0.H);
    }
    for (const f of st.layoutListeners) try { f(); } catch (e) { platform.log && platform.log(e); }
  }

  // ---------------------------------------------------------------- draw (device px). T = current transform: dev = T.x + T.k * S * art
  let T = { k: 1, x: 0, y: 0 };
  const DX = ax => T.x + T.k * st.M.S * ax, DY = ay => T.y + T.k * st.M.S * ay;
  function tiles(start, len, tile) { const out = []; if (len <= 0 || tile <= 0) return out; const k = Math.ceil(len / tile - 1e-6); let off = Math.floor((len - k * tile) / 2);
    for (let i = 0; i < k; i++) { const p0 = start + off + i * tile, p1 = p0 + tile, c0 = Math.max(p0, start), c1 = Math.min(p1, start + len); if (c1 > c0) out.push([c0, c1, (c0 - p0) / tile, (c1 - p0) / tile]); } return out; }
  function nine(f, x0, y0, x1, y1, col, A, G, B) {   // device rect
    const r = f.region; if (!r) return; const tp = f.tp * T.k, [st0, sr, sb, sl] = f.slice, TW = r.w, TH = r.h;
    let l = sl * tp, rr = sr * tp, t = st0 * tp, b = sb * tp; const w = x1 - x0, h = y1 - y0; if (l + rr > w) { const s = w / (l + rr); l *= s; rr *= s; } if (t + b > h) { const s = h / (t + b); t *= s; b *= s; }
    const xs = [x0, x0 + l, x1 - rr, x1], ys = [y0, y0 + t, y1 - b, y1], us = [0, sl, TW - sr, TW], vs = [0, st0, TH - sb, TH];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      if (i === 1 && j === 1 && !f.fill) continue; const X0 = xs[i], X1 = xs[i + 1], Y0 = ys[j], Y1 = ys[j + 1]; if (X1 <= X0 || Y1 <= Y0) continue;
      const rep = f.repeat === 'repeat' || f.repeat === 'round';
      if (!rep || (i !== 1 && j !== 1)) { R.quad(r, us[i], vs[j], us[i + 1], vs[j + 1], X0, Y0, X1, Y1, col, A, G, B); continue; }
      const tw = (us[2] - us[1]) * tp, th = (vs[2] - vs[1]) * tp;
      const tx = i === 1 ? tiles(X0, X1 - X0, tw) : [[X0, X1, 0, 1]], ty = j === 1 ? tiles(Y0, Y1 - Y0, th) : [[Y0, Y1, 0, 1]];
      for (const [a0, a1, fu0, fu1] of tx) for (const [b0, b1, fv0, fv1] of ty) { const uu = us[i + 1] - us[i], vv = vs[j + 1] - vs[j]; R.quad(r, us[i] + uu * fu0, vs[j] + vv * fv0, us[i] + uu * fu1, vs[j] + vv * fv1, a0, b0, a1, b1, col, A, G, B); }
    }
  }
  const WHITE = [255, 255, 255, 255];
  function glyphRegion(cp, scale, face) {
    if (platform.glyphTexture) {
      const k='smooth:'+face+':'+cp+':'+scale;
      const region=R.region(k);
      if (region) return region;
      const glyph=platform.glyphTexture(String.fromCodePoint(cp), Math.round(font.adv(cp)*scale), Math.round(12*scale), face);
      if (glyph) return R.add(k,glyph);
    }
    const key = 'g' + cp; let r = R.region(key); if (r) return r; const g = font.glyph(cp); if (g.tofu || g.dynamic) { const ch = String.fromCodePoint(cp); if (!st.missingWarned.has(ch)) { st.missingWarned.add(ch); } } return R.add(key, g); }
  function iconRegion(name, outline) { if (/[./]/.test(name)) { const im = image(name); return im ? im.region : null; } const oc = colorOf(outline, DEF_PAL.ink), key = 'i:' + name + ':' + oc; return R.region(key) || R.add(key, paintIcon(name, oc)); }
  // draw a laid-out text block; ox, oy = art px origin; wrapW = art width for per-line alignment
  function drawText(t, ox, oy, wrapW, align, baseColor, outline, ow, A, G, B, rn, isSub = false) {
    const S = st.M.S * T.k, u = st.u, toDev = css => Math.round(css * S / u), bx = DX(ox), by = DY(oy);
    const caption = platform.textStyle?.(rn.d);
    const style = isSub && caption?.size ? {face: "body", plain: caption.plain, size: rn.d.subSize || 12} : caption;
    const oc = outline && !style?.plain ? colRGBA(outline) : null, passes = oc ? 2 : 1, o = Math.max(1, Math.round((ow || 1) * S * .65));
    // Fit a single caption into its existing control. Keep the baseline grid for rich text and wrapped lines.
    const first = t.lines[0];
    const fit = style?.size && t.lines.length === 1 && first.w && first.items.every(it => it.t.size === first.h)
      ? Math.min(style.size / first.h, rn.box.w * u / first.w, rn.box.h * u / first.h) : 1;
    const height = fit !== 1 ? Math.max(1, toDev(first.h * fit)) : 0;
    for (let pass = 0; pass < passes; pass++) {
      let drawn = 0;
      for (const line of t.lines) {
      const lx = wrapW ? (align === 'center' ? Math.floor((wrapW * u - line.w) / 2) : align === 'right' ? wrapW * u - line.w : 0) : 0; let cx = bx + toDev(lx);
      if (height) {
        const anchor = rn.d.type === 'button' || align === 'center' ? .5 : align === 'right' ? 1 : 0;
        cx += Math.round((toDev(line.w) - line.w * height / line.h) * anchor);
      }
      for (const it of line.items) {
        const tk = it.t, sc = height ? height / 12 : platform.glyphTexture ? tk.size * S / (12 * u) : Math.max(1, Math.floor(tk.size / 12 * S / u + 1e-6)), x = cx, y = height ? by + Math.round((toDev(line.h) - height) / 2) : by + toDev(line.y + line.h) - (tk.k === 'i' ? toDev(tk.size) : 12 * sc);
        const hidden = t.limit != null && drawn >= t.limit;
        drawn++;
        if (tk.k === 'g') { cx += font.adv(tk.cp) * sc; if (hidden || tk.cp === 32 || tk.cp === 0x3000) continue;
          const face = style && tk.cp >= 33 && tk.cp <= 126 ? 'digits' : style?.bold ? 'strong' : style?.face;
          const r = glyphRegion(tk.cp, sc, face), w = font.adv(tk.cp) * sc, h = 12 * sc;
          if (pass === 0 && oc) { for (const [dx, dy] of OFFS) R.quad(r, 0, 0, r.w, r.h, x + dx * o, y + dy * o, x + dx * o + w, y + dy * o + h, oc, A, G, B); }
          else R.quad(r, 0, 0, r.w, r.h, x, y, x + w, y + h, colRGBA(tk.color, baseColor), A, G, B); }
        else if (tk.k === 'i') {
          const s = height || toDev(tk.size); cx += s;
          if (!hidden && pass === passes - 1) {
            const r = iconRegion(tk.icon, 'ink');
            const tint = tk.icon.startsWith('assets/mono-') ? colRGBA(tk.color, baseColor) : WHITE;
            if (r) R.quad(r, 0, 0, r.w, r.h, x, y, x + s, y + s, tint, A, G, B);
          }
        }
      }
      }
    }
  }
  const OFFS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  function emitKids(rn, ox, oy, A, G, B) {
    if (!rn.kids.length) return;
    // Most groups are already in draw order. Avoid allocating [node,index]
    // pairs and resolving full style overrides for every comparison.
    let kids = rn.kids;
    for (let i = 1; i < kids.length; i++) if (zOf(kids[i]) < zOf(kids[i-1])) {
      kids = kids.slice().sort((a,b) => zOf(a) - zOf(b));
      break;
    }
    for (const k of kids) emit(k, ox, oy, A, G, B);
  }
  function zOf(k) { const h = st.H.get(k.sid); return (h && 'z' in h.ov ? h.ov.z : k.d.z) || 0; }
  function emit(rn, ox, oy, A, G, B) {
    if (!shown(rn) || rn.offscreen) { rn.dev = null; return; }
    const d = eff(rn), h = st.H.get(rn.sid), now = st.time; let x = ox + rn.box.x, y = oy + rn.box.y; const w = rn.box.w, hh = rn.box.h;
    if (d.anim) st.dynamic = true;
    if (d.anim === 'bob' && Math.floor(now / 0.4) % 2) y -= 1;
    if (d.anim === 'blink' && Math.floor(now / 0.6) % 2) A *= 0.4;
    if (d.anim === 'pulse' && Math.floor(now / 0.5) % 2) B *= 1.3;
    if (d.opacity != null) A *= d.opacity; if (ghost(rn)) A *= 0.4;
    if (h && h.disabled) { G = Math.max(G, 0.8); B *= 0.62; }
    const T0 = T; const sc = d.scale || 1;
    if (sc !== 1) { const pv = d.pivot || [0.5, 0.5], px = x + pv[0] * w, py = y + pv[1] * hh, S = st.M.S; T = { k: T.k * sc, x: T.x + T.k * S * px * (1 - sc), y: T.y + T.k * S * py * (1 - sc) }; }
    const X0 = DX(x), Y0 = DY(y), X1 = DX(x + w), Y1 = DY(y + hh); rn.dev = [X0, Y0, X1, Y1];
    if (R.clip) {
      const [l,t,r,b] = R.clip;
      rn.dev = [Math.max(l, X0), Math.max(t, Y0), Math.min(r, X1), Math.min(b, Y1)];
      if (rn.dev[2] <= rn.dev[0] || rn.dev[3] <= rn.dev[1]) { rn.dev=null; T=T0; return; }
    }
    const interactive = d.type === 'button' || d.pe || (h && Object.keys(h.ls).length);
    if (interactive) st.hits.push(rn); st.drawn.push(rn);
    const pressed = h && h._pressed, I = insets(rn);
    // background
    const fname = pressed && d.framePressed ? d.framePressed : d.frame;
    if (d.fill) R.rect(X0, Y0, X1, Y1, colRGBA(d.fill), A, G, B);
    if (fname) { const f = frameInfo(fname); if (f) nine(f, X0, Y0, X1, Y1, WHITE, A, G, B); }
    const py = pressed ? 1 : 0;
    // content
    switch (d.type) {
      case 'text': { const c = rn._c; if (c) drawText(c.t, x + c.x, y + c.y + py, c.wrapW, c.al, colorOf(d.color, DEF_PAL.cream), d.outline == null ? null : d.outline, d.outlineW, A, G, B, rn); break; }
      case 'button': { const c = rn._c; if (!c) break; const bi = c.bi, bx = x + c.x, by = y + c.y + py, oc = d.outline === undefined ? 'ink' : d.outline;
        if (bi.icon) { const r = iconRegion(d.icon, d.iconOutline); if (r) { const s = bi.icon.s, X = DX(bx + bi.icon.x), Y = DY(by + bi.icon.y); R.quad(r, 0, 0, r.w, r.h, X, Y, X + (DX(bx + bi.icon.x + s) - X), Y + (DY(by + bi.icon.y + s) - Y), WHITE, A, G, B); } }
        if (bi.lab) drawText(bi.lab, bx + bi.labPos.x, by + bi.labPos.y, 0, 'left', colorOf(d.color, DEF_PAL.cream), oc, d.outlineW, A, G, B, rn);
        if (bi.sub) drawText(bi.sub, bx + bi.subPos.x, by + bi.subPos.y, 0, 'left', colorOf(d.subColor, DEF_PAL.parch), oc, d.outlineW, A, G, B, rn, true);
        break; }
      case 'icon': { const r = iconRegion(d.icon || 'die', d.iconOutline); if (!r) break; const iw = w - I.l - I.r, ih = hh - I.t - I.b, k = Math.max(1, Math.floor(Math.min(iw, ih) / 12)), s = 12 * k, ix = x + I.l + Math.floor((iw - s) / 2), iy = y + I.t + Math.floor((ih - s) / 2);
        R.quad(r, 0, 0, r.w, r.h, DX(ix), DY(iy), DX(ix + s), DY(iy + s), d.tint ? colRGBA(d.tint) : WHITE, A, G, B); break; }
      case 'image': { const im = image(d.src); if (!im) break; const r = im.region, cx0 = x + I.l, cy0 = y + I.t, cw = w - I.l - I.r, ch = hh - I.t - I.b;
        if (platform.drawSprite?.(d, R, r, X0, Y0, X1, Y1, now, A, rectOf)) { st.dynamic = true; break; }
        const topV = d.flipY ? r.h : 0, bottomV = d.flipY ? 0 : r.h;
        if (d.fit === 'none' || d.fit === 'contain') { const am = assetMeta(d.src); let iw = im.w / am.density * (d.imgScale || 1), ih = im.h / am.density * (d.imgScale || 1); if (d.fit === 'contain') { const s = Math.min(cw / iw, ch / ih); iw *= s; ih *= s; } const ix = cx0 + (d.align === 'left' ? 0 : d.align === 'right' ? Math.floor(cw - iw) : Math.floor((cw - iw) / 2)), iy = cy0 + (d.valign === 'top' ? 0 : d.valign === 'bottom' ? Math.floor(ch - ih) : Math.floor((ch - ih) / 2)); R.quad(r, 0, topV, r.w, bottomV, DX(ix), DY(iy), DX(ix + iw), DY(iy + ih), d.tint ? colRGBA(d.tint) : WHITE, A, G, B); }
        else R.quad(r, 0, topV, r.w, bottomV, DX(cx0), DY(cy0), DX(cx0 + cw), DY(cy0 + ch), d.tint ? colRGBA(d.tint) : WHITE, A, G, B); break; }
      case 'bar': { const c = rn._c; if (!c) break; const bx = x + I.l, by = y + I.t, W = w - I.l - I.r, H = hh - I.t - I.b; if (W <= 0 || H <= 0) break; const f = clamp(c.val / c.max, 0, 1), fw = Math.round(f * W), band = Math.max(1, Math.round(H / 6));
        R.rect(DX(bx), DY(by), DX(bx + W), DY(by + H), colRGBA(d.bg, '#1a0c0a'), A, G, B);
        if (d.ghost != null) R.rect(DX(bx), DY(by), DX(bx + Math.round(clamp(+d.ghost, f, 1) * W)), DY(by + H), rgba('#fff0b0'), A, G, B);
        if (fw > 0) { R.rect(DX(bx), DY(by), DX(bx + fw), DY(by + H), colRGBA(d.fill, '#d8302a'), A, G, B); R.rect(DX(bx), DY(by), DX(bx + fw), DY(by + band), colRGBA(d.fillHi, '#ff8a6a'), A, G, B); R.rect(DX(bx), DY(by + H - band), DX(bx + fw), DY(by + H), colRGBA(d.fillLo, '#7a1410'), A, G, B); }
        if (d.ticks > 0) for (let v = d.ticks; v < c.max; v += d.ticks) { const tx = bx + Math.round(v / c.max * W), th = Math.max(2, band + 1); R.rect(DX(tx), DY(by + H - th), DX(tx + 1), DY(by + H), [18, 10, 6, 153], A, G, B); }
        if (c.t) { const tw = cssToArt(c.t.w), th = cssToArt(c.t.h); drawText(c.t, bx + Math.floor((W - tw) / 2), by + Math.floor((H - th) / 2), 0, 'left', colorOf(d.color, '#ffffff'), 'ink', 1, A, G, B, rn); }
        break; }
      case 'slot': if (st.ed.on) { const c = [58, 216, 196, 180], s = Math.max(1, st.M.S >> 1); for (let i = X0; i < X1; i += s * 4) { R.rect(i, Y0, Math.min(i + s * 2, X1), Y0 + s, c); R.rect(i, Y1 - s, Math.min(i + s * 2, X1), Y1, c); } for (let j = Y0; j < Y1; j += s * 4) { R.rect(X0, j, X0 + s, Math.min(j + s * 2, Y1), c); R.rect(X1 - s, j, X1, Math.min(j + s * 2, Y1), c); } } break;
    }
    const prevClip = R.clip;
    if (d.clip) R.clip = rn.dev;
    emitKids(rn, x, y, A, G, B);
    R.clip = prevClip;
    T = T0;
  }
  function moveWorlds(rn) { for (const k of rn.kids) { if (k.d.type === 'world') { if (shown(k)) { st.dynamic = true; worldPlace(k, rn.box.w, rn.box.h); } } else if (k.kids.length && shown(k)) moveWorlds(k); } }

  // ---------------------------------------------------------------- input (from the platform; CSS px relative to the canvas). Returns true when the UI consumed it.
  function hitTest(dx, dy) { for (let i = st.hits.length - 1; i >= 0; i--) { const rn = st.hits[i], r = rn.dev; if (r && dx >= r[0] && dx < r[2] && dy >= r[1] && dy < r[3]) return rn; } return null; }
  function onPointer(ev) {
    if (!st.M || st.ed.on) return false; const dx = ev.x * st.M.dpr, dy = ev.y * st.M.dpr;
    if (ev.type === 'down') { const rn = hitTest(dx, dy); if (rn) { const h = handle(rn.sid); if (h.disabled) return true; st.press = { sid: rn.sid, id: ev.id, x: ev.x, y: ev.y }; h._pressed = true; st.dirty = true; fire(rn.sid, 'down', ev); return true; } }
    else if (ev.type === 'move') { if (st.press && st.press.id === ev.id) {
      const p = st.press;
      if (Math.hypot(ev.x-p.x, ev.y-p.y) >= 16) p.moved = true;
      fire(p.sid, 'move', ev); return true;
    } }
    else if (ev.type === 'up' || ev.type === 'cancel') { const p = st.press; if (p && p.id === ev.id) { st.press = null; const h = st.H.get(p.sid); if (h) { h._pressed = false; st.dirty = true; }
        if (ev.type === 'up') { fire(p.sid, 'up', ev); const rn = hitTest(dx, dy); if (!p.moved && rn && rn.sid === p.sid && Math.hypot(ev.x - p.x, ev.y - p.y) < 16) fire(p.sid, 'tap', ev); } return true; } }
    for (const f of st.pointer) try { f(ev); } catch (e) { platform.log && platform.log(e); }
    return false;
  }
  function fire(sid, type, ev) { const h = st.H.get(sid); if (!h || h.disabled) return; for (const f of (h.ls[type] || []).slice()) try { f(ev, h); } catch (e) { platform.log && platform.log('[pxui] ' + (e && e.stack || e)); } }
  platform.onPointer && platform.onPointer(onPointer);
  platform.onResize && platform.onResize(() => { st.dirty = true; });

  // ---------------------------------------------------------------- handles (stable across reloads; code overrides re-applied on every rebuild)
  class Handle {
    constructor(sid, scope) { this.sid = sid; this.scope = scope || ''; this.ov = {}; this.ls = {}; this._n = 0; this.vars = null; this._dis = false; }
    get id() { return this.sid; }
    get data() { const rn = st.RN.get(this.sid); return rn ? rn.d : null; }
    _get(k) { if (k in this.ov) return this.ov[k]; const d = this.data; return d ? d[k] : undefined; }
    set(props) { let ch = false; for (const k in props) { if (k === 'vars') {
        for (const key in props.vars) if (!this.vars || !(key in this.vars) || this.vars[key] !== props.vars[key]) {
          this.vars = { ...this.vars, ...props.vars }; ch = true; break;
        }
        continue;
      } if (this.ov[k] !== props[k]) { this.ov[k] = props[k]; ch = true; } }
      if (ch) { this._n = Object.keys(this.ov).length; this._refresh(); } return this; }
    reset(...keys) { if (!keys.length) this.ov = {}; else for (const k of keys) delete this.ov[k]; this._n = Object.keys(this.ov).length; this._refresh(); return this; }
    _refresh() { const rn = st.RN.get(this.sid); if (rn) { rn._tc = null; rn._ip = -1; } st.dirty = true; }
    get text() { return this._get('text'); } set text(v) { this.set({ text: v == null ? '' : String(v) }); }
    get label() { return this._get('label'); } set label(v) { this.set({ label: v }); }
    get sub() { return this._get('sub'); } set sub(v) { this.set({ sub: v }); }
    get value() { return this._get('value'); } set value(v) { this.set({ value: v }); }
    get max() { return this._get('max'); } set max(v) { this.set({ max: v }); }
    get icon() { return this._get('icon'); } set icon(v) { this.set({ icon: v }); }
    get src() { return this._get('src'); } set src(v) { this.set({ src: v }); }
    get color() { return this._get('color'); } set color(v) { this.set({ color: v }); }
    get frame() { return this._get('frame'); } set frame(v) { this.set({ frame: v }); }
    get visible() { return this._get('visible') !== false; } set visible(v) { this.set({ visible: !!v }); }
    get disabled() { return this._dis; } set disabled(v) { v = !!v; if (v !== this._dis) { this._dis = v; st.dirty = true; } }
    show() { this.visible = true; return this; } hide() { this.visible = false; return this; }
    on(type, fn) { (this.ls[type] || (this.ls[type] = [])).push(fn); st.dirty = true; return this; }
    off(type, fn) { if (!fn) delete this.ls[type]; else if (this.ls[type]) this.ls[type] = this.ls[type].filter(f => f !== fn); st.dirty = true; return this; }
    node(cid) { return handle(sidOf(cid, this.scope), this.scope); }
    list(cid) { return UI.list(sidOf(cid, this.scope)); }   // a repeat-list inside this (spawned / list-item) scope
    rect() { return rectOf(this.sid); }
    flash(ms = 1600, text) { if (text != null) this.text = text; this.visible = true; this._ft = (this._ft || 0) + 1; const n = this._ft; platform.setTimeout(() => { if (this._ft === n) this.visible = false; }, ms); return this; }
  }
  function handle(sid, scope) { let h = st.H.get(sid); if (!h) { h = new Handle(sid, scope); st.H.set(sid, h); } return h; }
  class ListHandle {
    constructor(sid) { this.sid = sid; this.items = null; this.bind = null; }
    render(items, bind) { this.items = Array.from(items || []); if (bind) this.bind = bind; buildAll();
      const rn = st.RN.get(this.sid), tpl = rn && rn.d.template;
      if (this.bind && tpl) this.items.forEach((it, i) => { const scope = this.sid + '#' + i, h = handle(sidOf(tpl.id, scope), scope); h.ls = {}; try { this.bind(it, h, i); } catch (e) { platform.log && platform.log('[pxui] list bind ' + e); } });
      st.dirty = true; return this; }
    item(i) { const rn = st.RN.get(this.sid), tpl = rn && rn.d.template, scope = this.sid + '#' + i; return handle(sidOf(tpl ? tpl.id : 'item', scope), scope); }
    get length() { return this.items ? this.items.length : 0; }
  }
  class WorldHandle extends Handle {
    constructor(sid, scope, parentW, key) { super(sid, scope); this.fn = null; this.spawns = new Map(); this.parentW = parentW || null; this.key = key; }
    follow(fn) { this.fn = fn; if (this.parentW) this.parentW.spawns.set(this.key, this); st.dirty = true; return this; }
    spawn(key) { key = String(key); let w = this.spawns.get(key); if (w) return w; const scope = this.sid + '#' + key, base = this.data ? this.data.id : this.sid, sid = sidOf(base, scope);
      w = new WorldHandle(sid, scope, this, key); st.H.set(sid, w); this.spawns.set(key, w); buildAll(); return w; }
    remove() { if (this.parentW) { this.parentW.spawns.delete(this.key); st.H.delete(this.sid); buildAll(); } else { this.fn = null; st.dirty = true; } }
    clear() { for (const w of this.spawns.values()) st.H.delete(w.sid); this.spawns.clear(); buildAll(); return this; }
  }
  // CSS px rect relative to the canvas (null if not drawn)
  function rectOf(sid) { const rn = st.RN.get(sid); if (!rn || !st.M) return null; const dpr = st.M.dpr;
    if (rn.dev) return { x: rn.dev[0] / dpr, y: rn.dev[1] / dpr, w: (rn.dev[2] - rn.dev[0]) / dpr, h: (rn.dev[3] - rn.dev[1]) / dpr };
    const a = absOf(rn), S = st.M.S; return { x: a.x * S / dpr, y: a.y * S / dpr, w: rn.box.w * S / dpr, h: rn.box.h * S / dpr, hidden: true }; }

  // ---------------------------------------------------------------- public API
  const UI = {
    version: VERSION, platform, gl, renderer: R, FONT_SIZES,
    get layout() { return st.layout; }, get u() { return st.u; }, get base() { return st.base; }, get metrics() { return st.M || (st.M = metrics()); },
    get font() { return font; }, setFont(F) { if (F !== undefined) st.fontData = F; F = st.fontData; font = createFont(F, { rasterize: platform.rasterizeGlyph ? (ch, size) => platform.rasterizeGlyph(ch, size) : null }); for (const k of [...R.regions.keys()]) if (k[0] === 'g' || k.startsWith('smooth:')) R.forget(k); st.dirty = true; buildAll(); },
    get missingGlyphs() { return [...font.missing]; },
    // A web font can arrive after the first HUD frame. Keep sprites and
    // handles alive, but rasterise any fallback glyphs again on next draw.
    refreshGlyphs() {
      for (const key of R.regions.keys()) if (key.startsWith('smooth:')) R.forget(key);
      st.dirty = true;
    },
    async load(src, o = {}) {
      let doc = src; if (typeof src === 'string') { st.url = src; st.base = o.base ?? src.replace(/[^/]*$/, ''); doc = JSON.parse(await platform.readText(src)); } else if (o.base != null) st.base = o.base;
      UI.setLayout(doc); for (const f of st.listeners) f('load'); if (st.pendingState) { const s = st.pendingState; st.pendingState = null; await UI.setState(s); } return UI;
    },
    get url() { return st.url; },
    setLayout(doc) { st.layout = doc; st.frames.clear(); buildAll(); return UI; },
    refresh() { buildAll(); },
    show(...names) { for (const n of names.flat()) st.shown[n] = true; st.dirty = true; return UI; },
    hide(...names) { for (const n of names.flat()) st.shown[n] = false; st.dirty = true; return UI; },
    only(...names) { names = names.flat(); for (const n of st.SC.keys()) { const on = names.includes(n); if (st.shown[n] !== on) { st.shown[n] = on; st.dirty = true; } } return UI; },
    isShown(name) { const S = st.SC.get(name); return !!(S && S.shown); },
    screens() { return Object.keys((st.layout && st.layout.screens) || {}); },
    node(id) { return st.WORLDS.get(id) || handle(id); },
    list(id) { let l = st.LISTS.get(id); if (!l) { l = new ListHandle(id); st.LISTS.set(id, l); } return l; },
    slot(id) { const h = handle(id); return { handle: h, rect: () => rectOf(id), artRect: () => { const rn = st.RN.get(id); return rn ? { ...absOf(rn), w: rn.box.w, h: rn.box.h } : null; } }; },
    world(id) { let w = st.WORLDS.get(id); if (!w) { const old = st.H.get(id); w = new WorldHandle(id, ''); if (old) { w.ov = old.ov; w.ls = old.ls; w._n = old._n; } st.H.set(id, w); st.WORLDS.set(id, w); st.dirty = true; } return w; },
    registerState(id, o = {}) { const i = st.states.findIndex(s => s.id === id), s = { id, label: o.label || id, group: o.group || '', setup: o.setup || (() => {}) }; if (i >= 0) st.states[i] = s; else st.states.push(s);
      const q = platform.query && platform.query('state'); if (q === id && !st._autoState) { st._autoState = true; if (st.layout) platform.setTimeout(() => UI.setState(id), 0); else st.pendingState = id; } return UI; },
    get states() { return st.states.map(s => ({ id: s.id, label: s.label, group: s.group })); },
    get state() { return st.stateCur; },
    async setState(id) { const s = st.states.find(x => x.id === id); if (!s) return false; st.stateCur = id; await s.setup(); st.dirty = true; for (const f of st.listeners) f('state', id); return true; },
    freeze(on) { st.frozen = !!on; platform.freeze && platform.freeze(st.frozen); },
    get frozen() { return st.frozen; },
    onPointer(fn) { st.pointer.add(fn); return () => st.pointer.delete(fn); },   // pointer events the UI did not consume (game input)
    onLayout(fn) { st.layoutListeners.add(fn); return () => st.layoutListeners.delete(fn); },
    onEvent(fn) { st.listeners.add(fn); return () => st.listeners.delete(fn); },
    hitTest(x, y) { if (!st.M) return null; const rn = hitTest(x * st.M.dpr, y * st.M.dpr); return rn ? rn.sid : null; },
    rect: rectOf,
    // The game owns a separate transparent HUD canvas. A static frame can
    // remain composited while the 3D canvas below it continues to change.
    get needsRender() { return st.dirty || st.dynamic || st.ed.on || !!st.uploads.length || !st.M ||
      st.M.cw !== gl.drawingBufferWidth || st.M.ch !== gl.drawingBufferHeight; },
    // draw the UI into the current frame (call after the 3D render). Returns { quads, draws }.
    prepareImages(sources) { for (const src of sources) if (src) image(src); },
    render(beforeSubmit) {
      if (!st.layout) return null; st.time = platform.now() / 1000; if (st.uploads.length) { for (const f of st.uploads.splice(0)) f(); st.dirty = true; }
      const M = metrics(); if (!st.M || M.cw !== st.M.cw || M.ch !== st.M.ch || M.vw !== st.M.vw) st.dirty = true;
      if (st.dirty) layoutAll(); else st.M = M;
      // Only count images in this frame's draw list. Hidden layouts and
      // speculative preloads must never hold the active screen.
      waitingForImage = false;
      st.hits = []; st.drawn = []; st.dynamic = false; R.begin();
      const list = [...st.SC.values()].filter(S => S.shown).sort((a, b) => (a.d.z || 0) - (b.d.z || 0));
      for (const S of list) { moveWorlds(S.rn); T = { k: 1, x: 0, y: 0 }; emitKids(S.rn, S.rn.sx, S.rn.sy, 1, 0, 1); }
      if (typeof beforeSubmit === 'function' && beforeSubmit(waitingForImage) === false) return null;
      R.end(M.cw, M.ch); if (three && three.resetState) three.resetState();
      return { quads: R.quads, draws: R.draws };
    },
    bumpAsset(file) { st.assetVer[file] = (st.assetVer[file] || 0) + 1; for (const [url, e] of st.img) if (url.includes(file)) st.img.delete(url); st.dirty = true; },
    // editor / tooling hooks (not for game code)
    _st: st,
    _ed: {
      set(o) { Object.assign(st.ed, o); buildAll(); },
      relayout() { st.dirty = true; },
      rebuild() { buildAll(); },
      hits() { const out = [], dpr = st.M ? st.M.dpr : 1; let order = 0;
        const walk = (rn, depth) => { const kids = rn.kids.map((k, i) => [k, i]).sort((a, b) => ((eff(a[0]).z || 0) - (eff(b[0]).z || 0)) || a[1] - b[1]);
          for (const [k] of kids) { if (!k.dev) continue; out.push({ sid: k.sid, id: k.d.id, type: k.d.type, screen: k.screen, rect: { x: k.dev[0] / dpr, y: k.dev[1] / dpr, w: (k.dev[2] - k.dev[0]) / dpr, h: (k.dev[3] - k.dev[1]) / dpr }, depth, order: order++, clone: !!(k.isClone || k.scope) }); walk(k, depth + 1); } };
        for (const S of [...st.SC.values()].filter(S => S.shown).sort((a, b) => (a.d.z || 0) - (b.d.z || 0))) walk(S.rn, 0); return out; },
      rectOfId(id) { const rn = st.RN.get(id) || [...st.RN.values()].find(r => r.d.id === id); return rn ? rectOf(rn.sid) : null; },
      infoOfId(id) { const rn = st.RN.get(id) || [...st.RN.values()].find(r => r.d.id === id); if (!rn || !st.M) return null; const pa = absOf(rn.parent), d = st.M.dpr, S = st.M.S, p = rn.parent, pd = eff(p);
        return { box: { ...rn.box }, parentBox: { ...p.box }, parentAbsCss: { x: pa.x * S / d, y: pa.y * S / d }, artCss: S / d, flow: !!(flowOf(pd) && !eff(rn).abs && rn.d.type !== 'world'), parentId: p.isScreen ? null : p.d.id, insets: insets(p) }; },
      screenRect(name) { const S = st.SC.get(name); if (!S || !S.rect || !st.M) return null; const k = st.M.S / st.M.dpr; return { x: S.rect.x * k, y: S.rect.y * k, w: S.rect.W * k, h: S.rect.H * k, shown: S.shown, artCss: k }; },
      paintFrame, paintIcon, FRAME_KINDS, FRAME_KIND_NAMES, ICONS, ICON_NAMES,
    },
  };
  if (three && three.resetState) three.resetState();
  platform.attach && platform.attach(UI);
  return UI;
}
export { DEF_PAL, FRAME_KINDS, FRAME_KIND_NAMES, ICONS, ICON_NAMES, paintFrame, paintIcon };
