/* 写真の中からピックを見つけて、どのピックかを見分ける（スマホの中だけで計算。写真はどこにも送らない）
   見分けの元データ pick-vision.bin は、公式画像の特ちょうを数字にしたもの（画像は入っていない）。作りなおしは tools/build_vision.py */
const PR = 629 / 389, SURE = .75, TRY = 2, MAXTRY = 360, FLAT = .2;
export function loadModel(buf){
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const m = {ids:head.ids};
  for (const p of head.parts) {
    const at = 4 + n + p.at, q = new Int8Array(buf, at, p.dim * p.len), a = new Int8Array(buf, at + q.length, p.n * p.dim), V = new Float32Array(q.length);
    for (let d = 0; d < p.dim; d++) for (let i = 0; i < p.len; i++) V[d * p.len + i] = q[d * p.len + i] * p.scale[d];
    const unit = D => { const A = new Float32Array(p.n * D); for (let i = 0; i < p.n; i++) { let s = 0; for (let d = 0; d < D; d++) s += a[i * p.dim + d] ** 2; s = 1 / Math.sqrt(s); for (let d = 0; d < D; d++) A[i * D + d] = a[i * p.dim + d] * s; } return {A, D, n:p.n}; };
    const fine = p.name === "fine";
    m[p.name] = {len:p.len, V, off:Float32Array.from(p.off), w:fine ? 32 : 16, h:fine ? 20 : 10, f:new Float32Array(p.len), z:new Float32Array(p.dim), all:unit(p.dim), quick:fine ? unit(40) : null};
  }
  return m;
}
/* 明るさ・色かぶりをならして、特ちょうの数字（はじめの D こ）にする。px = w*h*3 */
function project(M, px, D){
  const n = M.w * M.h, {f, z, V, len} = M; let mY = 0, m1 = 0, m2 = 0;
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const r = px[j], g = px[j + 1], b = px[j + 2], Y = .299 * r + .587 * g + .114 * b, c1 = r - g, c2 = b - (r + g) / 2;
    f[i] = Y; f[n + i] = c1; f[2 * n + i] = c2; mY += Y; m1 += c1; m2 += c2;
  }
  mY /= n; m1 /= n; m2 /= n; let s = 0;
  for (let i = 0; i < n; i++) { f[i] -= mY; s += f[i] * f[i]; }
  const sd = Math.sqrt(s / n); if (sd < 7) return false;
  const k = 1 / (sd + 4), kc = k * .7;
  for (let i = 0; i < n; i++) { f[i] *= k; f[n + i] = (f[n + i] - m1) * kc; f[2 * n + i] = (f[2 * n + i] - m2) * kc; }
  let q = 0;
  for (let d = 0, o = 0; d < D; d++, o += len) { let t = -M.off[d]; for (let i = 0; i < len; i++) t += f[i] * V[o + i]; z[d] = t; q += t * t; }
  q = 1 / (Math.sqrt(q) || 1); for (let d = 0; d < D; d++) z[d] *= q;
  return true;
}
/* 見本とくらべて、いちばん近い点数。list があれば、その番号だけとくらべる */
function best({A, D, n}, z, list){
  let b = -1; const m = list ? list.length : n;
  for (let k = 0; k < m; k++) { let o = (list ? list[k] : k) * D, t = 0; for (let d = 0; d < D; d++) t += A[o + d] * z[d]; if (t > b) b = t; }
  return b;
}
function top({A, D, n}, z, k){
  const s = new Float32Array(n); for (let i = 0, o = 0; i < n; i++, o += D) { let t = 0; for (let d = 0; d < D; d++) t += A[o + d] * z[d]; s[i] = t; }
  return Array.from(s.keys()).sort((a, b) => s[b] - s[a]).slice(0, k).map(i => [s[i], i]);
}
/* 面積平均でちぢめる（合計表を使うので、どの大きさでも速い） */
function integral(rgba, w, h){
  const W = w + 1, S = new Float64Array(W * (h + 1) * 3);
  for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) { let t = 0; for (let x = 0; x < w; x++) { t += rgba[(y * w + x) * 4 + c]; S[((y + 1) * W + x + 1) * 3 + c] = S[(y * W + x + 1) * 3 + c] + t; } }
  return {S, W, w, h};
}
function shrink(I, nw, nh){
  const {S, W, w, h} = I, o = new Float32Array(nw * nh * 3);
  for (let y = 0; y < nh; y++) { const y0 = Math.floor(y * h / nh), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / nh));
    for (let x = 0; x < nw; x++) { const x0 = Math.floor(x * w / nw), x1 = Math.max(x0 + 1, Math.floor((x + 1) * w / nw)), k = 1 / ((x1 - x0) * (y1 - y0));
      for (let c = 0; c < 3; c++) o[(y * nw + x) * 3 + c] = (S[(y1 * W + x1) * 3 + c] - S[(y0 * W + x1) * 3 + c] - S[(y1 * W + x0) * 3 + c] + S[(y0 * W + x0) * 3 + c]) * k; } }
  return o;
}
/* 中心(cx,cy)・長い辺L・角度t の枠を 32x20 に切りぬく。戻り値は写真からはみ出した割合 */
function sample(img, M, cx, cy, L, t, px){
  const {d, w, h} = img, c = Math.cos(t), s = Math.sin(t), st = L / M.w, sy = L / PR / M.h, sub = Math.max(1, Math.min(4, Math.round(st / 1.5)));
  let out = 0;
  for (let y = 0, j = 0; y < M.h; y++) for (let x = 0; x < M.w; x++, j += 3) {
    let r = 0, g = 0, b = 0;
    for (let v = 0; v < sub; v++) for (let u = 0; u < sub; u++) {
      const ax = (x + (u + .5) / sub - M.w / 2) * st, ay = (y + (v + .5) / sub - M.h / 2) * sy; let X = Math.floor(cx + ax * c - ay * s), Y = Math.floor(cy + ax * s + ay * c);
      if (X < 0 || Y < 0 || X >= w || Y >= h) { out++; X = X < 0 ? 0 : X >= w ? w - 1 : X; Y = Y < 0 ? 0 : Y >= h ? h - 1 : Y; }
      const k = (Y * w + X) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2];
    }
    const n = sub * sub; px[j] = r / n; px[j + 1] = g / n; px[j + 2] = b / n;
  }
  return out / (M.w * M.h * sub * sub);
}
function turn(img){ // 右に90度（たてのピックが、よこ向きの見本と同じ向きになる）
  const {d, w, h} = img, o = new Uint8ClampedArray(d.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = (x * h + (h - 1 - y)) * 4; o[b] = d[a]; o[b + 1] = d[a + 1]; o[b + 2] = d[a + 2]; o[b + 3] = 255; }
  return {d:o, w:h, h:w};
}
const inside = (a, b) => { const m = Math.max(a.L, b.L); return Math.abs(a.cx - b.cx) < m * .42 && Math.abs(a.cy - b.cy) < m * .36; };
/* 1. あらく全体を見て、ピックがありそうな所を点数の高い順にならべる */
function scan(model, img, rate, sizes){
  const C = model.coarse, D = C.all.D, I = integral(img.d, img.w, img.h), px = new Float32Array(C.w * C.h * 3), long = Math.max(img.w, img.h), hits = [];
  if (!sizes) { sizes = []; for (let L = Math.min(img.w * 1.02, img.h * PR * 1.02); L > long * rate; L /= 1.15) sizes.push(L); }
  for (const L of sizes) {
    const k = C.w / L, nw = Math.round(img.w * k), nh = Math.round(img.h * k); if (nw < C.w || nh < C.h) continue;
    const s = shrink(I, nw, nh), gw = nw - C.w + 1, gh = nh - C.h + 1, sc = new Float32Array(gw * gh);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      for (let v = 0, j = 0; v < C.h; v++) { const o = ((y + v) * nw + x) * 3; for (let u = 0; u < C.w * 3; u++) px[j++] = s[o + u]; }
      sc[y * gw + x] = project(C, px, D) ? best(C.all, C.z) : 0;
    }
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const v = sc[y * gw + x]; if (v < .5) continue; let ok = true;
      for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1; b++) { const X = x + b, Y = y + a; if ((a || b) && X >= 0 && Y >= 0 && X < gw && Y < gh && sc[Y * gw + X] > v) { ok = false; break; } }
      if (ok) hits.push({v, cx:(x + C.w / 2) * img.w / nw, cy:(y + C.h / 2) * img.h / nh, L});
    }
  }
  return hits.sort((a, b) => b.v - a.v);
}
/* 中身の細かさ（となりどうしの明るさの差）。ピックの絵は細かく、机や布などの背景はのっぺりしている */
function detail(M, px){
  const {w, h} = M, Y = new Float32Array(w * h); let m = 0, v = 0, e = 0, n = 0;
  for (let i = 0; i < w * h; i++) m += Y[i] = .299 * px[i * 3] + .587 * px[i * 3 + 1] + .114 * px[i * 3 + 2];
  m /= w * h; for (const y of Y) v += (y - m) ** 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x + 1 < w) { e += (Y[i] - Y[i + 1]) ** 2; n++; } if (y + 1 < h) { e += (Y[i] - Y[i + w]) ** 2; n++; } }
  return e / n / (v / (w * h) + 1e-6);
}
/* 2. 位置・大きさ・かたむきを少しずつ動かして、ぴったり合わせる */
function refine(model, img, h, floor = 1){
  const F = model.fine, Q = F.quick, px = new Float32Array(F.w * F.h * 3);
  if (sample(img, F, h.cx, h.cy, h.L, 0, px) > .15 || !project(F, px, Q.D)) return null;
  let list = top(Q, F.z, 40), b = {cx:h.cx, cy:h.cy, L:h.L, t:0, v:list[0][0]};
  for (const st of [1, .5, .25]) {
    const ids = list.map(x => x[1]);
    for (let it = 0; it < 2; it++) {
      const d = b.L * .05 * st, was = b.v;
      for (const [dx, dy, l, t] of [[d, 0, 1, 0], [-d, 0, 1, 0], [0, d, 1, 0], [0, -d, 1, 0], [0, 0, 1 + .08 * st, 0], [0, 0, 1 / (1 + .08 * st), 0], [0, 0, 1, .07 * st], [0, 0, 1, -.07 * st]]) {
        const c = {cx:b.cx + dx, cy:b.cy + dy, L:b.L * l, t:b.t + t}, o = sample(img, F, c.cx, c.cy, c.L, c.t, px);
        if (o > .12 || !project(F, px, Q.D)) continue;
        c.v = best(Q, F.z, ids) - o; if (c.v > b.v) b = c;
      }
      if (b.v <= was) break;
    }
    if (b.v < (st === 1 ? .6 : .68) * floor) return null;
    sample(img, F, b.cx, b.cy, b.L, b.t, px); project(F, px, Q.D); list = top(Q, F.z, 40);
  }
  b.fine = detail(F, px); if (b.fine < FLAT) return null;
  project(F, px, F.all.D); b.cands = top(F.all, F.z, 6).map(([s, i]) => ({id:model.ids[i], s})); b.v = b.cands[0].s;
  return b;
}
const views = img => [{img, back:(x, y) => [x, y], into:(x, y) => [x, y], tall:false}, {img:turn(img), back:(x, y) => [y, img.h - x], into:(x, y) => [img.h - y, x], tall:true}];
const pack = (v, b) => { const [x, y] = v.back(b.cx, b.cy); return {x, y, L:b.L, tall:v.tall, angle:b.t, score:b.v, sure:b.v > SURE && b.fine > FLAT * 1.4 && b.v - b.cands[1].s > .04, cands:b.cands}; };
function unique(all){ const out = []; for (const a of all.sort((a, b) => b.score - a.score)) if (!out.some(o => Math.hypot(o.x - a.x, o.y - a.y) < Math.max(o.L, a.L) * .45)) out.push(a); return out; }
/* img = {d:RGBA, w, h}（長い辺 800px くらい）。写真の中のピックを全部さがす。
   戻り値: [{x, y（中心）, L（長い辺）, tall, angle, score, sure, cands:[{id, s}]}] */
export function findPicks(model, img, {min = .5, rate = .17} = {}){
  const vs = views(img), all = [];
  const run = (v, hits, tries, limit, skip) => {
    const kept = [], tried = [];
    for (const h of hits) {
      if (tried.length >= limit) break;
      if (kept.some(k => k.v > SURE && inside(k, h)) || (skip && skip(h)) || tried.filter(k => inside(k, h) && Math.abs(Math.log(k.L / h.L)) < .2).length >= tries) continue;
      tried.push(h); const b = refine(model, v.img, h); if (b && b.v >= min) kept.push(b);
    }
    for (const b of kept) all.push(pack(v, b));
  };
  for (const v of vs) run(v, scan(model, v.img, rate), TRY, MAXTRY);
  // 何枚か見つかったら、同じ大きさのピックをもう一度ていねいにさがす
  for (const v of vs) {
    const got = unique(all.slice()).filter(o => o.sure && o.tall === v.tall); if (got.length < 2) continue;
    const L = got.map(o => o.L).sort((a, b) => a - b)[got.length >> 1];
    run(v, scan(model, v.img, rate, [L * 1.1, L * 1.03, L * .97, L * .9]), 5, 160, h => { const [x, y] = v.back(h.cx, h.cy); return got.some(o => Math.hypot(o.x - x, o.y - y) < L * .4); });
  }
  return unique(all);
}
/* タップした所にあるピックをしらべる（L は見当の大きさ） */
export function findAt(model, img, x, y, L){
  const all = [], long = Math.max(img.w, img.h), sizes = L ? [L * 1.12, L, L * .89] : [.85, .7, .57, .46, .38, .31, .25, .2].map(k => k * long);
  for (const v of views(img)) { const [cx, cy] = v.into(x, y);
    for (const l of sizes) for (const dx of [-.12, 0, .12]) for (const dy of [-.1, 0, .1]) { const b = refine(model, v.img, {cx:cx + dx * l, cy:cy + dy * l, L:l}, 0); if (b) all.push(pack(v, b)); } }
  return all.sort((a, b) => b.score - a.score)[0] || null;
}
