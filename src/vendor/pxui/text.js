// text.js — bitmap pixel font (baked 1-bit glyph atlas of Fusion Pixel 12px), rich-text markup and line wrapping. Pure JS, no DOM.
// Font data (tools/bake-font.mjs -> <game>/ui/font.js): { name, size: 12, chars: "…", adv: "6c6c…" (hex advance per glyph), bits: base64 }
// bits = for each glyph in order, 12 rows of adv bits, MSB first, one continuous bit stream.
// Rich text: [c=token]…[/c] colour · [s=12]…[/s] size (CSS px) · [i=icon] inline 12x12 icon · \n newline · {var} placeholders (filled by the runtime).

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function b64decode(s) {
  s = String(s).replace(/[^A-Za-z0-9+/]/g, ''); const n = Math.floor(s.length * 3 / 4), out = new Uint8Array(n), T = new Int16Array(128).fill(-1);
  for (let i = 0; i < 64; i++) T[B64.charCodeAt(i)] = i;
  let o = 0; for (let i = 0; i < s.length; i += 4) { const a = T[s.charCodeAt(i)], b = T[s.charCodeAt(i + 1)], c = i + 2 < s.length ? T[s.charCodeAt(i + 2)] : -1, d = i + 3 < s.length ? T[s.charCodeAt(i + 3)] : -1;
    const v = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d); if (o < n) out[o++] = v >> 16 & 255; if (c >= 0 && o < n) out[o++] = v >> 8 & 255; if (d >= 0 && o < n) out[o++] = v & 255; }
  return out;
}
export function b64encode(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 3) { const a = bytes[i], b = bytes[i + 1], c = bytes[i + 2], v = (a << 16) | ((b || 0) << 8) | (c || 0);
  s += B64[v >> 18 & 63] + B64[v >> 12 & 63] + (i + 1 < bytes.length ? B64[v >> 6 & 63] : '=') + (i + 2 < bytes.length ? B64[v & 63] : '='); } return s; }

const isWide = cp => cp >= 0x2E80 || (cp >= 0x1100 && cp <= 0x11FF) || (cp >= 0xFF00 && cp <= 0xFFEF);
// a decoded font: glyph(cp) -> { adv, w, h, data: Uint8Array RGBA (white, alpha) , missing }
export function createFont(F, opts = {}) {
  const size = (F && F.size) || 12, map = new Map(), missing = new Set(), extra = new Map();
  let bits = null;
  if (F && F.chars) { bits = b64decode(F.bits || ''); let off = 0, i = 0; for (const ch of F.chars) { const adv = parseInt(F.adv[i], 16) || 12; map.set(ch.codePointAt(0), { off, adv }); off += adv * size; i++; } }
  const font = {
    size, name: (F && F.name) || 'none', missing, count: map.size,
    has: cp => map.has(cp) || extra.has(cp),
    adv(cp) { const g = map.get(cp) || extra.get(cp); if (g) return g.adv; if (cp === 32) return size / 2; return isWide(cp) ? size : size / 2; },
    glyph(cp) {
      let g = map.get(cp); if (g && g.data) return g;
      if (g) { const { off, adv } = g, data = new Uint8Array(adv * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < adv; x++) { const b = off + y * adv + x; if (bits[b >> 3] & (128 >> (b & 7))) { const i = (y * adv + x) * 4; data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 255; } } g.data = data; g.w = adv; g.h = size; return g; }
      g = extra.get(cp); if (g) return g;
      // not baked: ask the platform (browser dev can rasterise the woff2 on the fly), else a hollow "tofu" box
      const r = opts.rasterize ? opts.rasterize(String.fromCodePoint(cp), size) : null;
      if (r) { g = { adv: r.adv, w: r.adv, h: size, data: r.data, dynamic: true }; extra.set(cp, g); missing.add(String.fromCodePoint(cp)); return g; }
      const adv = this.adv(cp), data = new Uint8Array(adv * size * 4);
      if (cp !== 32 && cp !== 0x3000) for (let y = 1; y < size - 1; y++) for (let x = 1; x < adv - 1; x++) { if (y === 1 || y === size - 2 || x === 1 || x === adv - 2) { const i = (y * adv + x) * 4; data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = 160; } }
      if (cp !== 32 && cp !== 10) missing.add(String.fromCodePoint(cp));
      g = { adv, w: adv, h: size, data, tofu: true }; extra.set(cp, g); return g;
    },
  };
  return font;
}

// ---------------------------------------------------------------- rich text -> tokens
// token: { k: 'g', cp, size, color } | { k: 'i', icon, size, color } | { k: 'br' }
export function parseRich(s, size, color) {
  const out = [], stack = []; let cur = { size, color }; s = String(s ?? '');
  const re = /\[(c|s)=([^\]]+)\]|\[\/(c|s)\]|\[i=([^\]]+)\]|\n/g; let last = 0, m;
  const text = t => { for (const ch of t) out.push({ k: 'g', cp: ch.codePointAt(0), size: cur.size, color: cur.color }); };
  while ((m = re.exec(s))) { text(s.slice(last, m.index)); last = re.lastIndex;
    if (m[1] === 'c') { stack.push(cur); cur = { ...cur, color: m[2] }; } else if (m[1] === 's') { stack.push(cur); cur = { ...cur, size: +m[2] || cur.size }; }
    else if (m[3]) { cur = stack.pop() || { size, color }; } else if (m[4]) out.push({ k: 'i', icon: m[4], size: cur.size, color: cur.color }); else out.push({ k: 'br' }); }
  text(s.slice(last)); return out;
}
const NO_START = new Set([...'，。、；：？！）》】」』’”…—～%,.;:?!)]}>·']);
const isBreakable = cp => isWide(cp);
// layout tokens into lines; widths in CSS px. maxW = Infinity for no wrap.
export function layoutText(tokens, font, maxW = Infinity, lineHeight = 1) {
  const lines = []; let line = { items: [], w: 0, h: 0 };
  const widthOf = t => t.k === 'g' ? font.adv(t.cp) * t.size / font.size : t.k === 'i' ? t.size : 0;
  const push = () => { while (line.items.length && line.items[line.items.length - 1].t.k === 'g' && line.items[line.items.length - 1].t.cp === 32) { const it = line.items.pop(); line.w = it.x; }
    if (!line.h) line.h = tokens.length ? (tokens[0].size || 12) : 12; lines.push(line); line = { items: [], w: 0, h: 0 }; };
  // group tokens into unbreakable units: a latin word (+ trailing space), a single wide char, an icon
  const units = []; let u = null;
  for (const t of tokens) {
    if (t.k === 'br') { if (u) units.push(u); u = null; units.push({ br: true }); continue; }
    const wide = t.k === 'i' || isBreakable(t.cp), space = t.k === 'g' && t.cp === 32;
    if (wide) { if (u) units.push(u); units.push({ toks: [t], nostart: t.k === 'g' && NO_START.has(String.fromCodePoint(t.cp)) }); u = null; continue; }
    if (!u) u = { toks: [] }; u.toks.push(t); if (space) { units.push(u); u = null; }
    else if (u.toks.length === 1 && NO_START.has(String.fromCodePoint(t.cp))) u.nostart = true;
  }
  if (u) units.push(u);
  for (let i = 0; i < units.length; i++) { const un = units[i];
    if (un.br) { push(); continue; }
    const w = un.toks.reduce((a, t) => a + widthOf(t), 0), trimW = un.toks.reduce((a, t, j) => a + (j === un.toks.length - 1 && t.k === 'g' && t.cp === 32 ? 0 : widthOf(t)), 0);
    if (line.items.length && line.w + trimW > maxW + 0.01) {
      // kinsoku: a closing punctuation mark never starts a line — carry the previous unit down with it
      if (un.nostart && line.items.length > 1) { const prev = line.items.pop(); line.w = prev.x; push(); line.items.push({ x: 0, t: prev.t }); line.w = widthOf(prev.t); line.h = Math.max(line.h, prev.t.size || 0); }
      else push();
    }
    if (!line.items.length && w > maxW && un.toks.length > 1) {   // a word wider than the line: break it anywhere
      for (const t of un.toks) { const tw = widthOf(t); if (line.items.length && line.w + tw > maxW + 0.01) push(); line.items.push({ x: line.w, t }); line.w += tw; line.h = Math.max(line.h, t.size || 0); } continue; }
    for (const t of un.toks) { line.items.push({ x: line.w, t }); line.w += widthOf(t); line.h = Math.max(line.h, t.size || 0); }
  }
  if (line.items.length || !lines.length) push();
  let y = 0, lastH = 0; for (let i = 0; i < lines.length; i++) { const l = lines[i]; l.y = y; lastH = l.h; y += i + 1 < lines.length ? l.h * lineHeight : l.h; }
  return { lines, w: Math.max(0, ...lines.map(l => l.w)), h: lines.length ? y : lastH };
}
// GB2312 level-1 hanzi (3755 most common) are generated by the bake tool (TextDecoder 'gbk'); these are always added too:
export const BASE_CHARS = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~' +
  '，。、；：？！“”‘’（）《》【】「」『』…—～·％＋－×÷＝＜＞０１２３４５６７８９　①②③④⑤⑥⑦⑧⑨⑩←↑→↓★☆●○■□▲△◆◇♥♦♣♠✓✕';
