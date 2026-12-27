// paint.js — procedural pixel art as raw RGBA (no canvas, no DOM): 9-slice frame textures and 12x12 icons.
// Frame kinds and icons are ported from the dicehero6 pixel UI; every colour comes from the theme palette, so editing a
// palette token repaints every frame that uses it. Output: { w, h, data: Uint8Array(w*h*4) }.

export const DEF_PAL = { ink: '#120a06', soot: '#16100c', umber: '#2a1c14', umber2: '#3a281a', stone: '#5a5650', stoneL: '#7e786e', stoneD: '#3a3632', mortar: '#24201c', iron: '#5a5e66', ironL: '#a8aeb8', ironD: '#30333a',
  wood: '#5a3a22', wood2: '#4a301c', woodL: '#7a5634', woodD: '#2a180c', parch: '#e6d2a2', parchL: '#f6e8c4', parchD: '#b0905a', burn: '#6a4a2a', brass: '#b08a3a', brassL: '#f0c860', brassD: '#6a4a1a',
  blood: '#7a1612', bloodL: '#c8302a', bloodD: '#3a0806', teal: '#14403e', tealL: '#3ad8c4', tealD: '#08201e', gold: '#f2c24a', goldL: '#fff0a0', bone: '#e8dcc0', cream: '#fff0c8' };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const hsh = (a, b) => { let h = Math.imul(a + 7, 374761393) ^ Math.imul(b + 3, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const _rgbaCache = new Map();
// '#rgb' | '#rrggbb' | '#rrggbbaa' | 'rgba(r,g,b,a)' -> [r,g,b,a] 0..255
export function rgba(c) {
  if (Array.isArray(c)) return c; let v = _rgbaCache.get(c); if (v) return v; const s = String(c || '#000').trim();
  if (s[0] === '#') { let h = s.slice(1); if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join(''); const n = parseInt(h.slice(0, 6), 16) || 0; v = [n >> 16 & 255, n >> 8 & 255, n & 255, h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255]; }
  else { const m = s.match(/rgba?\(([^)]+)\)/); const p = m ? m[1].split(',').map(Number) : [0, 0, 0, 1]; v = [p[0] | 0, p[1] | 0, p[2] | 0, Math.round((p[3] ?? 1) * 255)]; }
  if (_rgbaCache.size > 2000) _rgbaCache.clear(); _rgbaCache.set(c, v); return v;
}
const s2l = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const l2s = c => Math.round(255 * clamp(c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055, 0, 1));
export const shade = (c, k) => { const [r, g, b, a] = rgba(c); return [l2s(s2l(r) * k), l2s(s2l(g) * k), l2s(s2l(b) * k), a]; };

// ---------------------------------------------------------------- frame kinds: paint(d = distance to edge, side, u = position along the edge, mx, my = x%S, y%S, corner, S, P)
export const FRAME_KINDS = {
  stone(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.ink;
    if (d < S - 1) { if (corner) { if (d === 1 || (d === 2 && S > 4)) return d === 1 ? P.ironL : P.iron; return (mx === 3 || mx === 4) && (my === 3 || my === 4) && S > 4 ? (mx === 3 && my === 3 ? P.ironL : P.ironD) : P.iron; }
      if (d === 1) return side === 't' || side === 'l' ? P.stoneL : P.stoneD; if (u === 0 || (S > 4 && u === S / 2 && d > 3)) return P.mortar; return d === S - 2 ? P.stoneD : P.stone; }
    if (d === S - 1) return P.ink; return hsh(mx, my) < 0.12 ? P.umber2 : P.umber; },
  wood(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.ink;
    if (d < S - 1) { if (corner) return d === 1 ? P.ironL : (S > 4 && mx >= 2 && mx <= 3 && my >= 2 && my <= 3) || (S === 4 && mx === 1 && my === 1) ? P.ironL : P.iron; if (d === 1) return side === 't' || side === 'l' ? P.ironL : P.ironD; return u === Math.floor(S / 2) && S > 4 ? P.ironL : P.iron; }
    if (d === S - 1) return P.ink; return mx === 0 ? P.woodD : my === 1 && hsh(mx, 9) < 0.3 ? P.woodL : hsh(mx, my) < 0.1 ? P.wood2 : P.wood; },
  pressed(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.ink; if (d < S - 1) { if (d === 1) return side === 't' || side === 'l' ? P.ironD : P.ironL; return P.ironD; }
    if (d === S - 1) return P.ink; return mx === 0 ? P.woodD : P.wood2; },
  parch(d, side, u, mx, my, corner, S, P) { const tear = hsh(u, side.charCodeAt(0)) < 0.28 && !corner;
    if (d === 0) return tear ? null : P.ink; if (d === 1) return tear ? P.ink : P.burn; if (d === 2) return P.parchD;
    return hsh(mx + 11, my) < 0.08 ? P.parchD : hsh(mx, my + 5) < 0.18 ? '#dcc490' : P.parch; },
  brass(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.ink; if (d === 1) return side === 't' || side === 'l' ? P.brassL : P.brassD;
    if (corner && d === 2) return P.brassD; if (corner && S > 4 && mx >= 3 && mx <= 4 && my >= 3 && my <= 4) return mx === 3 && my === 3 ? P.goldL : P.brassD;
    if (d < S - 1) return d === S - 2 ? P.brassD : P.brass; if (d === S - 1) return P.brassD; return my === 0 && hsh(mx, 2) < 0.3 ? '#c49a44' : P.brass; },
  blood(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.ink; if (d < S - 1) { if (corner) return d === 1 ? P.ironL : P.iron; return d === 1 ? (side === 't' || side === 'l' ? P.bloodL : P.bloodD) : P.bloodD; }
    if (d === S - 1) return P.ink; return hsh(mx, my) < 0.1 ? P.bloodD : P.blood; },
  teal(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.ink; if (d < S - 1) { if (corner) return d === 1 ? P.tealL : P.teal; return d === 1 ? (side === 't' || side === 'l' ? P.tealL : P.tealD) : (u === 0 ? P.tealL : P.tealD); }
    if (d === S - 1) return P.ink; return hsh(mx, my) < 0.08 ? P.tealD : P.teal; },
  plate(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.ink; if (d === 1) return corner ? P.brassL : side === 't' || side === 'l' ? P.ironL : P.iron; if (d < S - 1) return corner ? P.brass : P.ironD; return P.soot; },
  // a plain bevelled panel driven by three tokens (generic, for non-dungeon themes): edge, face, light
  flat(d, side, u, mx, my, corner, S, P) { if (d === 0) return P.edge || P.ink; if (d === 1) return side === 't' || side === 'l' ? (P.light || P.ironL) : (P.shadow || P.ironD); return P.face || P.soot; },
};
export const FRAME_KIND_NAMES = { stone: '石砌', wood: '木板铁箍', pressed: '按下', parch: '羊皮纸', brass: '黄铜', blood: '血红', teal: '青铜绿', plate: '铁框铭牌', flat: '平面（edge/face/light）' };
export function paintFrame(kind, N = 12, S = 4, pal = {}) {
  const K = FRAME_KINDS[kind] || FRAME_KINDS.plate, P = { ...DEF_PAL, ...pal }, data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.min(x, y, N - 1 - x, N - 1 - y), cx = x < S ? 0 : x >= N - S ? 2 : 1, cy = y < S ? 0 : y >= N - S ? 2 : 1, corner = cx !== 1 && cy !== 1;
    const side = d === y ? 't' : d === x ? 'l' : d === N - 1 - y ? 'b' : 'r', u = (side === 't' || side === 'b') ? x % S : y % S;
    if (corner && (x === 0 || x === N - 1) && (y === 0 || y === N - 1)) continue;
    const c = K(d, side, u, x % S, y % S, corner, S, P); if (!c) continue; const v = rgba(c), i = (y * N + x) * 4; data[i] = v[0]; data[i + 1] = v[1]; data[i + 2] = v[2]; data[i + 3] = v[3];
  }
  return { w: N, h: N, data };
}

// ---------------------------------------------------------------- 12 x 12 pixel icons (auto-shaded top-left light / bottom-right shadow, auto-outlined)
function pxIcon(N, draw, outline) {
  const G = Array.from({ length: N }, () => Array(N).fill(null)), P = {
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) G[y][x] = c; },
    rect(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P.set(x, y, c); },
    disc(cx, cy, r, c) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) P.set(x, y, c); },
    line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); P.rect(x, y, x + t - 1, y + t - 1, c); } },
    poly(pts, c) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (((yi > y + 0.5) !== (yj > y + 0.5)) && (x + 0.5 < (xj - xi) * (y + 0.5 - yi) / (yj - yi) + xi)) ins = !ins; } if (ins) P.set(x, y, c); } } };
  draw(P); const data = new Uint8Array(N * N * 4), oc = rgba(outline);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = G[y][x], i = (y * N + x) * 4; let v = null;
    if (c) { const tl = !G[y - 1] || !G[y - 1][x] || !G[y][x - 1], br = !G[y + 1] || !G[y + 1][x] || !G[y][x + 1]; v = tl && !br ? shade(c, 1.22) : br && !tl ? shade(c, 0.72) : rgba(c); }
    else if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => G[y + dy] && G[y + dy][x + dx])) v = oc;
    if (v) { data[i] = v[0]; data[i + 1] = v[1]; data[i + 2] = v[2]; data[i + 3] = v[3]; } }
  return { w: N, h: N, data };
}
export const ICONS = {
  heart: P => { P.disc(3.8, 4.2, 2.6, '#e8382a'); P.disc(8.2, 4.2, 2.6, '#e8382a'); P.poly([[1.2, 5], [10.8, 5], [6, 10.8]], '#e8382a'); P.set(3, 3, '#ffd0c0'); },
  coin: P => { P.disc(6, 6, 4.8, '#f2c24a'); P.disc(6, 6, 3, '#d89a2a'); P.rect(5, 3, 6, 8, '#fff0a0'); },
  sword: P => { P.line(2, 9, 9, 2, '#d8e0ea', 2); P.line(3, 9, 9, 3, '#ffffff', 1); P.line(1, 7, 5, 11, '#d8a040', 1); P.line(0, 11, 2, 9, '#6a3a1a', 2); },
  shield: P => { P.poly([[1.5, 1.5], [10.5, 1.5], [10.5, 6], [6, 11], [1.5, 6]], '#4a7ad8'); P.poly([[3.5, 3.5], [8.5, 3.5], [8.5, 6], [6, 8.8], [3.5, 6]], '#8ab4ff'); P.rect(5, 3, 6, 8, '#f2c24a'); },
  boot: P => { P.rect(3, 1, 7, 7, '#8a5a32'); P.rect(3, 7, 10, 9, '#8a5a32'); P.rect(3, 10, 10, 10, '#3a2414'); P.rect(3, 2, 7, 2, '#b07a48'); },
  swirl: P => { P.disc(6, 6, 5, '#9a5ad8'); P.disc(6, 6, 3.4, '#2a1440'); P.disc(7, 5.4, 2.2, '#d8a8ff'); P.disc(7.6, 5, 1, '#2a1440'); },
  skull: P => { P.disc(6, 5, 4.2, '#f2e8d0'); P.rect(3, 8, 8, 10, '#f2e8d0'); P.rect(3, 4, 4, 6, '#1a1614'); P.rect(7, 4, 8, 6, '#1a1614'); P.set(5, 8, '#1a1614'); P.set(6, 8, '#1a1614'); P.set(4, 10, '#8a7a6a'); P.set(7, 10, '#8a7a6a'); },
  heal: P => { P.rect(4, 1, 7, 10, '#5ad83a'); P.rect(1, 4, 10, 7, '#5ad83a'); P.rect(5, 2, 5, 5, '#c8ffb0'); },
  die: P => { P.rect(1, 1, 10, 10, '#f6efe0'); for (const [x, y] of [[3, 3], [5, 5], [8, 8]]) P.rect(x, y, x, y, '#2a2018'); P.set(8, 3, '#2a2018'); P.set(3, 8, '#2a2018'); },
  drop: P => { P.disc(6, 7.4, 3.4, '#5ad83a'); P.poly([[2.8, 7], [9.2, 7], [6, 1]], '#5ad83a'); P.rect(4, 6, 4, 8, '#c8ff9a'); },
  blood: P => { P.disc(6, 7.4, 3.4, '#d82a1a'); P.poly([[2.8, 7], [9.2, 7], [6, 1]], '#d82a1a'); P.rect(4, 6, 4, 8, '#ffa090'); },
  flame: P => { P.disc(6, 8, 3.4, '#ff6a1a'); P.poly([[2.7, 8], [9.3, 8], [7.5, 0.8], [5.5, 3.8]], '#ff6a1a'); P.disc(6, 8.6, 1.8, '#ffd040'); },
  snow: P => { P.line(6, 0, 6, 11, '#8ae0ff'); P.line(0, 6, 11, 6, '#8ae0ff'); P.line(2, 2, 10, 10, '#d8f6ff'); P.line(2, 10, 10, 2, '#d8f6ff'); },
  bolt: P => { P.poly([[7, 0.5], [2.5, 7], [6, 7], [4.4, 11.5], [9.6, 4.6], [6.4, 4.6], [8.4, 0.5]], '#ffe040'); },
  down: P => { P.rect(4, 1, 7, 6, '#b8b0c8'); P.poly([[1.5, 6], [10.5, 6], [6, 11]], '#b8b0c8'); },
  up: P => { P.rect(4, 5, 7, 10, '#ff7a4a'); P.poly([[1.5, 6], [10.5, 6], [6, 1]], '#ff7a4a'); },
  crack: P => { P.disc(3.8, 4.2, 2.6, '#ff8a4a'); P.disc(8.2, 4.2, 2.6, '#ff8a4a'); P.poly([[1.2, 5], [10.8, 5], [6, 10.8]], '#ff8a4a'); P.line(6, 2, 5, 5, '#2a0a06'); P.line(5, 5, 7, 7, '#2a0a06'); P.line(7, 7, 6, 9, '#2a0a06'); },
  rune: P => { P.disc(6, 6, 5, '#3ad8c4'); P.disc(6, 6, 3.6, '#0c2a28'); P.line(6, 3, 6, 9, '#3ad8c4'); P.line(4, 4, 8, 8, '#3ad8c4'); },
  chain: P => { P.rect(1, 3, 5, 7, '#8a5ad8'); P.rect(2, 4, 4, 6, null); P.rect(6, 4, 10, 8, '#8a5ad8'); P.rect(7, 5, 9, 7, null); },
  slow: P => { P.disc(6, 6, 5, '#7ac8ff'); P.disc(6, 6, 3.6, '#16304a'); P.rect(6, 3, 6, 6, '#d8f0ff'); P.rect(6, 6, 8, 6, '#d8f0ff'); },
  hourglass: P => { P.rect(2, 0, 9, 1, '#8a5a2a'); P.rect(2, 10, 9, 11, '#8a5a2a'); P.poly([[2.5, 2], [9.5, 2], [6, 6]], '#bfe8ff'); P.poly([[6, 6], [2.5, 10], [9.5, 10]], '#bfe8ff'); P.poly([[4, 9.9], [8, 9.9], [6, 7.8]], '#e8b860'); },
  reroll: P => { P.rect(3, 3, 8, 8, '#f6efe0'); P.set(4, 4, '#2a2018'); P.set(7, 7, '#2a2018'); P.line(9, 0, 11, 2, '#f2c24a'); P.line(11, 2, 11, 5, '#f2c24a'); P.line(0, 11, 2, 9, '#f2c24a'); P.line(0, 6, 0, 9, '#f2c24a'); },
  swords: P => { P.line(1, 1, 9, 9, '#d8e0ea', 1); P.line(10, 1, 2, 9, '#d8e0ea', 1); P.line(8, 10, 11, 7, '#d8a040'); P.line(0, 7, 3, 10, '#d8a040'); },
  gear: P => { P.disc(6, 6, 4.4, '#a8aeb8'); for (const [x, y] of [[5, 0], [5, 10], [0, 5], [10, 5], [1, 1], [9, 1], [1, 9], [9, 9]]) P.rect(x, y, x + 1, y + 1, '#a8aeb8'); P.disc(6, 6, 1.8, '#30333a'); },
  bag: P => { P.disc(6, 7.4, 4, '#8a5a32'); P.rect(4, 1, 7, 3, '#8a5a32'); P.rect(3, 3, 8, 3, '#f2c24a'); },
  gem: P => { P.poly([[2, 4], [4, 1.5], [8, 1.5], [10, 4], [6, 10.5]], '#e83a6a'); P.poly([[4, 4], [6, 2], [8, 4], [6, 8]], '#ff9ab8'); },
  candle: P => { P.rect(4, 5, 7, 11, '#efe6cc'); P.disc(5.5, 3, 1.6, '#ffb040'); P.set(5, 2, '#fff0a0'); },
  armor: P => { P.poly([[1.5, 1.5], [10.5, 1.5], [10.5, 6], [6, 11], [1.5, 6]], '#8a8e96'); P.poly([[3.5, 3.5], [8.5, 3.5], [8.5, 6], [6, 8.8], [3.5, 6]], '#c8ccd4'); },
  crown: P => { P.poly([[1, 9.5], [1, 3], [3.6, 6], [6, 1.5], [8.4, 6], [11, 3], [11, 9.5]], '#f2c24a'); P.rect(1, 9, 10, 10, '#c8902a'); P.set(6, 5, '#e83a6a'); P.set(3, 7, '#7ad8ff'); P.set(8, 7, '#7ad8ff'); },
  quest: P => { P.rect(3, 1, 8, 2, '#9ad0ff'); P.rect(8, 2, 9, 5, '#9ad0ff'); P.rect(5, 5, 8, 6, '#9ad0ff'); P.rect(5, 7, 6, 7, '#9ad0ff'); P.rect(5, 9, 6, 10, '#9ad0ff'); P.rect(2, 2, 3, 3, '#9ad0ff'); },
  fire: P => { P.disc(6, 7.6, 3.4, '#ff7a1a'); P.poly([[2.7, 7.6], [9.3, 7.6], [7.4, 1], [5.6, 3.6], [4.2, 2]], '#ff7a1a'); P.disc(6, 8.4, 1.8, '#ffe060'); P.rect(2, 10, 9, 11, '#6a4024'); },
  tent: P => { P.poly([[0.5, 10.5], [6, 1], [11.5, 10.5]], '#c8a050'); P.poly([[4, 10.5], [6, 6], [8, 10.5]], '#3a2414'); P.rect(1, 10, 10, 10, '#8a3a2a'); },
  chest: P => { P.rect(1, 4, 10, 10, '#8a5a2a'); P.rect(1, 3, 10, 5, '#b07a38'); P.rect(1, 6, 10, 6, '#f2c24a'); P.rect(5, 5, 6, 8, '#f2c24a'); P.set(5, 7, '#3a2414'); },
  play: P => { P.poly([[6, 0.5], [11, 6], [8, 6], [8, 11], [4, 11], [4, 6], [1, 6]], '#ffd060'); },
  hand: P => { P.rect(2, 5, 9, 10, '#f4c4a0'); for (const x of [2, 4, 6, 8]) P.rect(x, 1, x + 1, 5, '#f4c4a0'); P.rect(9, 6, 10, 8, '#f4c4a0'); },
  star: P => { P.poly([[6, 0.5], [7.6, 4.2], [11.5, 4.4], [8.5, 7], [9.5, 11], [6, 8.8], [2.5, 11], [3.5, 7], [0.5, 4.4], [4.4, 4.2]], '#ffd84a'); },
  close: P => { P.line(2, 2, 9, 9, '#e8dcc0', 2); P.line(9, 2, 2, 9, '#e8dcc0', 2); },
  check: P => { P.line(1, 6, 4, 9, '#7ef0a0', 2); P.line(4, 9, 10, 2, '#7ef0a0', 2); },
  pause: P => { P.rect(2, 1, 4, 10, '#e8dcc0'); P.rect(7, 1, 9, 10, '#e8dcc0'); },
};
export const ICON_NAMES = { heart: '生命', coin: '金币', sword: '剑', shield: '盾', boot: '移动', swirl: '技能', skull: '骷髅', heal: '治疗', die: '骰子', drop: '毒', blood: '血', flame: '燃烧', snow: '冰冻', bolt: '闪电', down: '下降', up: '上升', crack: '易伤', rune: '符文', chain: '锁链', slow: '缓慢', hourglass: '沙漏', reroll: '重投', swords: '双剑', gear: '齿轮', bag: '袋子', gem: '宝石', candle: '蜡烛', armor: '护甲', crown: '王冠', quest: '问号', fire: '篝火', tent: '帐篷', chest: '宝箱', play: '箭头', hand: '手', star: '星', close: '关闭', check: '对勾', pause: '暂停' };
export function paintIcon(name, outline = DEF_PAL.ink) { return pxIcon(12, ICONS[name] || ICONS.die, outline); }
