// gl.js — batched textured-quad renderer over any WebGL1/WebGL2 context (a browser canvas, a WeChat/Douyin canvas, or three.js's own
// context — call threeRenderer.resetState() afterwards; UI.render() does it when you pass `three`). Everything the UI draws (glyphs,
// frames, icons, small images, a white texel for solid rects) lives in shelf-packed atlas pages, so a whole HUD is usually 1–3 draw calls.
// Nearest filtering, integer texel→device-pixel scales: pixel-exact on every platform.

const VS = `attribute vec2 aPos; attribute vec2 aUV; attribute vec4 aCol; attribute vec2 aFx;
uniform vec2 uView; varying vec2 vUV; varying vec4 vCol; varying vec2 vFx;
void main(){ vUV = aUV; vCol = aCol; vFx = aFx; gl_Position = vec4(aPos.x / uView.x * 2.0 - 1.0, 1.0 - aPos.y / uView.y * 2.0, 0.0, 1.0); }`;
const FS = `precision mediump float; uniform sampler2D uTex; varying vec2 vUV; varying vec4 vCol; varying vec2 vFx;
void main(){ vec4 t = texture2D(uTex, vUV) * vCol; float g = dot(t.rgb, vec3(0.299, 0.587, 0.114)); t.rgb = mix(t.rgb, vec3(g), vFx.x) * vFx.y; gl_FragColor = t; }`;
const STRIDE = 10;   // x y u v r g b a gray bright (floats)
const PAGE = 1024, BIG = 384, MAXQ = 16000;

export function createRenderer(gl) {
  const isGL2 = typeof gl.bindVertexArray === 'function';
  const vaoExt = isGL2 ? null : gl.getExtension('OES_vertex_array_object');
  const instExt = isGL2 ? null : gl.getExtension('ANGLE_instanced_arrays');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('pxui shader: ' + gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  ['aPos', 'aUV', 'aCol', 'aFx'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('pxui program: ' + gl.getProgramInfoLog(prog));
  const uView = gl.getUniformLocation(prog, 'uView'), uTex = gl.getUniformLocation(prog, 'uTex');
  const vbo = gl.createBuffer(), ibo = gl.createBuffer();
  { const idx = new Uint16Array(MAXQ * 6); for (let q = 0, v = 0; q < MAXQ; q++, v += 4) idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], q * 6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
  const maxAttr = gl.getParameter(gl.MAX_VERTEX_ATTRIBS) || 8;
  let verts = new Float32Array(4096 * 4 * STRIDE), nq = 0, batches = [], cur = null;
  const pages = [], regions = new Map();

  function unpackDefaults() {
    if (isGL2) { gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0); gl.pixelStorei(gl.UNPACK_SKIP_IMAGES, 0); }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (gl.UNPACK_COLORSPACE_CONVERSION_WEBGL) gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  }
  function newPage(w, h) {
    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); unpackDefaults();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const p = { tex, w, h, shelves: [], y: 0, id: pages.length, dedicated: false }; pages.push(p); return p;
  }
  function pack(w, h) {   // shelf packer with a 1-texel gutter
    const W = w + 1, H = h + 1;
    if (w > BIG || h > BIG) { const p = newPage(w, h); p.dedicated = true; return { p, x: 0, y: 0 }; }
    for (const p of pages) { if (p.dedicated) continue;
      for (const s of p.shelves) if (H <= s.h && s.x + W <= p.w && (s.h <= H * 1.6 + 2)) { const r = { p, x: s.x, y: s.y }; s.x += W; return r; }
      if (p.y + H <= p.h) { const s = { y: p.y, h: H, x: W }; p.shelves.push(s); p.y += H; return { p, x: 0, y: s.y }; } }
    const p = newPage(PAGE, PAGE); const s = { y: 0, h: H, x: W }; p.shelves.push(s); p.y = H; return { p, x: 0, y: 0 };
  }
  // src: { w, h, data: Uint8Array RGBA } or an image object (HTMLImageElement / ImageBitmap / wx image) with width/height
  function add(key, src) {
    const w = src.w || src.width, h = src.h || src.height; if (!w || !h) return null;
    let r = regions.get(key); if (r && (r.w !== w || r.h !== h)) r = null;
    if (!r) { const a = pack(w, h); r = { page: a.p, x: a.x, y: a.y, w, h, key }; regions.set(key, r); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, r.page.tex); unpackDefaults();
    if (src.data) gl.texSubImage2D(gl.TEXTURE_2D, 0, r.x, r.y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, src.data);
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, r.x, r.y, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return r;
  }
  const white = add('__white', { w: 2, h: 2, data: new Uint8Array(16).fill(255) });

  let clip = null;
  function quad(r, u0, v0, u1, v1, x0, y0, x1, y1, c, a = 1, gray = 0, bright = 1) {
    if (!r || x1 <= x0 || y1 <= y0) return;
    // Intersect quads before batching. UVs must follow the clipped edge.
    if (clip) {
      const l = Math.max(x0, clip[0]), t = Math.max(y0, clip[1]), h = Math.min(x1, clip[2]), b = Math.min(y1, clip[3]);
      if (h <= l || b <= t) return;
      const du = (u1 - u0) / (x1 - x0), dv = (v1 - v0) / (y1 - y0);
      u0 += (l-x0)*du; v0 += (t-y0)*dv; u1 -= (x1-h)*du; v1 -= (y1-b)*dv;
      x0=l; y0=t; x1=h; y1=b;
    }
    if (!cur || cur.page !== r.page || cur.n >= MAXQ) { cur = { page: r.page, start: nq, n: 0 }; batches.push(cur); }
    if ((nq + 1) * 4 * STRIDE > verts.length) { const nv = new Float32Array(verts.length * 2); nv.set(verts); verts = nv; }
    const P = r.page, U0 = (r.x + u0) / P.w, V0 = (r.y + v0) / P.h, U1 = (r.x + u1) / P.w, V1 = (r.y + v1) / P.h;
    const cr = c[0] / 255, cg = c[1] / 255, cb = c[2] / 255, ca = (c[3] ?? 255) / 255 * a; let o = nq * 4 * STRIDE;
    const V = verts; const put = (x, y, u, v) => { V[o] = x; V[o + 1] = y; V[o + 2] = u; V[o + 3] = v; V[o + 4] = cr; V[o + 5] = cg; V[o + 6] = cb; V[o + 7] = ca; V[o + 8] = gray; V[o + 9] = bright; o += STRIDE; };
    put(x0, y0, U0, V0); put(x1, y0, U1, V0); put(x0, y1, U0, V1); put(x1, y1, U1, V1); nq++; cur.n++;
  }
  const W1 = [255, 255, 255, 255];
  return {
    gl, isGL2, pages, regions,
    region: key => regions.get(key) || null, add,
    forget(key) { regions.delete(key); },   // (space is not reclaimed; pages are rebuilt on reset())
    reset() { for (const p of pages) gl.deleteTexture(p.tex); pages.length = 0; regions.clear(); const w = add('__white', { w: 2, h: 2, data: new Uint8Array(16).fill(255) }); this.white = w; },
    white,
    begin() { nq = 0; batches = []; cur = null; },
    quad,
    get clip() { return clip; }, set clip(v) { clip = v; },
    rect(x0, y0, x1, y1, c, a, gray, bright) { quad(this.white, 0.5, 0.5, 1.5, 1.5, x0, y0, x1, y1, c, a, gray, bright); },
    get quads() { return nq; }, get draws() { return batches.length; },
    end(W = gl.drawingBufferWidth, H = gl.drawingBufferHeight) {
      if (!nq) return;
      if (isGL2) gl.bindVertexArray(null); else if (vaoExt) vaoExt.bindVertexArrayOES(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      for (const cap of [gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST, gl.SCISSOR_TEST, gl.POLYGON_OFFSET_FILL, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(cap);
      if (isGL2 && gl.RASTERIZER_DISCARD) gl.disable(gl.RASTERIZER_DISCARD);
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.colorMask(true, true, true, true);
      gl.useProgram(prog); gl.uniform2f(uView, W, H); gl.uniform1i(uTex, 0); gl.activeTexture(gl.TEXTURE0);
      if (isGL2 && gl.bindSampler) gl.bindSampler(0, null);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, nq * 4 * STRIDE), gl.STREAM_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      for (let i = 0; i < maxAttr; i++) { if (i < 4) { gl.enableVertexAttribArray(i); if (isGL2) gl.vertexAttribDivisor(i, 0); else if (instExt) instExt.vertexAttribDivisorANGLE(i, 0); } else gl.disableVertexAttribArray(i); }
      for (const b of batches) {
        const base = b.start * 4 * STRIDE * 4;
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, STRIDE * 4, base); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, STRIDE * 4, base + 8);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, STRIDE * 4, base + 16); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, STRIDE * 4, base + 32);
        gl.bindTexture(gl.TEXTURE_2D, b.page.tex); gl.drawElements(gl.TRIANGLES, b.n * 6, gl.UNSIGNED_SHORT, 0);
      }
    },
  };
}
